import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);
const RESEND_KEY = Deno.env.get("RESEND_API_KEY");

function percentile(arr: number[], p: number) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

async function sendEmail(to: string, subject: string, html: string) {
  if (!RESEND_KEY) return { ok: false, error: "RESEND_API_KEY not configured" };
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_KEY}` },
      body: JSON.stringify({
        from: "Sonata Alerts <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
    });
    if (!r.ok) return { ok: false, error: `${r.status} ${await r.text()}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

async function postWebhook(url: string, payload: any) {
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Sonata-Alert": "webhook-logs" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) return { ok: false, error: `${r.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

serve(async (req) => {
  if (req.method !== "POST" && req.method !== "GET")
    return new Response("Method not allowed", { status: 405 });

  // Permite trigger manual via body { tenant_id }
  let onlyTenant: string | null = null;
  try {
    const body = await req.json();
    onlyTenant = body?.tenant_id ?? null;
  } catch {}

  const { data: settingsList } = await supabase
    .from("tenant_alert_settings")
    .select("*")
    .or("email_enabled.eq.true,webhook_enabled.eq.true");

  const list = (settingsList || []).filter((s) => !onlyTenant || s.tenant_id === onlyTenant);
  const summary: any[] = [];

  for (const s of list) {
    const winMs = (s.evaluation_window_minutes || 60) * 60_000;
    const since = new Date(Date.now() - winMs).toISOString();

    const { data: logs } = await supabase
      .from("webhook_logs")
      .select("event_type,status,processing_ms,created_at")
      .eq("tenant_id", s.tenant_id)
      .gte("created_at", since);

    if (!logs || logs.length === 0) continue;

    // Agrupa por evento
    const byType = new Map<string, { count: number; failed: number; durations: number[] }>();
    for (const l of logs) {
      const k = l.event_type || "unknown";
      const cur = byType.get(k) || { count: 0, failed: 0, durations: [] };
      cur.count++;
      if (l.status === "failed") cur.failed++;
      if (typeof l.processing_ms === "number") cur.durations.push(l.processing_ms);
      byType.set(k, cur);
    }

    const perEv = (s.per_event_thresholds || {}) as Record<
      string,
      { failurePct?: number; p95Ms?: number }
    >;
    const breaches: {
      type: string;
      metric: "failure" | "p95";
      value: number;
      threshold: number;
    }[] = [];

    for (const [type, v] of byType.entries()) {
      const t = perEv[type] || {};
      const failureLimit = t.failurePct ?? Number(s.default_failure_pct);
      const p95Limit = t.p95Ms ?? Number(s.default_p95_ms);
      const failurePct = v.count ? (v.failed / v.count) * 100 : 0;
      const p95 = percentile(v.durations, 95);
      if (v.count >= (s.min_event_count || 3) && failurePct > failureLimit)
        breaches.push({
          type,
          metric: "failure",
          value: Math.round(failurePct * 10) / 10,
          threshold: failureLimit,
        });
      if (p95 > p95Limit) breaches.push({ type, metric: "p95", value: p95, threshold: p95Limit });
    }

    if (breaches.length === 0) continue;

    // Cooldown: pega últimas notificações por (event_type, metric)
    const cooldownMs = (s.cooldown_minutes || 30) * 60_000;
    const cooldownSince = new Date(Date.now() - cooldownMs).toISOString();
    const { data: recent } = await supabase
      .from("webhook_alert_history")
      .select("event_type,metric,notified_at")
      .eq("tenant_id", s.tenant_id)
      .gte("notified_at", cooldownSince);
    const recentSet = new Set((recent || []).map((r) => `${r.event_type}::${r.metric}`));

    const fresh = breaches.filter((b) => !recentSet.has(`${b.type}::${b.metric}`));
    if (fresh.length === 0) continue;

    const { data: tenant } = await supabase
      .from("tenants")
      .select("name,slug")
      .eq("id", s.tenant_id)
      .maybeSingle();
    const tenantName = tenant?.name || s.tenant_id;

    for (const b of fresh) {
      const channels: string[] = [];
      let emailStatus: string | null = null;
      let webhookStatus: string | null = null;

      const subject = `⚠ Alerta ${tenantName}: ${b.type} ${b.metric === "failure" ? "falhas" : "p95"}`;
      const description =
        b.metric === "failure"
          ? `Taxa de falha ${b.value}% (limite ${b.threshold}%)`
          : `p95 ${b.value}ms (limite ${b.threshold}ms)`;

      if (s.email_enabled && s.notify_email) {
        channels.push("email");
        const html = `
          <div style="font-family:sans-serif">
            <h2>⚠ Alerta de webhook</h2>
            <p><strong>Escola:</strong> ${tenantName}</p>
            <p><strong>Tipo de evento:</strong> <code>${b.type}</code></p>
            <p><strong>Métrica:</strong> ${b.metric === "failure" ? "Taxa de falha" : "Tempo p95"}</p>
            <p><strong>Detalhes:</strong> ${description}</p>
            <p><strong>Janela:</strong> ${s.evaluation_window_minutes} min</p>
            <hr/><p style="color:#888;font-size:12px">Sonata · monitor de webhooks</p>
          </div>`;
        const r = await sendEmail(s.notify_email, subject, html);
        emailStatus = r.ok ? "sent" : `failed: ${r.error}`;
      }

      if (s.webhook_enabled && s.notify_webhook_url) {
        channels.push("webhook");
        const r = await postWebhook(s.notify_webhook_url, {
          tenant: { id: s.tenant_id, name: tenantName, slug: tenant?.slug },
          alert: {
            event_type: b.type,
            metric: b.metric,
            value: b.value,
            threshold: b.threshold,
            description,
          },
          window_minutes: s.evaluation_window_minutes,
          fired_at: new Date().toISOString(),
        });
        webhookStatus = r.ok ? "sent" : `failed: ${r.error}`;
      }

      if (channels.length > 0) {
        await supabase.from("webhook_alert_history").insert({
          tenant_id: s.tenant_id,
          event_type: b.type,
          metric: b.metric,
          value: b.value,
          threshold: b.threshold,
          channels,
          email_status: emailStatus,
          webhook_status: webhookStatus,
          details: { description, window_minutes: s.evaluation_window_minutes },
        });
      }
      summary.push({ tenant: s.tenant_id, ...b, channels, emailStatus, webhookStatus });
    }
  }

  return new Response(JSON.stringify({ ok: true, fired: summary.length, summary }), {
    headers: { "Content-Type": "application/json" },
  });
});
