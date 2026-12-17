import sqlite3
conn = sqlite3.connect(r'D:\Development\projects\nile-audit-dashboard\nile_audit.db')
conn.row_factory = sqlite3.Row
print("TABLES:")
for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'"):
    print(" ", r[0])
print()
for t in ['hotels', 'audit_master', 'audit_observations', 'group_properties']:
    print(f"=== {t} ===")
    try:
        for r in conn.execute(f"SELECT * FROM {t} WHERE hotel_id='neemaya-gandhidham' LIMIT 5"):
            print(dict(r))
    except Exception as e:
        print("  err:", e)
    print()
