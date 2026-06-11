import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const cryptoProvider = Stripe.createCryptoProvider();

serve(async (req) => {
  const startedAt = Date.now();
  const url = new URL(req.url);
  const tenantId = url.searchParams.get("tenant");
  if (!tenantId) return new Response("Missing tenant query param", { status: 400 });

  const signature = req.headers.get("Stripe-Signature");
  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  const logAttempt = async (entry: Record<string, unknown>) => {
    try {
      await supabaseAdmin.from("webhook_logs").insert({ tenant_id: tenantId, ...entry });
    } catch (e) {
      console.error("log insert failed", e);
    }
  };

  if (!signature) {
    await logAttempt({
      status: "failed",
      signature_valid: false,
      error_message: "Missing Stripe-Signature header",
      http_status: 400,
    });
    return new Response("No signature", { status: 400 });
  }

  const body = await req.text();

  const { data: tenant } = await supabaseAdmin
    .from("tenants")
    .select("stripe_secret_key,stripe_webhook_secret")
    .eq("id", tenantId)
    .single();

  if (!tenant?.stripe_secret_key || !tenant?.stripe_webhook_secret) {
    await logAttempt({
      status: "failed",
      signature_valid: false,
      error_message: "Tenant Stripe not configured",
      http_status: 400,
    });
    return new Response("Tenant Stripe not configured", { status: 400 });
  }

  const stripe = new Stripe(tenant.stripe_secret_key, { apiVersion: "2023-10-16" });

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      tenant.stripe_webhook_secret,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    const msg = (err as Error).message;
    console.error("Webhook signature verification failed:", msg);
    await logAttempt({
      status: "failed",
      signature_valid: false,
      error_message: `Signature invalid: ${msg}`,
      http_status: 400,
    });
    return new Response(`Webhook Error: ${(err as Error).message}`, { status: 400 });
  }

  let handlerError: string | null = null;
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const meta = s.metadata || {};
        const piId = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
        await supabaseAdmin
          .from("payments")
          .update({
            status: s.payment_status === "paid" ? "succeeded" : "processing",
            stripe_payment_intent_id: piId ?? null,
          })
          .eq("stripe_checkout_session_id", s.id);

        if (s.payment_status === "paid" && meta.userId && meta.tenantId && meta.productId) {
          if (s.mode === "subscription") {
            await supabaseAdmin.from("subscriptions").upsert({
              id: (s.subscription as string) || `sub_${s.id}`,
              user_id: meta.userId,
              tenant_id: meta.tenantId,
              product_id: meta.productId,
              status: "active",
              current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            });
          }
          await supabaseAdmin
            .from("tenant_members")
            .upsert(
              { user_id: meta.userId, tenant_id: meta.tenantId },
              { onConflict: "user_id,tenant_id" },
            );
        }
        break;
      }
      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await supabaseAdmin
          .from("payments")
          .update({
            status: "succeeded",
            stripe_charge_id: (pi.latest_charge as string) ?? null,
          })
          .eq("stripe_payment_intent_id", pi.id);
        break;
      }
      case "payment_intent.processing": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await supabaseAdmin
          .from("payments")
          .update({ status: "processing" })
          .eq("stripe_payment_intent_id", pi.id);
        break;
      }
      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await supabaseAdmin
          .from("payments")
          .update({
            status: "failed",
            failure_reason: pi.last_payment_error?.message ?? "Pagamento recusado",
          })
          .eq("stripe_payment_intent_id", pi.id);
        break;
      }
      case "charge.refunded": {
        const ch = event.data.object as Stripe.Charge;
        await supabaseAdmin
          .from("payments")
          .update({ status: "refunded" })
          .eq("stripe_charge_id", ch.id);
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await supabaseAdmin.from("subscriptions").update({ status: sub.status }).eq("id", sub.id);
        break;
      }
    }
  } catch (err) {
    handlerError = (err as Error).message;
    console.error("Handler error:", err);
  }

  await logAttempt({
    event_id: event.id,
    event_type: event.type,
    signature_valid: true,
    status: handlerError ? "failed" : "processed",
    error_message: handlerError,
    payload: event.data.object as any,
    http_status: 200,
    processing_ms: Date.now() - startedAt,
  });

  return new Response(JSON.stringify({ received: true }), { status: 200 });
});
