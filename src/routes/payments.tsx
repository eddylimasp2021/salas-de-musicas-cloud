import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Wallet, CheckCircle2, Clock, XCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/payments")({
  validateSearch: (s: Record<string, unknown>): { school?: string } => ({
    school: s.school as string | undefined,
  }),
  head: () => ({ meta: [{ title: "Pagamentos · Sonata" }] }),
  component: PaymentsPage,
});

const STATUS_LABEL: Record<string, { label: string; color: string; icon: any }> = {
  succeeded: {
    label: "Aprovado",
    color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    icon: CheckCircle2,
  },
  pending: {
    label: "Pendente",
    color: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    icon: Clock,
  },
  processing: {
    label: "Processando",
    color: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    icon: Clock,
  },
  failed: {
    label: "Falhou",
    color: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    icon: XCircle,
  },
  refunded: {
    label: "Reembolsado",
    color: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    icon: RefreshCw,
  },
};

function PaymentsPage() {
  const { school } = Route.useSearch();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    let channel: any;
    (async () => {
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
        const { data } = await supabase
          .from("tenants")
          .select("*")
          .eq("slug", school)
          .maybeSingle();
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
      if (!t) {
        setLoading(false);
        return;
      }
      setTenant(t);
      await fetchPayments(t.id);
      setLoading(false);

      channel = supabase
        .channel(`payments-${t.id}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "payments", filter: `tenant_id=eq.${t.id}` },
          (payload: any) => {
            toast.info(`Pagamento ${payload.eventType === "INSERT" ? "novo" : "atualizado"}`);
            fetchPayments(t.id);
          },
        )
        .subscribe();
    })();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [school]);

  const fetchPayments = async (tenantId: string) => {
    const { data } = await supabase
      .from("payments")
      .select("*, profiles:user_id(display_name), products:product_id(name)")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .limit(200);
    setItems(data || []);
  };

  const filtered = filter === "all" ? items : items.filter((i) => i.status === filter);
  const totalSucceeded = items
    .filter((i) => i.status === "succeeded")
    .reduce((s, i) => s + Number(i.amount), 0);
  const totalPending = items
    .filter((i) => i.status === "pending" || i.status === "processing")
    .reduce((s, i) => s + Number(i.amount), 0);
  const totalFailed = items.filter((i) => i.status === "failed").length;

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

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center gap-3">
          <Link to="/dashboard" search={{ school: tenant.slug }}>
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <Wallet className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">Pagamentos</h1>
            <p className="text-xs text-muted-foreground">{tenant.name} · em tempo real</p>
          </div>
          <Link to="/payments-setup" search={{ school: tenant.slug }}>
            <Button variant="outline" size="sm">
              Configurar Stripe
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Recebido</CardDescription>
              <CardTitle className="text-2xl text-emerald-400">
                R$ {totalSucceeded.toFixed(2)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Pendente</CardDescription>
              <CardTitle className="text-2xl text-amber-400">
                R$ {totalPending.toFixed(2)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Falhas</CardDescription>
              <CardTitle className="text-2xl text-rose-400">{totalFailed}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Histórico</CardTitle>
            <CardDescription>Atualizações automáticas via webhook Stripe</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList>
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="succeeded">Aprovados</TabsTrigger>
                <TabsTrigger value="pending">Pendentes</TabsTrigger>
                <TabsTrigger value="processing">Processando</TabsTrigger>
                <TabsTrigger value="failed">Falhas</TabsTrigger>
              </TabsList>
              <TabsContent value={filter} className="mt-4">
                {filtered.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    Nenhum pagamento registrado.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs text-muted-foreground border-b">
                        <tr>
                          <th className="py-2">Aluno</th>
                          <th>Plano</th>
                          <th>Método</th>
                          <th>Valor</th>
                          <th>Status</th>
                          <th>Data</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((p) => {
                          const s = STATUS_LABEL[p.status] || STATUS_LABEL.pending;
                          const Icon = s.icon;
                          return (
                            <tr key={p.id} className="border-b hover:bg-muted/30">
                              <td className="py-3">
                                {p.profiles?.display_name || p.user_id.slice(0, 8)}
                              </td>
                              <td>{p.products?.name || "-"}</td>
                              <td className="uppercase text-xs">{p.payment_method}</td>
                              <td>R$ {Number(p.amount).toFixed(2)}</td>
                              <td>
                                <Badge className={s.color}>
                                  <Icon className="w-3 h-3 mr-1" />
                                  {s.label}
                                </Badge>
                                {p.failure_reason && (
                                  <div className="text-xs text-rose-400 mt-1">
                                    {p.failure_reason}
                                  </div>
                                )}
                              </td>
                              <td className="text-xs text-muted-foreground">
                                {new Date(p.created_at).toLocaleString("pt-BR")}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
