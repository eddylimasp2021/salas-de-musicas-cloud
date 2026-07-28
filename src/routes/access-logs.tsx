import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, RefreshCw, ShieldAlert } from "lucide-react";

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

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase as any)
      .from("access_denied_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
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
    if (!term) return rows;
    return rows.filter((r) =>
      [r.user_email, r.role, r.route, r.room, r.endpoint, r.reason, schools[r.tenant_id ?? ""]]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term)),
    );
  }, [rows, q, schools]);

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
        <Button variant="outline" size="sm" className="ml-auto" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>

      <Input
        placeholder="Buscar por usuário, papel, escola, sala, rota ou motivo..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="mb-4"
      />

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
            {filtered.map((r) => (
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
    </main>
  );
}
