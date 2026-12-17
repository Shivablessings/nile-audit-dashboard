import openpyxl, json, os

rdk_file = r'D:\Radisson\REPORT KANDLA Reports\211126\Audit Observation and Report Reference - RDK.xlsx'
wb = openpyxl.load_workbook(rdk_file, data_only=True)

for name in wb.sheetnames:
    if name in ['Audit points', 'RADISSON AUDIT SKILLS & REF']:
        continue
    ws = wb[name]
    header = [cell.value for cell in ws[3]] if ws.max_row >= 3 else []
    print(f"\n--- Sheet: {name} (Rows: {ws.max_row}) ---")
    print(f"Header R3: {header[:8]}")
    for r in range(4, min(ws.max_row + 1, 7)):
        vals = [cell.value for cell in ws[r]]
        print(f"  Row {r}: {vals[:8]}")
