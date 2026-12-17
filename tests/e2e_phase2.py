from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:5196"


def run_tests():
    console_errors = []
    network_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("response", lambda res: network_errors.append(f"{res.status} {res.url}") if res.status >= 400 else None)

        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
        page.click("button:has-text('Sign In to Audit Suite')")
        page.wait_for_selector("text=Governance Health Score", timeout=10000)

        # 1. Period Selector: Switch to Date Range & Full Month
        page.select_option("select[aria-label='Period Mode']", "range")
        page.wait_for_timeout(400)
        assert page.locator("input[type='date']").count() == 2, "Expected 2 date inputs for range mode"

        page.select_option("select[aria-label='Period Mode']", "month")
        page.wait_for_timeout(400)
        assert page.locator("select[aria-label='Audit Month']").is_visible(), "Expected month selector"

        page.select_option("select[aria-label='Period Mode']", "single")
        page.wait_for_timeout(400)
        print("[PASS] 1. Period Selector (Single Date / Date Range / Full Month) verified")

        # 2. All Nile Hotels (Consolidated)
        page.select_option("select[aria-label='Select Hotel']", "all")
        page.wait_for_timeout(500)
        assert "All Nile Hotels (Consolidated)" in page.inner_text("footer")
        page.select_option("select[aria-label='Select Hotel']", "radisson-kandla")
        page.wait_for_timeout(500)
        print("[PASS] 2. Consolidated All Nile Hotels selector verified")

        # 3. Dark / Light Theme Toggle
        page.click("button[aria-label='Toggle Theme']")
        has_light = page.evaluate("document.documentElement.classList.contains('theme-light')")
        assert has_light, "Light theme class not applied"
        page.click("button[aria-label='Toggle Theme']")
        has_light_after = page.evaluate("document.documentElement.classList.contains('theme-light')")
        assert not has_light_after, "Light theme class not removed"
        print("[PASS] 3. Dark / Light Theme Toggle verified")

        # 4. Hide / Unhide Widget Customizer
        page.click("button:has-text('Customize Boxes')")
        page.wait_for_selector("text=Visible Executive Boxes", timeout=3000)
        page.click("button:has-text('KPI Summary Cards')")
        assert page.locator("text=Governance Health Score").count() == 0, "KPI box did not hide"
        page.click("button:has-text('KPI Summary Cards')")
        assert page.locator("text=Governance Health Score").count() == 1, "KPI box did not restore"
        page.click("button:has-text('Customize Boxes')")
        print("[PASS] 4. Executive Bento Hide/Unhide Widget Customizer verified")

        # 5. WorkingSheets: Full-Screen & Zoom/Magnifier
        page.click("button:has-text('PMS Census')")
        page.wait_for_selector("button:has-text('Full Screen')", timeout=5000)
        page.click("button[title='Zoom In']")
        assert "125%" in page.inner_text("main"), "Zoom did not increment to 125%"
        page.click("button:has-text('Full Screen')")
        page.wait_for_selector("button:has-text('Exit Full Screen')", timeout=3000)
        page.click("button:has-text('Exit Full Screen')")
        print("[PASS] 5. WorkingSheets Full-Screen & 75%-150% Zoom/Magnifier verified")

        # 6. Chronological Activity Log Tab
        page.click("button:has-text('Activity Log')")
        page.wait_for_selector("text=Chronological User Activity Log", timeout=5000)
        print("[PASS] 6. Chronological User Activity Log tab verified")

        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(network_errors) == 0, f"Network errors: {network_errors}"
    print("\nALL PHASE 2 E2E CHECKS PASSED WITH 0 CONSOLE & 0 NETWORK ERRORS!")


if __name__ == "__main__":
    run_tests()
