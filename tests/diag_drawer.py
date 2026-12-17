from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:5196"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False)
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.goto(BASE_URL, wait_until="networkidle")
    page.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
    page.click("button:has-text('Sign In to Audit Suite')")
    page.wait_for_selector("text=Governance Health Score", timeout=10000)

    page.click("button:has-text('Auditor Ledger')")
    page.wait_for_selector("table tbody tr", timeout=10000)

    rows = page.locator("table tbody tr")
    print(f"Total rows: {rows.count()}")
    row5 = page.locator("table tbody tr", has_text="#5")
    print(f"Rows matching #5: {row5.count()}")
    row5.first.click()
    page.wait_for_timeout(1000)

    # Check for drawer
    drawer = page.locator('[class*="InspectionDrawer"], [class*="drawer"], [class*="fixed"]')
    print(f"Drawer-ish elements: {drawer.count()}")

    # Check for Remediation button
    btn = page.locator("button:has-text('Remediation & Sign-Off')")
    print(f"Remediation buttons: {btn.count()}")
    for i in range(btn.count()):
        b = btn.nth(i)
        print(f"  [{i}] visible={b.is_visible()} enabled={b.is_enabled()}")

    page.screenshot(path="/d/Development/projects/nile-audit-dashboard/tests/diag_drawer.png", full_page=True)
    print("Screenshot saved")
    browser.close()
