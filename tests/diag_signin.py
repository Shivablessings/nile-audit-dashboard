from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page()
    pg.on('console', lambda msg: print('CONSOLE:', msg.type, msg.text) if msg.type == 'error' else None)
    pg.on('pageerror', lambda err: print('PAGE ERROR:', err))
    pg.goto('http://localhost:5196')
    pg.click("button:has-text('Sign In to Audit Suite')")
    pg.wait_for_timeout(2000)
    print('URL:', pg.url)
    print('Title:', pg.title())
    print('Body text:', pg.inner_text('body')[:1500])
    b.close()
