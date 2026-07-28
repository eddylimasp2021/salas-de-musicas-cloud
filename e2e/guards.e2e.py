"""E2E: session guards on protected vs public routes.

Run: python3 e2e/guards.e2e.py  (dev server must be on http://localhost:8080)
If LOVABLE_BROWSER_SUPABASE_* env vars are present, the signed-in pass runs too.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("E2E_BASE_URL", "http://localhost:8080")
PROTECTED = ["/studio", "/ai", "/whiteboard", "/video-feedback", "/experimental",
             "/dashboard", "/schools", "/courses", "/certificates", "/billing"]
PUBLIC = ["/", "/auth", "/tools/circle-of-fifths", "/tools/metronome"]

failures = []

def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail else ""))
    if not cond:
        failures.append(name)

async def settle(page, path):
    await page.goto(BASE + path, wait_until="domcontentloaded")
    try:
        await page.wait_for_url("**/auth", timeout=4000)
    except Exception:
        pass
    await page.wait_for_timeout(400)

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)

        # --- logged out ---
        ctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
        page = await ctx.new_page()
        for path in PROTECTED:
            await settle(page, path)
            check(f"logged-out {path} -> /auth", "/auth" in page.url, page.url)
        for path in PUBLIC:
            await settle(page, path)
            check(f"public {path} stays", page.url.rstrip("/").endswith(path.rstrip("/")) or path == "/", page.url)
        await ctx.close()

        # --- logged in (optional) ---
        sess = os.environ.get("LOVABLE_BROWSER_SUPABASE_SESSION_JSON")
        key = os.environ.get("LOVABLE_BROWSER_SUPABASE_STORAGE_KEY")
        cookies = os.environ.get("LOVABLE_BROWSER_SUPABASE_COOKIES_JSON")
        if sess and key:
            ctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
            if cookies:
                cs = json.loads(cookies)
                for c in cs:
                    c["url"] = BASE
                await ctx.add_cookies(cs)
            page = await ctx.new_page()
            await page.goto(BASE, wait_until="domcontentloaded")
            await page.evaluate(
                f"window.localStorage.setItem({json.dumps(key)}, {json.dumps(sess)})"
            )
            for path in PROTECTED:
                await settle(page, path)
                denied = await page.locator("[data-testid=access-denied]").count()
                ok = "/auth" not in page.url
                check(f"logged-in {path} allowed or role-gated", ok,
                      f"{page.url}{' (access denied screen)' if denied else ''}")
            await ctx.close()
        else:
            print("SKIP signed-in pass (no session env)")

        await browser.close()

    print(f"\n{'ALL PASSED' if not failures else 'FAILURES: ' + ', '.join(failures)}")
    sys.exit(1 if failures else 0)

asyncio.run(main())
