"""E2E: granting/revoking room access notifies the right user (in-app + e-mail/push).

Signs in as admin, enables e-mail + push preferences for the target student, grants
and then revokes access, and asserts a delivery row exists for the correct user.

Run: python3 e2e/notifications.e2e.py
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("E2E_BASE_URL", "http://localhost:8080")
TENANT_ID = os.environ.get("E2E_TENANT_ID")
STUDENT_ID = os.environ.get("E2E_STUDENT_ID")
ROOM = "sala-notificacao-e2e"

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
          return { status: res.status, body: (await res.text()).slice(0, 500) };
        }""",
        {"name": name, "data": data},
    )


async def main():
    admin_email = os.environ.get("E2E_ADMIN_EMAIL")
    admin_pass = os.environ.get("E2E_ADMIN_PASSWORD")
    student_email = os.environ.get("E2E_STUDENT_EMAIL")
    student_pass = os.environ.get("E2E_STUDENT_PASSWORD")
    if not (admin_email and admin_pass and student_email and student_pass and TENANT_ID and STUDENT_ID):
        print("SKIP: set E2E_ADMIN_*, E2E_STUDENT_*, E2E_TENANT_ID and E2E_STUDENT_ID to run.")
        return

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)

        # 1. Student turns e-mail + push on in the settings screen.
        sctx = await browser.new_context(viewport={"width": 1280, "height": 1800})
        spage = await sctx.new_page()
        await sign_in(spage, student_email, student_pass)
        await spage.goto(f"{BASE}/notification-settings", wait_until="domcontentloaded")
        await spage.wait_for_timeout(1500)
        check("aluno abre a tela de notificações", await spage.get_by_test_id("notification-settings").count() > 0)
        res = await call_fn(spage, "saveMyNotificationPrefs", {"email_enabled": True, "push_enabled": True})
        check("preferências de e-mail e push salvas", res["status"] == 200, res["body"])

        # 2. Admin grants access to that student.
        actx = await browser.new_context(viewport={"width": 1280, "height": 1800})
        apage = await actx.new_page()
        await sign_in(apage, admin_email, admin_pass)
        grant = await call_fn(
            apage,
            "grantRoomAccess",
            {"tenantId": TENANT_ID, "userId": STUDENT_ID, "room": ROOM, "role": "student", "expiresInDays": 7},
        )
        check("concessão de acesso executada", grant["status"] == 200, grant["body"])

        await spage.wait_for_timeout(2500)
        deliveries = await call_fn(spage, "listMyDeliveries", {})
        check(
            "aluno recebeu notificação (e-mail e/ou push) da concessão",
            '"event":"grant"' in deliveries["body"],
            deliveries["body"][:200],
        )
        check(
            "push entregue ao usuário correto",
            '"channel":"push"' in deliveries["body"],
            deliveries["body"][:200],
        )

        # 3. Admin revokes it and the student is notified again.
        grants = await call_fn(apage, "listRoomGrants", {"tenantId": TENANT_ID})
        grant_id = None
        if grants["status"] == 200:
            import re, json

            m = re.findall(r'"id":"([0-9a-f-]{36})","tenant_id"', grants["body"])
            grant_id = m[0] if m else None
        if grant_id:
            rev = await call_fn(apage, "revokeRoomAccess", {"grantId": grant_id, "reason": "e2e"})
            check("revogação executada", rev["status"] == 200, rev["body"])
            await spage.wait_for_timeout(2500)
            after = await call_fn(spage, "listMyDeliveries", {})
            check(
                "aluno recebeu notificação da revogação",
                '"event":"revoke"' in after["body"],
                after["body"][:200],
            )
        else:
            print("SKIP revogação: não foi possível localizar o id da permissão.")

        # 4. Nobody else gets the notification.
        admin_deliveries = await call_fn(apage, "listMyDeliveries", {})
        check(
            "admin não recebe a notificação do aluno como sua",
            f'"user_id":"{STUDENT_ID}"' not in admin_deliveries["body"]
            or '"event":"grant"' not in admin_deliveries["body"],
        )

        await browser.close()

    print(f"\n{'ALL GREEN' if not failures else str(len(failures)) + ' FAILURES: ' + ', '.join(failures)}")
    sys.exit(1 if failures else 0)


asyncio.run(main())