import openpyxl, json, os

rdk_file = r'D:\Radisson\REPORT KANDLA Reports\211126\Audit Observation and Report Reference - RDK.xlsx'
wb = openpyxl.load_workbook(rdk_file, data_only=True)

audit_points_ws = wb['Audit points']
points = []
for r in range(6, audit_points_ws.max_row + 1):
    vals = [cell.value for cell in audit_points_ws[r]]
    ref = vals[1] if len(vals) > 1 else None
    guideline = vals[2] if len(vals) > 2 else None
    scope = vals[3] if len(vals) > 3 else None
    finding = vals[4] if len(vals) > 4 else None
    leakage = vals[5] if len(vals) > 5 else None
    risk = vals[6] if len(vals) > 6 else None
    rec = vals[7] if len(vals) > 7 else None
    if ref or guideline or finding:
        points.append({
            'row': r,
            'report_ref': ref,
            'guideline': guideline,
            'scope': scope,
            'finding': finding,
            'leakage': leakage,
            'risk': risk,
            'recommendation': rec
        })

print(f'Parsed {len(points)} audit points from RDK 211126')
for i, p in enumerate(points[:5], 1):
    print(f"{i}. [{p['risk']}] {p['report_ref']}: {p['leakage']}")
