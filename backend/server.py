import http.server
import socketserver
import sqlite3
import json
import urllib.parse
import os
import sys
import base64
import zipfile
import io
import re
import hashlib
import secrets
import datetime
import time
import collections

sys.path.insert(0, r"D:\Development\projects\nile-audit-dashboard")
from engine.pms_pos_parser import run_ingestion_audit, extract_report_date_from_bytes, verify_folder_report_dates

PORT = 5196
DB_PATH = r"D:\Development\projects\nile-audit-dashboard\nile_audit.db"
STATIC_DIR = r"D:\Development\projects\nile-audit-dashboard\frontend"
STORAGE_ROOT = r"D:\Development\projects\nile-audit-dashboard\storage"
MAX_UPLOAD_BYTES = 25 * 1024 * 1024
MAX_ZIP_MEMBERS = 100
MAX_ZIP_UNCOMPRESSED = 50 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".xlsx", ".xls", ".csv", ".txt", ".zip"}

# Login rate limiting: max 5 failed attempts per minute per (username, client_ip)
_LOGIN_FAIL_LIMIT = 5
_LOGIN_FAIL_WINDOW = 60.0
_login_fail_attempts: dict = collections.defaultdict(list)


def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA busy_timeout=5000")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def ensure_phase2_tables():
    conn = get_db()
    conn.execute("""
    CREATE TABLE IF NOT EXISTS user_activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        user_role TEXT NOT NULL,
        action_type TEXT NOT NULL,
        target_entity TEXT NOT NULL,
        before_value TEXT,
        after_value TEXT,
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    conn.execute("""
    CREATE TABLE IF NOT EXISTS ingestion_files_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        audit_date TEXT NOT NULL,
        channel TEXT NOT NULL,
        original_filename TEXT NOT NULL,
        stored_path TEXT NOT NULL,
        file_size_bytes INTEGER DEFAULT 0,
        status TEXT NOT NULL,
        uploaded_by TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    conn.execute("""
    CREATE TABLE IF NOT EXISTS email_ingestion_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT UNIQUE NOT NULL,
        imap_host TEXT NOT NULL,
        imap_port INTEGER DEFAULT 993,
        inbox_email TEXT NOT NULL,
        sender_whitelist TEXT NOT NULL,
        auto_parse INTEGER DEFAULT 1,
        enabled INTEGER DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    cnt = conn.execute("SELECT COUNT(*) FROM email_ingestion_config").fetchone()[0]
    if cnt == 0:
        conn.execute("""
        INSERT INTO email_ingestion_config (hotel_id, imap_host, imap_port, inbox_email, sender_whitelist, auto_parse, enabled)
        VALUES ('all', 'imap.nilehospitality.com', 993, 'audit-reports@nilehospitality.com', 'nightaudit@radissonkandla.com, fc@neemayahotel.com', 1, 1)
        """)

    conn.execute("""
    CREATE TABLE IF NOT EXISTS observation_evidence (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        observation_id INTEGER NOT NULL,
        hotel_id TEXT NOT NULL,
        audit_date TEXT NOT NULL,
        filename TEXT NOT NULL,
        stored_path TEXT NOT NULL,
        file_size_bytes INTEGER DEFAULT 0,
        uploaded_by TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    conn.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        role_key TEXT NOT NULL,
        hotel_scope TEXT DEFAULT 'all',
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    conn.execute("""
    CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        username TEXT NOT NULL,
        display_name TEXT NOT NULL,
        role_key TEXT NOT NULL,
        hotel_scope TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    u_cnt = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if u_cnt == 0:
        seed_users = [
            ("dof", "DF Amit (Corporate)", "dof", "all", "Nile@2026"),
            ("md", "MD / CEO (Boardroom)", "md_ceo", "all", "Nile@2026"),
            ("auditor", "Internal Auditor (CA / Bandhu)", "internal_auditor", "all", "Nile@2026"),
            ("admin", "System Admin", "admin", "all", "Nile@2026"),
            ("gm_kandla", "GM Radisson Kandla", "gm", "radisson-kandla", "Nile@2026"),
            ("fc_kandla", "FC Radisson Kandla", "fc", "radisson-kandla", "Nile@2026"),
            ("hod_fo", "Front Office Manager (FOM)", "hod_fo", "radisson-kandla", "Nile@2026"),
        ]
        for uname, dname, rkey, hscope, raw_pw in seed_users:
            salt = secrets.token_hex(16)
            pw_hash = hashlib.pbkdf2_hmac("sha256", raw_pw.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
            conn.execute(
                "INSERT INTO users (username, display_name, role_key, hotel_scope, password_hash, salt) VALUES (?, ?, ?, ?, ?, ?)",
                (uname, dname, rkey, hscope, pw_hash, salt),
            )
    conn.commit()
    conn.close()


def log_user_activity(conn, hotel_id, user_name, user_role, action_type, target_entity, before_value="", after_value="", details=""):
    conn.execute("""
    INSERT INTO user_activity_log
    (hotel_id, user_name, user_role, action_type, target_entity, before_value, after_value, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (hotel_id, user_name, user_role, action_type, target_entity, before_value, after_value, details))

import threading
_EXCEL_WORKBOOK_CACHE: dict = {}
_EXCEL_WORKBOOK_CACHE_LOCK = threading.Lock()


class NileAuditHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        # Strip Tailscale Funnel path prefix so static assets resolve correctly
        if path.startswith("/nileaudits"):
            path = path[len("/nileaudits"):]
            parsed = parsed._replace(path=path)
            self.path = parsed.geturl()

        if path.startswith("/api/"):
            if path == "/api/excel-download":
                self.handle_excel_download(query)
            elif path == "/api/export-pack":
                self.handle_export_pack(query)
            else:
                self.handle_api(path, query)
        else:
            if path == "/" or not os.path.exists(os.path.join(STATIC_DIR, path.lstrip("/"))):
                self.path = "/index.html"
            return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/"):
            try:
                length = int(self.headers.get('content-length', 0))
            except ValueError:
                return self.send_json({"success": False, "error": "Invalid Content-Length"}, 400)
            if length < 0 or length > MAX_UPLOAD_BYTES:
                return self.send_json({"success": False, "error": "Payload exceeds maximum allowed size"}, 413)
            body_bytes = self.rfile.read(length) if length > 0 else b"{}"
            try:
                body = json.loads(body_bytes.decode('utf-8'))
                if not isinstance(body, dict):
                    return self.send_json({"success": False, "error": "JSON body must be an object"}, 400)
            except Exception:
                return self.send_json({"success": False, "error": "Malformed JSON payload"}, 400)
            self.handle_api_post(path, body)
        else:
            self.send_error(404, "Endpoint not found")

    def send_json(self, data, status=200, extra_headers=None):
        resp = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(resp)))
        self.send_header("Access-Control-Allow-Origin", f"http://localhost:{PORT}")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Session-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(resp)

    def _get_session_token(self):
        hdr_tok = self.headers.get("X-Session-Token", "").strip()
        if hdr_tok:
            return hdr_tok
        cookie_hdr = self.headers.get("Cookie", "")
        for part in cookie_hdr.split(";"):
            part = part.strip()
            if part.startswith("nile_session="):
                return part.split("=", 1)[1].strip()
        return ""

    def _get_session_user(self, cur):
        tok = self._get_session_token()
        if not tok:
            return None
        cur.execute("""
        SELECT s.*, r.role_title, r.can_view_all_hotels, r.can_edit_skills,
               r.can_approve_waivers, r.can_execute_audit
        FROM sessions s
        LEFT JOIN user_roles_config r ON s.role_key = r.role_key
        WHERE s.token = ?
        """, (tok,))
        row = cur.fetchone()
        if not row:
            return None
        if row["expires_at"] < datetime.datetime.utcnow().isoformat():
            cur.execute("DELETE FROM sessions WHERE token = ?", (tok,))
            return None
        return dict(row)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", f"http://localhost:{PORT}")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Session-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def handle_api(self, path, query):
        conn = get_db()
        try:
            self._handle_api_inner(conn, path, query)
        except ValueError as ve:
            self.send_json({"error": str(ve)}, 400)
        except Exception as e:
            self.send_json({"error": "Internal server error"}, 500)
        finally:
            conn.close()

    def _handle_api_inner(self, conn, path, query):
        cur = conn.cursor()

        # 0. Session Identity Check
        if path == "/api/me":
            user = self._get_session_user(cur)
            if not user:
                return self.send_json({"authenticated": False})
            return self.send_json({
                "authenticated": True,
                "user": {
                    "username": user["username"],
                    "display_name": user["display_name"],
                    "role_key": user["role_key"],
                    "role_title": user["role_title"] or user["role_key"],
                    "hotel_scope": user["hotel_scope"],
                    "can_view_all_hotels": bool(user["can_view_all_hotels"]),
                    "can_edit_skills": bool(user["can_edit_skills"]),
                    "can_approve_waivers": bool(user["can_approve_waivers"]),
                    "can_execute_audit": bool(user["can_execute_audit"]),
                }
            })

        # 1. Hotels List
        if path == "/api/hotels":
            cur.execute("SELECT * FROM hotels ORDER BY active DESC, name ASC")
            rows = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"hotels": rows})

        # 2. Hotel Available Dates & Period Selectors (excluding any future dates)
        elif path == "/api/dates":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            today_iso = datetime.date.today().isoformat()
            if hotel_id == "all":
                cur.execute("SELECT DISTINCT substr(audit_date, 1, 7) as m FROM daily_audit_master WHERE audit_date <= ? ORDER BY m DESC", (today_iso,))
                months_rows = [r[0] for r in cur.fetchall()]
                cur.execute("SELECT DISTINCT audit_date FROM daily_audit_master WHERE audit_date <= ? ORDER BY audit_date DESC", (today_iso,))
            else:
                cur.execute("SELECT DISTINCT substr(audit_date, 1, 7) as m FROM daily_audit_master WHERE hotel_id = ? AND audit_date <= ? ORDER BY m DESC", (hotel_id, today_iso))
                months_rows = [r[0] for r in cur.fetchall()]
                cur.execute("""
                SELECT DISTINCT audit_date FROM daily_audit_master 
                WHERE hotel_id = ? AND audit_date <= ? ORDER BY audit_date DESC
                """, (hotel_id, today_iso))
            dates = [r[0] for r in cur.fetchall()]
            if not months_rows:
                months_rows = ["2026-11"]
            return self.send_json({
                "dates": dates,
                "months": months_rows,
                "today": today_iso,
                "default_start": min(dates) if dates else "2026-11-01",
                "default_end": max(dates) if dates else "2026-11-21"
            })

        # 2b. Verify Raw Reports Dates vs Selected Audit Date
        elif path == "/api/verify-report-dates":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            audit_date = query.get("audit_date", [""])[0]
            today_iso = datetime.date.today().isoformat()
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", audit_date):
                return self.send_json({"error": "Invalid audit_date"}, 400)
            is_future = audit_date > today_iso
            report_check = verify_folder_report_dates(STORAGE_ROOT, hotel_id, audit_date)
            return self.send_json({
                "hotel_id": hotel_id,
                "audit_date": audit_date,
                "today": today_iso,
                "is_future": is_future,
                **report_check,
            })

        # 3. Master Skills Reference Catalog (All 37 Modules, with canonical fallback)
        elif path == "/api/skills-reference":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            cur.execute("""
            SELECT * FROM audit_skills_reference 
            WHERE hotel_id = ? ORDER BY check_no ASC
            """, (hotel_id,))
            skills = [dict(r) for r in cur.fetchall()]
            if not skills and hotel_id != "radisson-kandla":
                cur.execute("""
                SELECT * FROM audit_skills_reference 
                WHERE hotel_id = 'radisson-kandla' ORDER BY check_no ASC
                """)
                skills = [dict(r) for r in cur.fetchall()]
            return self.send_json({"skills": skills})

        # 4. Daily Audit Summary & Observations (Ultra-Clean for Head Office)
        elif path == "/api/audit-summary":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            mode = query.get("mode", ["single"])[0]
            audit_date = query.get("audit_date", ["2026-11-21"])[0]
            start_date = query.get("start_date", ["2026-11-01"])[0]
            end_date = query.get("end_date", ["2026-11-21"])[0]
            month_val = query.get("month", ["2026-11"])[0]

            # Determine query criteria
            is_all_hotels = (hotel_id == "all")
            hotel_filter_sql = "1=1" if is_all_hotels else "hotel_id = ?"
            hotel_params = () if is_all_hotels else (hotel_id,)

            if mode == "range":
                period_label = f"{start_date} to {end_date}"
                cur.execute(f"""
                SELECT SUM(total_checks) as total_checks, SUM(checks_compliant) as checks_compliant,
                       SUM(checks_warning) as checks_warning, SUM(checks_critical) as checks_critical,
                       SUM(total_leakage) as total_leakage
                FROM daily_audit_master
                WHERE {hotel_filter_sql} AND audit_date BETWEEN ? AND ?
                """, hotel_params + (start_date, end_date))
                m_row = cur.fetchone()
                master = {
                    "total_checks": m_row["total_checks"] or 0,
                    "checks_compliant": m_row["checks_compliant"] or 0,
                    "checks_warning": m_row["checks_warning"] or 0,
                    "checks_critical": m_row["checks_critical"] or 0,
                    "total_leakage": m_row["total_leakage"] or 0.0,
                    "period_label": period_label,
                    "status": "Aggregated Range Audit" if (m_row["total_checks"] or 0) > 0 else "No Audit Data for Range"
                }
                cur.execute(f"""
                SELECT id, hotel_id, audit_date, point_no,
                       COALESCE(parameter_name, report_ref) as parameter_name,
                       COALESCE(discrepancy_figure, leakage_text) as discrepancy_figure,
                       COALESCE(discrepancy_summary, finding_text) as discrepancy_summary,
                       COALESCE(guidelines_popover, guidelines) as guidelines_popover,
                       COALESCE(report_ref_popover, report_ref) as report_ref_popover,
                       COALESCE(trx_codes_popover, 'General Audit') as trx_codes_popover,
                       leakage_amount, leakage_text, risk_rating, recommendation,
                       drilldown_sheet_key, responsible_hod, action_remarks, resolution_status, updated_at
                FROM audit_observations
                WHERE {hotel_filter_sql} AND audit_date BETWEEN ? AND ?
                ORDER BY audit_date DESC, point_no ASC
                """, hotel_params + (start_date, end_date))
            elif mode == "month":
                if not re.match(r"^\d{4}-\d{2}$", month_val):
                    raise ValueError("Invalid month format (expected YYYY-MM)")
                period_label = f"Full Month ({month_val})"
                cur.execute(f"""
                SELECT SUM(total_checks) as total_checks, SUM(checks_compliant) as checks_compliant,
                       SUM(checks_warning) as checks_warning, SUM(checks_critical) as checks_critical,
                       SUM(total_leakage) as total_leakage
                FROM daily_audit_master
                WHERE {hotel_filter_sql} AND substr(audit_date, 1, 7) = ?
                """, hotel_params + (month_val,))
                m_row = cur.fetchone()
                master = {
                    "total_checks": m_row["total_checks"] or 0,
                    "checks_compliant": m_row["checks_compliant"] or 0,
                    "checks_warning": m_row["checks_warning"] or 0,
                    "checks_critical": m_row["checks_critical"] or 0,
                    "total_leakage": m_row["total_leakage"] or 0.0,
                    "period_label": period_label,
                    "status": "Monthly Audit Closed" if (m_row["total_checks"] or 0) > 0 else "No Audit Data for Month"
                }
                cur.execute(f"""
                SELECT id, hotel_id, audit_date, point_no,
                       COALESCE(parameter_name, report_ref) as parameter_name,
                       COALESCE(discrepancy_figure, leakage_text) as discrepancy_figure,
                       COALESCE(discrepancy_summary, finding_text) as discrepancy_summary,
                       COALESCE(guidelines_popover, guidelines) as guidelines_popover,
                       COALESCE(report_ref_popover, report_ref) as report_ref_popover,
                       COALESCE(trx_codes_popover, 'General Audit') as trx_codes_popover,
                       leakage_amount, leakage_text, risk_rating, recommendation,
                       drilldown_sheet_key, responsible_hod, action_remarks, resolution_status, updated_at
                FROM audit_observations
                WHERE {hotel_filter_sql} AND substr(audit_date, 1, 7) = ?
                ORDER BY audit_date DESC, point_no ASC
                """, hotel_params + (month_val,))
            else:
                period_label = audit_date
                if is_all_hotels:
                    cur.execute("""
                    SELECT SUM(total_checks) as total_checks, SUM(checks_compliant) as checks_compliant,
                           SUM(checks_warning) as checks_warning, SUM(checks_critical) as checks_critical,
                           SUM(total_leakage) as total_leakage
                    FROM daily_audit_master
                    WHERE audit_date = ?
                    """, (audit_date,))
                    m_row = cur.fetchone()
                    master = {
                        "total_checks": m_row["total_checks"] or 0,
                        "checks_compliant": m_row["checks_compliant"] or 0,
                        "checks_warning": m_row["checks_warning"] or 0,
                        "checks_critical": m_row["checks_critical"] or 0,
                        "total_leakage": m_row["total_leakage"] or 0.0,
                        "period_label": period_label,
                        "status": "Consolidated Group Audit" if (m_row["total_checks"] or 0) > 0 else "No Audit Data for Date"
                    }
                else:
                    cur.execute("""
                    SELECT * FROM daily_audit_master 
                    WHERE hotel_id = ? AND audit_date = ?
                    """, (hotel_id, audit_date))
                    master_row = cur.fetchone()
                    master = dict(master_row) if master_row else {
                        "total_checks": 0,
                        "checks_compliant": 0,
                        "checks_warning": 0,
                        "checks_critical": 0,
                        "total_leakage": 0.0,
                        "period_label": period_label,
                        "status": "No Audit Data for Date"
                    }
                cur.execute(f"""
                SELECT id, hotel_id, audit_date, point_no,
                       COALESCE(parameter_name, report_ref) as parameter_name,
                       COALESCE(discrepancy_figure, leakage_text) as discrepancy_figure,
                       COALESCE(discrepancy_summary, finding_text) as discrepancy_summary,
                       COALESCE(guidelines_popover, guidelines) as guidelines_popover,
                       COALESCE(report_ref_popover, report_ref) as report_ref_popover,
                       COALESCE(trx_codes_popover, 'General Audit') as trx_codes_popover,
                       leakage_amount, leakage_text, risk_rating, recommendation,
                       drilldown_sheet_key, responsible_hod, action_remarks, resolution_status, updated_at
                FROM audit_observations 
                WHERE {hotel_filter_sql} AND audit_date = ?
                ORDER BY point_no ASC
                """, hotel_params + (audit_date,))

            observations = [dict(r) for r in cur.fetchall()]

            conn.close()
            return self.send_json({
                "master": master,
                "observations": observations
            })

        # 5. Detail Working Sheet Drill-Down
        elif path == "/api/working-sheet":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            audit_date = query.get("audit_date", ["2026-11-21"])[0]
            sheet_key = query.get("sheet_key", ["meal_plan_early_checkin"])[0]

            cur.execute("""
            SELECT * FROM audit_detail_workings 
            WHERE hotel_id = ? AND audit_date = ? AND sheet_key = ?
            """, (hotel_id, audit_date, sheet_key))
            row = cur.fetchone()

            if row:
                res = dict(row)
                res["headers"] = json.loads(res["headers_json"])
                res["rows"] = json.loads(res["rows_json"])
                del res["headers_json"]
                del res["rows_json"]
            else:
                res = {
                    "sheet_key": sheet_key,
                    "sheet_title": sheet_key.replace("_", " ").title(),
                    "category": "PMS Census",
                    "headers": ["Param", "Observed", "Variance"],
                    "rows": [["No records found for this working sheet", "-", "-"]],
                    "summary_metric": "0 records"
                }

            conn.close()
            return self.send_json({"sheet": res})

        # 6. Available Working Sheets List
        elif path == "/api/available-sheets":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            audit_date = query.get("audit_date", ["2026-11-21"])[0]
            cur.execute("""
            SELECT sheet_key, sheet_title, category, summary_metric, 
                   json_array_length(rows_json) as record_count 
            FROM audit_detail_workings 
            WHERE hotel_id = ? AND audit_date = ?
            ORDER BY id ASC
            """, (hotel_id, audit_date))
            sheets = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"sheets": sheets})

        # 7. Action History Log for a specific observation
        elif path == "/api/action-history":
            obs_id = query.get("obs_id", [None])[0]
            if obs_id:
                cur.execute("""
                SELECT * FROM audit_action_log 
                WHERE observation_id = ? 
                ORDER BY created_at DESC
                """, (obs_id,))
            else:
                cur.execute("SELECT * FROM audit_action_log ORDER BY created_at DESC LIMIT 20")
            history = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"history": history})

        # 8. User Roles & System Settings (Governance Tab)
        elif path == "/api/settings":
            cur.execute("SELECT * FROM user_roles_config ORDER BY id ASC")
            roles = [dict(r) for r in cur.fetchall()]
            cur.execute("SELECT * FROM system_settings ORDER BY setting_category ASC, id ASC")
            settings = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"roles": roles, "settings": settings})

        # 9. Audit Execution Runs History
        elif path == "/api/audit-runs":
            cur.execute("SELECT * FROM audit_runs ORDER BY created_at DESC")
            runs = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"runs": runs})

        # 10. Chronological User Activity Log (Immutable Timeline)
        elif path == "/api/activity-log":
            hotel_id = query.get("hotel_id", ["all"])[0]
            limit = int(query.get("limit", ["100"])[0])
            if hotel_id and hotel_id != "all":
                cur.execute("""
                SELECT * FROM user_activity_log
                WHERE hotel_id = ? OR hotel_id = 'all'
                ORDER BY created_at DESC, id DESC LIMIT ?
                """, (hotel_id, limit))
            else:
                cur.execute("SELECT * FROM user_activity_log ORDER BY created_at DESC, id DESC LIMIT ?", (limit,))
            logs = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"logs": logs})

        # 11. Ingestion Files & Server Storage Log
        elif path == "/api/ingestion-files":
            hotel_id = query.get("hotel_id", ["all"])[0]
            if hotel_id and hotel_id != "all":
                cur.execute("SELECT * FROM ingestion_files_log WHERE hotel_id = ? ORDER BY created_at DESC, id DESC LIMIT 100", (hotel_id,))
            else:
                cur.execute("SELECT * FROM ingestion_files_log ORDER BY created_at DESC, id DESC LIMIT 100")
            files = [dict(r) for r in cur.fetchall()]
            conn.close()
            return self.send_json({"files": files})

        # 12. Email-to-App Ingestion Configuration
        elif path == "/api/email-ingestion-config":
            cur.execute("SELECT * FROM email_ingestion_config ORDER BY id ASC LIMIT 1")
            row = cur.fetchone()
            conn.close()
            return self.send_json({"config": dict(row) if row else None})

        # 13. Consolidated Group Multi-Property Comparison
        elif path == "/api/group-comparison":
            cur.execute("""
            SELECT h.id as hotel_id, h.name, h.brand, h.city, h.state, h.pms, h.pos,
                   h.rooms_count, h.special_regulations,
                   COUNT(o.id) as obs_count,
                   COALESCE(SUM(CASE WHEN o.risk_rating IN ('COMPLIANT', 'LOW RISK') THEN 1 ELSE 0 END), 0) as compliant_count,
                   COALESCE(SUM(CASE WHEN o.risk_rating IN ('CRITICAL RISK','HIGH RISK') THEN 1 ELSE 0 END), 0) as critical_high_count,
                   COALESCE(SUM(CASE WHEN o.risk_rating='PENDING' THEN 1 ELSE 0 END), 0) as pending_count,
                   COALESCE(SUM(CASE WHEN o.risk_rating='REVIEW' THEN 1 ELSE 0 END), 0) as review_count,
                   COALESCE(SUM(CASE WHEN o.risk_rating='WAIVED' THEN 1 ELSE 0 END), 0) as waived_count,
                   COALESCE(SUM(o.leakage_amount), 0.0) as total_variance,
                   MAX(o.audit_date) as last_audit_date
            FROM hotels h
            LEFT JOIN audit_observations o ON h.id = o.hotel_id
            WHERE h.active = 1
            GROUP BY h.id
            ORDER BY total_variance DESC, h.name ASC
            """)
            rows = [dict(r) for r in cur.fetchall()]
            return self.send_json({"properties": rows})

        # 14. Actual Excel Workbooks List (mtime+size cached for <10ms response)
        elif path == "/api/excel-workbooks":
            import openpyxl
            real_root = os.path.realpath(STORAGE_ROOT)
            workbooks = []
            if os.path.exists(real_root):
                for root_dir, _dirs, files in os.walk(real_root):
                    for fn in sorted(files):
                        if fn.lower().endswith(".xlsx") and not fn.startswith("~$"):
                            full_p = os.path.realpath(os.path.join(root_dir, fn))
                            rel_p = os.path.relpath(full_p, real_root).replace("\\", "/")
                            st = os.stat(full_p)
                            cached = _EXCEL_WORKBOOK_CACHE.get(rel_p)
                            if cached and cached[0] == st.st_mtime_ns and cached[1] == st.st_size:
                                sheets = cached[2]
                            else:
                                try:
                                    wb = openpyxl.load_workbook(full_p, read_only=True, data_only=True)
                                    sheets = list(wb.sheetnames)
                                    wb.close()
                                except Exception:
                                    sheets = []
                                with _EXCEL_WORKBOOK_CACHE_LOCK:
                                    _EXCEL_WORKBOOK_CACHE[rel_p] = (st.st_mtime_ns, st.st_size, sheets)
                            parts = rel_p.split("/")
                            wb_hotel = parts[0] if len(parts) >= 2 and parts[0] not in ("reference_workbooks", "audited_workbooks", "raw_reports", "backups") else ""
                            wb_date = ""
                            for seg in parts:
                                if re.fullmatch(r"\d{4}-\d{2}-\d{2}", seg):
                                    wb_date = seg
                                    break
                            workbooks.append({
                                "rel_path": rel_p,
                                "filename": fn,
                                "sheets": sheets,
                                "size_bytes": st.st_size,
                                "hotel_id": wb_hotel,
                                "audit_date": wb_date,
                            })
            return self.send_json({"workbooks": workbooks})

        # 15. Read Actual Excel Sheet Data (with merged cells, column widths & authentic Excel styles)
        elif path == "/api/excel-sheet":
            import openpyxl
            rel_file = query.get("file", [""])[0]
            sheet_name = query.get("sheet", [""])[0]
            real_root = os.path.realpath(STORAGE_ROOT)
            target_path = os.path.realpath(os.path.join(real_root, rel_file))
            if not rel_file or not target_path.startswith(real_root + os.sep) or not os.path.isfile(target_path):
                return self.send_json({"error": "Workbook not found"}, 404)
            if not target_path.lower().endswith(".xlsx"):
                return self.send_json({"error": "Only .xlsx workbooks can be previewed in Excel Viewer"}, 400)
            try:
                wb = openpyxl.load_workbook(target_path, read_only=False, data_only=True)
            except Exception as ex:
                return self.send_json({"error": f"Unable to open workbook: {ex}"}, 400)
            sheets = list(wb.sheetnames)
            active_sheet = sheet_name if sheet_name in sheets else (sheets[0] if sheets else "")
            rows_out = []
            merges_out = []
            col_widths = []
            truncated = False
            if active_sheet:
                ws = wb[active_sheet]
                max_c = min(ws.max_column or 1, 50)
                for c_idx in range(1, max_c + 1):
                    col_letter = openpyxl.utils.get_column_letter(c_idx)
                    dim = ws.column_dimensions.get(col_letter)
                    w = dim.width if dim and dim.width else 16
                    col_widths.append(max(80, min(int(w * 7.5), 420)))
                for mr in ws.merged_cells.ranges:
                    merges_out.append({
                        "min_row": mr.min_row,
                        "min_col": mr.min_col,
                        "max_row": mr.max_row,
                        "max_col": mr.max_col,
                    })
                for r_idx, row in enumerate(ws.iter_rows(values_only=False), start=1):
                    slice_cells = row[:max_c]
                    cleaned = ["" if c.value is None else str(c.value) for c in slice_cells]
                    if any(x != "" for x in cleaned) or r_idx <= 5:
                        non_empty = [x.strip() for x in cleaned if x.strip()]
                        is_div = bool(non_empty) and bool(re.fullmatch(r"[-_=*~\s.]+", "".join(non_empty)))
                        cell_styles = []
                        for c in slice_cells:
                            st_obj = {}
                            if c.font and c.font.bold:
                                st_obj["b"] = True
                            if c.alignment and c.alignment.horizontal:
                                st_obj["a"] = c.alignment.horizontal
                            if c.fill and c.fill.fill_type == "solid" and c.fill.start_color and c.fill.start_color.rgb:
                                rgb = str(c.fill.start_color.rgb)
                                if len(rgb) == 8 and not rgb.startswith("00"):
                                    st_obj["bg"] = f"#{rgb[2:]}"
                            cell_styles.append(st_obj if st_obj else None)
                        rows_out.append({
                            "row_no": r_idx,
                            "cells": cleaned,
                            "is_divider": is_div,
                            "styles": cell_styles if any(cell_styles) else None,
                        })
                        if len(rows_out) >= 1500:
                            truncated = True
                            break
            wb.close()
            return self.send_json({
                "filename": os.path.basename(target_path),
                "rel_path": rel_file,
                "sheet": active_sheet,
                "sheets": sheets,
                "rows": rows_out,
                "merges": merges_out,
                "col_widths": col_widths,
                "truncated": truncated
            })

        # 16. Observation Evidence Attachments List
        elif path == "/api/evidence-list":
            obs_id = query.get("obs_id", [None])[0]
            if not obs_id:
                return self.send_json({"files": []})
            cur.execute("SELECT * FROM observation_evidence WHERE observation_id = ? ORDER BY created_at DESC", (obs_id,))
            files = [dict(r) for r in cur.fetchall()]
            return self.send_json({"files": files})

        # 16b. Serve stored evidence file for preview/download
        elif path == "/api/evidence-file":
            file_id = query.get("id", [None])[0]
            if not file_id:
                return self.send_json({"success": False, "error": "Missing evidence file id"}, 400)
            cur.execute("SELECT stored_path, filename, file_size_bytes FROM observation_evidence WHERE id = ?", (file_id,))
            row = cur.fetchone()
            if not row:
                return self.send_json({"success": False, "error": "Evidence file not found"}, 404)
            stored_path = row["stored_path"]
            if not os.path.exists(stored_path):
                return self.send_json({"success": False, "error": "Evidence file missing on disk"}, 404)
            real_root = os.path.realpath(STORAGE_ROOT)
            real_stored = os.path.realpath(stored_path)
            if not real_stored.startswith(real_root + os.sep) and real_stored != real_root:
                return self.send_json({"success": False, "error": "Invalid file path"}, 400)
            ext = os.path.splitext(row["filename"])[1].lower()
            mime = {
                ".pdf": "application/pdf",
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ".csv": "text/csv",
                ".txt": "text/plain",
            }.get(ext, "application/octet-stream")
            try:
                with open(real_stored, "rb") as f:
                    data = f.read()
            except OSError:
                return self.send_json({"success": False, "error": "Could not read evidence file"}, 500)
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Access-Control-Allow-Origin", f"http://localhost:{PORT}")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Session-Token")
            self.end_headers()
            self.wfile.write(data)
            return

        # 17. Stakeholder Users & Hotel HOD Directory
        elif path == "/api/stakeholder-users":
            hotel_filter = query.get("hotel_id", ["all"])[0]
            sql = """
            SELECT su.id, su.username, su.display_name, su.role_key, su.hotel_scope,
                   su.mobile, su.email, su.is_active, su.created_at, su.updated_at,
                   r.role_title, r.access_level, r.can_view_all_hotels,
                   r.can_edit_skills, r.can_approve_waivers, r.can_execute_audit,
                   h.name AS hotel_name, h.state AS hotel_state
            FROM stakeholder_users su
            LEFT JOIN user_roles_config r ON su.role_key = r.role_key
            LEFT JOIN hotels h ON su.hotel_scope = h.id
            """
            params = ()
            if hotel_filter and hotel_filter != "all":
                sql += " WHERE su.hotel_scope = ? OR su.hotel_scope = 'all'"
                params = (hotel_filter,)
            sql += " ORDER BY su.is_active DESC, su.id ASC"
            cur.execute(sql, params)
            users_list = [dict(r) for r in cur.fetchall()]
            return self.send_json({"users": users_list})

        # 18. Hotel-Wise Tolerance & Statutory Thresholds
        elif path == "/api/hotel-thresholds":
            hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
            if hotel_id == "all":
                hotel_id = "radisson-kandla"
            cur.execute("SELECT id, name, state, city FROM hotels WHERE id = ?", (hotel_id,))
            h_row = cur.fetchone()
            cur.execute("""
            SELECT * FROM hotel_thresholds
            WHERE hotel_id = ?
            ORDER BY category ASC, id ASC
            """, (hotel_id,))
            thresholds = [dict(r) for r in cur.fetchall()]
            return self.send_json({
                "hotel": dict(h_row) if h_row else {"id": hotel_id, "name": hotel_id, "state": ""},
                "thresholds": thresholds
            })

        else:
            return self.send_json({"error": "Not Found"}, 404)

    def handle_excel_download(self, query):
        rel_file = query.get("file", [""])[0]
        real_root = os.path.realpath(STORAGE_ROOT)
        target_path = os.path.realpath(os.path.join(real_root, rel_file))
        if not rel_file or not target_path.startswith(real_root + os.sep) or not os.path.isfile(target_path):
            return self.send_json({"error": "Workbook not found"}, 404)
        ext = os.path.splitext(target_path)[1].lower()
        if ext != ".xlsx":
            return self.send_json({"error": "Only .xlsx files can be downloaded via this endpoint"}, 400)
        with open(target_path, "rb") as f:
            data = f.read()
        fname = re.sub(r'["\r\n;\\]', "_", os.path.basename(target_path))
        self.send_response(200)
        self.send_header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Disposition", f'attachment; filename="{fname}"')
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def handle_export_pack(self, query):
        import openpyxl
        from openpyxl.styles import Font, PatternFill
        hotel_id = query.get("hotel_id", ["radisson-kandla"])[0]
        audit_date = query.get("audit_date", ["2026-11-21"])[0]
        conn = get_db()
        try:
            cur = conn.cursor()
            wb = openpyxl.Workbook()
            ws_obs = wb.active
            ws_obs.title = "Audit_Observations"
            headers = ["Point #", "Hotel", "Date", "Parameter", "Risk Rating", "Variance (INR)", "Finding", "Responsible HOD", "Resolution Status", "Management Remarks", "Recommendation"]
            ws_obs.append(headers)
            hdr_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
            hdr_font = Font(color="F59E0B", bold=True)
            for cell in ws_obs[1]:
                cell.fill = hdr_fill
                cell.font = hdr_font

            if hotel_id == "all":
                cur.execute("SELECT * FROM audit_observations WHERE audit_date = ? ORDER BY hotel_id, point_no", (audit_date,))
            else:
                cur.execute("SELECT * FROM audit_observations WHERE hotel_id = ? AND audit_date = ? ORDER BY point_no", (hotel_id, audit_date))
            for r in cur.fetchall():
                ws_obs.append([
                    r["point_no"], r["hotel_id"], r["audit_date"],
                    r["parameter_name"] or r["report_ref"], r["risk_rating"],
                    r["leakage_amount"] or 0.0, r["discrepancy_summary"] or r["finding_text"],
                    r["responsible_hod"] or "", r["resolution_status"] or "",
                    r["action_remarks"] or "", r["recommendation"] or ""
                ])

            sheet_hotel = "radisson-kandla" if hotel_id == "all" else hotel_id
            cur.execute("SELECT sheet_key, sheet_title, headers_json, rows_json FROM audit_detail_workings WHERE hotel_id = ? AND audit_date = ?", (sheet_hotel, audit_date))
            for w_row in cur.fetchall():
                title = re.sub(r'[\\/*?:\[\]]', "_", w_row["sheet_title"])[:31]
                ws_sub = wb.create_sheet(title=title)
                ws_sub.append(json.loads(w_row["headers_json"]))
                for cell in ws_sub[1]:
                    cell.fill = hdr_fill
                    cell.font = hdr_font
                for dr in json.loads(w_row["rows_json"]):
                    ws_sub.append(dr)

            buf = io.BytesIO()
            wb.save(buf)
            data = buf.getvalue()
            fname = re.sub(r'[^a-zA-Z0-9_.-]', "_", f"Nile_Audit_Pack_{hotel_id}_{audit_date}.xlsx")
            self.send_response(200)
            self.send_header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Disposition", f'attachment; filename="{fname}"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        finally:
            conn.close()

    def handle_api_post(self, path, body):
        conn = get_db()
        try:
            self._handle_api_post_inner(conn, path, body)
        except ValueError as ve:
            conn.rollback()
            self.send_json({"success": False, "error": str(ve)}, 400)
        except Exception as e:
            conn.rollback()
            self.send_json({"success": False, "error": "Internal server error"}, 500)
        finally:
            conn.close()

    def _check_role_permission(self, cur, role_key, capability_col):
        if not role_key:
            return True
        cur.execute("SELECT * FROM user_roles_config WHERE role_key = ?", (role_key,))
        row = cur.fetchone()
        if not row:
            return False
        return bool(row[capability_col])

    def _handle_api_post_inner(self, conn, path, body):
        cur = conn.cursor()

        # Auth: Login
        if path == "/api/login":
            uname = str(body.get("username", "")).strip()
            raw_pw = str(body.get("password", ""))
            # Rate limiting: max 5 failed login attempts per minute per username+IP
            now = time.time()
            key = f"{uname}:{self.client_address[0]}"
            recent = [t for t in _login_fail_attempts[key] if now - t < _LOGIN_FAIL_WINDOW]
            if len(recent) >= _LOGIN_FAIL_LIMIT:
                return self.send_json({"success": False, "error": "Too many login attempts. Try again later."}, 429)
            cur.execute("SELECT * FROM users WHERE username = ? AND active = 1", (uname,))
            u_row = cur.fetchone()
            if not u_row:
                _login_fail_attempts[key].append(now)
                return self.send_json({"success": False, "error": "Invalid username or password"}, 401)
            calc_hash = hashlib.pbkdf2_hmac("sha256", raw_pw.encode("utf-8"), u_row["salt"].encode("utf-8"), 100_000).hex()
            if not secrets.compare_digest(calc_hash, u_row["password_hash"]):
                _login_fail_attempts[key].append(now)
                return self.send_json({"success": False, "error": "Invalid username or password"}, 401)
            _login_fail_attempts.pop(key, None)

            token = secrets.token_urlsafe(32)
            expires = (datetime.datetime.utcnow() + datetime.timedelta(hours=24)).isoformat()
            cur.execute("""
            INSERT INTO sessions (token, user_id, username, display_name, role_key, hotel_scope, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (token, u_row["id"], u_row["username"], u_row["display_name"], u_row["role_key"], u_row["hotel_scope"], expires))

            cur.execute("SELECT * FROM user_roles_config WHERE role_key = ?", (u_row["role_key"],))
            r_row = cur.fetchone()
            role_title = r_row["role_title"] if r_row else u_row["role_key"]
            log_user_activity(conn, u_row["hotel_scope"], u_row["display_name"], role_title, "User Login", u_row["username"], "", "Authenticated", "Session created")
            conn.commit()
            return self.send_json(
                {
                    "success": True,
                    "token": token,
                    "user": {
                        "username": u_row["username"],
                        "display_name": u_row["display_name"],
                        "role_key": u_row["role_key"],
                        "role_title": role_title,
                        "hotel_scope": u_row["hotel_scope"],
                        "can_view_all_hotels": bool(r_row["can_view_all_hotels"]) if r_row else False,
                        "can_edit_skills": bool(r_row["can_edit_skills"]) if r_row else False,
                        "can_approve_waivers": bool(r_row["can_approve_waivers"]) if r_row else False,
                        "can_execute_audit": bool(r_row["can_execute_audit"]) if r_row else False,
                    }
                },
                extra_headers=[("Set-Cookie", f"nile_session={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400")]
            )

        # Auth: Logout
        if path == "/api/logout":
            tok = self._get_session_token()
            if tok:
                cur.execute("DELETE FROM sessions WHERE token = ?", (tok,))
                conn.commit()
            return self.send_json(
                {"success": True},
                extra_headers=[("Set-Cookie", "nile_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0")]
            )

        # Require authenticated session for all mutating endpoints
        session_user = self._get_session_user(cur)
        if not session_user:
            return self.send_json({"success": False, "error": "Authentication required"}, 401)
        auth_name = session_user["display_name"]
        auth_role_title = session_user["role_title"] or session_user["role_key"]
        auth_role_key = session_user["role_key"]

        # RBAC guard: update-observation requires can_execute_audit or elevated role
        if path == "/api/update-observation":
            if not session_user.get("can_execute_audit") and auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: insufficient permissions to execute audit actions"}, 403)
            point_id = body.get("id")
            if not point_id:
                return self.send_json({"success": False, "error": "Missing observation id"}, 400)
            # 1. Capture before-state and verify observation exists
            cur.execute("SELECT hotel_id, audit_date, point_no, responsible_hod, action_remarks, resolution_status FROM audit_observations WHERE id = ?", (point_id,))
            obs_row = cur.fetchone()
            if not obs_row:
                return self.send_json({"success": False, "error": f"Observation {point_id} not found"}, 404)
            hotel_id = obs_row["hotel_id"]
            audit_date = obs_row["audit_date"]
            before_status = obs_row["resolution_status"]
            point_no = obs_row["point_no"]

            # Preserve existing fields if omitted in partial payloads
            responsible_hod = body.get("responsible_hod") if "responsible_hod" in body and body.get("responsible_hod") is not None else (obs_row["responsible_hod"] or "")
            action_remarks = body.get("action_remarks") if "action_remarks" in body and body.get("action_remarks") is not None else (obs_row["action_remarks"] or "")
            resolution_status = body.get("resolution_status") if "resolution_status" in body and body.get("resolution_status") is not None else (obs_row["resolution_status"] or "Pending Review")
            if "waiver" in str(resolution_status).lower() and not session_user.get("can_approve_waivers"):
                return self.send_json({"success": False, "error": "Forbidden: role lacks waiver approval rights"}, 403)
            user_role = auth_role_title
            user_name = auth_name

            cur.execute("""
            UPDATE audit_observations 
            SET responsible_hod = ?, action_remarks = ?, resolution_status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """, (responsible_hod, action_remarks, resolution_status, point_id))

            # 2. Log directive entry
            cur.execute("""
            INSERT INTO audit_action_log
            (observation_id, hotel_id, audit_date, user_role, user_name, action_type, remarks, resolution_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                point_id,
                hotel_id,
                audit_date,
                user_role,
                user_name,
                "Executive Directive",
                action_remarks or "Updated HOD and Resolution Status",
                resolution_status
            ))

            # 3. Log into chronological user_activity_log
            log_user_activity(
                conn, hotel_id, user_name, user_role,
                "Observation Sign-Off", f"Point #{point_no}",
                before_status, resolution_status,
                action_remarks or "Updated HOD and Resolution Status"
            )

            conn.commit()
            conn.close()
            return self.send_json({"success": True, "message": f"Directive successfully recorded by {user_name}"})

        # Update Skill (Admin / Can-Edit-Skills Rights Only)
        elif path == "/api/update-skill":
            if not session_user.get("can_edit_skills") and auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: role lacks can_edit_skills"}, 403)
            skill_id = body.get("id")
            if not skill_id:
                return self.send_json({"success": False, "error": "Missing skill id"}, 400)
            cur.execute("SELECT * FROM audit_skills_reference WHERE id = ?", (skill_id,))
            existing = cur.fetchone()
            if not existing:
                return self.send_json({"success": False, "error": f"Skill {skill_id} not found"}, 404)
            module_name = body.get("module_name", existing["module_name"])
            category = body.get("category", existing["category"])
            department = body.get("department", existing["department"])
            primary_ref = body.get("primary_report_ref", existing["primary_report_ref"])
            pms_codes = body.get("pms_pos_codes", existing["pms_pos_codes"])
            protocol = body.get("audit_protocol", existing["audit_protocol"])
            formula = body.get("calculation_formula", existing["calculation_formula"])
            statutory = body.get("statutory_mandate", existing["statutory_mandate"])
            pbc_handling = body.get("pbc_handling", existing["pbc_handling"])
            status_val = body.get("default_status", existing["default_status"])

            cur.execute("""
            UPDATE audit_skills_reference
            SET module_name = ?, category = ?, department = ?, primary_report_ref = ?,
                pms_pos_codes = ?, audit_protocol = ?, calculation_formula = ?,
                statutory_mandate = ?, pbc_handling = ?, default_status = ?
            WHERE id = ?
            """, (module_name, category, department, primary_ref, pms_codes, protocol, formula, statutory, pbc_handling, status_val, skill_id))
            log_user_activity(
                conn, existing["hotel_id"], auth_name, auth_role_title,
                "Skill Updated", f"#{existing['check_no']} {module_name}", "", "Updated",
                f"Modified hotel-specific audit skill for {existing['hotel_id']}"
            )
            conn.commit()
            return self.send_json({"success": True, "message": "Hotel-specific audit skill updated successfully"})

        # Add Hotel-Specific Audit Skill
        elif path == "/api/add-skill":
            if not session_user.get("can_edit_skills") and auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: role lacks can_edit_skills"}, 403)
            hotel_id = str(body.get("hotel_id", "")).strip()
            module_name = str(body.get("module_name", "")).strip()
            if not hotel_id or hotel_id == "all" or not module_name:
                return self.send_json({"success": False, "error": "hotel_id and module_name are required"}, 400)
            cur.execute("SELECT COALESCE(MAX(check_no), 0) + 1 FROM audit_skills_reference WHERE hotel_id = ?", (hotel_id,))
            next_no = int(body.get("check_no") or cur.fetchone()[0])
            category = str(body.get("category", "PART 1")).strip()
            department = str(body.get("department", "Front Office")).strip()
            primary_ref = str(body.get("primary_report_ref", "PMS Daily Report")).strip()
            pms_codes = str(body.get("pms_pos_codes", "Custom Trx")).strip()
            protocol = str(body.get("audit_protocol", "")).strip()
            formula = str(body.get("calculation_formula", "")).strip()
            statutory = str(body.get("statutory_mandate", "Internal Corporate SOP")).strip()
            pbc_handling = str(body.get("pbc_handling", "Declare Scope Limitation if PBC missing")).strip()
            default_status = str(body.get("default_status", "Active")).strip()

            cur.execute("""
            INSERT INTO audit_skills_reference
            (hotel_id, check_no, category, module_name, department, primary_report_ref, pms_pos_codes, audit_protocol, calculation_formula, statutory_mandate, pbc_handling, default_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (hotel_id, next_no, category, module_name, department, primary_ref, pms_codes, protocol, formula, statutory, pbc_handling, default_status))
            new_id = cur.lastrowid
            log_user_activity(
                conn, hotel_id, auth_name, auth_role_title,
                "Skill Added", f"#{next_no} {module_name}", "", "Created",
                f"Added hotel-specific audit skill for {hotel_id}"
            )
            conn.commit()
            return self.send_json({"success": True, "id": new_id, "message": f"Added skill #{next_no} for {hotel_id}"})

        # Delete Hotel-Specific Audit Skill
        elif path == "/api/delete-skill":
            if not session_user.get("can_edit_skills") and auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: role lacks can_edit_skills"}, 403)
            skill_id = body.get("id")
            if not skill_id:
                return self.send_json({"success": False, "error": "Missing skill id"}, 400)
            cur.execute("SELECT hotel_id, check_no, module_name FROM audit_skills_reference WHERE id = ?", (skill_id,))
            existing = cur.fetchone()
            if not existing:
                return self.send_json({"success": False, "error": f"Skill {skill_id} not found"}, 404)
            cur.execute("DELETE FROM audit_skills_reference WHERE id = ?", (skill_id,))
            log_user_activity(
                conn, existing["hotel_id"], auth_name, auth_role_title,
                "Skill Deleted", f"#{existing['check_no']} {existing['module_name']}", "Active", "Deleted",
                f"Removed hotel-specific audit skill from {existing['hotel_id']}"
            )
            conn.commit()
            return self.send_json({"success": True, "message": f"Deleted skill #{existing['check_no']}"})

        # Update System Setting
        elif path == "/api/update-setting":
            if auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: Admin or DOF required"}, 403)
            setting_key = body.get("setting_key")
            setting_value = body.get("setting_value")
            if not setting_key:
                return self.send_json({"success": False, "error": "Missing setting_key"}, 400)

            cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = ?", (setting_key,))
            old_row = cur.fetchone()
            if not old_row:
                return self.send_json({"success": False, "error": f"Setting {setting_key} not found"}, 404)
            old_val = old_row["setting_value"]

            cur.execute("""
            UPDATE system_settings
            SET setting_value = ?, updated_at = CURRENT_TIMESTAMP
            WHERE setting_key = ?
            """, (setting_value, setting_key))
            log_user_activity(
                conn, "all", auth_name, auth_role_title,
                "Setting Updated", str(setting_key), str(old_val), str(setting_value),
                f"Updated threshold {setting_key}"
            )
            conn.commit()
            return self.send_json({"success": True, "message": "Setting threshold updated successfully"})

        # Update User-Defined Role Rights (RBAC Matrix)
        elif path == "/api/update-role-rights":
            if auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: Admin or DOF required"}, 403)
            role_key = body.get("role_key")
            if not role_key:
                return self.send_json({"success": False, "error": "Missing role_key"}, 400)
            can_view_all_hotels = int(bool(body.get("can_view_all_hotels", 0)))
            can_edit_skills = int(bool(body.get("can_edit_skills", 0)))
            can_approve_waivers = int(bool(body.get("can_approve_waivers", 0)))
            can_execute_audit = int(bool(body.get("can_execute_audit", 0)))

            cur.execute("SELECT user_name_default, mobile, email FROM user_roles_config WHERE role_key = ?", (role_key,))
            old_role = cur.fetchone()
            if not old_role:
                return self.send_json({"success": False, "error": f"Role {role_key} not found"}, 404)

            user_name_default = body.get("user_name_default", old_role["user_name_default"])
            mobile = body.get("mobile", old_role["mobile"])
            email = body.get("email", old_role["email"])

            cur.execute("""
            UPDATE user_roles_config
            SET can_view_all_hotels = ?, can_edit_skills = ?, can_approve_waivers = ?, can_execute_audit = ?,
                user_name_default = ?, mobile = ?, email = ?
            WHERE role_key = ?
            """, (can_view_all_hotels, can_edit_skills, can_approve_waivers, can_execute_audit, user_name_default, mobile, email, role_key))
            log_user_activity(
                conn, "all", auth_name, auth_role_title,
                "RBAC Rights Updated", str(role_key), "",
                f"ViewAll={can_view_all_hotels}, EditSkills={can_edit_skills}, Waivers={can_approve_waivers}, RunAudit={can_execute_audit}",
                "Updated user-defined role permissions"
            )
            conn.commit()
            return self.send_json({"success": True, "message": f"Permissions updated for role {role_key}"})

        # Create / Update Stakeholder User (HOD / GM / FC / Admin)
        elif path == "/api/stakeholder-users/save":
            if auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: Admin or DOF required"}, 403)
            user_id = body.get("id")
            username = str(body.get("username", "")).strip().lower()
            display_name = str(body.get("display_name", "")).strip()
            role_key = str(body.get("role_key", "hod")).strip()
            hotel_scope = str(body.get("hotel_scope", "all")).strip()
            mobile = str(body.get("mobile", "")).strip()
            email = str(body.get("email", "")).strip()
            is_active = int(bool(body.get("is_active", 1)))
            raw_pw = str(body.get("password", "")).strip()

            if not username or not display_name:
                return self.send_json({"success": False, "error": "Username and Display Name are required"}, 400)

            if user_id:
                cur.execute("""
                UPDATE stakeholder_users
                SET username = ?, display_name = ?, role_key = ?, hotel_scope = ?,
                    mobile = ?, email = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """, (username, display_name, role_key, hotel_scope, mobile, email, is_active, user_id))
                if raw_pw:
                    salt = secrets.token_hex(16)
                    pwh = hashlib.pbkdf2_hmac("sha256", raw_pw.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
                    cur.execute("""
                    UPDATE users SET display_name = ?, role_key = ?, hotel_scope = ?, active = ?, mobile = ?, email = ?, salt = ?, password_hash = ?
                    WHERE username = ?
                    """, (display_name, role_key, hotel_scope, is_active, mobile, email, salt, pwh, username))
                else:
                    cur.execute("""
                    UPDATE users SET display_name = ?, role_key = ?, hotel_scope = ?, active = ?, mobile = ?, email = ?
                    WHERE username = ?
                    """, (display_name, role_key, hotel_scope, is_active, mobile, email, username))
                action_lbl = "Updated"
            else:
                pw_to_set = raw_pw or "Nile@2026"
                salt = secrets.token_hex(16)
                pwh = hashlib.pbkdf2_hmac("sha256", pw_to_set.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
                cur.execute("""
                INSERT INTO stakeholder_users (username, display_name, password_hash, role_key, hotel_scope, mobile, email, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (username, display_name, pwh, role_key, hotel_scope, mobile, email, is_active))
                cur.execute("""
                INSERT OR REPLACE INTO users (username, display_name, role_key, hotel_scope, password_hash, salt, active, mobile, email)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (username, display_name, role_key, hotel_scope, pwh, salt, is_active, mobile, email))
                action_lbl = "Created"

            log_user_activity(
                conn, hotel_scope, auth_name, auth_role_title,
                f"Stakeholder {action_lbl}", f"{display_name} ({username})", "",
                f"Role={role_key}, Hotel={hotel_scope}, Mobile={mobile}, Email={email}",
                f"{action_lbl} stakeholder user account"
            )
            conn.commit()
            return self.send_json({"success": True, "message": f"Stakeholder {display_name} {action_lbl.lower()} successfully"})

        # Delete Stakeholder User
        elif path == "/api/stakeholder-users/delete":
            if auth_role_key not in ("admin", "dof", "md_ceo"):
                return self.send_json({"success": False, "error": "Forbidden: Admin or DOF required"}, 403)
            user_id = body.get("id")
            if not user_id:
                return self.send_json({"success": False, "error": "Missing user id"}, 400)
            cur.execute("SELECT username, display_name, hotel_scope FROM stakeholder_users WHERE id = ?", (user_id,))
            u_row = cur.fetchone()
            if not u_row:
                return self.send_json({"success": False, "error": "User not found"}, 404)
            if u_row["username"] == session_user.get("username"):
                return self.send_json({"success": False, "error": "Cannot delete your own active session user"}, 400)
            cur.execute("DELETE FROM stakeholder_users WHERE id = ?", (user_id,))
            cur.execute("DELETE FROM users WHERE username = ?", (u_row["username"],))
            log_user_activity(
                conn, u_row["hotel_scope"], auth_name, auth_role_title,
                "Stakeholder Deleted", f"{u_row['display_name']} ({u_row['username']})", "Active", "Deleted",
                "Removed stakeholder user account"
            )
            conn.commit()
            return self.send_json({"success": True, "message": f"Deleted user {u_row['display_name']}"})

        # Save / Add Hotel-Wise Threshold
        elif path == "/api/hotel-thresholds/save":
            if auth_role_key not in ("admin", "dof", "md_ceo") and not session_user.get("can_edit_skills"):
                return self.send_json({"success": False, "error": "Forbidden: Admin, DOF, or Edit-Skills rights required"}, 403)
            hotel_id = str(body.get("hotel_id", "")).strip()
            threshold_key = str(body.get("threshold_key", "")).strip()
            threshold_name = str(body.get("threshold_name", "")).strip()
            threshold_value = str(body.get("threshold_value", "")).strip()
            data_type = str(body.get("data_type", "text")).strip()
            category = str(body.get("category", "Operational Rules")).strip()
            description = str(body.get("description", "")).strip()

            if not hotel_id or hotel_id == "all" or not threshold_key or not threshold_name:
                return self.send_json({"success": False, "error": "hotel_id, threshold_key, and threshold_name are required"}, 400)

            cur.execute("""
            INSERT INTO hotel_thresholds (hotel_id, threshold_key, threshold_name, threshold_value, data_type, category, description, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(hotel_id, threshold_key) DO UPDATE SET
                threshold_name = excluded.threshold_name,
                threshold_value = excluded.threshold_value,
                data_type = excluded.data_type,
                category = excluded.category,
                description = excluded.description,
                updated_by = excluded.updated_by,
                updated_at = CURRENT_TIMESTAMP
            """, (hotel_id, threshold_key, threshold_name, threshold_value, data_type, category, description, auth_name))
            log_user_activity(
                conn, hotel_id, auth_name, auth_role_title,
                "Hotel Threshold Saved", f"{hotel_id}:{threshold_key}", "", threshold_value,
                f"Saved hotel-specific threshold {threshold_name}"
            )
            conn.commit()
            return self.send_json({"success": True, "message": f"Saved threshold '{threshold_name}' for {hotel_id}"})

        # Delete Hotel-Wise Threshold
        elif path == "/api/hotel-thresholds/delete":
            if auth_role_key not in ("admin", "dof", "md_ceo") and not session_user.get("can_edit_skills"):
                return self.send_json({"success": False, "error": "Forbidden: Admin, DOF, or Edit-Skills rights required"}, 403)
            t_id = body.get("id")
            if not t_id:
                return self.send_json({"success": False, "error": "Missing threshold id"}, 400)
            cur.execute("SELECT hotel_id, threshold_key, threshold_name FROM hotel_thresholds WHERE id = ?", (t_id,))
            existing = cur.fetchone()
            if not existing:
                return self.send_json({"success": False, "error": "Threshold not found"}, 404)
            cur.execute("DELETE FROM hotel_thresholds WHERE id = ?", (t_id,))
            log_user_activity(
                conn, existing["hotel_id"], auth_name, auth_role_title,
                "Hotel Threshold Deleted", f"{existing['hotel_id']}:{existing['threshold_key']}", existing["threshold_name"], "Deleted",
                "Removed hotel-specific threshold"
            )
            conn.commit()
            return self.send_json({"success": True, "message": f"Deleted threshold '{existing['threshold_name']}'"})

        # 4-Channel Report Upload & Server Storage Engine
        elif path == "/api/upload-report":
            hotel_id = str(body.get("hotel_id", "")).strip()
            audit_date = str(body.get("audit_date", "")).strip()
            channel = str(body.get("channel", "single")).strip()
            uploaded_by = str(body.get("uploaded_by", "Internal Auditor")).strip()
            files = body.get("files", [])

            if not re.match(r"^[a-z0-9-]+$", hotel_id):
                return self.send_json({"success": False, "error": "Invalid hotel_id format"}, 400)
            cur.execute("SELECT id FROM hotels WHERE id = ?", (hotel_id,))
            if not cur.fetchone():
                return self.send_json({"success": False, "error": f"Unknown hotel_id: {hotel_id}"}, 400)
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", audit_date):
                return self.send_json({"success": False, "error": "Invalid audit_date format (expected YYYY-MM-DD)"}, 400)
            today_iso = datetime.date.today().isoformat()
            if audit_date > today_iso:
                return self.send_json({
                    "success": False,
                    "code": "FUTURE_DATE_BLOCKED",
                    "error": f"Future audit date blocked: {audit_date} cannot be later than today ({today_iso})."
                }, 400)
            if not isinstance(files, list) or len(files) == 0:
                return self.send_json({"success": False, "error": "No files provided"}, 400)

            force_date_mismatch = bool(body.get("force_date_mismatch", False))
            # Pre-flight Report Date vs Audit Date verification before writing files
            if not force_date_mismatch:
                date_mismatches = []
                for f in files:
                    fname_chk = os.path.basename(str(f.get("filename", "report.bin")))
                    ext_chk = os.path.splitext(fname_chk)[1].lower()
                    raw_b64_chk = str(f.get("content_base64", ""))
                    if "," in raw_b64_chk:
                        raw_b64_chk = raw_b64_chk.split(",", 1)[1]
                    try:
                        b_chk = base64.b64decode(raw_b64_chk, validate=True) if raw_b64_chk else b""
                    except Exception:
                        b_chk = b""
                    if not b_chk:
                        continue
                    if ext_chk == ".zip":
                        try:
                            with zipfile.ZipFile(io.BytesIO(b_chk)) as zf:
                                for m in zf.infolist():
                                    if m.is_dir():
                                        continue
                                    in_name = os.path.basename(m.filename)
                                    if os.path.splitext(in_name)[1].lower() in (".xlsx", ".csv", ".pdf", ".txt"):
                                        info = extract_report_date_from_bytes(in_name, zf.read(m.filename))
                                        det = info.get("detected_date")
                                        if det and ((info.get("is_monthly") and det[:7] != audit_date[:7]) or (not info.get("is_monthly") and det != audit_date)):
                                            date_mismatches.append({"filename": in_name, "detected_date": det, "source": info.get("source")})
                        except Exception:
                            pass
                    elif ext_chk in (".xlsx", ".csv", ".pdf", ".txt"):
                        info = extract_report_date_from_bytes(fname_chk, b_chk)
                        det = info.get("detected_date")
                        if det and ((info.get("is_monthly") and det[:7] != audit_date[:7]) or (not info.get("is_monthly") and det != audit_date)):
                            date_mismatches.append({"filename": fname_chk, "detected_date": det, "source": info.get("source")})
                if date_mismatches:
                    mm0 = date_mismatches[0]
                    return self.send_json({
                        "success": False,
                        "code": "DATE_MISMATCH",
                        "detected_date": mm0["detected_date"],
                        "mismatches": date_mismatches,
                        "error": f"Report Date Mismatch! '{mm0['filename']}' is dated {mm0['detected_date']} ({mm0['source']}), which does not match selected Audit Date {audit_date}."
                    }, 400)

            month_part = audit_date[:7]
            real_root = os.path.realpath(STORAGE_ROOT)
            dest_dir = os.path.realpath(os.path.join(real_root, hotel_id, month_part, audit_date, "raw_reports"))
            if not dest_dir.startswith(real_root + os.sep):
                return self.send_json({"success": False, "error": "Invalid storage destination path"}, 400)
            os.makedirs(dest_dir, exist_ok=True)

            saved_records = []
            for f in files:
                fname = os.path.basename(str(f.get("filename", "report.bin")))
                ext = os.path.splitext(fname)[1].lower()
                if ext not in ALLOWED_EXTENSIONS:
                    return self.send_json({"success": False, "error": f"Disallowed file extension: {ext}"}, 400)

                raw_b64 = str(f.get("content_base64", ""))
                if "," in raw_b64:
                    raw_b64 = raw_b64.split(",", 1)[1]
                try:
                    data_bytes = base64.b64decode(raw_b64, validate=True) if raw_b64 else b""
                except Exception:
                    return self.send_json({"success": False, "error": f"Invalid base64 payload for {fname}"}, 400)

                if ext == ".zip" and len(data_bytes) > 0:
                    try:
                        with zipfile.ZipFile(io.BytesIO(data_bytes)) as zf:
                            infos = [m for m in zf.infolist() if not m.is_dir()]
                            if len(infos) > MAX_ZIP_MEMBERS:
                                return self.send_json({"success": False, "error": "ZIP exceeds max member limit"}, 400)
                            cumulative_bytes = 0
                            extracted_items = []
                            for member in infos:
                                inner_name = os.path.basename(member.filename)
                                if not inner_name:
                                    continue
                                inner_ext = os.path.splitext(inner_name)[1].lower()
                                if inner_ext not in ALLOWED_EXTENSIONS - {".zip"}:
                                    continue
                                with zf.open(member.filename) as mf:
                                    chunks = []
                                    while True:
                                        chunk = mf.read(65536)
                                        if not chunk:
                                            break
                                        cumulative_bytes += len(chunk)
                                        if cumulative_bytes > MAX_ZIP_UNCOMPRESSED:
                                            return self.send_json({"success": False, "error": "ZIP uncompressed size exceeds limit"}, 400)
                                        chunks.append(chunk)
                                    inner_bytes = b"".join(chunks)
                                inner_path = os.path.realpath(os.path.join(dest_dir, inner_name))
                                if not inner_path.startswith(dest_dir + os.sep):
                                    continue
                                extracted_items.append((inner_name, inner_path, inner_bytes))
                            zip_path = os.path.join(dest_dir, fname)
                            with open(zip_path, "wb") as zf_out:
                                zf_out.write(data_bytes)
                            for inner_name, inner_path, inner_bytes in extracted_items:
                                with open(inner_path, "wb") as out_f:
                                    out_f.write(inner_bytes)
                                cur.execute("""
                                INSERT INTO ingestion_files_log
                                (hotel_id, audit_date, channel, original_filename, stored_path, file_size_bytes, status, uploaded_by)
                                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                                """, (hotel_id, audit_date, "archive-zip", inner_name, inner_path, len(inner_bytes), "Extracted & Stored", uploaded_by))
                                saved_records.append(inner_name)
                    except zipfile.BadZipFile:
                        return self.send_json({"success": False, "error": f"Invalid ZIP archive: {fname}"}, 400)
                else:
                    out_path = os.path.realpath(os.path.join(dest_dir, fname))
                    if not out_path.startswith(dest_dir + os.sep):
                        return self.send_json({"success": False, "error": "Invalid output file path"}, 400)
                    with open(out_path, "wb") as out_f:
                        out_f.write(data_bytes)
                    cur.execute("""
                    INSERT INTO ingestion_files_log
                    (hotel_id, audit_date, channel, original_filename, stored_path, file_size_bytes, status, uploaded_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (hotel_id, audit_date, channel, fname, out_path, len(data_bytes), "Stored on Server", uploaded_by))
                    saved_records.append(fname)

            log_user_activity(
                conn, hotel_id, uploaded_by, body.get("user_role", "Internal Auditor"),
                "Report Ingestion", f"{hotel_id} ({audit_date})",
                "", f"{len(saved_records)} file(s)",
                f"Channel: {channel} | Files: {', '.join(saved_records[:5])}"
            )
            conn.commit()
            conn.close()
            return self.send_json({"success": True, "stored_files": saved_records, "storage_dir": dest_dir})

        # Save Email-to-App Ingestion Configuration
        elif path == "/api/email-ingestion-config":
            imap_host = body.get("imap_host", "imap.nilehospitality.com")
            imap_port = int(body.get("imap_port", 993))
            inbox_email = body.get("inbox_email", "audit-reports@nilehospitality.com")
            sender_whitelist = body.get("sender_whitelist", "")
            auto_parse = int(bool(body.get("auto_parse", 1)))
            enabled = int(bool(body.get("enabled", 1)))

            cur.execute("SELECT id FROM email_ingestion_config ORDER BY id ASC LIMIT 1")
            row = cur.fetchone()
            if row:
                cur.execute("""
                UPDATE email_ingestion_config
                SET imap_host=?, imap_port=?, inbox_email=?, sender_whitelist=?, auto_parse=?, enabled=?, updated_at=CURRENT_TIMESTAMP
                WHERE id=?
                """, (imap_host, imap_port, inbox_email, sender_whitelist, auto_parse, enabled, row["id"]))
            else:
                cur.execute("""
                INSERT INTO email_ingestion_config (hotel_id, imap_host, imap_port, inbox_email, sender_whitelist, auto_parse, enabled)
                VALUES ('all', ?, ?, ?, ?, ?, ?)
                """, (imap_host, imap_port, inbox_email, sender_whitelist, auto_parse, enabled))

            log_user_activity(
                conn, "all", body.get("user_name", "System Admin"), body.get("user_role", "System Admin"),
                "Email Ingestion Config", inbox_email, "", f"Enabled={enabled}, AutoParse={auto_parse}",
                f"IMAP {imap_host}:{imap_port}"
            )
            conn.commit()
            conn.close()
            return self.send_json({"success": True, "message": "Email-to-App configuration saved"})

        # Poll Email Inbox Now (Channel 4 IMAP Worker)
        elif path == "/api/poll-email-inbox":
            import imaplib, email
            cur.execute("SELECT * FROM email_ingestion_config ORDER BY id ASC LIMIT 1")
            cfg = cur.fetchone()
            if not cfg or not cfg["enabled"]:
                return self.send_json({"success": False, "error": "Email-to-App polling is disabled"}, 400)
            pw = body.get("imap_password") or os.environ.get("NILE_IMAP_PASSWORD", "")
            if not pw:
                log_user_activity(conn, "all", auth_name, auth_role_title, "Email Poll Attempt", cfg["inbox_email"], "", "Awaiting IMAP Password", "Configure NILE_IMAP_PASSWORD env var or enter password to poll live mailbox")
                conn.commit()
                return self.send_json({"success": False, "error": "IMAP password not configured (set NILE_IMAP_PASSWORD env var or provide password to poll live mailbox)"}, 400)
            try:
                mail = imaplib.IMAP4_SSL(cfg["imap_host"], int(cfg["imap_port"]))
                mail.login(cfg["inbox_email"], pw)
                mail.select("INBOX")
                status, data = mail.search(None, "UNSEEN")
                ingested_count = 0
                if status == "OK" and data[0]:
                    whitelist = [w.strip().lower() for w in (cfg["sender_whitelist"] or "").split(",") if w.strip()]
                    for num in data[0].split()[:20]:
                        _, msg_data = mail.fetch(num, "(RFC822)")
                        msg = email.message_from_bytes(msg_data[0][1])
                        sender = (msg.get("From") or "").lower()
                        if whitelist and not any(w in sender for w in whitelist):
                            continue
                        for part in msg.walk():
                            if part.get_content_maintype() == "multipart" or part.get("Content-Disposition") is None:
                                continue
                            fname = os.path.basename(part.get_filename() or "")
                            ext = os.path.splitext(fname)[1].lower()
                            if ext not in ALLOWED_EXTENSIONS:
                                continue
                            payload = part.get_payload(decode=True) or b""
                            today_iso = datetime.date.today().isoformat()
                            dest_dir = os.path.join(STORAGE_ROOT, "radisson-kandla", today_iso[:7], today_iso, "raw_reports")
                            os.makedirs(dest_dir, exist_ok=True)
                            out_p = os.path.join(dest_dir, fname)
                            with open(out_p, "wb") as f_out:
                                f_out.write(payload)
                            cur.execute(
                                "INSERT INTO ingestion_files_log (hotel_id, audit_date, channel, original_filename, stored_path, file_size_bytes, status, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                                ("radisson-kandla", today_iso, "email-imap", fname, out_p, len(payload), "Email Ingested", sender),
                            )
                            ingested_count += 1
                mail.logout()
                log_user_activity(conn, "all", auth_name, auth_role_title, "Email Poll Completed", cfg["inbox_email"], "", f"{ingested_count} attachment(s)", "IMAP poll succeeded")
                conn.commit()
                return self.send_json({"success": True, "message": f"Polled {cfg['inbox_email']}: {ingested_count} attachment(s) ingested"})
            except Exception as ex:
                return self.send_json({"success": False, "error": f"IMAP connection failed: {ex}"}, 400)

        # Upload Observation Supporting Evidence (evidence_docs/)
        elif path == "/api/upload-evidence":
            obs_id = body.get("observation_id")
            fname = os.path.basename(str(body.get("filename", "")))
            raw_b64 = str(body.get("content_base64", ""))
            if not obs_id or not fname:
                return self.send_json({"success": False, "error": "Missing observation_id or filename"}, 400)
            ext = os.path.splitext(fname)[1].lower()
            if ext not in (".pdf", ".png", ".jpg", ".jpeg", ".xlsx", ".csv", ".txt"):
                return self.send_json({"success": False, "error": f"Disallowed evidence file type: {ext}"}, 400)
            cur.execute("SELECT hotel_id, audit_date, point_no FROM audit_observations WHERE id = ?", (obs_id,))
            obs_row = cur.fetchone()
            if not obs_row:
                return self.send_json({"success": False, "error": "Observation not found"}, 404)
            if "," in raw_b64:
                raw_b64 = raw_b64.split(",", 1)[1]
            data_bytes = base64.b64decode(raw_b64, validate=True) if raw_b64 else b""
            real_root = os.path.realpath(STORAGE_ROOT)
            dest_dir = os.path.realpath(os.path.join(real_root, obs_row["hotel_id"], obs_row["audit_date"][:7], obs_row["audit_date"], "evidence_docs"))
            if not dest_dir.startswith(real_root + os.sep):
                return self.send_json({"success": False, "error": "Invalid path"}, 400)
            os.makedirs(dest_dir, exist_ok=True)
            out_p = os.path.realpath(os.path.join(dest_dir, f"pt{obs_row['point_no']}_{fname}"))
            with open(out_p, "wb") as f_out:
                f_out.write(data_bytes)
            cur.execute(
                "INSERT INTO observation_evidence (observation_id, hotel_id, audit_date, filename, stored_path, file_size_bytes, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (obs_id, obs_row["hotel_id"], obs_row["audit_date"], fname, out_p, len(data_bytes), auth_name),
            )
            log_user_activity(conn, obs_row["hotel_id"], auth_name, auth_role_title, "Evidence Uploaded", f"Point #{obs_row['point_no']}", "", fname, f"Stored {len(data_bytes)} bytes")
            conn.commit()
            return self.send_json({"success": True, "filename": fname})

        # Run New Audit Pipeline (Wired to engine.pms_pos_parser)
        elif path == "/api/run-audit":
            if not session_user.get("can_execute_audit"):
                return self.send_json({"success": False, "error": "Forbidden: role lacks can_execute_audit"}, 403)
            hotel_id = body.get("hotel_id", "radisson-kandla")
            date_start = str(body.get("date_start", "2026-11-21")).strip()
            date_end = str(body.get("date_end", date_start)).strip()
            mode = body.get("mode", "single")
            scope_type = body.get("scope_type", "all")
            force_date_mismatch = bool(body.get("force_date_mismatch", False))
            today_iso = datetime.date.today().isoformat()
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_start) or not re.match(r"^\d{4}-\d{2}-\d{2}$", date_end):
                return self.send_json({"success": False, "error": "Invalid audit date format (expected YYYY-MM-DD)"}, 400)
            if date_start > today_iso or date_end > today_iso:
                return self.send_json({
                    "success": False,
                    "code": "FUTURE_DATE_BLOCKED",
                    "error": f"Future audit dates are blocked: {max(date_start, date_end)} is after today ({today_iso})."
                }, 400)
            source_path = body.get("source_path", os.path.join(STORAGE_ROOT, hotel_id, date_start[:7], date_start, "raw_reports"))
            executed_by = auth_name

            selected_params = body.get("selected_parameters", [])
            if scope_type == "all" or not selected_params:
                stored_scope = json.dumps(["ALL_37_PARAMETERS"])
                scope_label = "All 37 Parameters (Comprehensive)"
                params_count = 37
            else:
                stored_scope = json.dumps(selected_params)
                scope_label = f"Selective Scope ({len(selected_params)} parameters)"
                params_count = len(selected_params)

            try:
                obs_found, total_var, sheets_updated, summary_txt = run_ingestion_audit(
                    conn, STORAGE_ROOT, hotel_id, date_start, selected_params, force_date_mismatch=force_date_mismatch
                )
            except ValueError as ve:
                msg = str(ve)
                code = "DATE_MISMATCH" if msg.startswith("DATE_MISMATCH:") else "VALIDATION_ERROR"
                mm_check = verify_folder_report_dates(STORAGE_ROOT, hotel_id, date_start)
                return self.send_json({
                    "success": False,
                    "code": code,
                    "detected_dates": mm_check.get("detected_dates", []),
                    "mismatches": mm_check.get("mismatches", []),
                    "error": msg.replace("DATE_MISMATCH: ", ""),
                }, 400)

            cur.execute("""
            INSERT INTO audit_runs
            (hotel_id, audit_date_start, audit_date_end, run_mode, scope_type, selected_parameters, source_path, status, total_observations_found, total_leakage_found, summary_findings, executed_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                hotel_id,
                date_start,
                date_end,
                mode,
                scope_label,
                stored_scope,
                source_path,
                "Completed",
                obs_found,
                total_var,
                summary_txt,
                executed_by
            ))
            log_user_activity(
                conn, hotel_id, executed_by, auth_role_title,
                "Execute Audit Pipeline", f"{hotel_id} ({date_start})",
                "", scope_label,
                f"{params_count} params | {sheets_updated} sheets parsed | ₹{total_var:,.2f}"
            )
            conn.commit()
            return self.send_json({"success": True, "message": summary_txt, "obs_found": obs_found, "total_variance": total_var})

        else:
            conn.close()
            return self.send_json({"error": "Endpoint not recognized"}, 404)

class ReusableThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True

def run_server():
    ensure_phase2_tables()
    server = ReusableThreadingServer(("0.0.0.0", PORT), NileAuditHandler)
    print(f"[NILE-AUDIT-SERVER-V2] Multi-Threaded Daemon listening on http://localhost:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("[NILE-AUDIT-SERVER] Stopping server...", flush=True)
        server.server_close()

if __name__ == "__main__":
    run_server()
