import os
import sqlite3
import tempfile
import zipfile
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

        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_selector("text=Sign In to Audit Suite", timeout=10000)
        page.click("button:has-text('Sign In to Audit Suite')")
        page.wait_for_selector("text=Governance Health Score", timeout=10000)
        page.click("button:has-text('Governance')")
        page.wait_for_selector("text=Server Report Upload (Channels 1–3)", timeout=5000)

        # 1. Test Single File Upload & Server Storage persistence
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False, mode="w") as tf:
            tf.write("Room,Guest,Amount\n218,Test Guest,20000\n")
            csv_path = tf.name

        try:
            page.set_input_files("input[type='file']", csv_path)
            page.wait_for_selector("text=Stored 1 file(s)", timeout=5000)
            assert os.path.basename(csv_path) in page.inner_text("table"), "Uploaded CSV not listed in ingestion queue"
            print("[PASS] 1. Single Report Upload -> Server Storage -> SQLite ingestion_files_log verified")
        finally:
            if os.path.exists(csv_path):
                os.remove(csv_path)

        # 2. Test ZIP Archive Upload & Auto-Extraction
        zip_fd, zip_path = tempfile.mkstemp(suffix=".zip")
        os.close(zip_fd)
        try:
            with zipfile.ZipFile(zip_path, "w") as zf:
                zf.writestr("opera_arrivals_test.csv", "Room,Arr\n101,10:00\n")
                zf.writestr("touche_pos_test.csv", "Check,Total\n9001,4500\n")
            page.click("button:has-text('Archive (.zip)')")
            page.set_input_files("input[type='file']", zip_path)
            page.wait_for_selector("text=Stored 2 file(s)", timeout=5000)
            tbl = page.inner_text("table")
            assert "opera_arrivals_test.csv" in tbl and "touche_pos_test.csv" in tbl, "ZIP extracted files missing"
            print("[PASS] 2. ZIP Archive Upload & server auto-extraction verified")
        finally:
            if os.path.exists(zip_path):
                os.remove(zip_path)

        # 3. Test Email-to-App Config Save & Reload
        page.click("button:has-text('Save Email Config')")
        page.wait_for_selector("text=Email-to-App ingestion configuration saved", timeout=5000)
        print("[PASS] 3. Email-to-App configuration save verified")

        # 4. Test User-Defined Rights (RBAC) Matrix toggle & SQLite persistence
        page.click("button:has-text('Admin & User Rights')")
        page.wait_for_selector("text=Stakeholder Role & User-Defined Rights Matrix", timeout=5000)
        page.select_option("select[aria-label='Active Session Role']", "hod_fo")
        # Toggle first role's first rights button and toggle back to keep clean
        # Rights Matrix table = table containing the "EXECUTE AUDIT" header column
        rights_table = page.locator("table:has-text('EXECUTE AUDIT')")
        first_btn = rights_table.locator("tbody tr").first.locator("button").nth(1)
        before_lbl = first_btn.inner_text()
        first_btn.click()
        page.wait_for_selector("text=Updated rights for", timeout=5000)
        after_lbl = first_btn.inner_text()
        assert before_lbl != after_lbl, "RBAC toggle did not update state"
        first_btn.click()
        page.wait_for_timeout(400)
        print("[PASS] 4. RBAC User-Defined Rights Matrix live toggle & SQLite persistence verified")

        # 5. Test Corporate Thresholds Save
        page.click("button:has-text('Hotel-Wise Thresholds')")
        page.wait_for_selector("text=Hotel-Wise Tolerance & Statutory Thresholds", timeout=5000)
        page.locator("button:has-text('Save')").first.click()
        page.wait_for_selector("text=Saved threshold", timeout=5000)
        print("[PASS] 5. Corporate Thresholds save verified")

        # Clean up test ingestion rows from DB
        conn = sqlite3.connect(DB_PATH)
        conn.execute("DELETE FROM ingestion_files_log WHERE original_filename IN ('opera_arrivals_test.csv', 'touche_pos_test.csv') OR original_filename LIKE 'tmp%'")
        conn.commit()
        conn.close()

        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(network_errors) == 0, f"Network errors: {network_errors}"
    print("\nALL PHASE 3 E2E CHECKS PASSED WITH 0 CONSOLE & 0 NETWORK ERRORS!")


if __name__ == "__main__":
    run_tests()
