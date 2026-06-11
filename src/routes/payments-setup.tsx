import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, Settings, CheckCircle2, AlertCircle, ExternalLink, Copy } from "lucide-react";

export const Route = createFileRoute("/payments-setup")({
  validateSearch: (s: Record<string, unknown>): { school?: string } => ({
    school: s.school as string | undefined,
  }),
  head: () => ({ meta: [{ title: "Configurar pagamentos · Sonata" }] }),
  component: SetupPage,
});

function SetupPage() {
  const { school } = Route.useSearch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tenant, setTenant] = useState<any>(null);
  const [form, setForm] = useState({
    stripe_secret_key: "",
    stripe_publishable_key: "",
    stripe_webhook_secret: "",
    pix_enabled: true,
    card_enabled: true,
  });

  useEffect(() => {
    load();
  }, [school]);

  const load = async () => {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }
    let t: any = null;
    if (school) {
      const { data } = await supabase.from("tenants").select("*").eq("slug", school).maybeSingle();
      t = data;
    } else {
      const { data: m } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (m?.length) {
        const { data } = await supabase
          .from("tenants")
          .select("*")
          .eq("id", m[0].tenant_id)
          .maybeSingle();
        t = data;
      }
    }
    if (t) {
      setTenant(t);
      setForm({
        stripe_secret_key: "",
        stripe_publishable_key: t.stripe_publishable_key ?? "",
        stripe_webhook_secret: "",
        pix_enabled: t.pix_enabled ?? true,
        card_enabled: t.card_enabled ?? true,
      });
    }
    setLoading(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke("save-stripe-config", {
        body: {
          tenantId: tenant.id,
          stripe_secret_key: form.stripe_secret_key || undefined,
          stripe_publishable_key: form.stripe_publishable_key || undefined,
          stripe_webhook_secret: form.stripe_webhook_secret || undefined,
          pix_enabled: form.pix_enabled,
          card_enabled: form.card_enabled,
        },
      });
      if (error || (data as any)?.error) throw new Error((data as any)?.error || error?.message);
      toast.success("Configuração salva!");
      await load();
      setForm((f) => ({ ...f, stripe_secret_key: "", stripe_webhook_secret: "" }));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const checkStatus = async () => {
    if (!tenant) return;
    toast.loading("Verificando conta Stripe...", { id: "chk" });
    const { data, error } = await supabase.functions.invoke("stripe-connect-status", {
      body: { tenantId: tenant.id },
    });
    if (error || (data as any)?.error) {
      toast.error((data as any)?.error || error?.message, { id: "chk" });
    } else {
      toast.success("Status atualizado", { id: "chk" });
      load();
    }
  };

  const projectRef = "chavzxjmmdyvamctgbem";
  const webhookUrl = tenant
    ? `https://${projectRef}.supabase.co/functions/v1/stripe-webhook?tenant=${tenant.id}`
    : "";

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Carregando...
      </div>
    );
  if (!tenant)
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Selecione uma escola.
      </div>
    );

  const ready = tenant.stripe_secret_key !== null && tenant.stripe_charges_enabled;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center gap-3">
          <Link to="/dashboard" search={{ school: tenant.slug }}>
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-500/10">
            <Settings className="h-5 w-5 text-fuchsia-400" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold">Pagamentos da escola</h1>
            <p className="text-xs text-muted-foreground">{tenant.name}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Status da integração</CardTitle>
                <CardDescription>
                  Modo: {tenant.stripe_mode === "live" ? "Produção" : "Teste"}
                </CardDescription>
              </div>
              {ready ? (
                <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Pronto para receber
                </Badge>
              ) : tenant.stripe_secret_key ? (
                <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30">
                  <AlertCircle className="w-3 h-3 mr-1" /> Verificação pendente
                </Badge>
              ) : (
                <Badge variant="outline">Não configurado</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div>Cobranças: {tenant.stripe_charges_enabled ? "✅" : "❌"}</div>
              <div>Repasses: {tenant.stripe_payouts_enabled ? "✅" : "❌"}</div>
              <div>PIX: {tenant.pix_enabled ? "✅" : "❌"}</div>
              <div>Cartão: {tenant.card_enabled ? "✅" : "❌"}</div>
            </div>
            <Button variant="outline" size="sm" onClick={checkStatus}>
              Recarregar status do Stripe
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chaves Stripe da sua escola</CardTitle>
            <CardDescription>
              Crie uma conta em{" "}
              <a
                href="https://dashboard.stripe.com"
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                dashboard.stripe.com
              </a>
              , ative o PIX em <em>Settings → Payment methods</em> e cole as chaves abaixo. O
              dinheiro vai direto para sua conta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={save} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1.5">
                  Secret Key (sk_test_... ou sk_live_...)
                </label>
                <Input
                  type="password"
                  placeholder={
                    tenant.stripe_secret_key
                      ? "•••• já configurado — preencha para substituir"
                      : "sk_test_..."
                  }
                  value={form.stripe_secret_key}
                  onChange={(e) => setForm({ ...form, stripe_secret_key: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1.5">
                  Publishable Key (opcional, pk_test_/pk_live_)
                </label>
                <Input
                  placeholder="pk_test_..."
                  value={form.stripe_publishable_key}
                  onChange={(e) => setForm({ ...form, stripe_publishable_key: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1.5">
                  Webhook Signing Secret (whsec_...)
                </label>
                <Input
                  type="password"
                  placeholder={tenant.stripe_webhook_secret ? "•••• já configurado" : "whsec_..."}
                  value={form.stripe_webhook_secret}
                  onChange={(e) => setForm({ ...form, stripe_webhook_secret: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <div className="font-medium text-sm">Aceitar PIX</div>
                  <div className="text-xs text-muted-foreground">Pagamento à vista via QR code</div>
                </div>
                <Switch
                  checked={form.pix_enabled}
                  onCheckedChange={(v) => setForm({ ...form, pix_enabled: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <div className="font-medium text-sm">Aceitar Cartão</div>
                  <div className="text-xs text-muted-foreground">
                    Crédito (assinaturas e únicos)
                  </div>
                </div>
                <Switch
                  checked={form.card_enabled}
                  onCheckedChange={(v) => setForm({ ...form, card_enabled: v })}
                />
              </div>
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Salvando..." : "Salvar configuração"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>URL do Webhook</CardTitle>
            <CardDescription>
              No Stripe → Developers → Webhooks → Add endpoint, cole esta URL e selecione os
              eventos: <code>checkout.session.completed</code>,{" "}
              <code>payment_intent.succeeded</code>, <code>payment_intent.processing</code>,{" "}
              <code>payment_intent.payment_failed</code>, <code>charge.refunded</code>,{" "}
              <code>customer.subscription.updated</code>, <code>customer.subscription.deleted</code>
              . Depois copie o "Signing secret" (whsec_...) e cole no campo acima.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input readOnly value={webhookUrl} className="font-mono text-xs" />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(webhookUrl);
                  toast.success("URL copiada");
                }}
              >
                <Copy className="w-4 h-4" />
              </Button>
              <a href="https://dashboard.stripe.com/webhooks" target="_blank" rel="noreferrer">
                <Button type="button" variant="outline">
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
