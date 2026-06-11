import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Download,
  QrCode,
  CreditCard,
  TrendingUp,
  Shield,
  Filter,
  FileText,
  AlertCircle,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { toast } from "sonner";

export const Route = createFileRoute("/my-payments")({
  head: () => ({ meta: [{ title: "Meus Pagamentos · Sonata" }] }),
  component: MyPaymentsPage,
});

const STATUS: Record<string, { label: string; cls: string; Icon: any }> = {
  succeeded: {
    label: "Pago",
    cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    Icon: CheckCircle2,
  },
  pending: {
    label: "Pendente",
    cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    Icon: Clock,
  },
  processing: {
    label: "Processando",
    cls: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    Icon: Clock,
  },
  failed: {
    label: "Falhou",
    cls: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    Icon: XCircle,
  },
  refunded: {
    label: "Reembolsado",
    cls: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    Icon: RefreshCw,
  },
};

function MyPaymentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [activeSubs, setActiveSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"30" | "90" | "365" | "all">("90");
  const [method, setMethod] = useState<"all" | "pix" | "card">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "succeeded" | "pending" | "failed">(
    "all",
  );

  useEffect(() => {
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate({ to: "/auth" });
        return;
      }

      const [paymentsRes, subsRes] = await Promise.all([
        supabase
          .from("payments")
          .select("*, products:product_id(name), tenants:tenant_id(name,slug)")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("subscriptions")
          .select("*, products:product_id(name, price, interval), tenants:tenant_id(name, slug)")
          .eq("user_id", session.user.id)
          .eq("status", "active"),
      ]);

      setItems(paymentsRes.data || []);
      setActiveSubs(subsRes.data || []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
    return items.filter((i) => {
      if (period !== "all" && new Date(i.created_at).getTime() < cutoff) return false;
      if (method !== "all" && i.payment_method !== method) return false;
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      return true;
    });
  }, [items, period, method, statusFilter]);

  const totalPaid = filtered
    .filter((i) => i.status === "succeeded")
    .reduce((s, i) => s + Number(i.amount), 0);
  const pendingCount = filtered.filter((i) => ["pending", "processing"].includes(i.status)).length;
  const failedCount = filtered.filter((i) => i.status === "failed").length;

  const downloadPdf = (p: any) => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const W = doc.internal.pageSize.getWidth();
      let y = 56;

      // Header bar
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, W, 80, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("RECIBO DE PAGAMENTO", 40, 50);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(p.tenants?.name || "Escola", W - 40, 50, { align: "right" });

      y = 120;
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);

      const rows: [string, string][] = [
        ["Escola", p.tenants?.name || "-"],
        ["Plano / Produto", p.products?.name || "-"],
        ["Método de pagamento", p.payment_method === "pix" ? "PIX" : "Cartão de Crédito"],
        ["Status", STATUS[p.status]?.label || p.status],
        ["Data e Hora", new Date(p.created_at).toLocaleString("pt-BR")],
        ["ID da Transação", p.stripe_payment_intent_id || p.id],
      ];

      rows.forEach(([k, v]) => {
        doc.setFont("helvetica", "bold");
        doc.text(k + ":", 40, y);
        doc.setFont("helvetica", "normal");
        doc.text(String(v), 200, y);
        y += 24;
      });

      y += 20;
      doc.setDrawColor(220);
      doc.line(40, y, W - 40, y);
      y += 30;
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0, 0, 0);
      doc.text("VALOR PAGO", 40, y);
      doc.setTextColor(16, 185, 129);
      doc.text(`R$ ${Number(p.amount).toFixed(2).replace(".", ",")}`, W - 40, y, {
        align: "right",
      });

      // Footer
      doc.setTextColor(150);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text(
        "Documento gerado automaticamente pela plataforma Sonata. Pagamento processado com segurança via Stripe.",
        40,
        doc.internal.pageSize.getHeight() - 40,
      );
      doc.save(`recibo-sonata-${p.id.slice(0, 8)}.pdf`);
      toast.success("Recibo PDF gerado!");
    } catch (e) {
      toast.error("Erro ao gerar PDF.");
    }
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="text-muted-foreground text-sm">Carregando pagamentos...</div>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-3">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10">
            <Receipt className="h-5 w-5 text-sky-400" />
          </div>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">Meus Pagamentos</h1>
            <p className="text-xs text-muted-foreground">
              Histórico de assinaturas, transações e recibos
            </p>
          </div>
          <Link to="/billing">
            <Button variant="outline" size="sm" className="gap-2 rounded-full text-xs">
              <CreditCard className="w-3.5 h-3.5" /> Ver Planos
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-8">
        {/* ── ACTIVE SUBSCRIPTIONS ─────────────────────────────────────────── */}
        {activeSubs.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Assinaturas Ativas
            </h2>
            <div className="space-y-3">
              {activeSubs.map((sub: any) => (
                <div
                  key={sub.id}
                  className="glass-panel rounded-2xl p-5 border border-green-500/20 bg-gradient-to-r from-green-900/10 to-transparent"
                >
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-green-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">
                            {sub.products?.name || "Plano Ativo"}
                          </span>
                          <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full font-bold">
                            ATIVO
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {sub.tenants?.name} · R${" "}
                          {Number(sub.products?.price || 0)
                            .toFixed(2)
                            .replace(".", ",")}
                          /{sub.products?.interval === "month" ? "mês" : "ano"}
                          {sub.current_period_end && (
                            <span>
                              {" "}
                              · Próxima cobrança:{" "}
                              <strong className="text-foreground">
                                {new Date(sub.current_period_end).toLocaleDateString("pt-BR")}
                              </strong>
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <Link to="/billing" search={{ school: sub.tenants?.slug }}>
                      <Button variant="outline" size="sm" className="text-xs rounded-xl gap-1.5">
                        <CreditCard className="w-3.5 h-3.5" /> Gerenciar
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── STATS CARDS ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Total Pago",
              value: `R$ ${totalPaid.toFixed(2).replace(".", ",")}`,
              color: "text-emerald-400",
              bg: "bg-emerald-500/10",
              icon: TrendingUp,
            },
            {
              label: "Transações",
              value: filtered.length.toString(),
              color: "text-blue-400",
              bg: "bg-blue-500/10",
              icon: Receipt,
            },
            {
              label: "Pendentes",
              value: pendingCount.toString(),
              color: "text-amber-400",
              bg: "bg-amber-500/10",
              icon: Clock,
            },
            {
              label: "Falhas",
              value: failedCount.toString(),
              color: failedCount > 0 ? "text-rose-400" : "text-muted-foreground",
              bg: failedCount > 0 ? "bg-rose-500/10" : "bg-muted/10",
              icon: AlertCircle,
            },
          ].map((s) => (
            <Card key={s.label}>
              <CardHeader className="pb-2 pt-4 px-4">
                <CardDescription className="flex items-center gap-1.5">
                  <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
                  {s.label}
                </CardDescription>
                <CardTitle className={`text-2xl ${s.color}`}>{s.value}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>

        {/* ── TRANSACTIONS LIST ─────────────────────────────────────────────── */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-primary" /> Histórico
              </CardTitle>
              <CardDescription>Filtre por período, método e status</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                className="h-9 px-3 rounded-xl border border-border bg-background text-sm"
                value={period}
                onChange={(e) => setPeriod(e.target.value as any)}
              >
                <option value="30">Últimos 30 dias</option>
                <option value="90">Últimos 90 dias</option>
                <option value="365">Último ano</option>
                <option value="all">Todos</option>
              </select>
              <select
                className="h-9 px-3 rounded-xl border border-border bg-background text-sm"
                value={method}
                onChange={(e) => setMethod(e.target.value as any)}
              >
                <option value="all">Todos métodos</option>
                <option value="pix">PIX</option>
                <option value="card">Cartão</option>
              </select>
              <select
                className="h-9 px-3 rounded-xl border border-border bg-background text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option value="all">Todos status</option>
                <option value="succeeded">Pagos</option>
                <option value="pending">Pendentes</option>
                <option value="failed">Falhas</option>
              </select>
            </div>
          </CardHeader>
          <CardContent>
            {filtered.length === 0 ? (
              <div className="text-center py-16">
                <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground font-medium">Nenhum pagamento encontrado</p>
                <p className="text-muted-foreground text-sm mt-1">
                  Tente alterar os filtros ou assine um plano.
                </p>
                <Link to="/billing">
                  <Button className="mt-5 rounded-full" size="sm">
                    Ver Planos
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((p) => {
                  const s = STATUS[p.status] || STATUS.pending;
                  const SIcon = s.Icon;
                  const M = p.payment_method === "pix" ? QrCode : CreditCard;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-4 rounded-2xl border border-border/40 bg-muted/5 hover:bg-muted/10 transition-colors group"
                    >
                      {/* Method icon */}
                      <div className="w-10 h-10 rounded-xl bg-muted/40 flex items-center justify-center shrink-0">
                        <M className="w-4 h-4 text-muted-foreground" />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {p.products?.name || "Plano"}
                          <span className="text-muted-foreground font-normal">
                            {" "}
                            · {p.tenants?.name}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {new Date(p.created_at).toLocaleString("pt-BR")} ·{" "}
                          {p.payment_method === "pix" ? "PIX" : "Cartão"}
                        </div>
                        {p.failure_reason && (
                          <div className="text-xs text-rose-400 mt-0.5 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> {p.failure_reason}
                          </div>
                        )}
                      </div>

                      {/* Amount + Status */}
                      <div className="text-right shrink-0">
                        <div className="font-display font-bold text-base">
                          R$ {Number(p.amount).toFixed(2).replace(".", ",")}
                        </div>
                        <Badge className={`${s.cls} text-[10px] mt-1 gap-1`}>
                          <SIcon className="w-2.5 h-2.5" />
                          {s.label}
                        </Badge>
                      </div>

                      {/* Download buttons */}
                      {p.status === "succeeded" && (
                        <div className="flex flex-col gap-1 shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => downloadPdf(p)}
                            className="h-8 rounded-xl gap-1.5 text-xs hover:border-primary/40"
                          >
                            <Download className="w-3 h-3" /> PDF
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── SECURITY NOTICE ──────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 bg-muted/20 border border-border/30 rounded-2xl px-5 py-4">
          <Shield className="w-5 h-5 text-green-400 shrink-0" />
          <p className="text-xs text-muted-foreground">
            Todos os pagamentos são processados com segurança pela{" "}
            <strong className="text-foreground">Stripe</strong> com criptografia SSL de 256 bits.
            Seus dados de cartão nunca são armazenados em nossos servidores.
          </p>
        </div>
      </main>
    </div>
  );
}
