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

        # Select "All Nile Hotels (Consolidated)" in the property switcher so
        # the DOF consolidated view renders the Multi-Property Governance Matrix.
        page.wait_for_selector('select[aria-label="Select Hotel"]', timeout=8000)
        page.select_option('select[aria-label="Select Hotel"]', value="all")

        page.wait_for_selector(
            "text=Multi-Property Governance & Statutory Matrix (5 Properties)",
            timeout=8000,
        )

        body = page.inner_text("main")
        for expected in [
            "Radisson Blu Resort & Spa Kandla",
            "The Neemaya Hotel Gandhidham",
            "Radisson Resort & Spa Sasan Gir",
            "Gift City Club",
            "Hyatt Place Haridwar",
        ]:
            assert expected in body, f"Missing property in Multi-Property Matrix: {expected}"
        print("[PASS] 1. Multi-Property Governance & Statutory Matrix renders all 5 Nile properties")

        # Click Hyatt Place Haridwar row to drill down
        page.locator("table tbody tr", has_text="Hyatt Place Haridwar").click()
        page.wait_for_timeout(500)
        assert "Hyatt Place Haridwar" in page.inner_text("footer"), "Clicking property row did not switch active hotel"
        print("[PASS] 2. Clicking property row in Multi-Property Matrix switches active hotel")

        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(network_errors) == 0, f"Network errors: {network_errors}"
    print("\nALL PHASE 4 E2E CHECKS PASSED WITH 0 CONSOLE & 0 NETWORK ERRORS!")


if __name__ == "__main__":
    run_tests()
