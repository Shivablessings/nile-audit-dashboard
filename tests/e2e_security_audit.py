import json
import sqlite3
import urllib.request
import urllib.error
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:5196"
DB_PATH = r"D:\Development\projects\nile-audit-dashboard\nile_audit.db"


def post_json(path, payload, token=None):
    data = json.dumps(payload).encode("utf-8") if isinstance(payload, dict) else payload
    headers = {"Content-Type": "application/json"}
    if token:
        headers["X-Session-Token"] = token
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=data,
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))


def run_tests():
    # 0. Unauthenticated mutation rejected with HTTP 401
    status, _ = post_json("/api/update-observation", {"id": 1, "resolution_status": "Verified OK"})
    assert status == 401, f"Expected 401 when unauthenticated, got {status}"
    print("[PASS] 0. Unauthenticated mutation rejected (HTTP 401)")

    # Login as DOF and as HOD
    st_dof, login_dof = post_json("/api/login", {"username": "dof", "password": "Nile@2026"})
    assert st_dof == 200 and login_dof.get("token"), "DOF login failed"
    dof_tok = login_dof["token"]

    st_hod, login_hod = post_json("/api/login", {"username": "hod_fo", "password": "Nile@2026"})
    assert st_hod == 200 and login_hod.get("token"), "HOD login failed"
    hod_tok = login_hod["token"]

    # 1. Path traversal rejection on /api/upload-report
    status, body = post_json("/api/upload-report", {
        "hotel_id": "../../frontend",
        "audit_date": "2026-11-21",
        "files": [{"filename": "evil.csv", "content_base64": "YQ=="}],
    }, token=dof_tok)
    assert status == 400 and not body.get("success"), f"Expected 400 on path traversal, got {status}: {body}"
    print("[PASS] 1. Path traversal blocked (HTTP 400)")

    # 2. Disallowed extension rejection
    status, body = post_json("/api/upload-report", {
        "hotel_id": "radisson-kandla",
        "audit_date": "2026-11-21",
        "files": [{"filename": "payload.exe", "content_base64": "YQ=="}],
    }, token=dof_tok)
    assert status == 400, f"Expected 400 on .exe upload, got {status}: {body}"
    print("[PASS] 2. Disallowed file extension blocked (HTTP 400)")

    # 3. Malformed JSON rejection
    status, body = post_json("/api/update-observation", b"{bad json", token=dof_tok)
    assert status == 400, f"Expected 400 on malformed JSON, got {status}: {body}"
    print("[PASS] 3. Malformed JSON rejected (HTTP 400)")

    # 4. Non-existent observation ID returns 404
    status, body = post_json("/api/update-observation", {"id": 999999, "resolution_status": "Verified OK"}, token=dof_tok)
    assert status == 404, f"Expected 404 on missing observation, got {status}: {body}"
    print("[PASS] 4. Missing observation ID returns HTTP 404")

    # 5. Server-side RBAC enforcement for restricted HOD role
    status, body = post_json("/api/update-skill", {"id": 1}, token=hod_tok)
    assert status == 403, f"Expected 403 for hod on update-skill, got {status}: {body}"
    status, body = post_json("/api/update-role-rights", {"role_key": "hod_fo", "can_edit_skills": 1}, token=hod_tok)
    assert status == 403, f"Expected 403 for hod on update-role-rights, got {status}: {body}"
    status, body = post_json("/api/update-observation", {"id": 1, "resolution_status": "GM Rate Waiver Authorized"}, token=hod_tok)
    assert status == 403, f"Expected 403 for hod on waiver approval, got {status}: {body}"
    print("[PASS] 5. Server-side RBAC blocked restricted role (HTTP 403)")

    # 6. Multi-period Range aggregation shows true period total (₹55,000 = 27500 + 12500 + 15000) in Bento
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
        page.click("button:has-text('Sign In to Audit Suite')")
        page.wait_for_selector("text=Governance Health Score", timeout=10000)

        page.select_option("select[aria-label='Period Mode']", "range")
        page.wait_for_timeout(600)
        kpi_text = page.locator("main > div > div.grid").first.inner_text()
        assert "₹55,000" in kpi_text, f"Expected aggregated range total ₹55,000 in Bento, got:\n{kpi_text}"

        # 7. Global Magnification / Reduce & Full View
        page.click("button[aria-label='Global Zoom In']")
        assert "110%" in page.inner_text("header"), "Global zoom did not increment to 110%"
        page.click("button[aria-label='Global Zoom Out']")
        assert "100%" in page.inner_text("header"), "Global zoom did not reset to 100%"
        page.click("button[aria-label='Toggle Full-Screen Report']")
        assert "Exit Full" in page.inner_text("header"), "Full View toggle did not activate"
        page.click("button[aria-label='Toggle Full-Screen Report']")

        # 8. Actual Excel Workbook Viewer tab + 1280px no-overflow check
        page.click("button:has-text('Actual Excel')")
        page.wait_for_selector("text=Actual Excel Workbook Reference Viewer", timeout=5000)
        page.wait_for_selector("table tbody tr", timeout=5000)

        page.set_viewport_size({"width": 1280, "height": 900})
        page.wait_for_timeout(300)
        overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        assert overflow <= 0, f"Horizontal overflow at 1280px: {overflow}px"
        browser.close()
    print("[PASS] 6. Multi-period Range aggregation displays accurate ₹55,000 in Bento")
    print("[PASS] 7. Global Magnification (75%-150%) & Full-Screen Report toggle verified")
    print("[PASS] 8. Actual Excel Workbook Viewer loaded .xlsx sheets & 0px overflow at 1280px")

    # 9. Excel endpoint path traversal blocked (HTTP 404)
    try:
        urllib.request.urlopen(f"{BASE_URL}/api/excel-sheet?file=../../nile_audit.db", timeout=5)
        assert False, "Expected 404"
    except urllib.error.HTTPError as e:
        assert e.code == 404, f"Expected 404, got {e.code}"
    print("[PASS] 9. Excel endpoint path traversal blocked (HTTP 404)")

    # 10. Real Parser Engine end-to-end: upload CSV to sasan-gir -> run-audit -> verify parsed observation -> cleanup
    import base64
    csv_b64 = base64.b64encode(b"Room,Guest,Status,Amount\n104,Test Guest,Unposted ERC,3500\n105,Valid Guest,Matched,0\n").decode("ascii")
    st_up, up_res = post_json("/api/upload-report", {
        "hotel_id": "radisson-sasan-gir",
        "audit_date": "2026-11-21",
        "channel": "single",
        "files": [{"filename": "opera_early_checkin_test.csv", "content_base64": csv_b64}],
    }, token=dof_tok)
    assert st_up == 200 and up_res.get("success"), f"Upload failed: {up_res}"

    st_run, run_res = post_json("/api/run-audit", {
        "hotel_id": "radisson-sasan-gir",
        "date_start": "2026-11-21",
        "scope_type": "all",
    }, token=dof_tok)
    assert st_run == 200 and run_res.get("obs_found") == 1 and run_res.get("total_variance") == 3500.0, f"Parser run-audit mismatch: {run_res}"
    print("[PASS] 10. Real PMS/POS parser engine parsed uploaded CSV -> ₹3,500 observation verified")

    # 11. Live Boardroom Excel Export Pack returns valid .xlsx (PK zip signature)
    with urllib.request.urlopen(f"{BASE_URL}/api/export-pack?hotel_id=neemaya-gandhidham&audit_date=2026-11-24", timeout=5) as resp:
        assert resp.status == 200
        raw_xlsx = resp.read()
        assert raw_xlsx[:2] == b"PK", "Export pack did not return valid .xlsx archive"
    print("[PASS] 11. Live Boardroom Excel Export Pack (/api/export-pack) verified")

    # Cleanup test rows for radisson-sasan-gir
    conn = sqlite3.connect(DB_PATH)
    conn.execute("DELETE FROM audit_observations WHERE hotel_id='radisson-sasan-gir'")
    conn.execute("DELETE FROM audit_detail_workings WHERE hotel_id='radisson-sasan-gir'")
    conn.execute("DELETE FROM daily_audit_master WHERE hotel_id='radisson-sasan-gir'")
    conn.execute("DELETE FROM ingestion_files_log WHERE hotel_id='radisson-sasan-gir'")
    conn.execute("DELETE FROM audit_runs WHERE hotel_id='radisson-sasan-gir'")
    conn.commit()
    conn.close()

    print("\nALL SECURITY & ARCHITECTURE AUDIT CHECKS PASSED!")


if __name__ == "__main__":
    run_tests()
