import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ArrowLeft, GaugeCircle, Save, Trash2, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/access-policies")({
  head: () => ({
    meta: [
      { title: "Políticas de acesso e SLA · Sonata" },
      {
        name: "description",
        content:
          "Configure a janela e os níveis do bloqueio progressivo, validade das permissões e SLA por escola e tipo de sala.",
      },
      { property: "og:title", content: "Políticas de acesso e SLA · Sonata" },
      {
        property: "og:description",
        content: "Limiares de rate limiting e SLA de permissões por escola e tipo de sala.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RequireAuth roles={["admin", "teacher"]}>
      <AccessPoliciesPage />
    </RequireAuth>
  ),
});

type Policy = {
  id: string;
  tenant_id: string;
  room_type: string;
  window_minutes: number;
  level1_attempts: number;
  level1_block_minutes: number;
  level2_attempts: number;
  level2_block_minutes: number;
  level3_attempts: number;
  level3_block_minutes: number;
  level4_attempts: number;
  level4_block_minutes: number;
  default_grant_days: number;
  auto_renew: boolean;
  sla_minutes: number;
};

const DEFAULTS = {
  window_minutes: 10,
  level1_attempts: 5,
  level1_block_minutes: 1,
  level2_attempts: 10,
  level2_block_minutes: 5,
  level3_attempts: 15,
  level3_block_minutes: 30,
  level4_attempts: 20,
  level4_block_minutes: 120,
  default_grant_days: 30,
  auto_renew: false,
  sla_minutes: 1440,
};

const NUM_FIELDS: { key: keyof typeof DEFAULTS; label: string }[] = [
  { key: "window_minutes", label: "Janela (min)" },
  { key: "level1_attempts", label: "Nível 1 · tentativas" },
  { key: "level1_block_minutes", label: "Nível 1 · bloqueio (min)" },
  { key: "level2_attempts", label: "Nível 2 · tentativas" },
  { key: "level2_block_minutes", label: "Nível 2 · bloqueio (min)" },
  { key: "level3_attempts", label: "Nível 3 · tentativas" },
  { key: "level3_block_minutes", label: "Nível 3 · bloqueio (min)" },
  { key: "level4_attempts", label: "Nível 4 · tentativas" },
  { key: "level4_block_minutes", label: "Nível 4 · bloqueio (min)" },
  { key: "default_grant_days", label: "Validade padrão (dias)" },
  { key: "sla_minutes", label: "SLA (min)" },
];

function AccessPoliciesPage() {
  const [tenants, setTenants] = useState<{ id: string; name: string }[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [tenantId, setTenantId] = useState("");
  const [roomType, setRoomType] = useState("*");
  const [form, setForm] = useState({ ...DEFAULTS });

  const load = async () => {
    setLoading(true);
    const [{ data: t }, { data: p }] = await Promise.all([
      supabase.from("tenants").select("id, name"),
      (supabase as any)
        .from("tenant_access_policies")
        .select("*")
        .order("room_type", { ascending: true }),
    ]);
    setTenants((t ?? []) as any);
    setPolicies((p ?? []) as Policy[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const editPolicy = (p: Policy) => {
    setTenantId(p.tenant_id);
    setRoomType(p.room_type);
    setForm({
      window_minutes: p.window_minutes,
      level1_attempts: p.level1_attempts,
      level1_block_minutes: p.level1_block_minutes,
      level2_attempts: p.level2_attempts,
      level2_block_minutes: p.level2_block_minutes,
      level3_attempts: p.level3_attempts,
      level3_block_minutes: p.level3_block_minutes,
      level4_attempts: p.level4_attempts,
      level4_block_minutes: p.level4_block_minutes,
      default_grant_days: p.default_grant_days,
      auto_renew: p.auto_renew,
      sla_minutes: p.sla_minutes,
    });
  };

  const save = async () => {
    if (!tenantId) {
      toast.error("Selecione a escola.");
      return;
    }
    setBusy(true);
    const { error } = await (supabase as any).from("tenant_access_policies").upsert(
      {
        tenant_id: tenantId,
        room_type: (roomType.trim() || "*").toLowerCase().slice(0, 48),
        ...form,
      },
      { onConflict: "tenant_id,room_type" },
    );
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Política salva.");
    load();
  };

  const remove = async (id: string) => {
    const { error } = await (supabase as any)
      .from("tenant_access_policies")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Política removida.");
    load();
  };

  const schoolName = (id: string) => tenants.find((t) => t.id === id)?.name ?? id;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" /> Painel
          </Link>
        </Button>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <GaugeCircle className="h-6 w-6 text-primary" /> Políticas de acesso e SLA
        </h1>
        <Button className="ml-auto" variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>

      <section className="mb-8 rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-medium">Configurar por escola e tipo de sala</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
            placeholder="Tipo de sala (* para todas)"
            value={roomType}
            onChange={(e) => setRoomType(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={form.auto_renew}
              onChange={(e) => setForm({ ...form, auto_renew: e.target.checked })}
            />
            Renovação automática por SLA
          </label>
          {NUM_FIELDS.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-xs text-muted-foreground">{f.label}</label>
              <Input
                type="number"
                min={1}
                value={String(form[f.key] as number)}
                onChange={(e) =>
                  setForm({ ...form, [f.key]: Math.max(1, Number(e.target.value) || 1) })
                }
              />
            </div>
          ))}
        </div>
        <Button className="mt-4" onClick={save} disabled={busy}>
          <Save className="mr-2 h-4 w-4" /> Salvar política
        </Button>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Políticas ativas</h2>
        <div className="space-y-2">
          {policies.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm"
            >
              <span className="font-medium">{schoolName(p.tenant_id)}</span>
              <span className="font-mono text-xs text-muted-foreground">{p.room_type}</span>
              <span className="text-xs text-muted-foreground">
                janela {p.window_minutes}min · {p.level1_attempts}/{p.level1_block_minutes}m ·{" "}
                {p.level2_attempts}/{p.level2_block_minutes}m · {p.level3_attempts}/
                {p.level3_block_minutes}m · {p.level4_attempts}/{p.level4_block_minutes}m
              </span>
              <span className="text-xs text-muted-foreground">
                validade {p.default_grant_days}d · SLA {p.sla_minutes}min
                {p.auto_renew ? " · auto" : ""}
              </span>
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="outline" onClick={() => editPolicy(p)}>
                  Editar
                </Button>
                <Button size="sm" variant="outline" onClick={() => remove(p.id)}>
                  <Trash2 className="mr-1 h-4 w-4" /> Remover
                </Button>
              </div>
            </div>
          ))}
          {policies.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhuma política configurada — os limiares padrão são usados.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/access-policies')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/access-policies"!</div>
}
