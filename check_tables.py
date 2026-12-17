import sqlite3

conn = sqlite3.connect(r'D:\Development\projects\nile-audit-dashboard\nile_audit.db')
cur = conn.cursor()
tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
print('Existing tables:', tables)
