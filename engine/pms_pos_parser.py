import csv
import datetime
import io
import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple

import openpyxl
import pdfplumber

_MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "dece": 12, "december": 12,
}


def _is_divider_row(row: List[str]) -> bool:
    non_empty = [c.strip() for c in row if c and str(c).strip()]
    if not non_empty:
        return True
    joined = "".join(non_empty)
    # Pure ASCII divider lines (----, ____, ====)
    if re.fullmatch(r"[-_=*~\s.]+", joined):
        return True
    return False


def _read_pdf_rows(path: str) -> List[List[str]]:
    rows: List[List[str]] = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages[:30]:
            tables = page.extract_tables() or []
            for tbl in tables:
                for r in tbl:
                    cleaned = ["" if c is None else str(c).strip().replace("\n", " ") for c in r]
                    if any(cleaned):
                        rows.append(cleaned)
            if not tables:
                txt = page.extract_text() or ""
                for line in txt.splitlines():
                    line = line.strip()
                    if line:
                        rows.append([line])
    return rows


def _read_csv_rows(path: str) -> List[List[str]]:
    with open(path, "r", encoding="utf-8-sig", errors="replace", newline="") as f:
        return [[str(c).strip() for c in row] for row in csv.reader(f) if any(str(c).strip() for c in row)]


def _read_xlsx_rows(path: str) -> List[List[str]]:
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows: List[List[str]] = []
    for name in wb.sheetnames:
        ws = wb[name]
        for row in ws.iter_rows(values_only=True):
            cleaned = ["" if c is None else str(c).strip() for c in row]
            if any(cleaned):
                rows.append(cleaned)
    wb.close()
    return rows


def _read_txt_rows(path: str) -> List[List[str]]:
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        return [[line.strip()] for line in f if line.strip()]


def _parse_date_token(token: str) -> Optional[str]:
    token = token.strip()
    # YYYY-MM-DD
    m_iso = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", token)
    if m_iso:
        try:
            return datetime.date(int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))).isoformat()
        except ValueError:
            return None
    # DD-MMM-YYYY or DD/MMM/YY
    m_mon = re.fullmatch(r"(\d{1,2})[-/\s]([A-Za-z]{3,9})[-/\s](\d{2,4})", token)
    if m_mon:
        d = int(m_mon.group(1))
        mon_k = m_mon.group(2).lower()
        y = int(m_mon.group(3))
        if y < 100:
            y += 2000
        mon = _MONTH_MAP.get(mon_k)
        if mon:
            try:
                return datetime.date(y, mon, d).isoformat()
            except ValueError:
                return None
    # DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY
    m_dmy = re.fullmatch(r"(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})", token)
    if m_dmy:
        d, m, y = int(m_dmy.group(1)), int(m_dmy.group(2)), int(m_dmy.group(3))
        if y < 100:
            y += 2000
        try:
            return datetime.date(y, m, d).isoformat()
        except ValueError:
            return None
    return None


def extract_report_date(fname: str, rows: Optional[List[List[str]]] = None) -> Dict[str, Any]:
    """
    Extracts the authentic report date from report header lines or filename.
    Monthly cumulative registers (e.g. 'For the month') are marked scope='monthly'.
    """
    fn_lower = fname.lower()
    is_monthly = "for the month" in fn_lower or "resettle" in fn_lower or "discount register" in fn_lower

    if rows:
        header_sample = rows[:18]
        for r in header_sample:
            line = " ".join(c for c in r if c).strip()
            if not line:
                continue
            if re.search(r"for\s+the\s+month|monthly", line, re.IGNORECASE):
                is_monthly = True
            # Explicit report date markers: "On : 08-DEC-2026", "As of 05-DEC-2026", "Date : 08/12/2026"
            for pat in (
                r"(?:on|as\s+of|business\s+date|audit\s+date|report\s+date|for\s+the\s+day|dated?)\s*[:\-]?\s*(\d{1,2}[-/\s][A-Za-z]{3,9}[-/\s]\d{2,4})",
                r"(?:on|as\s+of|business\s+date|audit\s+date|report\s+date|for\s+the\s+day|dated?)\s*[:\-]?\s*(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})",
                r"(?:on|as\s+of|business\s+date|audit\s+date|report\s+date|for\s+the\s+day|dated?)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2})",
            ):
                m = re.search(pat, line, re.IGNORECASE)
                if m:
                    iso = _parse_date_token(m.group(1))
                    if iso:
                        return {
                            "detected_date": iso,
                            "source": f"header:{m.group(0).strip()}",
                            "is_monthly": False,
                        }

    # Fallback: 6-digit DDMMYY in filename (e.g. "081226" -> 2026-12-08)
    m_fn = re.search(r"(?<!\d)(\d{2})(\d{2})(\d{2})(?!\d)", fname)
    if m_fn:
        d, m, y = int(m_fn.group(1)), int(m_fn.group(2)), 2000 + int(m_fn.group(3))
        try:
            iso = datetime.date(y, m, d).isoformat()
            return {
                "detected_date": iso,
                "source": f"filename:{m_fn.group(0)}",
                "is_monthly": is_monthly,
            }
        except ValueError:
            pass

    return {"detected_date": None, "source": "none", "is_monthly": is_monthly}


def extract_report_date_from_bytes(fname: str, data_bytes: bytes) -> Dict[str, Any]:
    ext = os.path.splitext(fname)[1].lower()
    rows: List[List[str]] = []
    try:
        if ext == ".xlsx":
            wb = openpyxl.load_workbook(io.BytesIO(data_bytes), read_only=True, data_only=True)
            for name in wb.sheetnames[:1]:
                ws = wb[name]
                for i, row in enumerate(ws.iter_rows(values_only=True)):
                    if i >= 20:
                        break
                    cleaned = ["" if c is None else str(c).strip() for c in row]
                    if any(cleaned):
                        rows.append(cleaned)
            wb.close()
        elif ext == ".csv":
            text = data_bytes.decode("utf-8-sig", errors="replace")
            for i, row in enumerate(csv.reader(io.StringIO(text))):
                if i >= 20:
                    break
                cleaned = [str(c).strip() for c in row]
                if any(cleaned):
                    rows.append(cleaned)
        elif ext == ".txt":
            text = data_bytes.decode("utf-8", errors="replace")
            rows = [[ln.strip()] for ln in text.splitlines()[:20] if ln.strip()]
        elif ext == ".pdf":
            with pdfplumber.open(io.BytesIO(data_bytes)) as pdf:
                if pdf.pages:
                    txt = pdf.pages[0].extract_text() or ""
                    rows = [[ln.strip()] for ln in txt.splitlines()[:20] if ln.strip()]
    except Exception:
        rows = []
    return extract_report_date(fname, rows)


def verify_folder_report_dates(storage_root: str, hotel_id: str, audit_date: str) -> Dict[str, Any]:
    month_part = audit_date[:7]
    raw_dir = os.path.join(storage_root, hotel_id, month_part, audit_date, "raw_reports")
    if not os.path.isdir(raw_dir):
        return {
            "has_raw_reports": False,
            "files_count": 0,
            "files": [],
            "mismatches": [],
            "detected_dates": [],
        }

    files_info: List[Dict[str, Any]] = []
    mismatches: List[Dict[str, Any]] = []
    detected_set = set()

    for fn in sorted(os.listdir(raw_dir)):
        fpath = os.path.join(raw_dir, fn)
        if not os.path.isfile(fpath):
            continue
        ext = os.path.splitext(fn)[1].lower()
        if ext not in (".csv", ".xlsx", ".pdf", ".txt"):
            continue
        rows: List[List[str]] = []
        try:
            if ext == ".csv":
                rows = _read_csv_rows(fpath)[:20]
            elif ext == ".pdf":
                rows = _read_pdf_rows(fpath)[:20]
            elif ext == ".txt":
                rows = _read_txt_rows(fpath)[:20]
            else:
                wb = openpyxl.load_workbook(fpath, read_only=True, data_only=True)
                ws = wb[wb.sheetnames[0]]
                for idx, r in enumerate(ws.iter_rows(values_only=True)):
                    if idx >= 20:
                        break
                    cleaned = ["" if c is None else str(c).strip() for c in r]
                    if any(cleaned):
                        rows.append(cleaned)
                wb.close()
        except Exception:
            rows = []

        info = extract_report_date(fn, rows)
        det = info["detected_date"]
        is_monthly = info["is_monthly"]
        matches = True
        if det:
            detected_set.add(det)
            if is_monthly:
                matches = det[:7] == audit_date[:7]
            else:
                matches = det == audit_date
        entry = {
            "filename": fn,
            "detected_date": det,
            "source": info["source"],
            "is_monthly": is_monthly,
            "matches": matches,
        }
        files_info.append(entry)
        if det and not matches:
            mismatches.append(entry)

    return {
        "has_raw_reports": len(files_info) > 0,
        "files_count": len(files_info),
        "files": files_info,
        "mismatches": mismatches,
        "detected_dates": sorted(detected_set),
    }


def _to_float(val: str) -> float:
    cleaned = re.sub(r"[^\d.\-]", "", str(val or "").replace(",", ""))
    if not cleaned or cleaned in ("-", "."):
        return 0.0
    try:
        return float(cleaned)
    except ValueError:
        return 0.0


def _extract_amount(row: List[str]) -> float:
    for cell in reversed(row):
        cleaned = re.sub(r"[^\d.\-]", "", cell.replace(",", ""))
        if cleaned and cleaned not in ("-", "."):
            try:
                val = float(cleaned)
                if 0 < val < 10_000_000:
                    return val
            except ValueError:
                pass
    return 0.0


def _classify_report(filename: str, rows: List[List[str]]) -> str:
    fn = filename.lower()
    header_text = " ".join(" ".join(r) for r in rows[:5]).lower()
    if "rate variance" in fn or ("standard" in header_text and "cvgr" in header_text and "variance" in header_text):
        return "rate_variance"
    if "early" in fn or "arrival" in fn or "erc" in fn or "all arrivals" in header_text:
        return "early_checkin"
    if "late" in fn or "departure" in fn or "lco" in fn or "checkout" in header_text:
        return "late_checkout"
    if "cash" in fn or "114b" in fn or "sett. modes" in header_text:
        return "cash_surveillance"
    if "touche" in fn or "pos" in fn or "nc" in fn or "open check" in header_text or "kot #" in header_text:
        return "touche_pos"
    if "gst" in fn or "tax" in fn or "rate posted" in fn or "inhouse rate" in fn:
        return "tax_gst"
    return "general_audit"


def _enforce_state_law_rulesets(conn: Any, hotel_id: str, audit_date: str, point_counter: int) -> Tuple[List[Dict[str, Any]], int]:
    """
    Evaluates a hotel's Statutory Compliance thresholds (state-law rulesets) and
    generates compliance observations that auditors must verify during an audit run.
    Returns (state_law_observations, next_point_counter).
    """
    state_law_observations: List[Dict[str, Any]] = []
    cur = conn.cursor()
    cur.execute(
        """
        SELECT threshold_key, threshold_name, threshold_value, data_type, category, description
        FROM hotel_thresholds
        WHERE hotel_id = ? AND category = 'Statutory Compliance'
        ORDER BY threshold_key ASC
        """,
        (hotel_id,),
    )
    rules = cur.fetchall()

    RISK_BY_VALUE = {
        "STRICT_ENFORCED": "HIGH RISK",
        "SEZ_ZERO_RATED_LUT": "HIGH RISK",
        "PERMIT_REQUIRED": "HIGH RISK",
        "PURE_VEG_ZERO_ALCOHOL": "HIGH RISK",
    }

    for rule in rules:
        key, name, value, dtype, category, description = (
            rule["threshold_key"],
            rule["threshold_name"],
            rule["threshold_value"],
            rule["data_type"],
            rule["category"],
            rule["description"] or "",
        )
        risk = RISK_BY_VALUE.get(value, "HIGH RISK")
        state_law_observations.append({
            "point_no": point_counter,
            "parameter_name": f"State Law: {name}",
            "discrepancy_figure": f"Rule: {value}",
            "discrepancy_summary": f"{description} — auditor to verify enforcement at property ({hotel_id}).",
            "leakage_amount": 0.0,
            "risk_rating": risk,
            "recommendation": "Verify state-law rule is enforced; obtain GM/FC sign-off and retain evidence.",
            "drilldown_sheet_key": f"statelaw_{key}",
            "responsible_hod": "Financial Controller (FC)",
            "resolution_status": "Pending Review",
        })
        point_counter += 1

    return state_law_observations, point_counter


def _parse_ids_rate_variance(rows: List[List[str]]) -> Tuple[List[str], List[List[str]], List[List[str]], float]:
    """
    Parses IDS Fortune Next Rate Variance Report (multi-line guest blocks) into clean flat rows.
    Flags ONLY actual negative/undercharged variance rows, never headers/dividers/valid markups.
    """
    headers = [
        "Room #", "Reg #", "Fol #", "Guest Name", "Company / Plan",
        "Arrival", "Departure", "Standard Rate", "CVGR", "Charged Rate", "Variance", "Audit Status"
    ]
    parsed_rows: List[List[str]] = []
    flagged_rows: List[List[str]] = []
    total_undercharge = 0.0

    i = 0
    n = len(rows)
    while i < n:
        r = rows[i]
        c0 = r[0].strip() if len(r) > 0 else ""
        # Guest primary line: Room # is numeric, Guest Name is present, Standard/Charged columns exist
        if c0.isdigit() and len(r) >= 11 and any(x in (r[4] if len(r) > 4 else "") for x in ("/", "-")):
            room_no = c0
            reg_no = r[1].strip() if len(r) > 1 else ""
            fol_no = r[2].strip() if len(r) > 2 else ""
            guest = r[3].strip() if len(r) > 3 else ""
            arrival = r[4].strip() if len(r) > 4 else ""
            departure = r[5].strip() if len(r) > 5 else ""
            std_rate_s = r[7].strip() if len(r) > 7 else "0.00"
            cvgr_s = r[8].strip() if len(r) > 8 else "0.00"
            charged_s = r[9].strip() if len(r) > 9 else "0.00"
            var_s = r[10].strip() if len(r) > 10 else "0.00"

            company_plan = ""
            if i + 1 < n:
                nxt = rows[i + 1]
                nxt_c0 = nxt[0].strip() if len(nxt) > 0 else ""
                if nxt_c0.isdigit() and len(nxt) >= 6:
                    comp = nxt[3].strip() if len(nxt) > 3 else ""
                    plan = nxt[5].strip() if len(nxt) > 5 else ""
                    company_plan = f"{comp} ({plan})".strip(" ()") if (comp or plan) else ""
                    i += 1

            std_val = _to_float(std_rate_s)
            charged_val = _to_float(charged_s)
            var_val = _to_float(var_s)

            # Negative variance (charged below standard) without complimentary/zero-tariff code is a genuine variance finding
            is_undercharged = (var_val < -0.01) or (std_val > 0 and charged_val < std_val - 0.01)
            status = "Non-Compliant (Undercharged)" if is_undercharged else "Compliant"

            flat_row = [
                room_no, reg_no, fol_no, guest, company_plan or "-",
                arrival, departure, std_rate_s, cvgr_s, charged_s, var_s, status
            ]
            parsed_rows.append(flat_row)
            if is_undercharged:
                flagged_rows.append(flat_row)
                total_undercharge += abs(std_val - charged_val)
        i += 1

    return headers, parsed_rows, flagged_rows, total_undercharge


def _clean_generic_report(rows: List[List[str]]) -> Tuple[List[str], List[List[str]], List[List[str]], float]:
    """
    Cleans ASCII divider lines and multi-row preambles for generic PMS/POS Excel/CSV/PDF reports.
    Only flags genuine data-row exception tokens (never header titles or 'Zero Variance').
    """
    cleaned = [r for r in rows if not _is_divider_row(r)]
    if not cleaned:
        return ["Record"], [], [], 0.0

    # Find first substantial header row (>= 3 non-empty cells)
    hdr_idx = 0
    for idx, r in enumerate(cleaned[:8]):
        if sum(1 for c in r if c.strip() != "") >= 3:
            hdr_idx = idx
            break

    headers = list(cleaned[hdr_idx])
    while headers and headers[-1] == "":
        headers.pop()
    col_count = max(len(headers), 1)
    headers = [h if h else f"Col {idx + 1}" for idx, h in enumerate(headers[:col_count])]

    data_rows: List[List[str]] = []
    for r in cleaned[hdr_idx + 1:]:
        padded = (r + [""] * col_count)[:col_count]
        if any(c.strip() for c in padded):
            data_rows.append(padded)

    flagged_rows: List[List[str]] = []
    for r in data_rows:
        row_txt = " ".join(r).lower()
        if any(safe in row_txt for safe in ("zero variance", "compliant", "verified ok", "no variance", "total")):
            continue
        if any(k in row_txt for k in ("unposted", "leakage", "unbilled", "non-compliant", "open check")):
            flagged_rows.append(r)

    total_var = sum(_extract_amount(r) for r in flagged_rows)
    return headers, data_rows, flagged_rows, total_var


def run_ingestion_audit(
    conn: Any,
    storage_root: str,
    hotel_id: str,
    audit_date: str,
    selected_params: List[int] | None = None,
    force_date_mismatch: bool = False,
) -> Tuple[int, float, int, str]:
    """
    Deterministically parses uploaded reports in storage/{hotel_id}/{YYYY-MM}/{audit_date}/raw_reports/
    and updates audit_detail_workings, audit_observations, and daily_audit_master.
    Enforces:
      - No future audit dates (audit_date <= today)
      - Report-date vs selected audit_date verification (blocks silent mismatch)
    Returns (obs_count, total_variance, sheets_updated, summary_text).
    """
    today_iso = datetime.date.today().isoformat()
    if audit_date > today_iso:
        raise ValueError(f"Future audit date blocked: {audit_date} is after today ({today_iso}).")

    month_part = audit_date[:7]
    raw_dir = os.path.join(storage_root, hotel_id, month_part, audit_date, "raw_reports")
    cur = conn.cursor()

    if not os.path.isdir(raw_dir):
        cur.execute(
            "SELECT COUNT(*) as c, COALESCE(SUM(leakage_amount), 0.0) as v FROM audit_observations WHERE hotel_id=? AND audit_date=?",
            (hotel_id, audit_date),
        )
        row = cur.fetchone()
        obs_c = row["c"] if row else 0
        var_v = row["v"] if row else 0.0
        return obs_c, var_v, 0, f"Verified existing DB state for {hotel_id} ({audit_date}): {obs_c} observations, ₹{var_v:,.2f} opportunity (no raw files in {raw_dir})."

    files = [
        os.path.join(raw_dir, fn)
        for fn in sorted(os.listdir(raw_dir))
        if os.path.isfile(os.path.join(raw_dir, fn)) and os.path.splitext(fn)[1].lower() in (".csv", ".xlsx", ".pdf")
    ]
    if not files:
        cur.execute(
            "SELECT COUNT(*) as c, COALESCE(SUM(leakage_amount), 0.0) as v FROM audit_observations WHERE hotel_id=? AND audit_date=?",
            (hotel_id, audit_date),
        )
        row = cur.fetchone()
        obs_c = row["c"] if row else 0
        var_v = row["v"] if row else 0.0
        return obs_c, var_v, 0, f"No parseable .csv/.xlsx/.pdf files in raw_reports for {hotel_id} ({audit_date})."

    # Pre-flight Report Date Verification Gate
    if not force_date_mismatch:
        verification = verify_folder_report_dates(storage_root, hotel_id, audit_date)
        if verification["mismatches"]:
            first_mm = verification["mismatches"][0]
            raise ValueError(
                f"DATE_MISMATCH: Selected audit date is {audit_date}, but '{first_mm['filename']}' is dated {first_mm['detected_date']} ({first_mm['source']}). Please select the matching audit date."
            )

    sheets_updated = 0
    new_observations: List[Dict[str, Any]] = []
    point_counter = 1

    cur.execute("SELECT pms, pos, special_regulations FROM hotels WHERE id = ?", (hotel_id,))
    h_row = cur.fetchone()
    pms_name = h_row["pms"] if h_row else "Opera PMS"

    # Replace stale parsed working sheets for this hotel+date before inserting fresh parsed sheets
    cur.execute("DELETE FROM audit_detail_workings WHERE hotel_id = ? AND audit_date = ? AND sheet_key LIKE 'parsed_%'", (hotel_id, audit_date))

    for fpath in files:
        fname = os.path.basename(fpath)
        ext = os.path.splitext(fname)[1].lower()
        if ext == ".csv":
            rows = _read_csv_rows(fpath)
        elif ext == ".pdf":
            rows = _read_pdf_rows(fpath)
        else:
            rows = _read_xlsx_rows(fpath)
        if not rows:
            continue

        category_key = _classify_report(fname, rows)
        sheet_key = f"parsed_{category_key}_{re.sub(r'[^a-z0-9]+', '_', fname.lower()).strip('_')}"[:60]

        if category_key == "rate_variance":
            headers, data_rows, flagged_rows, sheet_variance = _parse_ids_rate_variance(rows)
            if not data_rows:
                headers, data_rows, flagged_rows, sheet_variance = _clean_generic_report(rows)
        else:
            headers, data_rows, flagged_rows, sheet_variance = _clean_generic_report(rows)

        cur.execute(
            """
            INSERT INTO audit_detail_workings
            (hotel_id, audit_date, sheet_key, sheet_title, category, headers_json, rows_json, summary_metric)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(hotel_id, audit_date, sheet_key) DO UPDATE SET
              sheet_title=excluded.sheet_title,
              category=excluded.category,
              headers_json=excluded.headers_json,
              rows_json=excluded.rows_json,
              summary_metric=excluded.summary_metric
            """,
            (
                hotel_id,
                audit_date,
                sheet_key,
                f"{fname} ({pms_name})",
                category_key.replace("_", " ").title(),
                json.dumps(headers),
                json.dumps(data_rows[:500]),
                f"{len(flagged_rows)} flagged / {len(data_rows)} rows • ₹{sheet_variance:,.2f}",
            ),
        )
        sheets_updated += 1

        risk = "HIGH RISK" if sheet_variance >= 10000 else ("MEDIUM RISK" if sheet_variance > 0 else "COMPLIANT")
        new_observations.append({
            "point_no": point_counter,
            "parameter_name": f"{category_key.replace('_', ' ').title()} — {fname}",
            "discrepancy_figure": f"₹{sheet_variance:,.2f}" if sheet_variance > 0 else "₹0.00",
            "discrepancy_summary": f"Parsed {len(data_rows)} rows from {fname} ({pms_name}); {len(flagged_rows)} variance/pending rows identified.",
            "leakage_amount": sheet_variance,
            "risk_rating": risk,
            "recommendation": "Verify flagged folio/check entries and obtain GM/FC sign-off." if sheet_variance > 0 else "No action required; controls verified.",
            "drilldown_sheet_key": sheet_key,
            "responsible_hod": "Front Office Manager (FOM)" if "checkin" in category_key or "checkout" in category_key or "rate" in category_key else "Financial Controller (FC)",
            "resolution_status": "Pending Recovery" if sheet_variance > 0 else "Verified OK",
        })
        point_counter += 1

    # State-Law Ruleset Enforcement — append compliance observations per hotel's Statutory Compliance thresholds
    state_law_obs, point_counter = _enforce_state_law_rulesets(conn, hotel_id, audit_date, point_counter)
    new_observations.extend(state_law_obs)

    if new_observations:
        cur.execute("DELETE FROM audit_observations WHERE hotel_id = ? AND audit_date = ?", (hotel_id, audit_date))
        for obs in new_observations:
            cur.execute(
                """
                INSERT INTO audit_observations
                (hotel_id, audit_date, point_no, report_ref, guidelines, audited_scope, finding_text,
                 leakage_amount, leakage_text, risk_rating, recommendation, drilldown_sheet_key,
                 responsible_hod, action_remarks, resolution_status, parameter_name, discrepancy_figure,
                 discrepancy_summary, guidelines_popover, report_ref_popover, trx_codes_popover)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    hotel_id, audit_date, obs["point_no"], obs["parameter_name"],
                    "ICAI Technical Guide & USALI 12th Edition", pms_name, obs["discrepancy_summary"],
                    obs["leakage_amount"], obs["discrepancy_figure"], obs["risk_rating"], obs["recommendation"],
                    obs["drilldown_sheet_key"], obs["responsible_hod"], "", obs["resolution_status"],
                    obs["parameter_name"], obs["discrepancy_figure"], obs["discrepancy_summary"],
                    "Automated parser verification against uploaded PMS/POS census file.",
                    obs["parameter_name"], pms_name,
                ),
            )

        total_var = sum(o["leakage_amount"] for o in new_observations)
        comp_c = sum(1 for o in new_observations if o["risk_rating"] == "COMPLIANT")
        warn_c = sum(1 for o in new_observations if o["risk_rating"] == "MEDIUM RISK")
        crit_c = sum(1 for o in new_observations if o["risk_rating"] == "HIGH RISK")
        cur.execute(
            """
            INSERT INTO daily_audit_master
            (hotel_id, audit_date, total_checks, checks_compliant, checks_warning, checks_critical, total_leakage, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(hotel_id, audit_date) DO UPDATE SET
              total_checks=excluded.total_checks,
              checks_compliant=excluded.checks_compliant,
              checks_warning=excluded.checks_warning,
              checks_critical=excluded.checks_critical,
              total_leakage=excluded.total_leakage,
              status=excluded.status
            """,
            (
                hotel_id, audit_date, len(new_observations), comp_c, warn_c, crit_c, total_var,
                "Completed - Action Items Open" if total_var > 0 else "Completed - Fully Audited",
            ),
        )
        return len(new_observations), total_var, sheets_updated, f"Parsed {sheets_updated} uploaded report(s) for {hotel_id} ({audit_date}); {len(new_observations)} observations, ₹{total_var:,.2f} opportunity."

    return 0, 0.0, sheets_updated, f"No parseable rows found in {hotel_id} ({audit_date})."
