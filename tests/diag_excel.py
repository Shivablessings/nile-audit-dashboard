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
        print("Signed in OK")

        # Toggle fullscreen twice
        page.click("button[aria-label='Toggle Full-Screen Report']")
        print("Toggled fullscreen ON")
        page.wait_for_timeout(500)
        page.click("button[aria-label='Toggle Full-Screen Report']")
        print("Toggled fullscreen OFF")
        page.wait_for_timeout(500)

        # List buttons visible
        buttons = page.locator("button").all_inner_texts()
        print("Buttons:", buttons)

        # Try clicking Actual Excel
        try:
            page.click("button:has-text('Actual Excel')", timeout=5000)
            print("CLICKED Actual Excel OK")
            page.wait_for_selector("text=Actual Excel Workbook Reference Viewer", timeout=5000)
            print("Viewer loaded OK")
        except Exception as e:
            print("CLICK FAILED:", e)

        page.screenshot(path="/d/Development/projects/nile-audit-dashboard/tests/diag_excel.png", full_page=True)
        print("CONSOLE ERRORS:", console_errors)
        print("NETWORK ERRORS:", network_errors)
        browser.close()


if __name__ == "__main__":
    run_tests()
