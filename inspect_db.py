import sqlite3
import json

DB_PATH = r"D:\Development\projects\nile-audit-dashboard\nile_audit.db"

def inspect_db():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("SELECT id, point_no, report_ref, leakage_text, risk_rating, responsible_hod FROM audit_observations WHERE hotel_id = 'radisson-kandla'")
    rows = cur.fetchall()
    print(f"Total observations in radisson-kandla: {len(rows)}")
    for r in rows[:5]:
        print(" ", r)
    conn.close()

if __name__ == "__main__":
    inspect_db()
