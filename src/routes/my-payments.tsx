import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Receipt, CheckCircle2, Clock, XCircle, RefreshCw, Download, QrCode, CreditCard } from "lucide-react";
import { jsPDF } from "jspdf";

export const Route = createFileRoute("/my-payments")({
  head: () => ({ meta: [{ title: "Meus Pagamentos · Sonata" }] }),
  component: MyPaymentsPage,
});

const STATUS: Record<string, { label: string; cls: string; Icon: any }> = {
  succeeded: { label: "Pago", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", Icon: CheckCircle2 },
  pending:   { label: "Pendente", cls: "bg-amber-500/15 text-amber-400 border-amber-500/30", Icon: Clock },
  processing:{ label: "Processando", cls: "bg-blue-500/15 text-blue-400 border-blue-500/30", Icon: Clock },
  failed:    { label: "Falhou", cls: "bg-rose-500/15 text-rose-400 border-rose-500/30", Icon: XCircle },
  refunded:  { label: "Reembolsado", cls: "bg-slate-500/15 text-slate-300 border-slate-500/30", Icon: RefreshCw },
};

function MyPaymentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"30" | "90" | "365" | "all">("90");
  const [method, setMethod] = useState<"all" | "pix" | "card">("all");

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate({ to: "/auth" }); return; }
      const { data } = await supabase
        .from("payments")
        .select("*, products:product_id(name), tenants:tenant_id(name,slug)")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });
      setItems(data || []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
    return items.filter(i => {
      if (period !== "all" && new Date(i.created_at).getTime() < cutoff) return false;
      if (method !== "all" && i.payment_method !== method) return false;
      return true;
    });
  }, [items, period, method]);

  const totalPaid = filtered.filter(i => i.status === "succeeded").reduce((s, i) => s + Number(i.amount), 0);

  const downloadReceipt = (p: any) => {
    const txt = `RECIBO\n\nEscola: ${p.tenants?.name}\nPlano: ${p.products?.name || "-"}\nValor: R$ ${Number(p.amount).toFixed(2)}\nMétodo: ${p.payment_method.toUpperCase()}\nStatus: ${STATUS[p.status]?.label || p.status}\nData: ${new Date(p.created_at).toLocaleString("pt-BR")}\nID: ${p.stripe_payment_intent_id || p.id}\n`;
    const blob = new Blob([txt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `recibo-${p.id.slice(0,8)}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPdf = (p: any) => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    let y = 56;
    doc.setFillColor(15, 23, 42); doc.rect(0, 0, W, 80, "F");
    doc.setTextColor(255, 255, 255); doc.setFontSize(20); doc.setFont("helvetica", "bold");
    doc.text("RECIBO DE PAGAMENTO", 40, 50);
    doc.setFontSize(10); doc.setFont("helvetica", "normal");
    doc.text(p.tenants?.name || "Escola", W - 40, 50, { align: "right" });
    y = 120;
    doc.setTextColor(0, 0, 0); doc.setFontSize(11);
    const rows: [string, string][] = [
      ["Escola", p.tenants?.name || "-"],
      ["Plano", p.products?.name || "-"],
      ["Método", p.payment_method === "pix" ? "PIX" : "Cartão"],
      ["Status", STATUS[p.status]?.label || p.status],
      ["Data", new Date(p.created_at).toLocaleString("pt-BR")],
      ["ID da transação", p.stripe_payment_intent_id || p.id],
    ];
    rows.forEach(([k, v]) => {
      doc.setFont("helvetica", "bold"); doc.text(k, 40, y);
      doc.setFont("helvetica", "normal"); doc.text(String(v), 200, y);
      y += 22;
    });
    y += 20;
    doc.setDrawColor(220); doc.line(40, y, W - 40, y); y += 28;
    doc.setFontSize(13); doc.setFont("helvetica", "bold");
    doc.text("Valor pago", 40, y);
    doc.setTextColor(16, 185, 129);
    doc.text(`R$ ${Number(p.amount).toFixed(2)}`, W - 40, y, { align: "right" });
    doc.setTextColor(120); doc.setFontSize(8); doc.setFont("helvetica", "normal");
    doc.text("Pagamento processado via Stripe. Documento gerado automaticamente.", 40, doc.internal.pageSize.getHeight() - 40);
    doc.save(`recibo-${p.id.slice(0, 8)}.pdf`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-3">
          <Link to="/dashboard"><Button variant="ghost" size="icon" className="rounded-full"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10">
            <Receipt className="h-5 w-5 text-sky-400" />
          </div>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">Meus Pagamentos</h1>
            <p className="text-xs text-muted-foreground">Histórico de assinaturas e recibos</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="grid md:grid-cols-3 gap-4">
          <Card><CardHeader className="pb-2"><CardDescription>Pago no período</CardDescription><CardTitle className="text-2xl text-emerald-400">R$ {totalPaid.toFixed(2)}</CardTitle></CardHeader></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Transações</CardDescription><CardTitle className="text-2xl">{filtered.length}</CardTitle></CardHeader></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Pendentes</CardDescription><CardTitle className="text-2xl text-amber-400">{filtered.filter(i=>["pending","processing"].includes(i.status)).length}</CardTitle></CardHeader></Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
            <div>
              <CardTitle>Histórico</CardTitle>
              <CardDescription>Filtre por período e método</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <select className="h-9 px-3 rounded-md border border-border bg-background text-sm" value={period} onChange={e => setPeriod(e.target.value as any)}>
                <option value="30">Últimos 30 dias</option>
                <option value="90">Últimos 90 dias</option>
                <option value="365">Último ano</option>
                <option value="all">Todos</option>
              </select>
              <select className="h-9 px-3 rounded-md border border-border bg-background text-sm" value={method} onChange={e => setMethod(e.target.value as any)}>
                <option value="all">Todos métodos</option>
                <option value="pix">PIX</option>
                <option value="card">Cartão</option>
              </select>
            </div>
          </CardHeader>
          <CardContent>
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">Nenhum pagamento encontrado.</div>
            ) : (
              <div className="space-y-2">
                {filtered.map(p => {
                  const s = STATUS[p.status] || STATUS.pending;
                  const Icon = s.Icon;
                  const M = p.payment_method === "pix" ? QrCode : CreditCard;
                  return (
                    <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border border-border/40 bg-muted/10">
                      <div className="w-10 h-10 rounded-lg bg-muted/40 flex items-center justify-center"><M className="w-4 h-4" /></div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{p.products?.name || "Plano"} <span className="text-muted-foreground font-normal">· {p.tenants?.name}</span></div>
                        <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString("pt-BR")} · {p.payment_method.toUpperCase()}</div>
                        {p.failure_reason && <div className="text-xs text-rose-400">{p.failure_reason}</div>}
                      </div>
                      <div className="text-right">
                        <div className="font-display font-bold">R$ {Number(p.amount).toFixed(2)}</div>
                        <Badge className={s.cls}><Icon className="w-3 h-3 mr-1" />{s.label}</Badge>
                      </div>
                      {p.status === "succeeded" && (
                        <div className="flex flex-col gap-1">
                          <Button variant="outline" size="sm" onClick={() => downloadPdf(p)} title="Baixar PDF" className="h-8">
                            <Download className="w-3 h-3 mr-1" /> PDF
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => downloadReceipt(p)} title="Baixar TXT" className="h-7 text-xs">
                            .txt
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
      </main>
    </div>
  );
}
