import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MENU_ITEMS, type Role, canAccess } from "@/lib/menu-config";
import { CheckCircle2, XCircle, Loader2, ArrowLeft, PlayCircle } from "lucide-react";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [{ title: "Auditoria de Menus · Sonata" }] }),
  component: AuditPage,
});

type Status = "idle" | "running" | "ok" | "fail" | "blocked";
type Result = { path: string; status: Status; message?: string; httpStatus?: number };

function AuditPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("student");
  const [schoolSlug, setSchoolSlug] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate({ to: "/auth" });
        return;
      }
      const { data: r } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();
      let currentRole: Role = (r?.role as Role) || "student";
      if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
      setRole(currentRole);
      const { data: m } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (m && m.length > 0) {
        const { data: t } = await supabase
          .from("tenants")
          .select("slug")
          .eq("id", m[0].tenant_id)
          .maybeSingle();
        if (t) setSchoolSlug(t.slug);
      }
      setReady(true);
    })();
  }, [navigate]);

  const probe = async (path: string): Promise<Result> => {
    try {
      const url = schoolSlug ? `${path}?school=${encodeURIComponent(schoolSlug)}` : path;
      const res = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        redirect: "manual",
      });
      if (res.status >= 200 && res.status < 400)
        return { path, status: "ok", httpStatus: res.status };
      return { path, status: "fail", httpStatus: res.status, message: `HTTP ${res.status}` };
    } catch (e: any) {
      return { path, status: "fail", message: e?.message || "Falha de rede" };
    }
  };

  const runAudit = async () => {
    setRunning(true);
    const next: Record<string, Result> = {};
    for (const item of MENU_ITEMS) {
      next[item.path] = { path: item.path, status: "running" };
      setResults({ ...next });
      if (!canAccess(item, role)) {
        next[item.path] = {
          path: item.path,
          status: "blocked",
          message: `Bloqueado para papel "${role}"`,
        };
        setResults({ ...next });
        continue;
      }
      const r = await probe(item.path);
      next[item.path] = r;
      setResults({ ...next });
      if (r.status === "fail") {
        toast.error(`${item.title} falhou`, {
          description: `${item.path} — ${r.message ?? "erro"}`,
        });
      }
    }
    setRunning(false);
    const fails = Object.values(next).filter((r) => r.status === "fail").length;
    if (fails === 0)
      toast.success("Auditoria concluída", {
        description: "Todas as rotas acessíveis responderam OK.",
      });
    else toast.warning(`Auditoria concluída com ${fails} falha(s)`);
  };

  if (!ready)
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Carregando…
      </div>
    );

  const StatusBadge = ({ s }: { s: Result | undefined }) => {
    if (!s || s.status === "idle") return <span className="text-xs text-muted-foreground">—</span>;
    if (s.status === "running")
      return (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" /> testando
        </span>
      );
    if (s.status === "ok")
      return (
        <span className="inline-flex items-center gap-1 text-xs text-green-400">
          <CheckCircle2 className="h-3 w-3" /> OK {s.httpStatus ? `(${s.httpStatus})` : ""}
        </span>
      );
    if (s.status === "blocked")
      return (
        <span className="inline-flex items-center gap-1 text-xs text-amber-400">
          <XCircle className="h-3 w-3" /> Bloqueado
        </span>
      );
    return (
      <span className="inline-flex items-center gap-1 text-xs text-red-400">
        <XCircle className="h-3 w-3" /> Falhou {s.httpStatus ? `(${s.httpStatus})` : ""}
      </span>
    );
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar ao Dashboard
          </Link>
          <Button onClick={runAudit} disabled={running} className="gap-2">
            <PlayCircle className="h-4 w-4" /> {running ? "Executando…" : "Rodar auditoria"}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold mb-2">Auditoria de Menus</h1>
        <p className="text-muted-foreground mb-8 text-sm">
          Sessão: papel <span className="capitalize font-semibold text-foreground">{role}</span>
          {schoolSlug ? (
            <>
              {" "}
              · escola <span className="font-mono text-foreground">{schoolSlug}</span>
            </>
          ) : (
            <> · sem escola ativa</>
          )}
        </p>

        <div className="glass-panel rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground border-b border-border/50">
              <tr>
                <th className="text-left px-4 py-3">Menu</th>
                <th className="text-left px-4 py-3">Rota</th>
                <th className="text-left px-4 py-3">Papéis permitidos</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Abrir</th>
              </tr>
            </thead>
            <tbody>
              {MENU_ITEMS.map((item) => {
                const r = results[item.path];
                const allowed = canAccess(item, role);
                return (
                  <tr key={item.path} className="border-b border-border/30 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{item.title}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {item.path}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {item.roles.join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge s={r} />
                    </td>
                    <td className="px-4 py-3">
                      {allowed ? (
                        <Link
                          to={item.path}
                          search={schoolSlug ? { school: schoolSlug } : (undefined as any)}
                          className="text-xs text-primary hover:underline"
                        >
                          abrir →
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">indisponível</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
