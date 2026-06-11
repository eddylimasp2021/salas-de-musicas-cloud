import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const {
      tenantId,
      stripe_secret_key,
      stripe_publishable_key,
      stripe_webhook_secret,
      pix_enabled,
      card_enabled,
    } = await req.json();
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing auth header");

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );
    const {
      data: { user },
    } = await supabaseUser.auth.getUser();
    if (!user) throw new Error("Não autenticado");

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Verify caller owns the tenant or is admin
    const { data: tenant } = await supabaseAdmin
      .from("tenants")
      .select("id,owner_id")
      .eq("id", tenantId)
      .single();
    if (!tenant) throw new Error("Escola não encontrada");

    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);
    const isAdmin = roles?.some((r) => r.role === "admin");

    if (tenant.owner_id !== user.id && !isAdmin) {
      throw new Error("Apenas o dono da escola ou admin pode configurar pagamentos");
    }

    // Validate the Stripe key by making a quick call
    if (stripe_secret_key) {
      try {
        const stripe = new Stripe(stripe_secret_key, { apiVersion: "2023-10-16" });
        const acct = await stripe.accounts.retrieve();
        const mode = stripe_secret_key.startsWith("sk_live_") ? "live" : "test";

        const update: any = {
          stripe_secret_key,
          stripe_mode: mode,
          stripe_charges_enabled: !!acct.charges_enabled,
          stripe_payouts_enabled: !!acct.payouts_enabled,
          stripe_onboarding_completed: !!acct.details_submitted,
        };
        if (stripe_publishable_key !== undefined)
          update.stripe_publishable_key = stripe_publishable_key;
        if (stripe_webhook_secret !== undefined)
          update.stripe_webhook_secret = stripe_webhook_secret;
        if (pix_enabled !== undefined) update.pix_enabled = pix_enabled;
        if (card_enabled !== undefined) update.card_enabled = card_enabled;

        await supabaseAdmin.from("tenants").update(update).eq("id", tenantId);
      } catch (e) {
        throw new Error(`Chave Stripe inválida: ${(e as Error).message}`);
      }
    } else {
      const update: any = {};
      if (stripe_publishable_key !== undefined)
        update.stripe_publishable_key = stripe_publishable_key;
      if (stripe_webhook_secret !== undefined) update.stripe_webhook_secret = stripe_webhook_secret;
      if (pix_enabled !== undefined) update.pix_enabled = pix_enabled;
      if (card_enabled !== undefined) update.card_enabled = card_enabled;
      if (Object.keys(update).length) {
        await supabaseAdmin.from("tenants").update(update).eq("id", tenantId);
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("save-stripe-config error:", error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
