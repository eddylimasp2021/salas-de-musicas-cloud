/** Server-only notification fan-out: in-app + e-mail + push, honouring user preferences. */

export type NotifyEvent =
  | "approved"
  | "rejected"
  | "grant"
  | "renew"
  | "expire"
  | "revoke"
  | "test";

export type NotifyInput = {
  userId: string;
  event: NotifyEvent;
  title: string;
  body: string;
  link?: string;
  type?: "system" | "alert";
  inApp?: boolean;
  metadata?: Record<string, unknown>;
};

const EVENT_LABEL: Record<NotifyEvent, string> = {
  approved: "Solicitação aprovada",
  rejected: "Solicitação recusada",
  grant: "Acesso concedido",
  renew: "Acesso renovado",
  expire: "Acesso expirado",
  revoke: "Acesso removido",
  test: "Notificação de teste",
};

const ACCENT: Record<NotifyEvent, string> = {
  approved: "#10b981",
  rejected: "#f43f5e",
  grant: "#22d3ee",
  renew: "#8b5cf6",
  expire: "#f59e0b",
  revoke: "#f43f5e",
  test: "#6366f1",
};

/** Premium branded HTML template used for every permission e-mail. */
export function renderPermissionEmail(input: {
  event: NotifyEvent;
  title: string;
  body: string;
  ctaUrl: string;
  fromName: string;
}) {
  const accent = ACCENT[input.event] ?? "#6366f1";
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(input.title)}</title></head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.body)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border:1px solid #e5e7eb;border-radius:18px;overflow:hidden;">
        <tr><td style="height:6px;background:${accent};"></td></tr>
        <tr><td style="padding:32px 32px 8px 32px;">
          <p style="margin:0 0 6px 0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${accent};font-weight:700;">${escapeHtml(EVENT_LABEL[input.event])}</p>
          <h1 style="margin:0;font-size:24px;line-height:1.25;color:#0f172a;">${escapeHtml(input.title)}</h1>
        </td></tr>
        <tr><td style="padding:12px 32px 4px 32px;">
          <p style="margin:0;font-size:15px;line-height:1.7;color:#334155;">${escapeHtml(input.body)}</p>
        </td></tr>
        <tr><td style="padding:24px 32px 8px 32px;">
          <a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:12px;">Abrir na plataforma</a>
        </td></tr>
        <tr><td style="padding:24px 32px 32px 32px;">
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 16px 0;" />
          <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">${escapeHtml(input.fromName)} — você recebe este aviso porque as notificações de permissões estão ativas na sua conta. Ajuste as preferências em Configurações de notificações.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function escapeHtml(s: string) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

const BACKOFF_MINUTES = [1, 5, 15, 60, 180];

export function backoffMinutes(attempt: number) {
  return BACKOFF_MINUTES[Math.min(attempt, BACKOFF_MINUTES.length) - 1] ?? 180;
}

async function sendEmail(
  settings: any,
  to: string,
  subject: string,
  html: string,
): Promise<{ status: string; error?: string }> {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const provider = settings?.provider ?? "lovable";
  const from = settings?.from_email;
  if (!from) return { status: "skipped", error: "Remetente não configurado (domínio de e-mail pendente)." };

  try {
    if (provider === "resend" && process.env.RESEND_API_KEY && lovableKey) {
      const res = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": process.env.RESEND_API_KEY,
        },
        body: JSON.stringify({
          from: `${settings.from_name ?? "Notificações"} <${from}>`,
          to: [to],
          subject,
          html,
          ...(settings.reply_to ? { reply_to: settings.reply_to } : {}),
        }),
      });
      if (!res.ok) return { status: "failed", error: `[${res.status}] ${(await res.text()).slice(0, 300)}` };
      return { status: "sent" };
    }

    if (provider === "brevo" && process.env.BREVO_API_KEY && lovableKey) {
      const res = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": process.env.BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: { name: settings.from_name ?? "Notificações", email: from },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
      });
      if (!res.ok) return { status: "failed", error: `[${res.status}] ${(await res.text()).slice(0, 300)}` };
      return { status: "sent" };
    }

    return {
      status: "skipped",
      error: "Envio de e-mail indisponível: conclua a verificação do domínio de e-mail do projeto.",
    };
  } catch (e: any) {
    return { status: "failed", error: String(e?.message ?? e).slice(0, 300) };
  }
}

/**
 * Writes the in-app notification and dispatches e-mail/push according to the
 * user's preferences. Every attempt is recorded in notification_deliveries.
 */
export async function notifyUser(input: NotifyInput) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;
  const link = input.link ?? "/access-requests";

  if (input.inApp !== false) {
    await admin.from("user_notifications").insert({
      user_id: input.userId,
      type: input.type ?? "system",
      title: input.title,
      body: input.body,
      link,
    });
  }

  const [{ data: prefs }, { data: settings }] = await Promise.all([
    admin.from("notification_prefs").select("*").eq("user_id", input.userId).maybeSingle(),
    admin.from("email_provider_settings").select("*").eq("id", "global").maybeSingle(),
  ]);

  const events = (prefs?.events ?? {}) as Record<string, boolean>;
  const eventAllowed = input.event === "test" ? true : events[input.event] !== false;
  const emailOn = (prefs?.email_enabled ?? true) && settings?.notifications_enabled !== false && eventAllowed;
  const pushOn = Boolean(prefs?.push_enabled) && eventAllowed;

  const rows: any[] = [];
  let queuedEmailId: string | null = null;

  if (emailOn) {
    let email: string | null = null;
    try {
      const { data } = await admin.auth.admin.getUserById(input.userId);
      email = data?.user?.email ?? null;
    } catch {
      email = null;
    }
    const subject = `${EVENT_LABEL[input.event]} — ${input.title}`;
    if (!email) {
      rows.push({
        user_id: input.userId,
        event: input.event,
        channel: "email",
        status: "skipped",
        subject,
        body: input.body,
        error: "Usuário sem e-mail cadastrado.",
        metadata: input.metadata ?? {},
      });
    } else {
      const html = renderPermissionEmail({
        event: input.event,
        title: input.title,
        body: input.body,
        ctaUrl: `${process.env.APP_PUBLIC_URL ?? "https://salasdeaulasonline.lovable.app"}${link}`,
        fromName: settings?.from_name ?? "Salas de Aula Online",
      });
      // Enfileira primeiro: a linha é a unidade de trabalho da fila com re-tentativas.
      const { data: queued } = await admin
        .from("notification_deliveries")
        .insert({
          user_id: input.userId,
          event: input.event,
          channel: "email",
          status: "pending",
          to_email: email,
          subject,
          body: input.body,
          html,
          link,
          attempts: 0,
          next_attempt_at: new Date().toISOString(),
          metadata: input.metadata ?? {},
        })
        .select("id")
        .maybeSingle();
      queuedEmailId = queued?.id ?? null;
      if (queuedEmailId) await attemptDelivery(admin, queuedEmailId);
    }
  }

  if (pushOn) {
    // The browser client listens to this row (realtime) and raises a Web Notification.
    rows.push({
      user_id: input.userId,
      event: input.event,
      channel: "push",
      status: "queued",
      subject: input.title,
      body: input.body,
      metadata: { ...(input.metadata ?? {}), link },
    });
  }

  if (rows.length) await admin.from("notification_deliveries").insert(rows);
  return {
    email: emailOn,
    push: pushOn,
    deliveries: rows.length + (queuedEmailId ? 1 : 0),
    queuedEmailId,
  };
}

/** Executa uma tentativa de envio e atualiza o status/agenda a próxima com backoff. */
export async function attemptDelivery(admin: any, id: string) {
  const { data: row } = await admin
    .from("notification_deliveries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!row || row.channel !== "email") return null;

  const { data: settings } = await admin
    .from("email_provider_settings")
    .select("*")
    .eq("id", "global")
    .maybeSingle();

  const attempt = (row.attempts ?? 0) + 1;
  const res = await sendEmail(settings, row.to_email, row.subject ?? "", row.html ?? row.body ?? "");

  let status = res.status;
  let nextAttemptAt: string | null = null;

  if (res.status === "failed") {
    if (attempt < (row.max_attempts ?? 5)) {
      status = "retrying";
      nextAttemptAt = new Date(Date.now() + backoffMinutes(attempt) * 60000).toISOString();
    } else {
      status = "dead_letter";
    }
  }

  await admin
    .from("notification_deliveries")
    .update({
      status,
      attempts: attempt,
      last_attempt_at: new Date().toISOString(),
      next_attempt_at: nextAttemptAt,
      error: res.error ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return { status, attempt, error: res.error ?? null, nextAttemptAt };
}

/** Reprocessa a fila: pega envios pendentes/em re-tentativa cuja hora chegou. */
export async function processEmailQueue(limit = 25) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;
  const { data: due } = await admin
    .from("notification_deliveries")
    .select("id")
    .in("status", ["pending", "retrying"])
    .lte("next_attempt_at", new Date().toISOString())
    .order("next_attempt_at", { ascending: true })
    .limit(limit);

  const results: any[] = [];
  for (const r of due ?? []) results.push({ id: r.id, ...(await attemptDelivery(admin, r.id)) });
  return { processed: results.length, results };
}