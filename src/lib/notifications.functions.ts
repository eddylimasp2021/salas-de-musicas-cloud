import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type NotificationPrefs = {
  email_enabled: boolean;
  push_enabled: boolean;
  events: Record<string, boolean>;
};

const DEFAULT_EVENTS = {
  approved: true,
  rejected: true,
  grant: true,
  renew: true,
  expire: true,
  revoke: true,
};

export const getMyNotificationPrefs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await (context.supabase as any)
      .from("notification_prefs")
      .select("email_enabled, push_enabled, events")
      .eq("user_id", context.userId)
      .maybeSingle();
    return {
      email_enabled: data?.email_enabled ?? true,
      push_enabled: data?.push_enabled ?? false,
      events: { ...DEFAULT_EVENTS, ...(data?.events ?? {}) },
    } as NotificationPrefs;
  });

export const saveMyNotificationPrefs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: Partial<NotificationPrefs>) => input)
  .handler(async ({ data, context }) => {
    const events = { ...DEFAULT_EVENTS, ...(data.events ?? {}) };
    const { error } = await (context.supabase as any).from("notification_prefs").upsert(
      {
        user_id: context.userId,
        email_enabled: Boolean(data.email_enabled),
        push_enabled: Boolean(data.push_enabled),
        events,
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function assertAdmin(context: any) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!isAdmin) throw new Error("Apenas administradores podem gerenciar o provedor de e-mail.");
}

export const getEmailProviderSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data } = await (context.supabase as any)
      .from("email_provider_settings")
      .select("*")
      .eq("id", "global")
      .maybeSingle();
    return {
      provider: data?.provider ?? "lovable",
      from_name: data?.from_name ?? "Salas de Aula Online",
      from_email: data?.from_email ?? "",
      reply_to: data?.reply_to ?? "",
      notifications_enabled: data?.notifications_enabled ?? true,
      resend_key: Boolean(process.env.RESEND_API_KEY),
      brevo_key: Boolean(process.env.BREVO_API_KEY),
    };
  });

export const saveEmailProviderSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      provider: string;
      from_name: string;
      from_email: string;
      reply_to?: string;
      notifications_enabled: boolean;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const email = (data.from_email ?? "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("E-mail remetente inválido.");
    const { error } = await (context.supabase as any).from("email_provider_settings").upsert(
      {
        id: "global",
        provider: ["lovable", "resend", "brevo"].includes(data.provider) ? data.provider : "lovable",
        from_name: (data.from_name ?? "").slice(0, 80) || "Salas de Aula Online",
        from_email: email || null,
        reply_to: (data.reply_to ?? "").trim() || null,
        notifications_enabled: Boolean(data.notifications_enabled),
        updated_by: context.userId,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Sends a sample permission notification (e-mail + push) to a chosen user. */
export const sendTestNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { email?: string }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const target = (data.email ?? "").trim().toLowerCase();
    let userId = context.userId;

    if (target) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: list } = await (supabaseAdmin as any).auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });
      const found = (list?.users ?? []).find(
        (u: any) => (u.email ?? "").toLowerCase() === target,
      );
      if (!found) throw new Error("Nenhum usuário encontrado com este e-mail.");
      userId = found.id;
    }

    const { notifyUser } = await import("./notifications.server");
    const res = await notifyUser({
      userId,
      event: "test",
      title: "Teste de notificação de permissões",
      body: "Este é um envio de teste. Se você recebeu esta mensagem, as notificações de aprovações, recusas, expirações e renovações estão funcionando.",
      link: "/notification-settings",
      metadata: { test: true, actor: context.userId },
    });
    return res;
  });

export const listMyDeliveries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await (context.supabase as any)
      .from("notification_deliveries")
      .select(
        "id, event, channel, status, to_email, subject, error, attempts, max_attempts, next_attempt_at, last_attempt_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(50);
    return data ?? [];
  });

/** Renderiza o template premium para inspeção/testes (admin). */
export const previewPermissionEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { event?: string; title?: string; body?: string; link?: string }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { renderPermissionEmail } = await import("./notifications.server");
    const link = data.link ?? "/access-requests";
    const base = process.env.APP_PUBLIC_URL ?? "https://salasdeaulasonline.lovable.app";
    const html = renderPermissionEmail({
      event: (data.event as any) ?? "grant",
      title: data.title ?? "Acesso concedido",
      body: data.body ?? "Seu acesso à sala foi liberado.",
      ctaUrl: `${base}${link}`,
      fromName: "Salas de Aula Online",
    });
    return { html, ctaUrl: `${base}${link}`, link };
  });

/** Força uma nova tentativa imediata de um envio com falha (admin). */
export const retryDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { attemptDelivery } = await import("./notifications.server");
    return (await attemptDelivery(supabaseAdmin as any, data.id)) ?? { status: "not_found" };
  });

/** Reprocessa manualmente a fila inteira (admin). */
export const runEmailQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { processEmailQueue } = await import("./notifications.server");
    return await processEmailQueue(50);
  });