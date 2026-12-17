import json
import os
import base64
from datetime import datetime
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:5196"
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(ROOT_DIR, "qa_screenshots")
os.makedirs(OUT_DIR, exist_ok=True)


def shot(page, name):
    p = os.path.join(OUT_DIR, name)
    page.screenshot(path=p, full_page=True)
    print(f"[SCREENSHOT] {name}")
    return p


def run():
    console_errors = []
    page_errors = []
    http_5xx = []
    unexpected_4xx = []
    results = []

    def record(label, ok, detail=""):
        results.append((label, ok, detail))
        print(f"[{'PASS' if ok else 'FAIL'}] {label}" + (f" — {detail}" if detail else ""))
        assert ok, f"{label} failed: {detail}"

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" and "status of 400" not in m.text else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("response", lambda r: (
            http_5xx.append(f"{r.status} {r.url}") if r.status >= 500
            else unexpected_4xx.append(f"{r.status} {r.url}") if r.status >= 400 and "/api/run-audit" not in r.url and "/api/upload-report" not in r.url
            else None
        ))

        # 1. Login
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("button:has-text('Sign In to Audit Suite')", timeout=10000)
        page.click("button:has-text('Sign In to Audit Suite')")
        page.wait_for_selector("header h1", timeout=10000)

        # 2. Check Brand Title ("Audit", NOT "Corporate Audit") & Nav Tabs
        brand_text = page.locator("header h1").inner_text().strip()
        record("Brand title is 'Audit'", brand_text == "Audit", f"got '{brand_text}'")

        nav_buttons = page.locator("div.sticky nav, div.sticky button").all_inner_texts()
        nav_joined = " | ".join(t.strip() for t in nav_buttons if t.strip())
        for expected_tab in ("Dashboard", "Auditor Ledger", "PMS Census", "Actual Excel", "Settings"):
            record(f"Primary nav has '{expected_tab}'", expected_tab in nav_joined, f"nav={nav_joined}")
        record("Top nav does NOT contain 'Executive Bento' or 'Governance'",
               "Executive Bento" not in nav_joined and "Governance" not in nav_joined,
               f"nav={nav_joined}")

        # Switch to Neemaya Hotel & 2026-12-08
        hotel_sel = page.locator("select[aria-label='Select Hotel']")
        hotel_sel.select_option("neemaya-gandhidham")
        page.wait_for_timeout(400)

        date_input = page.locator("input[aria-label='Audit Date']")
        max_attr = date_input.get_attribute("max")
        today_iso = datetime.now().strftime("%Y-%m-%d")
        record("ContextBar Audit Date has max=today", max_attr == today_iso, f"max={max_attr}, today={today_iso}")

        # Verify 2026-12-24 is not in available dates datalist
        datalist_vals = page.locator("#audit-dates-list option").evaluate_all("els => els.map(e => e.value)")
        record("2026-12-24 absent from available dates", "2026-12-24" not in datalist_vals, f"dates={datalist_vals[:5]}")

        date_input.fill("2026-12-08")
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(600)
        shot(page, "v2_01_dashboard.png")

        # 3. Run New Audit Modal: Audit Date selector + report date check + future date block
        page.click("button:has-text('Run New Audit')")
        page.wait_for_selector("text=Automated Hotel Audit Pipeline Runner", timeout=5000)
        modal_date = page.locator("input[aria-label='Modal Audit Date']")
        record("Run New Audit modal has Audit Date selector", modal_date.is_visible())
        record("Modal Audit Date max=today", modal_date.get_attribute("max") == today_iso, f"max={modal_date.get_attribute('max')}")
        if modal_date.input_value() != "2026-12-08":
            modal_date.fill("2026-12-08")

        page.wait_for_selector("text=8 report(s) verified for 2026-12-08", timeout=10000)
        record("Modal verifies 8 reports match 2026-12-08", True)

        # Verify Server Report Upload (Channels 1-3) options inside Run New Audit modal
        modal_panel = page.locator("div.fixed.inset-0.z-50")
        upload_heading = modal_panel.locator("text=Server Report Upload (Channels 1–3)")
        record("Modal shows Server Report Upload (Channels 1-3)", upload_heading.is_visible())
        record("Modal shows Single Report, Multi-File Batch, Archive (.zip) options",
               modal_panel.locator("button:has-text('Single Report')").is_visible()
               and modal_panel.locator("button:has-text('Multi-File Batch')").is_visible()
               and modal_panel.locator("button:has-text('Archive (.zip)')").is_visible())

        modal_file_input = modal_panel.locator("input[aria-label='Upload PMS or POS Report File']")
        modal_panel.locator("button:has-text('Multi-File Batch')").click()
        record("Multi-File Batch enables multiple file selection in modal",
               modal_file_input.get_attribute("multiple") is not None)
        modal_panel.locator("button:has-text('Archive (.zip)')").click()
        record("Archive (.zip) restricts accept to .zip in modal",
               modal_file_input.get_attribute("accept") == ".zip")
        modal_panel.locator("button:has-text('Single Report')").click()
        shot(page, "v2_02_run_audit_modal.png")

        # Test uploading from inside modal: first with wrong date 2026-12-05 -> mismatch + 1-click switch
        rv_path = os.path.join(ROOT_DIR, "storage", "neemaya-gandhidham", "2026-12", "2026-12-08", "raw_reports", "Rate Variance Report Dece. 081226.xlsx")
        modal_date.fill("2026-12-05")
        page.wait_for_timeout(300)
        modal_file_input.set_input_files(rv_path)
        page.wait_for_selector("text=Switch Audit Date to 2026-12-08", timeout=10000)
        record("Modal upload rejects mismatched date & offers 1-click date switch", True)
        modal_panel.locator("button:has-text('Switch Audit Date to 2026-12-08')").click()
        page.wait_for_timeout(300)
        record("1-click switch updates modal Audit Date to 2026-12-08", modal_date.input_value() == "2026-12-08")

        # Now upload same valid report under matching date 2026-12-08 inside modal
        modal_file_input.set_input_files(rv_path)
        page.wait_for_selector("text=Stored 1 file(s)", timeout=10000)
        record("Modal upload succeeds for matching date 2026-12-08", True)

        # Toggle Light Theme momentarily and capture modal screenshot matching user theme
        page.evaluate("() => document.documentElement.classList.add('theme-light')")
        page.wait_for_timeout(150)
        shot(page, "v2_02b_run_audit_modal_light.png")
        page.evaluate("() => document.documentElement.classList.remove('theme-light')")

        # Test future date guard in modal UI
        modal_date.fill("2026-12-24")
        page.wait_for_selector("text=Future date blocked", timeout=3000)
        exec_disabled = page.locator("button:has-text('Execute Audit Pipeline')").is_disabled()
        record("Modal blocks future date 2026-12-24 & disables Execute", exec_disabled)

        # Restore valid date 2026-12-08 and execute audit pipeline
        modal_date.fill("2026-12-08")
        page.wait_for_selector("text=8 report(s) verified for 2026-12-08", timeout=5000)
        page.click("button:has-text('Execute Audit Pipeline')")
        page.wait_for_selector("text=Automated Hotel Audit Pipeline Runner", state="detached", timeout=10000)
        record("Execute Audit Pipeline succeeded for 2026-12-08", True)

        # 4. API Security & Validation Gates: Future Date + Report Date Mismatch (using context.request so browser console stays clean)
        r_future = context.request.post(
            f"{BASE_URL}/api/run-audit",
            data={"hotel_id": "neemaya-gandhidham", "date_start": "2026-12-24", "date_end": "2026-12-24"},
        )
        api_future = {"status": r_future.status, "body": r_future.json()}
        record("Backend /api/run-audit blocks future date 2026-12-24 (HTTP 400)",
               api_future["status"] == 400 and api_future["body"].get("code") == "FUTURE_DATE_BLOCKED",
               str(api_future))

        # Test /api/upload-report mismatch gate using real 08-12 file submitted under 2026-12-05
        rv_path = os.path.join(ROOT_DIR, "storage", "neemaya-gandhidham", "2026-12", "2026-12-08", "raw_reports", "Rate Variance Report Dece. 081226.xlsx")
        with open(rv_path, "rb") as f:
            b64_rv = base64.b64encode(f.read()).decode("ascii")
        r_mismatch = context.request.post(
            f"{BASE_URL}/api/upload-report",
            data={
                "hotel_id": "neemaya-gandhidham",
                "audit_date": "2026-12-05",
                "channel": "single",
                "files": [{"filename": "Rate Variance Report Dece. 081226.xlsx", "content_base64": b64_rv}],
            },
        )
        api_mismatch = {"status": r_mismatch.status, "body": r_mismatch.json()}
        record("Backend /api/upload-report rejects mismatched report date (08-12 under 05-12)",
               api_mismatch["status"] == 400 and api_mismatch["body"].get("code") == "DATE_MISMATCH" and api_mismatch["body"].get("detected_date") == "2026-12-08",
               str(api_mismatch))

        # 5. PMS Census -> Rate Variance Report (Zero false Non-Compliant!)
        page.click("button:has-text('PMS Census')")
        page.wait_for_selector("button:has-text('Rate Variance Report Dece. 081226.xlsx')", timeout=5000)
        page.click("button:has-text('Rate Variance Report Dece. 081226.xlsx')")
        page.wait_for_selector("text=0 flagged / 76 rows", timeout=5000)
        nc_count = page.locator("table tbody").locator("text=Non-Compliant").count()
        comp_count = page.locator("table tbody").locator("text=Compliant").count()
        record("Rate Variance has 0 false 'Non-Compliant' findings", nc_count == 0 and comp_count >= 10,
               f"non_compliant={nc_count}, compliant={comp_count}")
        shot(page, "v2_03_pms_census_rate_variance.png")

        # 6. Jump to Actual Excel from PMS Census & verify Excel Classic view
        page.locator("button:has-text('Actual Excel')").last.click()
        page.wait_for_selector("text=Actual Excel Spreadsheet Viewer", timeout=5000)
        page.wait_for_selector("table tbody tr", timeout=5000)
        row_count = page.locator("table tbody tr").count()
        has_dash_line = page.locator("table tbody tr td:has-text('--------------------')").count()
        record("Actual Excel loads structured spreadsheet without dashed ASCII lines",
               row_count >= 20 and has_dash_line == 0,
               f"rows={row_count}, dash_lines={has_dash_line}")
        shot(page, "v2_04_actual_excel.png")

        # 7. Settings & 'More Views & Tools' inside Settings
        page.click("button:has-text('Settings')")
        page.wait_for_selector("h2:has-text('Settings')", timeout=5000)
        record("Settings -> 4-Channel Ingestion still shows Server Report Upload",
               page.locator("h3:has-text('Server Report Upload (Channels 1–3)')").is_visible())
        shot(page, "v2_05_settings.png")

        page.click("button:has-text('More Views & Tools')")
        for sub_name, check_sel in [
            ("Master 37 Skills", "text=STATUTORY GST RECON"),
            ("Activity Log", "text=Activity"),
            ("Risk Heatmap", "text=Audit Risk Heatmap"),
            ("Group Compare", "text=Multi-Property Group Comparison"),
            ("Priority Queue", "text=Priority Action & Sign-Off Queue"),
        ]:
            page.locator("button", has_text=sub_name).click()
            page.wait_for_selector(check_sel, timeout=5000)
            record(f"Settings -> More -> {sub_name} renders live content", True)
        shot(page, "v2_06_settings_more_risk_heatmap.png")

        # 8. Persistence check across reload
        page.reload(wait_until="networkidle")
        page.wait_for_selector("header h1", timeout=10000)
        record("Authenticated session & updated UI persist after reload",
               page.locator("header h1").inner_text().strip() == "Audit")

        # 9. Mobile Viewport Check (393x852)
        mctx = browser.new_context(viewport={"width": 393, "height": 852})
        mpage = mctx.new_page()
        mpage.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        mpage.on("pageerror", lambda e: page_errors.append(str(e)))
        mpage.goto(BASE_URL, wait_until="networkidle")
        mpage.click("button:has-text('Sign In to Audit Suite')")
        mpage.wait_for_selector("button:has-text('Dashboard')", timeout=10000)
        overflow = mpage.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 2")
        record("Mobile (393x852) renders without horizontal overflow", not overflow)
        shot(mpage, "v2_07_mobile_dashboard.png")
        mpage.click("button:has-text('Run New Audit')")
        mpage.wait_for_selector("text=Server Report Upload (Channels 1–3)", timeout=5000)
        modal_overflow = mpage.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 2")
        record("Mobile Run New Audit modal + upload options fit without horizontal overflow", not modal_overflow)
        mctx.close()
        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(page_errors) == 0, f"Page errors: {page_errors}"
    assert len(http_5xx) == 0, f"HTTP 5xx errors: {http_5xx}"
    assert len(unexpected_4xx) == 0, f"Unexpected 4xx errors: {unexpected_4xx}"

    # Write APP_TEST_AUDIT_REPORT.md
    report_path = os.path.join(ROOT_DIR, "APP_TEST_AUDIT_REPORT.md")
    lines = [
        "# Nile Audit App — Playwright Verification Report",
        f"- **Date:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"- **Target URL:** {BASE_URL}",
        f"- **Console Errors:** {len(console_errors)} | **Page Errors:** {len(page_errors)} | **HTTP 5xx:** {len(http_5xx)}",
        "",
        "## Verified Checks (All Passed)",
        "| # | Check | Status | Details |",
        "|---|---|---|---|",
    ]
    for idx, (lbl, ok, det) in enumerate(results, 1):
        lines.append(f"| {idx} | {lbl} | {'PASS' if ok else 'FAIL'} | {det} |")
    lines += [
        "",
        "## Screenshots",
        "- `qa_screenshots/v2_01_dashboard.png`",
        "- `qa_screenshots/v2_02_run_audit_modal.png`",
        "- `qa_screenshots/v2_02b_run_audit_modal_light.png`",
        "- `qa_screenshots/v2_03_pms_census_rate_variance.png`",
        "- `qa_screenshots/v2_04_actual_excel.png`",
        "- `qa_screenshots/v2_05_settings.png`",
        "- `qa_screenshots/v2_06_settings_more_risk_heatmap.png`",
        "- `qa_screenshots/v2_07_mobile_dashboard.png`",
    ]
    with open(report_path, "w", encoding="utf-8") as rf:
        rf.write("\n".join(lines) + "\n")
    print(f"\nALL {len(results)} CHECKS PASSED! Report saved to {report_path}")


if __name__ == "__main__":
    run()
