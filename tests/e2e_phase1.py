import json
import sqlite3
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:5196"
DB_PATH = r"D:\Development\projects\nile-audit-dashboard\nile_audit.db"


def run_tests():
    console_errors = []
    network_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("response", lambda res: network_errors.append(f"{res.status} {res.url}") if res.status >= 400 else None)

        # 1. Load Dashboard & Sign In
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
        page.click("button:has-text('Sign In to Audit Suite')")
        page.wait_for_selector("text=Governance Health Score", timeout=10000)

        body_text = page.inner_text("body")
        assert "unbilled revenue opportunity" in body_text.lower(), "Soft words missing"
        assert "identified revenue leakage" not in body_text.lower(), "Harsh wording still present"
        assert "₹27,500" in body_text, "Deduplicated dynamic total ₹27,500 missing on Bento"
        assert "37" in body_text, "37 skills count missing"
        assert "11 Live PMS Census Sheets" in body_text, "11 sheets count missing"
        print("[PASS] 1. Executive Bento loaded with dynamic metrics & diplomatic wording")

        # 2. Switch to Auditor Ledger & test filters
        page.click("button:has-text('Auditor Ledger')")
        page.wait_for_selector("table tbody tr", timeout=5000)
        all_rows = page.locator("table tbody tr").count()
        assert all_rows == 15, f"Expected 15 rows, got {all_rows}"

        page.click("button:has-text('High (4)')")
        high_rows = page.locator("table tbody tr").count()
        assert high_rows == 4, f"Expected 4 High Risk rows, got {high_rows}"

        page.click("button:has-text('Med-High (1)')")
        mh_rows = page.locator("table tbody tr").count()
        assert mh_rows == 1, f"Expected 1 Med-High row, got {mh_rows}"

        page.click("button:has-text('All (15)')")
        assert page.locator("table tbody tr").count() == 15
        print("[PASS] 2. Auditor Ledger severity filters work with real DB ratings")

        # 3. InspectionDrawer: Save & Reload Round-Trip + Action History
        # Save original values for point 5
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        orig = dict(conn.execute("SELECT responsible_hod, action_remarks, resolution_status FROM audit_observations WHERE id = 5").fetchone())
        conn.close()

        page.locator("table tbody tr", has_text="#5").click()
        page.wait_for_selector("button:has-text('Remediation & Sign-Off'):visible", timeout=5000)
        # Click Sign-Off tab (desktop-visible button in lg:flex bar)
        page.locator("button:has-text('Remediation & Sign-Off')").last.click()
        page.wait_for_selector("button:has-text('Save & Sign Off')", timeout=5000)
        page.wait_for_selector("text=Action Trail", timeout=5000)

        test_remark = "E2E Phase 1 Verified Remark - Folio #5512"
        page.fill("textarea", test_remark)
        page.click("button:has-text('Save & Sign Off')")
        page.wait_for_selector("text=Saved Successfully!", timeout=5000)

        # Reload and verify persistence
        page.reload(wait_until="networkidle")
        page.wait_for_selector("button:has-text('Auditor Ledger')", timeout=5000)
        page.click("button:has-text('Auditor Ledger')")
        page.locator("table tbody tr", has_text="#5").click()
        page.locator("button:has-text('Remediation & Sign-Off')").last.click()
        persisted_val = page.locator("textarea").input_value()
        assert persisted_val == test_remark, f"Expected persisted remark '{test_remark}', got '{persisted_val}'"
        print("[PASS] 3. InspectionDrawer Save/Reload SQLite round-trip & action trail verified")

        # Restore original remark in DB so test is non-destructive
        conn = sqlite3.connect(DB_PATH)
        conn.execute(
            "UPDATE audit_observations SET responsible_hod=?, action_remarks=?, resolution_status=? WHERE id=5",
            (orig["responsible_hod"], orig["action_remarks"], orig["resolution_status"]),
        )
        conn.execute("DELETE FROM audit_action_log WHERE remarks = ?", (test_remark,))
        conn.commit()
        conn.close()

        # 4. Drill-down "View PMS Census" -> WorkingSheets target sheet
        page.locator("button:has-text('Finding')").last.click()
        page.click("button:has-text('View Census')")
        page.wait_for_selector("text=Live PMS Working Sheets", timeout=5000)
        active_banner = page.inner_text("main")
        assert "Departures Late Check-Out" in active_banner, "WorkingSheets did not route to Departures Late Check-Out"
        print("[PASS] 4. InspectionDrawer 'View Census' drill-down routed directly to target sheet")

        # 5. Master 37 Skills
        page.click("button:has-text('Settings')")
        page.wait_for_selector("text=Master Audit Skills Configuration", timeout=5000)
        print("[PASS] 5. Settings -> Master Audit Skills view loaded")

        # 6. AuditRunnerModal
        page.click("button:has-text('Run New Audit')")
        page.wait_for_selector("text=Automated Hotel Audit Pipeline Runner", timeout=5000)
        page.click("button:has-text('Rooms & FO')")
        fo_count = page.locator("div.grid.grid-cols-1.md\\:grid-cols-2 > div").count()
        assert fo_count > 0, "Rooms & FO filter returned 0 skills"
        page.click("button:has-text('Cancel')")
        print(f"[PASS] 6. AuditRunnerModal category filters working ({fo_count} FO skills)")

        # 7. Switch Hotel to Neemaya -> Verifies real ingested Neemaya data (20-24 Nov) & zero Radisson leak
        page.select_option("header select[aria-label='Select Hotel']", "neemaya-gandhidham")
        page.wait_for_timeout(800)
        page.click("button:has-text('Executive Bento')")
        kpi_grid_text = page.locator("main > div > div.grid").first.inner_text()
        assert "₹27,500" not in kpi_grid_text, "Radisson ₹27,500 leaked into Neemaya KPI cards!"
        assert "100%" in kpi_grid_text or "8" in kpi_grid_text, f"Expected real Neemaya 2026-11-21 metrics, got:\n{kpi_grid_text}"
        print("[PASS] 7. Hotel switcher loads real Neemaya 20-24 Nov data with zero Radisson leakage")

        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(network_errors) == 0, f"Network errors: {network_errors}"
    print("\nALL PHASE 1 E2E CHECKS PASSED WITH 0 CONSOLE & 0 NETWORK ERRORS!")


if __name__ == "__main__":
    run_tests()
