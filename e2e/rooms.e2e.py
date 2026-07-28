"""E2E: studio room (realtime) access per role.

For each role (student / teacher / admin) it signs in with the credentials in
E2E_<ROLE>_EMAIL / E2E_<ROLE>_PASSWORD, opens /studio, tries to enter the room
and asserts the realtime channel only opens when the role is allowed.

Run: python3 e2e/rooms.e2e.py   (dev server on http://localhost:8080)
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("E2E_BASE_URL", "http://localhost:8080")

# role -> may open a studio room
EXPECTED = {"student": False, "teacher": True, "admin": True}

failures = []


def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail else ""))
    if not cond:
        failures.append(name)


async def sign_in(page, email, password):
    await page.goto(f"{BASE}/auth", wait_until="domcontentloaded")
    await page.get_by_label("Email").first.fill(email)
    await page.get_by_label("Senha").first.fill(password)
    await page.get_by_role("button", name="Entrar").first.click()
    await page.wait_for_timeout(2500)


async def run_role(browser, role, email, password):
    ctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
    page = await ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    await sign_in(page, email, password)
    await page.goto(f"{BASE}/studio", wait_until="domcontentloaded")
    await page.wait_for_timeout(1500)

    denied_screen = await page.get_by_test_id("access-denied").count()
    if not EXPECTED[role]:
        check(f"{role}: /studio blocked", denied_screen > 0 or "/auth" in page.url, page.url)
        await ctx.close()
        return

    check(f"{role}: /studio allowed", denied_screen == 0, page.url)

    # Try to open the room -> realtime channel must subscribe.
    try:
        await page.get_by_role("button", name="Iniciar").first.click()
    except Exception:
        pass
    await page.wait_for_timeout(4000)

    opened = await page.evaluate(
        "() => !!document.querySelector('video') && !document.body.innerText.includes('Acesso negado')"
    )
    check(f"{role}: realtime room opened", opened)
    await ctx.close()


async def main():
    creds = {
        r: (os.environ.get(f"E2E_{r.upper()}_EMAIL"), os.environ.get(f"E2E_{r.upper()}_PASSWORD"))
        for r in EXPECTED
    }
    if not any(e and p for e, p in creds.values()):
        print("SKIP: set E2E_STUDENT_EMAIL/PASSWORD, E2E_TEACHER_*, E2E_ADMIN_* to run room tests.")
        return
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        for role, (email, password) in creds.items():
            if not (email and password):
                print(f"SKIP {role}: no credentials")
                continue
            await run_role(browser, role, email, password)
        await browser.close()
    print(f"\n{'ALL GREEN' if not failures else str(len(failures)) + ' FAILURES: ' + ', '.join(failures)}")
    sys.exit(1 if failures else 0)


asyncio.run(main())
