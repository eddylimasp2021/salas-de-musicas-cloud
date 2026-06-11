import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft,
  Webhook,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Search,
  Activity,
  AlertTriangle,
  BellRing,
  Settings2,
  BookmarkPlus,
  Bookmark,
  Trash2,
  LineChart as LineChartIcon,
  Mail,
  Send,
  History,
} from "lucide-react";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

export const Route = createFileRoute("/webhook-logs")({
  validateSearch: (s: Record<string, unknown>): { school?: string } => ({
    school: s.school as string | undefined,
  }),
  head: () => ({ meta: [{ title: "Logs de Webhook · Sonata" }] }),
  component: WebhookLogsPage,
});

function percentile(arr: number[], p: number) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.floor((p / 100) * s.length));
  return s[idx];
}

type Threshold = { failurePct: number; p95Ms: number };
type Thresholds = { default: Threshold; perEvent: Record<string, Threshold> };
type Preset = {
  id: string;
  name: string;
  q: string;
  eventFilter: string;
  statusFilter: string;
  period: string;
};
type AlertSettings = {
  notify_email: string | null;
  notify_webhook_url: string | null;
  email_enabled: boolean;
  webhook_enabled: boolean;
  evaluation_window_minutes: number;
  cooldown_minutes: number;
  min_event_count: number;
};
const DEFAULT_SETTINGS: AlertSettings = {
  notify_email: "",
  notify_webhook_url: "",
  email_enabled: false,
  webhook_enabled: false,
  evaluation_window_minutes: 60,
  cooldown_minutes: 30,
  min_event_count: 3,
};

const DEFAULT_THRESHOLDS: Thresholds = { default: { failurePct: 5, p95Ms: 2000 }, perEvent: {} };

function WebhookLogsPage() {
  const { school } = Route.useSearch();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [period, setPeriod] = useState<"1" | "7" | "30" | "all">("7");
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [thrOpen, setThrOpen] = useState(false);
  const [alertedKeys, setAlertedKeys] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState<AlertSettings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<any[]>([]);
  const [testing, setTesting] = useState(false);

  // Carrega settings do banco + presets do localStorage
  useEffect(() => {
    if (!tenant?.id) return;
    (async () => {
      const { data } = await supabase
        .from("tenant_alert_settings")
        .select("*")
        .eq("tenant_id", tenant.id)
        .maybeSingle();
      if (data) {
        setThresholds({
          default: { failurePct: Number(data.default_failure_pct), p95Ms: data.default_p95_ms },
          perEvent: (data.per_event_thresholds as any) || {},
        });
        setSettings({
          notify_email: data.notify_email || "",
          notify_webhook_url: data.notify_webhook_url || "",
          email_enabled: data.email_enabled,
          webhook_enabled: data.webhook_enabled,
          evaluation_window_minutes: data.evaluation_window_minutes,
          cooldown_minutes: data.cooldown_minutes,
          min_event_count: data.min_event_count,
        });
      }
      const { data: h } = await supabase
        .from("webhook_alert_history")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("notified_at", { ascending: false })
        .limit(50);
      setHistory(h || []);
      try {
        const p = localStorage.getItem(`whl-presets-${tenant.id}`);
        if (p) setPresets(JSON.parse(p));
      } catch {}
    })();
    const ch = supabase
      .channel(`alert-history-${tenant.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "webhook_alert_history",
          filter: `tenant_id=eq.${tenant.id}`,
        },
        (p: any) => setHistory((prev) => [p.new, ...prev].slice(0, 50)),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [tenant?.id]);

  const saveAll = async (nextThr: Thresholds, nextSet: AlertSettings) => {
    if (!tenant?.id) return;
    setThresholds(nextThr);
    setSettings(nextSet);
    const { error } = await supabase.from("tenant_alert_settings").upsert({
      tenant_id: tenant.id,
      default_failure_pct: nextThr.default.failurePct,
      default_p95_ms: nextThr.default.p95Ms,
      per_event_thresholds: nextThr.perEvent as any,
      notify_email: nextSet.notify_email || null,
      notify_webhook_url: nextSet.notify_webhook_url || null,
      email_enabled: nextSet.email_enabled,
      webhook_enabled: nextSet.webhook_enabled,
      evaluation_window_minutes: nextSet.evaluation_window_minutes,
      cooldown_minutes: nextSet.cooldown_minutes,
      min_event_count: nextSet.min_event_count,
    });
    if (error) toast.error("Falha ao salvar: " + error.message);
    else toast.success("Configurações salvas");
  };

  const triggerEvaluation = async () => {
    if (!tenant?.id) return;
    setTesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("evaluate-webhook-alerts", {
        body: { tenant_id: tenant.id },
      });
      if (error) throw error;
      toast.success(`Avaliação executada · ${data?.fired || 0} alerta(s) disparado(s)`);
    } catch (e: any) {
      toast.error(e.message || "Falha ao avaliar");
    } finally {
      setTesting(false);
    }
  };

  const savePresets = (next: Preset[]) => {
    setPresets(next);
    if (tenant?.id) localStorage.setItem(`whl-presets-${tenant.id}`, JSON.stringify(next));
  };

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
      await fetchLogs(t.id);
      setLoading(false);

      channel = supabase
        .channel(`webhook-logs-${t.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "webhook_logs",
            filter: `tenant_id=eq.${t.id}`,
          },
          (payload: any) => {
            const row = payload.new;
            if (row.status === "failed")
              toast.error(`Webhook falhou: ${row.error_message || row.event_type}`);
            else toast.success(`Webhook ${row.event_type || ""} ok`);
            fetchLogs(t.id);
          },
        )
        .subscribe();
    })();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [school]);

  const fetchLogs = async (tenantId: string) => {
    const { data } = await supabase
      .from("webhook_logs")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .limit(500);
    setItems(data || []);
  };

  const filtered = useMemo(() => {
    const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
    const ql = q.trim().toLowerCase();
    return items.filter((i) => {
      if (period !== "all" && new Date(i.created_at).getTime() < cutoff) return false;
      if (eventFilter !== "all" && i.event_type !== eventFilter) return false;
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      if (ql) {
        const hay =
          `${i.event_type || ""} ${i.event_id || ""} ${i.error_message || ""}`.toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
  }, [items, q, eventFilter, statusFilter, period]);

  const eventTypes = useMemo(
    () => Array.from(new Set(items.map((i) => i.event_type).filter(Boolean))).sort(),
    [items],
  );

  const slaByType = useMemo(() => {
    const map = new Map<string, { count: number; failed: number; durations: number[] }>();
    for (const i of filtered) {
      const k = i.event_type || "unknown";
      const cur = map.get(k) || { count: 0, failed: 0, durations: [] };
      cur.count++;
      if (i.status === "failed") cur.failed++;
      if (typeof i.processing_ms === "number") cur.durations.push(i.processing_ms);
      map.set(k, cur);
    }
    return Array.from(map.entries())
      .map(([type, v]) => ({
        type,
        count: v.count,
        failed: v.failed,
        failurePct: v.count ? (v.failed / v.count) * 100 : 0,
        successRate: v.count ? ((v.count - v.failed) / v.count) * 100 : 0,
        avg: v.durations.length ? v.durations.reduce((a, b) => a + b, 0) / v.durations.length : 0,
        p95: percentile(v.durations, 95),
        max: v.durations.length ? Math.max(...v.durations) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  // Alertas
  const alerts = useMemo(() => {
    const out: {
      type: string;
      reason: string;
      value: number;
      limit: number;
      metric: "failure" | "p95";
    }[] = [];
    for (const r of slaByType) {
      const thr = thresholds.perEvent[r.type] || thresholds.default;
      if (r.count >= 3 && r.failurePct > thr.failurePct) {
        out.push({
          type: r.type,
          reason: `Taxa de falha ${r.failurePct.toFixed(1)}% > ${thr.failurePct}%`,
          value: r.failurePct,
          limit: thr.failurePct,
          metric: "failure",
        });
      }
      if (r.p95 > thr.p95Ms) {
        out.push({
          type: r.type,
          reason: `p95 ${r.p95}ms > ${thr.p95Ms}ms`,
          value: r.p95,
          limit: thr.p95Ms,
          metric: "p95",
        });
      }
    }
    return out;
  }, [slaByType, thresholds]);

  // Toast em alertas novos
  useEffect(() => {
    const next = new Set(alertedKeys);
    for (const a of alerts) {
      const k = `${a.type}-${a.metric}`;
      if (!next.has(k)) {
        toast.warning(`⚠ ${a.type}: ${a.reason}`);
        next.add(k);
      }
    }
    if (next.size !== alertedKeys.size) setAlertedKeys(next);
  }, [alerts]);

  // Séries temporais (bucket por hora se period<=1, senão por dia)
  const timeSeries = useMemo(() => {
    const byDay = period === "1" ? false : true;
    const bucketMs = byDay ? 86400000 : 3600000;
    const map = new Map<
      number,
      { ts: number; total: number; failed: number; durations: number[] }
    >();
    for (const i of filtered) {
      const t = new Date(i.created_at).getTime();
      const b = Math.floor(t / bucketMs) * bucketMs;
      const cur = map.get(b) || { ts: b, total: 0, failed: 0, durations: [] };
      cur.total++;
      if (i.status === "failed") cur.failed++;
      if (typeof i.processing_ms === "number") cur.durations.push(i.processing_ms);
      map.set(b, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => a.ts - b.ts)
      .map((v) => ({
        label: new Date(v.ts).toLocaleString(
          "pt-BR",
          byDay ? { day: "2-digit", month: "2-digit" } : { hour: "2-digit", minute: "2-digit" },
        ),
        avgMs: v.durations.length
          ? Math.round(v.durations.reduce((a, b) => a + b, 0) / v.durations.length)
          : 0,
        p95Ms: percentile(v.durations, 95),
        successRate: v.total ? Math.round(((v.total - v.failed) / v.total) * 100) : 0,
        total: v.total,
        failed: v.failed,
      }));
  }, [filtered, period]);

  const errorPatterns = useMemo(() => {
    const map = new Map<string, { count: number; lastAt: string; events: Set<string> }>();
    for (const i of filtered) {
      if (i.status !== "failed" || !i.error_message) continue;
      const key = i.error_message
        .replace(/\b[0-9a-f]{8,}\b/gi, "*")
        .replace(/\d+/g, "#")
        .slice(0, 200);
      const cur = map.get(key) || { count: 0, lastAt: i.created_at, events: new Set<string>() };
      cur.count++;
      if (i.event_type) cur.events.add(i.event_type);
      if (new Date(i.created_at) > new Date(cur.lastAt)) cur.lastAt = i.created_at;
      map.set(key, cur);
    }
    return Array.from(map.entries())
      .map(([pattern, v]) => ({
        pattern,
        count: v.count,
        lastAt: v.lastAt,
        events: Array.from(v.events),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filtered]);

  const failed = filtered.filter((i) => i.status === "failed").length;
  const processed = filtered.filter((i) => i.status === "processed").length;
  const sigInvalid = filtered.filter((i) => !i.signature_valid).length;
  const overallAvg = (() => {
    const d = filtered
      .map((i) => i.processing_ms)
      .filter((n): n is number => typeof n === "number");
    return d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
  })();

  const addPreset = () => {
    const name = presetName.trim();
    if (!name) {
      toast.error("Dê um nome ao preset");
      return;
    }
    const p: Preset = { id: crypto.randomUUID(), name, q, eventFilter, statusFilter, period };
    savePresets([p, ...presets]);
    setPresetName("");
    toast.success(`Preset "${name}" salvo`);
  };
  const applyPreset = (p: Preset) => {
    setQ(p.q);
    setEventFilter(p.eventFilter);
    setStatusFilter(p.statusFilter);
    setPeriod(p.period as any);
    toast.success(`Preset "${p.name}" aplicado`);
  };
  const removePreset = (id: string) => savePresets(presets.filter((p) => p.id !== id));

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
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10">
            <Webhook className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">Logs de Webhook</h1>
            <p className="text-xs text-muted-foreground">{tenant.name} · SLA, gráficos e alertas</p>
          </div>
          <ThresholdsDialog
            open={thrOpen}
            setOpen={setThrOpen}
            thresholds={thresholds}
            settings={settings}
            onSave={(t, s) => saveAll(t, s)}
            eventTypes={eventTypes}
            onTest={triggerEvaluation}
            testing={testing}
          />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {alerts.length > 0 && (
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-amber-300">
                <BellRing className="w-4 h-4" /> Alertas ativos ({alerts.length})
              </CardTitle>
              <CardDescription>
                Limites configuráveis ultrapassados no período selecionado.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="grid md:grid-cols-2 gap-2">
                {alerts.map((a, i) => (
                  <li
                    key={i}
                    className="text-xs flex items-center gap-2 p-2 rounded border border-amber-500/30 bg-amber-500/10"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="font-medium">{a.type}</span>
                    <span className="text-amber-300/90">— {a.reason}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-400" /> Notificações enviadas
            </CardTitle>
            <CardDescription>
              Histórico de alertas disparados pelo monitor automático (e-mail e webhook).
              {!settings.email_enabled &&
                !settings.webhook_enabled &&
                " Ative em Limites para começar a receber."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground text-sm">
                Nenhum alerta disparado ainda.
              </div>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto">
                {history.map((h: any) => (
                  <li
                    key={h.id}
                    className="p-2 rounded border border-border/40 bg-muted/10 text-xs flex items-center gap-3 flex-wrap"
                  >
                    <span className="text-muted-foreground">
                      {new Date(h.notified_at).toLocaleString("pt-BR")}
                    </span>
                    <code className="font-medium">{h.event_type}</code>
                    <span>
                      {h.metric === "failure"
                        ? `falha ${h.value}% > ${h.threshold}%`
                        : `p95 ${h.value}ms > ${h.threshold}ms`}
                    </span>
                    {(h.channels || []).map((c: string) => (
                      <Badge key={c} variant="outline" className="text-[10px] capitalize">
                        {c}
                      </Badge>
                    ))}
                    {h.email_status && (
                      <span
                        className={h.email_status === "sent" ? "text-emerald-400" : "text-rose-400"}
                      >
                        email: {h.email_status}
                      </span>
                    )}
                    {h.webhook_status && (
                      <span
                        className={
                          h.webhook_status === "sent" ? "text-emerald-400" : "text-rose-400"
                        }
                      >
                        webhook: {h.webhook_status}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Processados</CardDescription>
              <CardTitle className="text-2xl text-emerald-400">{processed}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Falhas</CardDescription>
              <CardTitle className="text-2xl text-rose-400">{failed}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Sig. inválida</CardDescription>
              <CardTitle className="text-2xl text-amber-400">{sigInvalid}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tempo médio</CardDescription>
              <CardTitle className="text-2xl">
                {overallAvg.toFixed(0)}
                <span className="text-sm text-muted-foreground"> ms</span>
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-4 h-4" /> Busca avançada
            </CardTitle>
            <CardDescription>
              Filtre por evento, status, período ou texto livre. Salve combinações como presets.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid md:grid-cols-4 gap-3">
              <Input placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} />
              <select
                className="h-10 px-3 rounded-md border border-border bg-background text-sm"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
              >
                <option value="all">Todos eventos</option>
                {eventTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                className="h-10 px-3 rounded-md border border-border bg-background text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">Todos status</option>
                <option value="processed">Processados</option>
                <option value="failed">Falhas</option>
                <option value="received">Recebidos</option>
              </select>
              <select
                className="h-10 px-3 rounded-md border border-border bg-background text-sm"
                value={period}
                onChange={(e) => setPeriod(e.target.value as any)}
              >
                <option value="1">Últimas 24h</option>
                <option value="7">Últimos 7 dias</option>
                <option value="30">Últimos 30 dias</option>
                <option value="all">Todos</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Input
                className="max-w-[220px]"
                placeholder="Nome do preset..."
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
              />
              <Button size="sm" variant="outline" onClick={addPreset}>
                <BookmarkPlus className="w-4 h-4 mr-1" /> Salvar preset
              </Button>
              <div className="flex flex-wrap gap-1.5 ml-2">
                {presets.length === 0 && (
                  <span className="text-xs text-muted-foreground">Nenhum preset salvo.</span>
                )}
                {presets.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border/60 bg-muted/30 text-xs"
                  >
                    <button
                      onClick={() => applyPreset(p)}
                      className="flex items-center gap-1 hover:text-primary"
                    >
                      <Bookmark className="w-3 h-3" /> {p.name}
                    </button>
                    <button
                      onClick={() => removePreset(p.id)}
                      className="text-muted-foreground hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LineChartIcon className="w-4 h-4 text-sky-400" /> Tempo de processamento
              </CardTitle>
              <CardDescription>Média e p95 ao longo do tempo (ms).</CardDescription>
            </CardHeader>
            <CardContent>
              {timeSeries.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">Sem dados.</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={timeSeries}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      opacity={0.3}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line
                      type="monotone"
                      dataKey="avgMs"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dot={false}
                      name="Média"
                    />
                    <Line
                      type="monotone"
                      dataKey="p95Ms"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={false}
                      name="p95"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" /> Volume e taxa de sucesso
              </CardTitle>
              <CardDescription>Eventos por período com sucesso (%).</CardDescription>
            </CardHeader>
            <CardContent>
              {timeSeries.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">Sem dados.</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={timeSeries}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      opacity={0.3}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis
                      yAxisId="l"
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis
                      yAxisId="r"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      yAxisId="l"
                      dataKey="total"
                      fill="#6366f1"
                      name="Total"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      yAxisId="l"
                      dataKey="failed"
                      fill="#f43f5e"
                      name="Falhas"
                      radius={[4, 4, 0, 0]}
                    />
                    <Line
                      yAxisId="r"
                      type="monotone"
                      dataKey="successRate"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                      name="Sucesso %"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" /> SLA por tipo de evento
              </CardTitle>
              <CardDescription>
                Compare com seus limites em <Settings2 className="inline w-3 h-3" /> Limites.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {slaByType.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Sem dados no período.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-xs text-muted-foreground border-b">
                      <tr>
                        <th className="py-2">Evento</th>
                        <th>#</th>
                        <th>Sucesso</th>
                        <th>Avg</th>
                        <th>p95</th>
                        <th>Max</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slaByType.map((r) => {
                        const thr = thresholds.perEvent[r.type] || thresholds.default;
                        const failBad = r.count >= 3 && r.failurePct > thr.failurePct;
                        const p95Bad = r.p95 > thr.p95Ms;
                        return (
                          <tr key={r.type} className="border-b">
                            <td className="py-2 pr-2 truncate max-w-[160px]" title={r.type}>
                              {r.type}
                            </td>
                            <td>{r.count}</td>
                            <td
                              className={
                                failBad ? "text-rose-400 font-semibold" : "text-emerald-400"
                              }
                            >
                              {r.successRate.toFixed(0)}%
                            </td>
                            <td>{r.avg.toFixed(0)}ms</td>
                            <td className={p95Bad ? "text-rose-400 font-semibold" : ""}>
                              {r.p95}ms
                            </td>
                            <td>{r.max}ms</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Padrões de erro
              </CardTitle>
              <CardDescription>Erros agrupados por mensagem normalizada.</CardDescription>
            </CardHeader>
            <CardContent>
              {errorPatterns.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Nenhum erro no período. 🎉
                </div>
              ) : (
                <ul className="space-y-2">
                  {errorPatterns.map((p, i) => (
                    <li key={i} className="p-2 rounded-lg border border-border/40 bg-muted/10">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-[10px]">
                          {p.count}x
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(p.lastAt).toLocaleString("pt-BR")}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-rose-300 line-clamp-2">
                        {p.pattern}
                      </div>
                      {p.events.length > 0 && (
                        <div className="text-[10px] text-muted-foreground mt-1">
                          eventos: {p.events.join(", ")}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tentativas ({filtered.length})</CardTitle>
            <CardDescription>Resultado dos filtros aplicados acima.</CardDescription>
          </CardHeader>
          <CardContent>
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">Nenhum registro.</div>
            ) : (
              <div className="space-y-2">
                {filtered.map((it) => {
                  const ok = it.status === "processed";
                  return (
                    <div key={it.id} className="rounded-lg border border-border/40 bg-muted/10">
                      <button
                        onClick={() => setExpanded(expanded === it.id ? null : it.id)}
                        className="w-full p-3 flex items-center gap-3 text-left hover:bg-muted/20"
                      >
                        {ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : it.signature_valid ? (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{it.event_type || "—"}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {it.status}
                            </Badge>
                            {!it.signature_valid && (
                              <Badge className="text-[10px] bg-amber-500/15 text-amber-400 border-amber-500/30">
                                sig inválida
                              </Badge>
                            )}
                            {typeof it.processing_ms === "number" && (
                              <span className="text-[10px] text-muted-foreground">
                                {it.processing_ms}ms
                              </span>
                            )}
                          </div>
                          {it.error_message && (
                            <div className="text-xs text-rose-400 mt-0.5 truncate">
                              {it.error_message}
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(it.created_at).toLocaleString("pt-BR")}
                        </span>
                        {expanded === it.id ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                      {expanded === it.id && (
                        <div className="border-t border-border/40 p-3 bg-background/50">
                          <div className="text-xs text-muted-foreground mb-1">
                            Event ID: <code>{it.event_id || "—"}</code>
                          </div>
                          <pre className="text-[11px] overflow-auto max-h-64 bg-muted/30 p-2 rounded">
                            {JSON.stringify(it.payload, null, 2)}
                          </pre>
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

function ThresholdsDialog({
  open,
  setOpen,
  thresholds,
  settings,
  onSave,
  eventTypes,
  onTest,
  testing,
}: {
  open: boolean;
  setOpen: (b: boolean) => void;
  thresholds: Thresholds;
  settings: AlertSettings;
  onSave: (t: Thresholds, s: AlertSettings) => void;
  eventTypes: string[];
  onTest: () => void;
  testing: boolean;
}) {
  const [draft, setDraft] = useState<Thresholds>(thresholds);
  const [s, setS] = useState<AlertSettings>(settings);
  useEffect(() => {
    if (open) {
      setDraft(thresholds);
      setS(settings);
    }
  }, [open, thresholds, settings]);
  const setDef = (k: keyof Threshold, v: number) =>
    setDraft({ ...draft, default: { ...draft.default, [k]: v } });
  const setEv = (type: string, k: keyof Threshold, v: number) => {
    const cur = draft.perEvent[type] || { ...draft.default };
    setDraft({ ...draft, perEvent: { ...draft.perEvent, [type]: { ...cur, [k]: v } } });
  };
  const removeEv = (type: string) => {
    const next = { ...draft.perEvent };
    delete next[type];
    setDraft({ ...draft, perEvent: next });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Settings2 className="w-4 h-4 mr-1" /> Limites
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Alertas e notificações</DialogTitle>
          <DialogDescription>
            Limites por evento e destinos para receber alertas (e-mail e webhook).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="p-3 rounded border border-border/50 space-y-3">
            <div className="text-sm font-medium">Notificações</div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <Label className="text-xs">E-mail</Label>
              </div>
              <Switch
                checked={s.email_enabled}
                onCheckedChange={(v) => setS({ ...s, email_enabled: v })}
              />
            </div>
            <Input
              type="email"
              placeholder="alerts@exemplo.com"
              value={s.notify_email || ""}
              onChange={(e) => setS({ ...s, notify_email: e.target.value })}
              disabled={!s.email_enabled}
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Webhook className="w-4 h-4" />
                <Label className="text-xs">Webhook (POST)</Label>
              </div>
              <Switch
                checked={s.webhook_enabled}
                onCheckedChange={(v) => setS({ ...s, webhook_enabled: v })}
              />
            </div>
            <Input
              placeholder="https://exemplo.com/alerts"
              value={s.notify_webhook_url || ""}
              onChange={(e) => setS({ ...s, notify_webhook_url: e.target.value })}
              disabled={!s.webhook_enabled}
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">Janela (min)</Label>
                <Input
                  type="number"
                  value={s.evaluation_window_minutes}
                  onChange={(e) =>
                    setS({ ...s, evaluation_window_minutes: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <Label className="text-xs">Cooldown (min)</Label>
                <Input
                  type="number"
                  value={s.cooldown_minutes}
                  onChange={(e) => setS({ ...s, cooldown_minutes: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label className="text-xs">Mín. eventos</Label>
                <Input
                  type="number"
                  value={s.min_event_count}
                  onChange={(e) => setS({ ...s, min_event_count: Number(e.target.value) })}
                />
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Avaliação automática a cada 5 min. E-mail requer <code>RESEND_API_KEY</code>{" "}
              configurada no servidor.
            </p>
          </div>
          <div className="p-3 rounded border border-border/50">
            <div className="text-sm font-medium mb-2">Padrão (todos eventos)</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Falha máx (%)</Label>
                <Input
                  type="number"
                  value={draft.default.failurePct}
                  onChange={(e) => setDef("failurePct", Number(e.target.value))}
                />
              </div>
              <div>
                <Label className="text-xs">p95 máx (ms)</Label>
                <Input
                  type="number"
                  value={draft.default.p95Ms}
                  onChange={(e) => setDef("p95Ms", Number(e.target.value))}
                />
              </div>
            </div>
          </div>
          <div>
            <div className="text-sm font-medium mb-2">Por tipo de evento</div>
            <div className="space-y-2">
              {eventTypes.length === 0 && (
                <div className="text-xs text-muted-foreground">
                  Nenhum tipo de evento detectado ainda.
                </div>
              )}
              {eventTypes.map((t) => {
                const v = draft.perEvent[t];
                return (
                  <div key={t} className="p-2 rounded border border-border/40 bg-muted/10">
                    <div className="flex items-center justify-between mb-2">
                      <code className="text-xs">{t}</code>
                      {v ? (
                        <button
                          onClick={() => removeEv(t)}
                          className="text-[10px] text-rose-400 hover:underline"
                        >
                          usar padrão
                        </button>
                      ) : (
                        <button
                          onClick={() => setEv(t, "failurePct", draft.default.failurePct)}
                          className="text-[10px] text-primary hover:underline"
                        >
                          customizar
                        </button>
                      )}
                    </div>
                    {v && (
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          value={v.failurePct}
                          onChange={(e) => setEv(t, "failurePct", Number(e.target.value))}
                          placeholder="Falha %"
                        />
                        <Input
                          type="number"
                          value={v.p95Ms}
                          onChange={(e) => setEv(t, "p95Ms", Number(e.target.value))}
                          placeholder="p95 ms"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onTest} disabled={testing}>
            <Send className="w-3 h-3 mr-1" />
            {testing ? "Avaliando..." : "Testar agora"}
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              onSave(draft, s);
              setOpen(false);
            }}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
