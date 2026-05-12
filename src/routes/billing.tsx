import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, CreditCard, CheckCircle2, DollarSign, PackagePlus, QrCode } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/billing")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "Planos e Assinaturas · Sonata" }] }),
  component: BillingPage,
});

function BillingPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  
  const [role, setRole] = useState("student");
  const [tenant, setTenant] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [methodDialog, setMethodDialog] = useState<{ open: boolean; product: any | null }>({ open: false, product: null });
  const [paying, setPaying] = useState(false);

  // Formulário do professor
  const [isCreating, setIsCreating] = useState(false);
  const [newPlan, setNewPlan] = useState({ name: "", price: "", interval: "month", description: "" });

  useEffect(() => {
    fetchData();
  }, [search.school]);

  const fetchData = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate({ to: "/auth" }); return; }

    const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id).maybeSingle();
    let currentRole = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    let currentTenant = null;
    if (search.school) {
      const { data: t } = await supabase.from("tenants").select("*").eq("slug", search.school).maybeSingle();
      currentTenant = t;
    } else {
      // Find a tenant
      const { data: mySchools } = await supabase.from("tenant_members").select("tenant_id").eq("user_id", session.user.id).limit(1);
      if (mySchools && mySchools.length > 0) {
        const { data: t } = await supabase.from("tenants").select("*").eq("id", mySchools[0].tenant_id).maybeSingle();
        currentTenant = t;
      }
    }

    if (currentTenant) {
      setTenant(currentTenant);
      const { data: prods } = await supabase.from("products").select("*").eq("tenant_id", currentTenant.id).eq("active", true).order("price");
      if (prods) setProducts(prods);
    }
    setLoading(false);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    
    setIsCreating(true);
    const priceNum = parseFloat(newPlan.price.replace(",", "."));
    
    const { data, error } = await supabase.from("products").insert([{
      tenant_id: tenant.id,
      name: newPlan.name,
      description: newPlan.description,
      price: priceNum,
      interval: newPlan.interval
    }]).select().single();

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
    setMethodDialog({ open: true, product });
  };

  const startCheckout = async (method: "pix" | "card") => {
    if (!methodDialog.product || !tenant) return;
    setPaying(true);
    toast.loading("Abrindo checkout...", { id: "co" });
    try {
      const returnUrl = `${window.location.origin}/billing?school=${tenant.slug}`;
      const { data, error } = await supabase.functions.invoke("create-checkout-session", {
        body: { productId: methodDialog.product.id, tenantId: tenant.id, returnUrl, paymentMethod: method },
      });
      if (error || (data as any)?.error) throw new Error((data as any)?.error || error?.message);
      toast.dismiss("co");
      window.location.href = (data as any).url;
    } catch (e: any) {
      toast.error(e.message, { id: "co" });
      setPaying(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Carregando planos...</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" search={{ school: tenant?.slug }}>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 glow">
              <CreditCard className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none">Assinaturas</h1>
              <p className="text-xs text-muted-foreground mt-1">{tenant?.name}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-primary/20 text-sm text-primary mb-4">
            <DollarSign className="h-4 w-4" /> Planos da Escola
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">Escolha seu acesso</h1>
          <p className="text-muted-foreground">Invista no seu aprendizado musical na escola <strong className="text-foreground">{tenant?.name}</strong>.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-16 animate-slide-up" style={{ animationDelay: '0.15s' }}>
          {products.map((prod, idx) => (
            <div key={prod.id} className={`relative glass-panel rounded-3xl overflow-hidden flex flex-col hover:border-primary/50 transition-all hover:-translate-y-1 ${idx === 1 ? 'border-primary/40 ring-2 ring-primary/20' : ''}`}>
              {idx === 1 && (
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-primary" />
              )}
              {idx === 1 && (
                <div className="absolute top-3 right-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/20">Popular</span>
                </div>
              )}
              <div className="p-8 flex-1">
                <h3 className="font-display text-xl font-bold mb-1">{prod.name}</h3>
                <p className="text-sm text-muted-foreground min-h-[36px] mb-6">{prod.description}</p>
                <div className="flex items-baseline gap-1 mb-8">
                  <span className="text-4xl font-display font-bold text-gradient">R$ {prod.price.toFixed(2).replace('.', ',')}</span>
                  <span className="text-muted-foreground text-sm">/ {prod.interval === 'month' ? 'mês' : prod.interval === 'year' ? 'ano' : 'único'}</span>
                </div>
                <ul className="space-y-3">
                  {['Acesso às aulas ao vivo', 'Cursos gravados ilimitados', 'Ferramentas musicais', 'Certificados de conclusão', 'Suporte via chat'].map((feat) => (
                    <li key={feat} className="flex gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0 mt-0.5" />{feat}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-6 border-t border-white/5">
                <Button className="w-full rounded-full shadow-glow" onClick={() => openSubscribe(prod)}>
                  Assinar Agora
                </Button>
              </div>
            </div>
          ))}

          {products.length === 0 && (
            <div className="col-span-full glass-panel rounded-3xl p-16 text-center">
              <CreditCard className="w-16 h-16 text-primary/20 mx-auto mb-4" />
              <h3 className="font-display text-2xl font-bold mb-2">Nenhum plano configurado</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                {role === 'teacher' || role === 'admin' ? 'Crie o primeiro plano de assinatura abaixo.' : 'Aguarde o professor configurar os planos de acesso.'}
              </p>
            </div>
          )}
        </div>

        {(role === 'teacher' || role === 'admin') && (
          <div className="max-w-lg mx-auto glass-panel rounded-3xl p-8 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <PackagePlus className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold">Criar Novo Plano</h2>
                <p className="text-sm text-muted-foreground">Configure o preço e intervalo de cobrança.</p>
              </div>
            </div>
            <form onSubmit={handleCreatePlan} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">Nome do Plano</label>
                <Input required placeholder="Ex: Premium Mensal" value={newPlan.name}
                  onChange={e => setNewPlan({ ...newPlan, name: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">Preço (R$)</label>
                  <Input required type="number" step="0.01" min="0" placeholder="49.90" value={newPlan.price}
                    onChange={e => setNewPlan({ ...newPlan, price: e.target.value })}
                    className="rounded-xl border-border/50 bg-background/50" />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">Cobrança</label>
                  <select className="flex h-10 w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={newPlan.interval} onChange={e => setNewPlan({ ...newPlan, interval: e.target.value })}>
                    <option value="month">Mensal</option>
                    <option value="year">Anual</option>
                    <option value="one_time">Pagamento Único</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">Descrição Curta</label>
                <Input placeholder="Benefícios do plano..." value={newPlan.description}
                  onChange={e => setNewPlan({ ...newPlan, description: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50" />
              </div>
              <Button type="submit" disabled={isCreating} className="w-full rounded-full shadow-glow mt-2">
                {isCreating ? 'Salvando...' : 'Adicionar Plano'}
              </Button>
            </form>
          </div>
        )}
      </main>

      <Dialog open={methodDialog.open} onOpenChange={(o) => setMethodDialog({ open: o, product: o ? methodDialog.product : null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Como deseja pagar?</DialogTitle>
            <DialogDescription>
              {methodDialog.product?.name} — R$ {Number(methodDialog.product?.price ?? 0).toFixed(2)}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 pt-2">
            {tenant?.pix_enabled !== false && (
              <Button variant="outline" disabled={paying} onClick={() => startCheckout("pix")} className="h-24 flex flex-col gap-2">
                <QrCode className="w-6 h-6" /> PIX
              </Button>
            )}
            {tenant?.card_enabled !== false && (
              <Button disabled={paying} onClick={() => startCheckout("card")} className="h-24 flex flex-col gap-2">
                <CreditCard className="w-6 h-6" /> Cartão
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Pagamento seguro via Stripe — o valor vai direto para a escola.</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
