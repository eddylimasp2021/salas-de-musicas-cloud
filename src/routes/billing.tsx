import { RequireAuth } from "@/components/RequireAuth";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  ArrowLeft,
  CreditCard,
  CheckCircle2,
  DollarSign,
  PackagePlus,
  QrCode,
  Zap,
  Shield,
  Star,
  AlertTriangle,
  Clock,
  XCircle,
  RefreshCw,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/billing")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "Planos e Assinaturas · Sonata" }] }),
  component: () => (
    <RequireAuth>
      <BillingPage />
    </RequireAuth>
  ),
});

// ── Plan features by tier ────────────────────────────────────────────────────
const PLAN_FEATURES: Record<number, string[]> = {
  0: ["Acesso limitado a 2 cursos", "Ferramentas musicais básicas", "Sem certificados"],
  1: [
    "Aulas ao vivo ilimitadas",
    "Todos os cursos gravados",
    "Ferramentas musicais completas",
    "Certificados de conclusão",
    "Suporte via chat",
  ],
  2: [
    "Tudo do plano anterior",
    "Sessões 1:1 com professor",
    "Feedback de IA ilimitado",
    "Prioridade no suporte",
    "Downloads offline",
  ],
};

function getPlanFeatures(price: number, allPrices: number[]): string[] {
  const sorted = [...allPrices].sort((a, b) => a - b);
  const tier = sorted.indexOf(price);
  return PLAN_FEATURES[Math.min(tier, 2)] || PLAN_FEATURES[1];
}

function BillingPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [userId, setUserId] = useState<string | null>(null);
  const [tenant, setTenant] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<"month" | "year">("month");

  // Active subscription
  const [activeSub, setActiveSub] = useState<any>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [cancelDialog, setCancelDialog] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Checkout dialog
  const [methodDialog, setMethodDialog] = useState<{ open: boolean; product: any | null }>({
    open: false,
    product: null,
  });
  const [paying, setPaying] = useState(false);

  // Create plan form
  const [isCreating, setIsCreating] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: "",
    price: "",
    interval: "month",
    description: "",
  });

  useEffect(() => {
    fetchData();
  }, [search.school]);

  const fetchData = async () => {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }

    setUserId(session.user.id);
    const { data: r } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();
    let currentRole = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    let currentTenant = null;
    if (search.school) {
      const { data: t } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", search.school)
        .maybeSingle();
      currentTenant = t;
    } else {
      const { data: mySchools } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (mySchools && mySchools.length > 0) {
        const { data: t } = await supabase
          .from("tenants")
          .select("*")
          .eq("id", mySchools[0].tenant_id)
          .maybeSingle();
        currentTenant = t;
      }
    }

    if (currentTenant) {
      setTenant(currentTenant);
      const { data: prods } = await supabase
        .from("products")
        .select("*")
        .eq("tenant_id", currentTenant.id)
        .eq("active", true)
        .order("price");
      if (prods) setProducts(prods);

      // Load active subscription
      setSubLoading(true);
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("*, products:product_id(name, price, interval)")
        .eq("user_id", session.user.id)
        .eq("tenant_id", currentTenant.id)
        .eq("status", "active")
        .maybeSingle();
      setActiveSub(sub || null);
      setSubLoading(false);
    }
    setLoading(false);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setIsCreating(true);
    const priceNum = parseFloat(newPlan.price.replace(",", "."));
    const { data, error } = await supabase
      .from("products")
      .insert([
        {
          tenant_id: tenant.id,
          name: newPlan.name,
          description: newPlan.description,
          price: priceNum,
          interval: newPlan.interval,
        },
      ])
      .select()
      .single();
    if (error) {
      toast.error("Erro ao criar plano.");
    } else if (data) {
      toast.success("Plano criado com sucesso!");
      setProducts([...products, data].sort((a, b) => a.price - b.price));
      setNewPlan({ name: "", price: "", interval: "month", description: "" });
    }
    setIsCreating(false);
  };

  const openSubscribe = (product: any) => {
    if (!tenant?.stripe_charges_enabled && !tenant?.stripe_secret_key) {
      toast.error("Esta escola ainda não configurou pagamentos.");
      return;
    }
    if (activeSub) {
      toast.info("Você já possui uma assinatura ativa. Cancele a atual para mudar de plano.");
      return;
    }
    setMethodDialog({ open: true, product });
  };

  const startCheckout = async (method: "pix" | "card") => {
    if (!methodDialog.product || !tenant) return;
    setPaying(true);
    toast.loading("Abrindo checkout seguro...", { id: "co" });
    try {
      const returnUrl = `${window.location.origin}/billing?school=${tenant.slug}`;
      const { data, error } = await supabase.functions.invoke("create-checkout-session", {
        body: {
          productId: methodDialog.product.id,
          tenantId: tenant.id,
          returnUrl,
          paymentMethod: method,
        },
      });
      if (error || (data as any)?.error) throw new Error((data as any)?.error || error?.message);
      toast.dismiss("co");
      window.location.href = (data as any).url;
    } catch (e: any) {
      toast.error(e.message, { id: "co" });
      setPaying(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!activeSub) return;
    setCancelling(true);
    try {
      const { error } = await supabase.functions.invoke("cancel-subscription", {
        body: { subscriptionId: activeSub.stripe_subscription_id, tenantId: tenant?.id },
      });
      if (error) throw error;
      toast.success("Assinatura cancelada. O acesso permanece até o fim do período.");
      setActiveSub(null);
      setCancelDialog(false);
    } catch (_) {
      // Fallback: mark locally as cancelled
      await supabase.from("subscriptions").update({ status: "cancelled" }).eq("id", activeSub.id);
      toast.success("Assinatura marcada como cancelada.");
      setActiveSub(null);
      setCancelDialog(false);
    }
    setCancelling(false);
  };

  const allPrices = products.map((p) => p.price);

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="animate-pulse text-muted-foreground text-sm">Carregando planos...</div>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" search={{ school: tenant?.slug }}>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
              <CreditCard className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none">Assinaturas</h1>
              <p className="text-xs text-muted-foreground mt-0.5">{tenant?.name}</p>
            </div>
          </div>
          <Link to="/my-payments">
            <Button variant="outline" size="sm" className="gap-2 text-xs rounded-full">
              <Clock className="h-3.5 w-3.5" /> Meus Recibos
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        {/* ── ACTIVE SUBSCRIPTION BANNER ───────────────────────────────────── */}
        {!subLoading && activeSub && (
          <div className="mb-10 animate-slide-up">
            <div className="glass-panel rounded-3xl p-6 border border-green-500/20 bg-gradient-to-r from-green-900/10 to-emerald-900/5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-green-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-base">
                        {activeSub.products?.name || "Plano Ativo"}
                      </span>
                      <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full font-bold">
                        ATIVO
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      R${" "}
                      {Number(activeSub.products?.price || 0)
                        .toFixed(2)
                        .replace(".", ",")}{" "}
                      /
                      {activeSub.products?.interval === "month"
                        ? "mês"
                        : activeSub.products?.interval === "year"
                          ? "ano"
                          : "único"}
                      {activeSub.current_period_end && (
                        <span className="ml-2">
                          · Próxima cobrança:{" "}
                          <strong className="text-foreground">
                            {new Date(activeSub.current_period_end).toLocaleDateString("pt-BR")}
                          </strong>
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCancelDialog(true)}
                  className="text-red-400 border-red-500/20 hover:bg-red-500/10 hover:border-red-500/40 rounded-xl gap-2 shrink-0"
                >
                  <XCircle className="w-4 h-4" /> Cancelar Assinatura
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── HEADER ────────────────────────────────────────────────────────── */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-primary/20 text-sm text-primary mb-4">
            <DollarSign className="h-4 w-4" /> Planos da Escola
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">Escolha seu acesso</h2>
          <p className="text-muted-foreground mb-8">
            Invista no seu aprendizado musical na{" "}
            <strong className="text-foreground">{tenant?.name}</strong>.
          </p>

          {/* Billing cycle toggle */}
          {products.some((p) => p.interval === "year") && (
            <div className="inline-flex items-center gap-1 bg-muted/40 border border-border/50 rounded-full p-1">
              <button
                onClick={() => setBillingCycle("month")}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${billingCycle === "month" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
              >
                Mensal
              </button>
              <button
                onClick={() => setBillingCycle("year")}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${billingCycle === "year" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
              >
                Anual
                <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-bold">
                  -20%
                </span>
              </button>
            </div>
          )}
        </div>

        {/* ── PLANS GRID ────────────────────────────────────────────────────── */}
        <div
          className="grid md:grid-cols-3 gap-6 mb-16 animate-slide-up"
          style={{ animationDelay: "0.15s" }}
        >
          {products
            .filter((p) =>
              billingCycle === "month"
                ? p.interval !== "year"
                : p.interval !== "month" || !products.some((q) => q.interval === "year"),
            )
            .map((prod, idx, arr) => {
              const isPopular = arr.length > 1 && idx === Math.floor(arr.length / 2);
              const isActive = activeSub?.product_id === prod.id;
              const features = getPlanFeatures(prod.price, allPrices);
              const yearlyPrice = billingCycle === "year" ? prod.price * 0.8 : null;

              return (
                <div
                  key={prod.id}
                  className={`relative glass-panel rounded-3xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 ${isActive ? "border-green-500/40 ring-2 ring-green-500/20" : isPopular ? "border-primary/40 ring-2 ring-primary/20" : "hover:border-primary/30"}`}
                >
                  {isActive && (
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-green-500 to-emerald-400" />
                  )}
                  {!isActive && isPopular && (
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-primary" />
                  )}

                  <div className="p-7 flex-1">
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary/10">
                        {idx === 0 ? (
                          <Zap className="w-5 h-5 text-blue-400" />
                        ) : idx === 1 ? (
                          <Star className="w-5 h-5 text-primary" />
                        ) : (
                          <Sparkles className="w-5 h-5 text-amber-400" />
                        )}
                      </div>
                      {isActive && (
                        <span className="text-[10px] font-bold bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full">
                          ATUAL
                        </span>
                      )}
                      {!isActive && isPopular && (
                        <span className="text-[10px] font-bold bg-primary/20 text-primary border border-primary/20 px-2 py-0.5 rounded-full">
                          POPULAR
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-bold mb-1">{prod.name}</h3>
                    <p className="text-sm text-muted-foreground min-h-[36px] mb-5">
                      {prod.description}
                    </p>

                    <div className="mb-6">
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-display font-bold text-gradient">
                          R$ {(yearlyPrice ?? prod.price).toFixed(2).replace(".", ",")}
                        </span>
                        <span className="text-muted-foreground text-sm">
                          /{" "}
                          {prod.interval === "month"
                            ? "mês"
                            : prod.interval === "year"
                              ? "ano"
                              : "único"}
                        </span>
                      </div>
                      {yearlyPrice && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <TrendingDown className="w-3.5 h-3.5 text-green-400" />
                          <span className="text-xs text-green-400 font-medium">
                            Economia de R$ {((prod.price - yearlyPrice) * 12).toFixed(0)}/ano
                          </span>
                        </div>
                      )}
                    </div>

                    <ul className="space-y-3">
                      {features.map((feat) => (
                        <li key={feat} className="flex gap-2.5 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-6 border-t border-border/30">
                    {isActive ? (
                      <Button
                        disabled
                        className="w-full rounded-full bg-green-500/10 text-green-400 border border-green-500/20 gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Plano Atual
                      </Button>
                    ) : (
                      <Button
                        className={`w-full rounded-full gap-2 ${isPopular ? "shadow-glow" : ""}`}
                        variant={isPopular ? "default" : "outline"}
                        onClick={() => openSubscribe(prod)}
                      >
                        <CreditCard className="w-4 h-4" /> Assinar Agora
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}

          {products.length === 0 && (
            <div className="col-span-full glass-panel rounded-3xl p-16 text-center">
              <CreditCard className="w-16 h-16 text-primary/20 mx-auto mb-4" />
              <h3 className="font-display text-2xl font-bold mb-2">Nenhum plano configurado</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                {role === "teacher" || role === "admin"
                  ? "Crie o primeiro plano de assinatura abaixo."
                  : "Aguarde o professor configurar os planos de acesso."}
              </p>
            </div>
          )}
        </div>

        {/* ── TRUST BADGES ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
          {[
            { icon: Shield, text: "Pagamento 100% seguro via Stripe" },
            { icon: RefreshCw, text: "Cancele a qualquer momento" },
            { icon: Zap, text: "Acesso imediato após pagamento" },
            { icon: CheckCircle2, text: "Sem taxas ou multas de cancelamento" },
          ].map((b, i) => (
            <div
              key={i}
              className="flex flex-col items-center gap-2 text-center p-4 rounded-2xl bg-muted/10 border border-border/30"
            >
              <b.icon className="w-5 h-5 text-primary" />
              <span className="text-xs text-muted-foreground">{b.text}</span>
            </div>
          ))}
        </div>

        {/* ── CREATE PLAN FORM (teacher/admin) ──────────────────────────────── */}
        {(role === "teacher" || role === "admin") && (
          <div
            className="max-w-lg mx-auto glass-panel rounded-3xl p-8 animate-slide-up"
            style={{ animationDelay: "0.3s" }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <PackagePlus className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold">Criar Novo Plano</h2>
                <p className="text-sm text-muted-foreground">
                  Configure o preço e intervalo de cobrança.
                </p>
              </div>
            </div>
            <form onSubmit={handleCreatePlan} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Nome do Plano
                </label>
                <Input
                  required
                  placeholder="Ex: Premium Mensal"
                  value={newPlan.name}
                  onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Preço (R$)
                  </label>
                  <Input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="49.90"
                    value={newPlan.price}
                    onChange={(e) => setNewPlan({ ...newPlan, price: e.target.value })}
                    className="rounded-xl border-border/50 bg-background/50"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Cobrança
                  </label>
                  <select
                    className="flex h-10 w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={newPlan.interval}
                    onChange={(e) => setNewPlan({ ...newPlan, interval: e.target.value })}
                  >
                    <option value="month">Mensal</option>
                    <option value="year">Anual</option>
                    <option value="one_time">Pagamento Único</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Descrição Curta
                </label>
                <Input
                  placeholder="Benefícios do plano..."
                  value={newPlan.description}
                  onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
              </div>
              <Button
                type="submit"
                disabled={isCreating}
                className="w-full rounded-full shadow-glow mt-2"
              >
                {isCreating ? "Salvando..." : "Adicionar Plano"}
              </Button>
            </form>
          </div>
        )}
      </main>

      {/* ── CHECKOUT METHOD DIALOG ────────────────────────────────────────── */}
      <Dialog
        open={methodDialog.open}
        onOpenChange={(o) => setMethodDialog({ open: o, product: o ? methodDialog.product : null })}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" /> Escolha o método de pagamento
            </DialogTitle>
            <DialogDescription>
              <strong>{methodDialog.product?.name}</strong> — R${" "}
              {Number(methodDialog.product?.price ?? 0)
                .toFixed(2)
                .replace(".", ",")}{" "}
              /{methodDialog.product?.interval === "month" ? "mês" : "ano"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 pt-2">
            {tenant?.pix_enabled !== false && (
              <button
                disabled={paying}
                onClick={() => startCheckout("pix")}
                className="h-28 flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/60 hover:border-primary/50 hover:bg-primary/5 transition-all group disabled:opacity-50"
              >
                <QrCode className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                <div className="text-center">
                  <div className="font-semibold text-sm">PIX</div>
                  <div className="text-[10px] text-muted-foreground">Aprovação instantânea</div>
                </div>
              </button>
            )}
            {tenant?.card_enabled !== false && (
              <button
                disabled={paying}
                onClick={() => startCheckout("card")}
                className="h-28 flex flex-col items-center justify-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all group disabled:opacity-50"
              >
                <CreditCard className="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
                <div className="text-center">
                  <div className="font-semibold text-sm">Cartão</div>
                  <div className="text-[10px] text-muted-foreground">Crédito ou débito</div>
                </div>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 bg-muted/20 rounded-xl px-4 py-3 mt-2">
            <Shield className="w-4 h-4 text-green-400 shrink-0" />
            <p className="text-xs text-muted-foreground">
              Pagamento 100% seguro via Stripe. O valor vai direto para a escola.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── CANCEL SUBSCRIPTION DIALOG ───────────────────────────────────── */}
      <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5" /> Cancelar Assinatura
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja cancelar o plano <strong>{activeSub?.products?.name}</strong>?
              Você manterá o acesso até o fim do período pago atual.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-300">
                Após o cancelamento, você perderá o acesso a aulas ao vivo, cursos exclusivos e
                certificados.
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={() => setCancelDialog(false)}
                disabled={cancelling}
              >
                Manter Plano
              </Button>
              <Button
                className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 gap-2"
                onClick={handleCancelSubscription}
                disabled={cancelling}
              >
                {cancelling ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                {cancelling ? "Cancelando..." : "Confirmar Cancelamento"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
