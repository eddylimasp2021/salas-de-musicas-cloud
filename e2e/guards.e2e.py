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

# Expected access by role for the role-gated routes.
ROLE_MATRIX = {
    "student": {"/ai": True, "/whiteboard": True, "/video-feedback": True,
                "/studio": False, "/experimental": False},
    "teacher": {"/ai": True, "/whiteboard": True, "/video-feedback": True,
                "/studio": True, "/experimental": True},
    "admin":   {"/ai": True, "/whiteboard": True, "/video-feedback": True,
                "/studio": True, "/experimental": True},
}

failures = []

def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail else ""))
    if not cond:
        failures.append(name)

async def settle(page, path):
    await page.goto(BASE + path, wait_until="domcontentloaded")
    try:
        await page.wait_for_url("**/auth", timeout=10000)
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
            # First: the "Acesso restrito" screen must render before the redirect.
            await page.goto(BASE + path, wait_until="domcontentloaded")
            try:
                await page.wait_for_selector("[data-testid=access-denied]", timeout=12000)
                variant = await page.locator("[data-testid=access-denied]").get_attribute("data-variant")
            except Exception:
                variant = None
            check(f"logged-out {path} shows Acesso restrito", variant == "unauthenticated", str(variant))
            # Then: it must land on /auth.
            try:
                await page.wait_for_url("**/auth", timeout=10000)
            except Exception:
                pass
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

        # --- role matrix (needs seeded test users) ---
        for role in ROLE_MATRIX:
            email = os.environ.get(f"E2E_{role.upper()}_EMAIL")
            password = os.environ.get(f"E2E_{role.upper()}_PASSWORD")
            if not (email and password):
                print(f"SKIP role matrix for {role} (set E2E_{role.upper()}_EMAIL / _PASSWORD)")
                continue
            ctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
            page = await ctx.new_page()
            await page.goto(BASE + "/auth", wait_until="domcontentloaded")
            await page.get_by_label("Email").first.fill(email)
            await page.get_by_label("Senha").first.fill(password)
            await page.get_by_role("button", name="Entrar").first.click()
            try:
                await page.wait_for_url("**/dashboard", timeout=10000)
            except Exception:
                check(f"{role} login", False, page.url)
                await ctx.close()
                continue
            check(f"{role} login", True)
            for path, allowed in ROLE_MATRIX[role].items():
                await settle(page, path)
                denied = await page.locator("[data-testid=access-denied]").count() > 0
                redirected = "/auth" in page.url
                got = not denied and not redirected
                check(f"{role} {path} {'allowed' if allowed else 'blocked'}",
                      got == allowed,
                      f"denied={denied} url={page.url}")
                if not allowed:
                    variant = await page.locator("[data-testid=access-denied]").first.get_attribute(
                        "data-variant") if denied else None
                    check(f"{role} {path} shows role Acesso restrito", variant == "role", str(variant))
                    link = await page.get_by_role("link", name="Solicitar acesso").count()
                    check(f"{role} {path} offers Solicitar acesso", link > 0)
            await ctx.close()

        await browser.close()

    print(f"\n{'ALL PASSED' if not failures else 'FAILURES: ' + ', '.join(failures)}")
    sys.exit(1 if failures else 0)

asyncio.run(main())
