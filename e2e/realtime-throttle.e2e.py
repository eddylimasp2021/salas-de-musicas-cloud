"""E2E: rate limiting applied to realtime/streaming (LiveKit/Socket.IO-style) handshakes.

Signs in per role, repeatedly reports refused streaming handshakes and asserts the
backend starts blocking, and that the studio UI shows the remaining block time.

Run: python3 e2e/realtime-throttle.e2e.py   (dev server on http://localhost:8080)
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("E2E_BASE_URL", "http://localhost:8080")
ATTEMPTS = 8
ROLES = ["student", "teacher", "admin"]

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


async def hammer_stream(page, attempts):
    """Simulate repeated refused realtime handshakes for a bogus school/room."""
    return await page.evaluate(
        """async (n) => {
          const out = [];
          for (let i = 0; i < n; i++) {
            const res = await fetch('/_serverFn/reportStreamDenied', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ data: {
                tenantId: '00000000-0000-0000-0000-000000000000',
                roomCode: 'sala-live',
                reason: 'e2e handshake recusado',
              }}),
            });
            out.push((await res.text()).slice(0, 300));
          }
          return out;
        }""",
        attempts,
    )


async def run_role(browser, role, email, password):
    ctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
    page = await ctx.new_page()
    await sign_in(page, email, password)

    await page.goto(f"{BASE}/studio", wait_until="domcontentloaded")
    await page.wait_for_timeout(1500)

    msgs = await hammer_stream(page, ATTEMPTS)
    blocked = any('"blocked":true' in m or "Muitas tentativas" in m for m in msgs)
    check(f"{role}: handshake de streaming entra no bloqueio progressivo", blocked,
          msgs[-1] if msgs else "")

    # The studio page must surface the remaining time of the block.
    await page.reload(wait_until="domcontentloaded")
    await page.wait_for_timeout(2000)
    banner = page.get_by_test_id("studio-block-banner")
    visible = await banner.count() > 0
    text = (await banner.first.inner_text()) if visible else ""
    check(f"{role}: studio mostra o tempo restante do bloqueio", visible and "Tente novamente" in text, text[:120])

    await ctx.close()


async def main():
    creds = {
        r: (os.environ.get(f"E2E_{r.upper()}_EMAIL"), os.environ.get(f"E2E_{r.upper()}_PASSWORD"))
        for r in ROLES
    }
    if not any(e and p for e, p in creds.values()):
        print("SKIP: set E2E_STUDENT_EMAIL/PASSWORD, E2E_TEACHER_*, E2E_ADMIN_* to run this suite.")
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