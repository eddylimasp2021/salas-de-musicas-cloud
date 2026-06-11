import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { productId, tenantId, returnUrl, paymentMethod } = await req.json();

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing auth header");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: product } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();
    if (!product) throw new Error("Plano não encontrado");

    const { data: tenant } = await supabaseAdmin
      .from("tenants")
      .select("id,name,stripe_secret_key,pix_enabled,card_enabled")
      .eq("id", tenantId)
      .single();
    if (!tenant) throw new Error("Escola não encontrada");
    if (!tenant.stripe_secret_key)
      throw new Error("Esta escola ainda não configurou pagamentos Stripe");

    const stripe = new Stripe(tenant.stripe_secret_key, { apiVersion: "2023-10-16" });

    const wantsPix = paymentMethod === "pix" && tenant.pix_enabled;
    const wantsCard = !wantsPix && tenant.card_enabled;
    const isRecurring = product.interval === "month" || product.interval === "year";

    // PIX cannot be used in subscription mode → force one-time payment for PIX
    const useSubscription = wantsCard && isRecurring;

    const methods: string[] = [];
    if (wantsPix) methods.push("pix");
    if (wantsCard) methods.push("card");
    if (methods.length === 0) throw new Error("Nenhum método de pagamento habilitado");

    const amountCents = Math.round(Number(product.price) * 100);

    const sessionParams: any = {
      payment_method_types: methods,
      mode: useSubscription ? "subscription" : "payment",
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: "brl",
            product_data: {
              name: `${product.name} - ${tenant.name}`,
              description: product.description || undefined,
            },
            unit_amount: amountCents,
            ...(useSubscription ? { recurring: { interval: product.interval } } : {}),
          },
          quantity: 1,
        },
      ],
      success_url: `${returnUrl}?session_id={CHECKOUT_SESSION_ID}&success=true`,
      cancel_url: `${returnUrl}?canceled=true`,
      metadata: { userId: user.id, tenantId, productId },
    };

    const session = await stripe.checkout.sessions.create(sessionParams);

    // Pre-record payment as pending
    await supabaseAdmin.from("payments").insert({
      tenant_id: tenantId,
      user_id: user.id,
      product_id: productId,
      stripe_checkout_session_id: session.id,
      amount: Number(product.price),
      currency: "brl",
      status: "pending",
      payment_method: wantsPix ? "pix" : "card",
      metadata: { mode: sessionParams.mode },
    });

    return new Response(JSON.stringify({ sessionId: session.id, url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
