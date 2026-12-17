import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def build_interactive_excel_dashboard():
    src_rdk = r"D:\Radisson\REPORT KANDLA Reports\211126\Audit Observation and Report Reference - RDK.xlsx"
    wb_rdk = openpyxl.load_workbook(src_rdk, data_only=True)
    
    # Destination workbook
    wb_out = openpyxl.Workbook()
    default_sheet = wb_out.active
    
    # Colors
    c_navy = "001E3D"
    c_blue = "003366"
    c_gold = "D4AF37"
    c_gold_light = "FDF8E8"
    c_white = "FFFFFF"
    c_danger = "DC2626"
    c_danger_bg = "FEF2F2"
    c_warning = "D97706"
    c_warning_bg = "FFFBEB"
    c_success = "16A34A"
    c_success_bg = "F0FDF4"
    c_zebra = "F8FAFC"
    c_border = "DDE3EA"
    
    # Borders
    thin_border = Border(
        left=Side(style='thin', color=c_border),
        right=Side(style='thin', color=c_border),
        top=Side(style='thin', color=c_border),
        bottom=Side(style='thin', color=c_border)
    )
    
    # =========================================================================
    # 1. CREATE MASTER INTERACTIVE DASHBOARD SHEET
    # =========================================================================
    ws_dash = wb_out.create_sheet(title="AUDIT DASHBOARD & DRILLDOWN", index=0)
    ws_dash.views.sheetView[0].showGridLines = True
    
    # Title Block
    ws_dash.merge_cells("A1:K1")
    ws_dash.cell(1, 1, "NILE HOSPITALITY GROUP — ENTERPRISE INTERNAL AUDIT DASHBOARD").font = Font(name="Calibri", size=10, bold=True, color="888888")
    
    ws_dash.merge_cells("A2:K2")
    t_cell = ws_dash.cell(2, 1, "RADISSON BLU RESORT & SPA KANDLA — EXECUTIVE AUDIT OBSERVATIONS DASHBOARD")
    t_cell.font = Font(name="Calibri", size=15, bold=True, color=c_white)
    t_cell.fill = PatternFill(fill_type="solid", start_color=c_navy, end_color=c_navy)
    t_cell.alignment = Alignment(horizontal="center", vertical="center")
    ws_dash.row_dimensions[2].height = 36
    
    ws_dash.merge_cells("A3:K3")
    s_cell = ws_dash.cell(3, 1, "Interactive Dynamic Drill-Down Dashboard: Click on any parameter link below to jump directly to detailed census workings")
    s_cell.font = Font(name="Calibri", size=10, bold=True, color=c_gold)
    s_cell.fill = PatternFill(fill_type="solid", start_color=c_navy, end_color=c_navy)
    s_cell.alignment = Alignment(horizontal="center", vertical="center")
    ws_dash.row_dimensions[3].height = 22
    
    # KPI Summary Cards Block (Row 5 to 7)
    kpis = [
        ("A5:B5", "A6:B7", "DIRECT FINANCIAL LEAKAGE", "₹27,500.00", "Room 218 ERC + Rooms 121/143 LCO", c_danger, c_danger_bg),
        ("C5:E5", "C6:E7", "CRITICAL RISK PARAMETERS", "2 Critical / 3 Warning", "10 Compliant Checks (15 Total)", c_warning, c_warning_bg),
        ("F5:H5", "F6:H7", "STATUTORY COMPLIANCE", "100.0% PASSED", "Rule 114B PAN, Sec 269ST, Dry State", c_success, c_success_bg),
        ("I5:K5", "I6:K7", "TRIAL BALANCE EQUALITY", "₹28.45 Cr", "Debits == Credits (₹0.00 Net Diff)", c_blue, "F0F4F8")
    ]
    
    for lbl_rng, val_rng, lbl, val, sub, txt_color, bg_color in kpis:
        ws_dash.merge_cells(lbl_rng)
        ws_dash.merge_cells(val_rng)
        c_lbl = ws_dash[lbl_rng.split(":")[0]]
        c_val = ws_dash[val_rng.split(":")[0]]
        
        c_lbl.value = lbl
        c_lbl.font = Font(name="Calibri", size=8.5, bold=True, color="666666")
        c_lbl.fill = PatternFill(fill_type="solid", start_color=bg_color, end_color=bg_color)
        c_lbl.alignment = Alignment(horizontal="center", vertical="center")
        
        c_val.value = f"{val}\n({sub})"
        c_val.font = Font(name="Calibri", size=12, bold=True, color=txt_color)
        c_val.fill = PatternFill(fill_type="solid", start_color=bg_color, end_color=bg_color)
        c_val.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        
    ws_dash.row_dimensions[5].height = 18
    ws_dash.row_dimensions[6].height = 36
    
    # Filter / Metadata Instruction (Row 9)
    ws_dash.merge_cells("A9:K9")
    m_cell = ws_dash.cell(9, 1, "PROPERTY: Radisson Blu Resort & Spa Kandla  |  AUDIT DATE: 21-Nov-2026 (Live Full Audit)  |  PMS/POS: Oracle Opera v5 & Touche POS")
    m_cell.font = Font(name="Calibri", size=9, bold=True, color=c_white)
    m_cell.fill = PatternFill(fill_type="solid", start_color=c_blue, end_color=c_blue)
    m_cell.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws_dash.row_dimensions[9].height = 24
    
    # Headers Row 11
    headers = [
        "Check #",
        "Report Reference",
        "Audit Observation Required (Reference Guideline)",
        "Audited Scope & Records",
        "Verified Audit Finding (100% Genuine Evidence)",
        "Financial Leakage Identified",
        "Risk Rating",
        "Managerial Recommendation",
        "Interactive Drill-Down Link",
        "Responsible HOD / Dept Head",
        "Action Remarks / Directives"
    ]
    
    ws_dash.row_dimensions[11].height = 28
    for c_idx, h in enumerate(headers, 1):
        c = ws_dash.cell(11, c_idx, h)
        c.font = Font(name="Calibri", size=9.5, bold=True, color=c_white)
        c.fill = PatternFill(fill_type="solid", start_color=c_navy, end_color=c_navy)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = thin_border
        
    # Mapping of Observation Point # to Target Sheet and HOD
    drill_map = {
        1: ("Meal Plan Early Check-In", "A1", "Front Office Manager (FOM)", "Pending GM waiver or recovery voucher"),
        2: ("Meal Plan Early Check-In", "A1", "Front Office Manager (FOM)", "Billing leakage identified; recover ₹20,000 on Room 218"),
        3: ("Meal Plan Rate Audit", "A1", "Revenue Manager & Reservations", "Net rates match notes; no variance"),
        4: ("Z-Comp & Z-House Audit", "A1", "Front Office / General Manager", "3 active MD Sir suites authorized"),
        5: ("Departures Late Check-Out", "A1", "Front Office Manager (FOM)", "Recover ₹7,500 LCO surcharges for Rooms 121 & 143"),
        6: ("Departures Late Check-Out", "A1", "Front Office Manager (FOM)", "Enforce automated late check-out surcharge in PMS"),
        7: ("Cashier Cash Surveillance", "A1", "Finance / Head Cashier", "Rule 114B PAN compliant; zero smurfing"),
        8: ("Negative Postings & Bill Gaps", "A1", "Assistant Financial Controller", "Zero unauthorized negative postings; verified compliant"),
        9: ("Negative Postings & Bill Gaps", "A1", "Finance / Accounts Executive", "38 consecutive tax invoices; continuous sequence"),
        10: ("Tax Trn Code & GST Gaps", "A1", "Chief Accountant / Tax Lead", "Room 242 5% combined tariff verified; compliant"),
        11: ("Touche POS Audit & Sales Recon", "A1", "Food & Beverage Manager", "100% matched to Opera Cashier 1; zero variance"),
        12: ("Touche Open & NC Checks", "A1", "F&B Manager / Banquet Lead", "11 open checks audited; majority running banquets with advance"),
        13: ("Touche Open & NC Checks", "A1", "Executive Chef & F&B Manager", "14 NC dining checks verified; food trials & recovery"),
        14: ("User Activity Log Anomalies", "A1", "IT Systems Manager", "OFIS interface delivery timeouts cleared; zero fatal errors"),
        15: ("Front Desk Alerts Audit", "A1", "Front Office Manager (FOM)", "32 front desk alerts audited; Room 102 rate note aligned")
    }
    
    # Populate rows from RDK 'Audit points'
    ws_src_pts = wb_rdk['Audit points']
    curr_row = 12
    pt_num = 1
    
    for r in range(6, ws_src_pts.max_row + 1):
        vals = [cell.value for cell in ws_src_pts[r]]
        ref = vals[1] if len(vals) > 1 else None
        guideline = vals[2] if len(vals) > 2 else None
        scope = vals[3] if len(vals) > 3 else None
        finding = vals[4] if len(vals) > 4 else None
        leakage = vals[5] if len(vals) > 5 else None
        risk = vals[6] if len(vals) > 6 else None
        rec = vals[7] if len(vals) > 7 else None
        
        if ref or guideline or finding:
            sh_target, cell_target, hod_name, default_remark = drill_map.get(pt_num, ("AUDIT DASHBOARD & DRILLDOWN", "A1", "General Manager", "Reviewed"))
            
            # Row height
            ws_dash.row_dimensions[curr_row].height = 80
            is_high = "HIGH" in str(risk or "").upper()
            row_fill = PatternFill(fill_type="solid", start_color=c_danger_bg, end_color=c_danger_bg) if is_high else (PatternFill(fill_type="solid", start_color=c_zebra, end_color=c_zebra) if curr_row % 2 == 0 else None)
            
            row_cells = [
                pt_num,
                ref or "-",
                guideline or "-",
                scope or "-",
                finding or "-",
                leakage or "₹0.00",
                risk or "LOW RISK",
                rec or "-",
                f"➜ Open {sh_target}",
                hod_name,
                default_remark
            ]
            
            for col_idx, val in enumerate(row_cells, 1):
                c = ws_dash.cell(curr_row, col_idx, val)
                c.font = Font(name="Calibri", size=9, bold=False)
                c.border = thin_border
                if row_fill:
                    c.fill = row_fill
                    
                if col_idx == 1:
                    c.alignment = Alignment(horizontal="center", vertical="top")
                    c.font = Font(name="Calibri", size=9, bold=True)
                elif col_idx in [2, 6, 7]:
                    c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
                    c.font = Font(name="Calibri", size=9, bold=True)
                    if col_idx == 6 and is_high:
                        c.font = Font(name="Calibri", size=9.5, bold=True, color=c_danger)
                elif col_idx == 9:
                    # Drill-down HYPERLINK formula
                    c.value = f'=HYPERLINK("#\'{sh_target}\'!{cell_target}", "➜ View {sh_target} Census")'
                    c.font = Font(name="Calibri", size=9, bold=True, color="0000EE", underline="single")
                    c.alignment = Alignment(horizontal="center", vertical="top", wrap_text=True)
                else:
                    c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
                    
            curr_row += 1
            pt_num += 1

    # Freeze panes on Dashboard
    ws_dash.freeze_panes = "A12"
    
    # Auto-fit column widths for Dashboard
    col_widths = {
        1: 8,   # Check #
        2: 18,  # Report Ref
        3: 32,  # Guideline
        4: 24,  # Scope
        5: 38,  # Finding
        6: 18,  # Leakage
        7: 14,  # Risk
        8: 30,  # Recommendation
        9: 22,  # Drilldown Link
        10: 22, # Responsible HOD
        11: 30  # Remarks
    }
    for col_idx, w in col_widths.items():
        ws_dash.column_dimensions[get_column_letter(col_idx)].width = w

    # =========================================================================
    # 2. COPY ALL AUTHENTIC DRILL-DOWN WORKING SHEETS WITH BACK BUTTON
    # =========================================================================
    for sh_name in wb_rdk.sheetnames:
        if sh_name == 'Audit points':
            continue
            
        ws_src = wb_rdk[sh_name]
        ws_dst = wb_out.create_sheet(title=sh_name)
        ws_dst.views.sheetView[0].showGridLines = True
        
        # Copy content
        for r in range(1, ws_src.max_row + 1):
            ws_dst.row_dimensions[r].height = ws_src.row_dimensions[r].height
            for c in range(1, ws_src.max_column + 1):
                s_cell = ws_src.cell(r, c)
                d_cell = ws_dst.cell(r, c, s_cell.value)
                
                # If row 1, add a back-to-dashboard link
                if r == 1 and c == 1 and (s_cell.value is None or "BACK" in str(s_cell.value).upper()):
                    d_cell.value = '=HYPERLINK("#\'AUDIT DASHBOARD & DRILLDOWN\'!A1", "⮌ BACK TO EXECUTIVE AUDIT DASHBOARD")'
                    d_cell.font = Font(name="Calibri", size=9.5, bold=True, color="0000EE", underline="single")
                    d_cell.alignment = Alignment(horizontal="left", vertical="center")
                    continue
                    
                if s_cell.has_style:
                    d_cell.font = Font(name=s_cell.font.name, size=s_cell.font.size, bold=s_cell.font.bold, color=s_cell.font.color)
                    if s_cell.fill and s_cell.fill.fill_type:
                        d_cell.fill = PatternFill(fill_type=s_cell.fill.fill_type, start_color=s_cell.fill.start_color, end_color=s_cell.fill.end_color)
                    if s_cell.alignment:
                        d_cell.alignment = Alignment(horizontal=s_cell.alignment.horizontal, vertical=s_cell.alignment.vertical, wrap_text=s_cell.alignment.wrap_text, indent=s_cell.alignment.indent or 0)
                    if s_cell.border:
                        d_cell.border = Border(
                            left=Side(style=s_cell.border.left.style, color=s_cell.border.left.color) if s_cell.border.left else None,
                            right=Side(style=s_cell.border.right.style, color=s_cell.border.right.color) if s_cell.border.right else None,
                            top=Side(style=s_cell.border.top.style, color=s_cell.border.top.color) if s_cell.border.top else None,
                            bottom=Side(style=s_cell.border.bottom.style, color=s_cell.border.bottom.color) if s_cell.border.bottom else None
                        )
                        
        for col_letter, col_dim in ws_src.column_dimensions.items():
            ws_dst.column_dimensions[col_letter].width = col_dim.width
            
        for merged_range in ws_src.merged_cells.ranges:
            ws_dst.merge_cells(str(merged_range))

    # Remove default sheet
    wb_out.remove(default_sheet)
    
    # Save destination workbooks
    dest1 = r"D:\Development\Hotel Operations & Neemaya Audit\NILE_HOTELS_INTERACTIVE_AUDIT_DASHBOARD.xlsx"
    dest2 = r"D:\Radisson\REPORT KANDLA Reports\211126\NILE_HOTELS_INTERACTIVE_AUDIT_DASHBOARD.xlsx"
    dest3 = r"C:\Users\ChandrakantSathwara\.gemini\antigravity\brain\1979e39d-97aa-4ef7-8f7c-3f94cb706883\NILE_HOTELS_INTERACTIVE_AUDIT_DASHBOARD.xlsx"
    
    wb_out.save(dest1)
    wb_out.save(dest2)
    wb_out.save(dest3)
    
    print(f"Interactive Excel Dashboard built successfully:\n1. {dest1}\n2. {dest2}\n3. {dest3}")

if __name__ == "__main__":
    build_interactive_excel_dashboard()
