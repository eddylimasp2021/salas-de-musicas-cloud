import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ArrowLeft, RefreshCw, ShieldCheck, Timer, Trash2, Download } from "lucide-react";
import {
  grantRoomAccess,
  renewRoomAccess,
  revokeRoomAccess,
  runGrantLifecycle,
} from "@/lib/permissions.functions";

export const Route = createFileRoute("/permissions-audit")({
  head: () => ({
    meta: [
      { title: "Auditoria de permissões por sala · Sonata" },
      {
        name: "description",
        content:
          "Acompanhe quem concedeu, renovou ou removeu permissões por escola e sala, com expiração e SLA.",
      },
      { property: "og:title", content: "Auditoria de permissões por sala · Sonata" },
      {
        property: "og:description",
        content: "Trilha detalhada de concessão, renovação e revogação de acessos por sala.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RequireAuth roles={["teacher", "admin"]}>
      <PermissionsAuditPage />
    </RequireAuth>
  ),
});

type Grant = {
  id: string;
  tenant_id: string;
  user_id: string;
  room: string;
  role: string;
  status: string;
  expires_at: string | null;
  auto_renew: boolean;
  sla_minutes: number;
  granted_at: string;
};
type AuditRow = {
  id: string;
  tenant_id: string | null;
  room: string | null;
  target_user_id: string | null;
  actor_id: string | null;
  action: string;
  role: string | null;
  expires_at: string | null;
  reason: string | null;
  created_at: string;
};

const ACTION_LABEL: Record<string, string> = {
  grant: "Concedeu",
  revoke: "Removeu",
  renew: "Renovou",
  auto_renew: "Renovou (auto)",
  expire: "Expirou",
};

function PermissionsAuditPage() {
  const [tenants, setTenants] = useState<{ id: string; name: string }[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [quickAction, setQuickAction] = useState<string>("all");
  const [quickStatus, setQuickStatus] = useState<string>("all");
  const [quickTenant, setQuickTenant] = useState<string>("all");
  const [live, setLive] = useState(false);

  const [tenantId, setTenantId] = useState("");
  const [targetUser, setTargetUser] = useState("");
  const [room, setRoom] = useState("");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [days, setDays] = useState("30");
  const [autoRenew, setAutoRenew] = useState(false);
  const [sla, setSla] = useState("1440");

  const load = async () => {
    setLoading(true);
    const [{ data: t }, { data: g }, { data: a }] = await Promise.all([
      supabase.from("tenants").select("id, name"),
      (supabase as any)
        .from("room_access_grants")
        .select("*")
        .order("granted_at", { ascending: false })
        .limit(300),
      (supabase as any)
        .from("permission_audit")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300),
    ]);
    setTenants((t ?? []) as any);
    setGrants((g ?? []) as Grant[]);
    setAudit((a ?? []) as AuditRow[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  // Realtime: reflect grants/revocations as soon as they happen.
  useEffect(() => {
    const channel = supabase
      .channel("permissions-audit-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "permission_audit" },
        (payload) => {
          const row = payload.new as AuditRow;
          if (payload.eventType === "INSERT" && row?.id) {
            setAudit((prev) => [row, ...prev.filter((r) => r.id !== row.id)].slice(0, 300));
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_access_grants" },
        (payload) => {
          const row = payload.new as Grant;
          if (payload.eventType === "DELETE") {
            const oldId = (payload.old as any)?.id;
            setGrants((prev) => prev.filter((g) => g.id !== oldId));
            return;
          }
          if (!row?.id) return;
          setGrants((prev) => {
            const rest = prev.filter((g) => g.id !== row.id);
            return [row, ...rest].slice(0, 300);
          });
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const schoolName = (id: string | null) =>
    tenants.find((t) => t.id === id)?.name ?? (id ?? "—");

  const filteredAudit = useMemo(() => {
    const term = q.trim().toLowerCase();
    return audit.filter((r) => {
      if (quickAction !== "all" && r.action !== quickAction) return false;
      if (quickTenant !== "all" && r.tenant_id !== quickTenant) return false;
      if (!term) return true;
      return [
        r.action,
        r.room,
        r.role,
        r.reason,
        r.target_user_id,
        r.actor_id,
        schoolName(r.tenant_id),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [audit, q, tenants, quickAction, quickTenant]);

  const filteredGrants = useMemo(
    () =>
      grants.filter(
        (g) =>
          (quickStatus === "all" || g.status === quickStatus) &&
          (quickTenant === "all" || g.tenant_id === quickTenant),
      ),
    [grants, quickStatus, quickTenant],
  );

  const act = async (fn: () => Promise<any>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Operação não permitida.");
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const head = "data,acao,escola,sala,perfil,usuario,responsavel,expira_em,motivo\n";
    const body = filteredAudit
      .map((r) =>
        [
          new Date(r.created_at).toISOString(),
          ACTION_LABEL[r.action] ?? r.action,
          schoolName(r.tenant_id),
          r.room ?? "",
          r.role ?? "",
          r.target_user_id ?? "",
          r.actor_id ?? "",
          r.expires_at ?? "",
          (r.reason ?? "").replace(/[,\n]/g, " "),
        ].join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(new Blob([head + body], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "auditoria-permissoes.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" /> Painel
          </Link>
        </Button>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <ShieldCheck className="h-6 w-6 text-primary" /> Auditoria de permissões
        </h1>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            live ? "bg-emerald-500/10 text-emerald-400" : "bg-muted text-muted-foreground"
          }`}
        >
          {live ? "ao vivo" : "offline"}
        </span>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => act(() => runGrantLifecycle({}), "Rotina de expiração executada.")}
          >
            <Timer className="mr-2 h-4 w-4" /> Rodar expiração
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="mr-2 h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
          </Button>
        </div>
      </div>

      <section className="mb-6 flex flex-wrap items-center gap-2">
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={quickTenant}
          onChange={(e) => setQuickTenant(e.target.value)}
        >
          <option value="all">Todas as escolas</option>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {[
          ["all", "Todas as ações"],
          ["grant", "Concessões"],
          ["renew", "Renovações"],
          ["auto_renew", "Auto-renovações"],
          ["revoke", "Remoções"],
          ["expire", "Expirações"],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setQuickAction(value)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              quickAction === value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
        {[
          ["all", "Todos os status"],
          ["active", "Ativos"],
          ["expired", "Expirados"],
          ["revoked", "Revogados"],
        ].map(([value, label]) => (
          <button
            key={`s-${value}`}
            onClick={() => setQuickStatus(value)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              quickStatus === value
                ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </section>

      <section className="mb-8 rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-medium">Conceder acesso por sala</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
          >
            <option value="">Escola...</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <Input
            placeholder="ID do usuário"
            value={targetUser}
            onChange={(e) => setTargetUser(e.target.value)}
          />
          <Input placeholder="Sala (ou * para todas)" value={room} onChange={(e) => setRoom(e.target.value)} />
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value as any)}
          >
            <option value="student">Aluno</option>
            <option value="teacher">Professor</option>
          </select>
          <Input placeholder="Validade (dias)" value={days} onChange={(e) => setDays(e.target.value)} />
          <Input placeholder="SLA (minutos)" value={sla} onChange={(e) => setSla(e.target.value)} />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={autoRenew}
              onChange={(e) => setAutoRenew(e.target.checked)}
            />
            Renovação automática ao expirar
          </label>
        </div>
        <Button
          className="mt-4"
          disabled={busy}
          onClick={() =>
            act(
              () =>
                grantRoomAccess({
                  data: {
                    tenantId,
                    userId: targetUser.trim(),
                    room: room.trim() || "*",
                    role,
                    expiresInDays: Number(days) || 30,
                    autoRenew,
                    slaMinutes: Number(sla) || 1440,
                  },
                }),
              "Permissão concedida.",
            )
          }
        >
          Conceder
        </Button>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-medium">Permissões por sala</h2>
        <div className="space-y-2">
          {filteredGrants.map((g) => (
            <div
              key={g.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm"
            >
              <span className="font-medium">{schoolName(g.tenant_id)}</span>
              <span className="font-mono text-xs text-muted-foreground">{g.room}</span>
              <span className="text-muted-foreground">{g.role}</span>
              <span className="font-mono text-xs text-muted-foreground">{g.user_id.slice(0, 8)}…</span>
              <span className="text-xs text-muted-foreground">
                {g.expires_at
                  ? `expira ${new Date(g.expires_at).toLocaleDateString("pt-BR")}`
                  : "sem expiração"}
                {g.auto_renew ? " · auto" : ""} · SLA {g.sla_minutes}min
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  g.status === "active"
                    ? "bg-emerald-500/10 text-emerald-400"
                    : g.status === "expired"
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-destructive/10 text-destructive"
                }`}
              >
                {g.status}
              </span>
              <div className="ml-auto flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => act(() => renewRoomAccess({ data: { grantId: g.id } }), "Renovado.")}
                >
                  <Timer className="mr-1 h-4 w-4" /> Renovar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || g.status === "revoked"}
                  onClick={() => act(() => revokeRoomAccess({ data: { grantId: g.id } }), "Removido.")}
                >
                  <Trash2 className="mr-1 h-4 w-4" /> Remover
                </Button>
              </div>
            </div>
          ))}
          {filteredGrants.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma permissão por sala registrada.</p>
          )}
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-medium">Trilha de auditoria</h2>
          <Input
            className="ml-auto max-w-xs"
            placeholder="Buscar por ação, sala, usuário..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          {filteredAudit.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-xs sm:text-sm"
            >
              <span className="text-muted-foreground">
                {new Date(r.created_at).toLocaleString("pt-BR")}
              </span>
              <span className="font-medium">{ACTION_LABEL[r.action] ?? r.action}</span>
              <span className="text-muted-foreground">
                {schoolName(r.tenant_id)} · {r.room ?? "*"} · {r.role ?? "—"}
              </span>
              <span className="font-mono text-muted-foreground">
                alvo {r.target_user_id?.slice(0, 8) ?? "—"} · por {r.actor_id?.slice(0, 8) ?? "sistema"}
              </span>
              {r.reason && <span className="text-muted-foreground">“{r.reason}”</span>}
            </div>
          ))}
          {filteredAudit.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum registro de auditoria.</p>
          )}
        </div>
      </section>
    </main>
  );
}