"""E2E: valida o template do e-mail de permissoes (variaveis) e o CTA.

Run: python3 e2e/email-content.e2e.py
"""
import asyncio, os, sys, re
from urllib.parse import urlparse
from playwright.async_api import async_playwright

BASE = os.environ.get("E2E_BASE_URL", "http://localhost:8080")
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


async def call_fn(page, name, data):
    return await page.evaluate(
        """async ({ name, data }) => {
          const res = await fetch('/_serverFn/' + name, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ data }),
          });
          return { status: res.status, body: await res.text() };
        }""",
        {"name": name, "data": data},
    )


async def main():
    admin_email = os.environ.get("E2E_ADMIN_EMAIL")
    admin_pass = os.environ.get("E2E_ADMIN_PASSWORD")
    if not (admin_email and admin_pass):
        print("SKIP: defina E2E_ADMIN_EMAIL e E2E_ADMIN_PASSWORD.")
        return

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
        page = await ctx.new_page()
        await sign_in(page, admin_email, admin_pass)

        title = "Acesso concedido — sala violao-1"
        body = "Seu acesso a sala violao-1 foi liberado ate 30/12."
        link = "/permissions-audit"
        res = await call_fn(
            page,
            "previewPermissionEmail",
            {"event": "grant", "title": title, "body": body, "link": link},
        )
        check("preview do template respondeu", res["status"] == 200, res["body"][:200])
        html = res["body"]

        check("titulo renderizado no template", title.split(" —")[0] in html)
        check("corpo renderizado no template", "violao-1" in html)
        check("rotulo do evento presente", "Acesso concedido" in html)
        check("CTA presente", "Abrir na plataforma" in html)
        check("rodape de preferencias presente", "prefer" in html.lower())

        m = re.search(r'"ctaUrl":"([^"]+)"', html)
        cta = m.group(1).replace("\\u002F", "/") if m else ""
        check("CTA aponta para a tela correta", cta.endswith(link), cta)

        # O CTA navega para a tela certa do usuario.
        path = urlparse(cta).path or link
        await page.goto(f"{BASE}{path}", wait_until="domcontentloaded")
        await page.wait_for_timeout(2000)
        check("CTA abre a tela do usuario", path in page.url and "/auth" not in page.url, page.url)

        # Fila: status por tentativa fica registrado.
        q = await call_fn(page, "runEmailQueue", {})
        check("fila de re-tentativas executou", q["status"] == 200, q["body"][:200])
        d = await call_fn(page, "listMyDeliveries", {})
        check("historico expoe contador de tentativas", '"attempts"' in d["body"], d["body"][:200])

        await browser.close()

    print(f"\n{'ALL GREEN' if not failures else str(len(failures)) + ' FAILURES: ' + ', '.join(failures)}")
    sys.exit(1 if failures else 0)


asyncio.run(main())
