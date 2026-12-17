import sqlite3
import openpyxl
import json
import os

DB_PATH = r"D:\Development\projects\nile-audit-dashboard\nile_audit.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    
    # 1. Hotels table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS hotels (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        brand TEXT NOT NULL,
        city TEXT NOT NULL,
        state TEXT NOT NULL,
        pms TEXT NOT NULL,
        pos TEXT NOT NULL,
        backoffice TEXT NOT NULL,
        rooms_count INTEGER NOT NULL,
        special_regulations TEXT,
        active INTEGER DEFAULT 1
    )
    """)
    
    # 2. Audit Skills Reference Matrix table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS audit_skills_reference (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        check_no INTEGER NOT NULL,
        category TEXT NOT NULL,
        module_name TEXT NOT NULL,
        department TEXT NOT NULL,
        primary_report_ref TEXT NOT NULL,
        pms_pos_codes TEXT NOT NULL,
        audit_protocol TEXT NOT NULL,
        calculation_formula TEXT NOT NULL,
        statutory_mandate TEXT NOT NULL,
        pbc_handling TEXT NOT NULL,
        default_status TEXT NOT NULL,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id)
    )
    """)
    
    # 3. Daily Audit Master Summary table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS daily_audit_master (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        audit_date TEXT NOT NULL,
        total_checks INTEGER NOT NULL,
        checks_compliant INTEGER NOT NULL,
        checks_warning INTEGER NOT NULL,
        checks_critical INTEGER NOT NULL,
        total_leakage REAL DEFAULT 0.0,
        status TEXT NOT NULL,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id),
        UNIQUE(hotel_id, audit_date)
    )
    """)
    
    # 4. Daily Audit Observations table (Audit Points)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS audit_observations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        audit_date TEXT NOT NULL,
        point_no INTEGER NOT NULL,
        report_ref TEXT NOT NULL,
        guidelines TEXT NOT NULL,
        audited_scope TEXT NOT NULL,
        finding_text TEXT NOT NULL,
        leakage_amount REAL DEFAULT 0.0,
        leakage_text TEXT,
        risk_rating TEXT NOT NULL,
        recommendation TEXT NOT NULL,
        drilldown_sheet_key TEXT,
        responsible_hod TEXT,
        action_remarks TEXT,
        resolution_status TEXT DEFAULT 'Pending Review',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id)
    )
    """)
    
    # 5. Detail Working Sheets table (stores the authentic tables for drill down)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS audit_detail_workings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hotel_id TEXT NOT NULL,
        audit_date TEXT NOT NULL,
        sheet_key TEXT NOT NULL,
        sheet_title TEXT NOT NULL,
        category TEXT NOT NULL,
        headers_json TEXT NOT NULL,
        rows_json TEXT NOT NULL,
        summary_metric TEXT,
        FOREIGN KEY (hotel_id) REFERENCES hotels(id),
        UNIQUE(hotel_id, audit_date, sheet_key)
    )
    """)
    
    conn.commit()
    return conn

def seed_data(conn):
    cur = conn.cursor()
    
    # Seed Nile Hotels Portfolio
    hotels_data = [
        (
            "radisson-kandla",
            "Radisson Blu Resort & Spa Kandla",
            "Radisson Blu",
            "Gandhidham (Kandla)",
            "Gujarat",
            "Oracle Opera PMS v5",
            "Touche POS (ShawMan)",
            "Alif Software ERP",
            117,
            "Gujarat Prohibition Act (Zero Liquor, Zero Tobacco); Specified Premises Rule <= ₹7,500 @ 5% GST; Cash >= ₹50,000 Rule 114B PAN; Section 43B(h) MSME 45-day cycle."
        ),
        (
            "neemaya-gandhidham",
            "The Neemaya Hotel Gandhidham (Hotel Natraj)",
            "Neemaya Hotels",
            "Gandhidham",
            "Gujarat",
            "IDS Fortune Next FOM (NXT6IMN)",
            "IDS Fortune Next POS",
            "Tally ERP / Custom Backoffice",
            56,
            "Gujarat Prohibition Act (Zero Liquor, Zero Tobacco); Strictly 2 Categories (Deluxe DLK & Twin DLT); Uniform 5% GST; Tiered Early Check-in (<06:00 100%, 06:00-09:00 50%)."
        ),
        (
            "radisson-sasan-gir",
            "Radisson Resort & Spa Sasan Gir",
            "Radisson Resort",
            "Sasan Gir",
            "Gujarat",
            "Oracle Opera PMS v5",
            "Touche POS",
            "Alif Software ERP",
            72,
            "Eco-Sensitive Wildlife Zone Compliance; Gujarat Prohibition Act (Zero Liquor); Resort Package Allocation & Sightseeing Transfer Unbundling."
        ),
        (
            "gift-city-club",
            "Gift City Club, a member of Radisson Individuals",
            "Radisson Individuals",
            "GIFT City, Gandhinagar",
            "Gujarat",
            "Oracle Opera PMS v5",
            "Touche POS",
            "Alif Software ERP",
            120,
            "Special Economic Zone (SEZ) Zero-Rated Invoicing & LUT Undertaking; GIFT City Special Liquor Permit Verification; High Corporate Volume City Ledger."
        ),
        (
            "hyatt-place-haridwar",
            "Hyatt Place Haridwar",
            "Hyatt Place",
            "Haridwar",
            "Uttarakhand",
            "Oracle Opera Cloud PMS",
            "Simphony POS",
            "SAP Back-Office",
            110,
            "Holy City Spiritual Zone Mandate: 100% Pure Vegetarian F&B Menu, Absolute Zero Alcohol, River Ganga Sightseeing Transport GST Unbundling."
        )
    ]
    
    for h in hotels_data:
        cur.execute("""
        INSERT OR REPLACE INTO hotels 
        (id, name, brand, city, state, pms, pos, backoffice, rooms_count, special_regulations)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, h)
        
    # Seed Radisson Blu Kandla Skills Reference Matrix from Audit skills.xlsx
    excel_path = r"D:\Development\Hotel Operations & Neemaya Audit\Audit skills.xlsx"
    wb_skills = openpyxl.load_workbook(excel_path, data_only=True)
    ws_rad_skills = wb_skills["RADISSON AUDIT SKILLS & REF"]
    
    cur.execute("DELETE FROM audit_skills_reference WHERE hotel_id = 'radisson-kandla'")
    
    current_cat = "PART 1: DAILY INCOME & PMS/POS AUDIT"
    for r in range(6, ws_rad_skills.max_row + 1):
        c1 = ws_rad_skills.cell(r, 1).value
        if c1 and isinstance(c1, str) and "===" in c1:
            current_cat = c1.replace("===", "").strip()
            continue
        if c1 and isinstance(c1, int):
            cur.execute("""
            INSERT INTO audit_skills_reference
            (hotel_id, check_no, category, module_name, department, primary_report_ref, 
             pms_pos_codes, audit_protocol, calculation_formula, statutory_mandate, pbc_handling, default_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "radisson-kandla",
                c1,
                current_cat,
                ws_rad_skills.cell(r, 2).value or "",
                ws_rad_skills.cell(r, 3).value or "",
                ws_rad_skills.cell(r, 4).value or "",
                ws_rad_skills.cell(r, 5).value or "",
                ws_rad_skills.cell(r, 6).value or "",
                ws_rad_skills.cell(r, 7).value or "",
                ws_rad_skills.cell(r, 8).value or "",
                ws_rad_skills.cell(r, 9).value or "",
                ws_rad_skills.cell(r, 10).value or ""
            ))
            
    # Seed Radisson Kandla 21-11-2026 Audit Observations and Working Sheets
    rdk_excel = r"D:\Radisson\REPORT KANDLA Reports\211126\Audit Observation and Report Reference - RDK.xlsx"
    wb_rdk = openpyxl.load_workbook(rdk_excel, data_only=True)
    
    cur.execute("DELETE FROM audit_observations WHERE hotel_id = 'radisson-kandla' AND audit_date = '2026-11-21'")
    cur.execute("DELETE FROM audit_detail_workings WHERE hotel_id = 'radisson-kandla' AND audit_date = '2026-11-21'")
    cur.execute("DELETE FROM daily_audit_master WHERE hotel_id = 'radisson-kandla' AND audit_date = '2026-11-21'")
    
    # 1. Audit Points
    ws_pts = wb_rdk['Audit points']
    
    # Map points to sheet keys
    sheet_key_mapping = {
        1: ("meal_plan_early_checkin", "Front Office Manager (FOM)"),
        2: ("meal_plan_early_checkin", "Front Office Manager (FOM)"),
        3: ("meal_plan_rate_audit", "Revenue Manager & Reservations"),
        4: ("zcomp_zhouse_audit", "Front Office / General Manager"),
        5: ("departures_late_checkout", "Front Office Manager (FOM)"),
        6: ("departures_late_checkout", "Front Office Manager (FOM)"),
        7: ("cashier_cash_surveillance", "Finance / Head Cashier"),
        8: ("negative_postings_bill_gaps", "Assistant Financial Controller"),
        9: ("negative_postings_bill_gaps", "Finance / Accounts Executive"),
        10: ("tax_trn_code_gst_gaps", "Chief Accountant / Tax Lead"),
        11: ("touche_pos_audit_sales_recon", "Food & Beverage Manager"),
        12: ("touche_open_nc_checks", "F&B Manager / Banquet Lead"),
        13: ("touche_open_nc_checks", "Executive Chef & F&B Manager"),
        14: ("user_activity_log_anomalies", "IT Systems Manager"),
        15: ("front_desk_alerts_audit", "Front Office Manager (FOM)")
    }
    
    obs_count = 0
    total_leakage = 0.0
    critical_count = 0
    warning_count = 0
    compliant_count = 0
    
    for r in range(6, ws_pts.max_row + 1):
        vals = [cell.value for cell in ws_pts[r]]
        ref = vals[1] if len(vals) > 1 else None
        guideline = vals[2] if len(vals) > 2 else None
        scope = vals[3] if len(vals) > 3 else None
        finding = vals[4] if len(vals) > 4 else None
        leakage = vals[5] if len(vals) > 5 else None
        risk = vals[6] if len(vals) > 6 else None
        rec = vals[7] if len(vals) > 7 else None
        
        if ref or guideline or finding:
            obs_count += 1
            leak_val = 0.0
            if leakage:
                if "20,000" in str(leakage):
                    leak_val = 20000.0
                elif "7,500" in str(leakage):
                    leak_val = 7500.0
            
            total_leakage += leak_val
            
            risk_str = str(risk or "LOW RISK").upper()
            if "HIGH" in risk_str:
                critical_count += 1
            elif "MEDIUM" in risk_str:
                warning_count += 1
            else:
                compliant_count += 1
                
            sh_key, hod_name = sheet_key_mapping.get(obs_count, ("general_audit", "General Manager"))
            
            # Default remarks based on finding
            def_remark = "Formal justification requested from HOD. Pending written waiver or recovery voucher." if leak_val > 0 else "Compliant with operating guidelines. Continuous monitoring in place."
            def_status = "Pending Recovery" if leak_val > 0 else ("Under Review" if "MEDIUM" in risk_str else "Verified OK")
            
            cur.execute("""
            INSERT INTO audit_observations
            (hotel_id, audit_date, point_no, report_ref, guidelines, audited_scope, finding_text,
             leakage_amount, leakage_text, risk_rating, recommendation, drilldown_sheet_key,
             responsible_hod, action_remarks, resolution_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "radisson-kandla",
                "2026-11-21",
                obs_count,
                ref or "",
                guideline or "",
                scope or "",
                finding or "",
                leak_val,
                str(leakage or "₹0.00"),
                risk_str,
                rec or "",
                sh_key,
                hod_name,
                def_remark,
                def_status
            ))
            
    # Seed Daily Master
    cur.execute("""
    INSERT INTO daily_audit_master
    (hotel_id, audit_date, total_checks, checks_compliant, checks_warning, checks_critical, total_leakage, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        "radisson-kandla",
        "2026-11-21",
        obs_count,
        compliant_count,
        warning_count,
        critical_count,
        total_leakage,
        "Completed - Action Items Open"
    ))
    
    # 2. Extract & Seed All 11 Detailed Working Sheets
    working_sheets = [
        ("Meal Plan Early Check-In", "meal_plan_early_checkin", "Front Office Revenue", "₹20,000.00 Unposted Room 218"),
        ("Meal Plan Rate Audit", "meal_plan_rate_audit", "Revenue Integrity", "100% Rate Alignment"),
        ("Z-Comp & Z-House Audit", "zcomp_zhouse_audit", "Corporate Governance", "3 Active MD Sir Suites"),
        ("Departures Late Check-Out", "departures_late_checkout", "Ancillary Revenue", "₹7,500.00 Rooms 121 & 143"),
        ("Cashier Cash Surveillance", "cashier_cash_surveillance", "Statutory Compliance", "Max Cash ₹11,456.30 (Zero Smurfing)"),
        ("Negative Postings & Bill Gaps", "negative_postings_bill_gaps", "Financial Controls", "0 Allowances / 38 Continuous Bills"),
        ("Tax Trn Code & GST Gaps", "tax_trn_code_gst_gaps", "Statutory GST", "Room 242 5% Combined Tariff Reconciled"),
        ("Touche POS Audit & Sales Recon", "touche_pos_audit_sales_recon", "F&B Controls", "100% Match to Opera Cashier 1 (₹0.00 Var)"),
        ("Touche Open & NC Checks", "touche_open_nc_checks", "Cashiering & Cost", "11 Open Checks (₹251.5k) & 14 NC Checks (₹4.4k)"),
        ("User Activity Log Anomalies", "user_activity_log_anomalies", "IT & Systems", "3 OFIS Timeouts Handled / 0 Fatal Errors"),
        ("Front Desk Alerts Audit", "front_desk_alerts_audit", "Front Office Controls", "32 Alerts Audited / Room 102 Rate Verified")
    ]
    
    for sheet_name, sheet_key, cat, metric in working_sheets:
        ws = wb_rdk[sheet_name]
        
        # Determine header row and data rows
        header_row_idx = 3
        # Look for header
        for r in range(1, min(ws.max_row + 1, 6)):
            row_vals = [c.value for c in ws[r] if c.value is not None]
            if len(row_vals) >= 3:
                header_row_idx = r
                break
                
        headers = [c.value for c in ws[header_row_idx] if c.value is not None]
        # clean headers
        headers_cleaned = [str(h).strip() for h in headers if h is not None and str(h).strip() != '']
        
        data_rows = []
        for r in range(header_row_idx + 1, ws.max_row + 1):
            row_vals = [c.value for c in ws[r]]
            # ignore empty rows
            non_empty = [v for v in row_vals if v is not None and str(v).strip() != '']
            if len(non_empty) >= 2:
                # slice to headers length
                formatted_row = []
                # Find start column of headers
                start_c = 1
                for c_idx in range(1, len(row_vals) + 1):
                    if ws.cell(header_row_idx, c_idx).value is not None:
                        start_c = c_idx
                        break
                
                for c_offset in range(len(headers_cleaned)):
                    val = ws.cell(r, start_c + c_offset).value
                    if val is None:
                        formatted_row.append("-")
                    elif isinstance(val, (int, float)):
                        formatted_row.append(val)
                    else:
                        formatted_row.append(str(val).strip())
                data_rows.append(formatted_row)
                
        cur.execute("""
        INSERT INTO audit_detail_workings
        (hotel_id, audit_date, sheet_key, sheet_title, category, headers_json, rows_json, summary_metric)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            "radisson-kandla",
            "2026-11-21",
            sheet_key,
            sheet_name,
            cat,
            json.dumps(headers_cleaned),
            json.dumps(data_rows),
            metric
        ))
        
    conn.commit()
    print("Database initialization and seed complete!")

if __name__ == "__main__":
    conn = init_db()
    seed_data(conn)
    conn.close()
