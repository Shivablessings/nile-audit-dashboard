from playwright.sync_api import sync_playwright
import os

BASE_URL = "http://localhost:5196"
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "qa_screenshots")
os.makedirs(OUT_DIR, exist_ok=True)


def capture(name, pg):
    pg.screenshot(path=os.path.join(OUT_DIR, name), full_page=True)
    print(f"[SCREENSHOT] {name}")


def run():
    console_errors = []
    network_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: network_errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)

        # DESKTOP: sign in, open ledger, open drawer point 5, Remediation & Sign-Off tab
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
        page.click("button:has-text('Sign In to Audit Suite')")
        page.wait_for_selector("text=Governance Health Score", timeout=10000)
        capture("desktop_01_home.png", page)

        page.click("button:has-text('Auditor Ledger')")
        page.wait_for_selector("table tbody tr", timeout=5000)
        capture("desktop_02_ledger.png", page)

        page.locator("table tbody tr", has_text="#5").click()
        page.wait_for_selector("button:has-text('Remediation & Sign-Off'):visible", timeout=5000)
        page.locator("button:has-text('Remediation & Sign-Off')").last.click()
        page.wait_for_selector("button:has-text('Save & Sign Off')", timeout=5000)
        capture("desktop_03_drawer_remediation.png", page)

        test_remark = "Desktop+Mobile Final Verification Remark"
        page.fill("textarea", test_remark)
        page.click("button:has-text('Save & Sign Off')")
        page.wait_for_selector("text=Saved Successfully!", timeout=5000)
        capture("desktop_04_drawer_saved.png", page)

        # DB reload persistence
        page.reload(wait_until="networkidle")
        page.wait_for_selector("button:has-text('Auditor Ledger')", timeout=5000)
        page.click("button:has-text('Auditor Ledger')")
        page.locator("table tbody tr", has_text="#5").click()
        page.locator("button:has-text('Remediation & Sign-Off')").last.click()
        persisted = page.locator("textarea").input_value()
        assert persisted == test_remark, f"Persistence failed: got '{persisted}'"
        print("[PASS] Desktop DB reload persistence confirmed")
        capture("desktop_05_drawer_reloaded.png", page)

        # MOBILE: sign in and load home
        mobile = p.chromium.launch(headless=True)
        mpage = mobile.new_page(viewport={"width": 393, "height": 852})
        mpage.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        mpage.on("response", lambda r: network_errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        mpage.goto(BASE_URL, wait_until="networkidle")
        mpage.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
        mpage.click("button:has-text('Sign In to Audit Suite')")
        mpage.wait_for_selector("text=Governance Health Score", timeout=10000)
        capture("mobile_01_home.png", mpage)
        mpage.close()
        mobile.close()

        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(network_errors) == 0, f"Network errors: {network_errors}"
    print("\nDESKTOP + MOBILE PLAYWRIGHT CHECK PASSED (0 console & 0 network errors)!")
    print(f"Screenshots saved to: {OUT_DIR}")


if __name__ == "__main__":
    run()
