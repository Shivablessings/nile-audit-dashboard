import json
import os
import re
import shutil
import sqlite3
import openpyxl

DB_PATH = r"D:\Development\projects\nile-audit-dashboard\nile_audit.db"
STORAGE_ROOT = r"D:\Development\projects\nile-audit-dashboard\storage"
REF_WB_DIR = os.path.join(STORAGE_ROOT, "reference_workbooks")
SRC_BASE = r"V:\Night Audit"

DATES_MAP = {
    "201126": "2026-11-20",
    "211126": "2026-11-21",
    "221126": "2026-11-22",
    "231126": "2026-11-23",
    "241126": "2026-11-24",
    "251126": "2026-11-25",
    "261126": "2026-11-26",
    "271126": "2026-11-27",
    "281126": "2026-11-28",
    "291126": "2026-11-29",
}


def norm_sheet_key(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", name.strip().lower()).strip("_")


def map_risk(status_text: str, impact_val: float) -> str:
    s = status_text.upper()
    if any(k in s for k in ("FLAGGED", "CRITICAL", "BREACH", "UNPOSTED", "HIGH")):
        return "HIGH RISK"
    if any(k in s for k in ("REVIEW", "MONITORED", "PENDING")):
        return "MEDIUM RISK" if impact_val == 0 else "HIGH RISK"
    if any(k in s for k in ("COMPLIANT", "VERIFIED", "OK")):
        return "COMPLIANT"
    return "LOW RISK"


def parse_impact_amount(text: str, status_text: str) -> float:
    # Only count unbilled/flagged exposure as variance, not total billed revenue!
    st = status_text.upper()
    if any(k in st for k in ("COMPLIANT", "VERIFIED", "OK", "MONITORED")):
        return 0.0
    m = re.search(r"₹\s*([\d,]+(?:\.\d+)?)", text.replace(",", ""))
    if not m:
        m = re.search(r"([\d]+(?:\.\d+)?)", text.replace(",", ""))
    if m:
        try:
            return float(m.group(1))
        except ValueError:
            return 0.0
    return 0.0


def ingest_all():
    os.makedirs(REF_WB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # Stage master Neemaya skills workbook in reference_workbooks
    master_skills_src = os.path.join(SRC_BASE, "THE_NEEMAYA_MASTER_AUDIT_SKILLS_DATA_REFERENCE.xlsx")
    if os.path.isfile(master_skills_src):
        shutil.copy2(master_skills_src, os.path.join(REF_WB_DIR, os.path.basename(master_skills_src)))

    total_obs_inserted = 0
    total_sheets_inserted = 0
    total_files_staged = 0

    for folder, iso_date in DATES_MAP.items():
        src_dir = os.path.join(SRC_BASE, folder)
        if not os.path.isdir(src_dir):
            print(f"[WARN] Missing folder: {src_dir}")
            continue

        # 1. Stage raw files into storage/neemaya-gandhidham/2026-11/{iso_date}/raw_reports/
        dest_raw = os.path.join(STORAGE_ROOT, "neemaya-gandhidham", "2026-11", iso_date, "raw_reports")
        os.makedirs(dest_raw, exist_ok=True)
        cur.execute("DELETE FROM ingestion_files_log WHERE hotel_id='neemaya-gandhidham' AND audit_date=?", (iso_date,))
        for root_walk, _, files_walk in os.walk(src_dir):
            rel_sub = os.path.relpath(root_walk, src_dir)
            for fn in sorted(files_walk):
                fp = os.path.join(root_walk, fn)
                dst_dir_sub = dest_raw if rel_sub == "." else os.path.join(dest_raw, rel_sub)
                os.makedirs(dst_dir_sub, exist_ok=True)
                dst_fp = os.path.join(dst_dir_sub, fn)
                shutil.copy2(fp, dst_fp)
                if fn.startswith("THE_NEEMAYA_") and fn.endswith(".xlsx"):
                    shutil.copy2(fp, os.path.join(REF_WB_DIR, fn))
                log_name = fn if rel_sub == "." else f"{rel_sub}/{fn}"
                cur.execute(
                    """
                    INSERT INTO ingestion_files_log
                    (hotel_id, audit_date, channel, original_filename, stored_path, file_size_bytes, status, uploaded_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    ("neemaya-gandhidham", iso_date, "server-sync", log_name, dst_fp, os.path.getsize(dst_fp), "Ingested & Parsed", "V:\\Night Audit Sync"),
                )
                total_files_staged += 1

        # 2. Parse THE_NEEMAYA_OPERATIONAL_AUDIT_REPORT_{folder}.xlsx
        wb_path = os.path.join(src_dir, f"THE_NEEMAYA_OPERATIONAL_AUDIT_REPORT_{folder}.xlsx")
        if not os.path.isfile(wb_path):
            print(f"[WARN] Missing workbook: {wb_path}")
            continue

        wb = openpyxl.load_workbook(wb_path, read_only=True, data_only=True)

        # Clear existing data for neemaya-gandhidham on iso_date
        cur.execute("DELETE FROM audit_observations WHERE hotel_id='neemaya-gandhidham' AND audit_date=?", (iso_date,))
        cur.execute("DELETE FROM audit_detail_workings WHERE hotel_id='neemaya-gandhidham' AND audit_date=?", (iso_date,))

        # Parse working sheets (all sheets except Internal Audit Report & NEEMAYA AUDIT SKILLS & REF)
        sheet_key_map = {}
        for sh_name in wb.sheetnames:
            if sh_name in ("Internal Audit Report", "NEEMAYA AUDIT SKILLS & REF"):
                continue
            ws = wb[sh_name]
            raw_rows = []
            for r in ws.iter_rows(values_only=True):
                cleaned = ["" if c is None else str(c).strip() for c in r]
                if any(cleaned):
                    raw_rows.append(cleaned)
            if not raw_rows:
                continue

            # Find best header row (first row with >= 3 non-empty cells)
            hdr_idx = 0
            for idx, r in enumerate(raw_rows[:6]):
                if sum(1 for c in r if c != "") >= 3:
                    hdr_idx = idx
                    break
            headers = raw_rows[hdr_idx]
            # Trim trailing empty header columns
            while headers and headers[-1] == "":
                headers.pop()
            col_count = max(len(headers), 1)
            data_rows = []
            for r in raw_rows[hdr_idx + 1 :]:
                padded = (r + [""] * col_count)[:col_count]
                if any(padded):
                    data_rows.append(padded)

            sk = norm_sheet_key(sh_name)
            sheet_key_map[sh_name.upper()] = sk
            cur.execute(
                """
                INSERT INTO audit_detail_workings
                (hotel_id, audit_date, sheet_key, sheet_title, category, headers_json, rows_json, summary_metric)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "neemaya-gandhidham",
                    iso_date,
                    sk,
                    sh_name.title(),
                    "Audit Working Sheet",
                    json.dumps(headers),
                    json.dumps(data_rows[:500]),
                    f"{len(data_rows)} records • {iso_date}",
                ),
            )
            total_sheets_inserted += 1

        # Parse Internal Audit Report MAND-* rows
        obs_count_day = 0
        comp_c = 0
        warn_c = 0
        crit_c = 0
        total_var_day = 0.0

        if "Internal Audit Report" in wb.sheetnames:
            ws_main = wb["Internal Audit Report"]
            point_no = 1
            for r in ws_main.iter_rows(values_only=True):
                if not r or not r[0]:
                    continue
                first_col = str(r[0]).strip()
                if not first_col.startswith("MAND-"):
                    continue
                cols = ["" if c is None else str(c).strip() for c in r]
                # Columns: [Ref#, Focus Area, Mandate, Impact/Scope, Status, Finding, Action, Target Sheet]
                focus_area = cols[1] if len(cols) > 1 else first_col
                mandate = cols[2] if len(cols) > 2 else ""
                impact_txt = cols[3] if len(cols) > 3 else "₹0.00"
                status_txt = cols[4] if len(cols) > 4 else "VERIFIED"
                finding_txt = cols[5] if len(cols) > 5 else ""
                action_txt = cols[6] if len(cols) > 6 else ""
                target_sh = cols[7] if len(cols) > 7 else ""

                var_amt = parse_impact_amount(impact_txt, status_txt)
                risk = map_risk(status_txt, var_amt)
                if risk == "COMPLIANT":
                    comp_c += 1
                elif risk == "HIGH RISK":
                    crit_c += 1
                else:
                    warn_c += 1
                total_var_day += var_amt

                sk_match = sheet_key_map.get(target_sh.upper(), norm_sheet_key(target_sh) if target_sh else "")
                hod = "Front Office Manager (FOM)" if any(w in focus_area.lower() for w in ("check", "room", "balance", "upgrade")) else (
                    "F&B / Laundry / Spa HOD" if any(w in focus_area.lower() for w in ("pos", "laundry", "spa", "kot", "resettlement")) else "Financial Controller (FC)"
                )
                res_status = "Pending Recovery" if var_amt > 0 else ("Under Review" if risk != "COMPLIANT" else "Verified OK")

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
                        "neemaya-gandhidham",
                        iso_date,
                        point_no,
                        f"{first_col}: {focus_area}",
                        mandate,
                        "IDS Fortune Next (NXT6IMN)",
                        finding_txt,
                        var_amt,
                        impact_txt,
                        risk,
                        action_txt,
                        sk_match,
                        hod,
                        "",
                        res_status,
                        f"{first_col}: {focus_area}",
                        impact_txt,
                        finding_txt,
                        mandate,
                        target_sh or focus_area,
                        "IDS Fortune Next",
                    ),
                )
                point_no += 1
                obs_count_day += 1
                total_obs_inserted += 1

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
                "neemaya-gandhidham",
                iso_date,
                obs_count_day,
                comp_c,
                warn_c,
                crit_c,
                total_var_day,
                "Completed - Action Items Open" if total_var_day > 0 or crit_c > 0 else "Completed - Fully Audited",
            ),
        )
        wb.close()
        print(f"[INGESTED] {iso_date} ({folder}): {obs_count_day} observations, {len(sheet_key_map)} sheets, ₹{total_var_day:,.2f} flagged variance")

    conn.commit()
    conn.close()
    print(f"\nDONE: {total_obs_inserted} Neemaya observations, {total_sheets_inserted} working sheets, {total_files_staged} raw files staged.")


if __name__ == "__main__":
    ingest_all()
