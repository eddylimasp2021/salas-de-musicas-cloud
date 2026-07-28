import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, RefreshCw, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/access-logs")({
  head: () => ({
    meta: [
      { title: "Auditoria de acessos negados · Sonata" },
      {
        name: "description",
        content:
          "Painel do administrador com todas as tentativas de acesso negadas: usuário, papel, escola, sala e motivo.",
      },
      { property: "og:title", content: "Auditoria de acessos negados · Sonata" },
      {
        property: "og:description",
        content: "Acompanhe tentativas bloqueadas por permissão em salas, rotas e endpoints.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RequireAuth roles={["admin"]}>
      <AccessLogsPage />
    </RequireAuth>
  ),
});

type Row = {
  id: string;
  created_at: string;
  user_email: string | null;
  role: string | null;
  tenant_id: string | null;
  room: string | null;
  route: string | null;
  endpoint: string | null;
  reason: string;
};

function AccessLogsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [schools, setSchools] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [fUser, setFUser] = useState("");
  const [fRole, setFRole] = useState("");
  const [fTenant, setFTenant] = useState("");
  const [fRoom, setFRoom] = useState("");
  const [fReason, setFReason] = useState("");
  const [fFrom, setFFrom] = useState("");
  const [fTo, setFTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase as any)
      .from("access_denied_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(2000);
    setRows((data ?? []) as Row[]);
    const { data: t } = await supabase.from("tenants").select("id, name");
    setSchools(Object.fromEntries((t ?? []).map((s: any) => [s.id, s.name])));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const has = (v: string | null | undefined, f: string) =>
      !f.trim() || String(v ?? "").toLowerCase().includes(f.trim().toLowerCase());
    return rows.filter((r) => {
      if (
        term &&
        ![r.user_email, r.role, r.route, r.room, r.endpoint, r.reason, schools[r.tenant_id ?? ""]]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(term))
      )
        return false;
      if (!has(r.user_email, fUser)) return false;
      if (!has(r.role, fRole)) return false;
      if (!has(schools[r.tenant_id ?? ""] ?? r.tenant_id, fTenant)) return false;
      if (!has(r.room, fRoom)) return false;
      if (!has(r.reason, fReason)) return false;
      const ts = new Date(r.created_at).getTime();
      if (fFrom && ts < new Date(fFrom).getTime()) return false;
      if (fTo && ts > new Date(fTo).getTime() + 86_399_000) return false;
      return true;
    });
  }, [rows, q, schools, fUser, fRole, fTenant, fRoom, fReason, fFrom, fTo]);

  useEffect(() => {
    setPage(1);
  }, [q, fUser, fRole, fTenant, fRoom, fReason, fFrom, fTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * pageSize, current * pageSize);

  const exportCsv = () => {
    const head = ["data", "usuario", "papel", "escola", "sala", "rota", "endpoint", "motivo"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      head.join(","),
      ...filtered.map((r) =>
        [
          new Date(r.created_at).toISOString(),
          r.user_email,
          r.role,
          schools[r.tenant_id ?? ""] ?? r.tenant_id,
          r.room,
          r.route,
          r.endpoint,
          r.reason,
        ]
          .map(esc)
          .join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `acessos-negados-${new Date().toISOString().slice(0, 10)}.csv`;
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
          <ShieldAlert className="h-6 w-6 text-destructive" /> Acessos negados
        </h1>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download className="mr-2 h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
          </Button>
        </div>
      </div>

      <Input
        placeholder="Buscar por usuário, papel, escola, sala, rota ou motivo..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="mb-3"
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <Input placeholder="Usuário" value={fUser} onChange={(e) => setFUser(e.target.value)} />
        <Input placeholder="Papel" value={fRole} onChange={(e) => setFRole(e.target.value)} />
        <Input placeholder="Escola" value={fTenant} onChange={(e) => setFTenant(e.target.value)} />
        <Input placeholder="Sala" value={fRoom} onChange={(e) => setFRoom(e.target.value)} />
        <Input placeholder="Motivo" value={fReason} onChange={(e) => setFReason(e.target.value)} />
        <Input type="date" value={fFrom} onChange={(e) => setFFrom(e.target.value)} />
        <Input type="date" value={fTo} onChange={(e) => setFTo(e.target.value)} />
        <Button
          variant="ghost"
          onClick={() => {
            setQ("");
            setFUser("");
            setFRole("");
            setFTenant("");
            setFRoom("");
            setFReason("");
            setFFrom("");
            setFTo("");
          }}
        >
          Limpar filtros
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="p-3">Data</th>
              <th className="p-3">Usuário</th>
              <th className="p-3">Papel</th>
              <th className="p-3">Escola</th>
              <th className="p-3">Sala</th>
              <th className="p-3">Rota / Endpoint</th>
              <th className="p-3">Motivo</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.id} className="border-t border-border/60">
                <td className="whitespace-nowrap p-3 text-muted-foreground">
                  {new Date(r.created_at).toLocaleString("pt-BR")}
                </td>
                <td className="p-3">{r.user_email ?? "—"}</td>
                <td className="p-3">{r.role ?? "—"}</td>
                <td className="p-3">{schools[r.tenant_id ?? ""] ?? r.tenant_id ?? "—"}</td>
                <td className="p-3">{r.room ?? "—"}</td>
                <td className="p-3 font-mono text-xs">
                  {r.route ?? "—"}
                  <span className="block text-muted-foreground">{r.endpoint ?? ""}</span>
                </td>
                <td className="p-3">{r.reason}</td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Nenhuma tentativa de acesso negada registrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>
          {filtered.length} registro(s) · página {current} de {totalPages}
        </span>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={current <= 1}
          >
            <ChevronLeft className="h-4 w-4" /> Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={current >= totalPages}
          >
            Próxima <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </main>
  );
}
