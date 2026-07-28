import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, Check, KeyRound, RefreshCw, X } from "lucide-react";
import { reviewAccessRequest } from "@/lib/access-requests.functions";

export const Route = createFileRoute("/access-requests")({
  head: () => ({
    meta: [
      { title: "Solicitar acesso à escola · Sonata" },
      {
        name: "description",
        content:
          "Peça acesso a uma escola de música, escolha o perfil desejado e acompanhe a aprovação do administrador.",
      },
      { property: "og:title", content: "Solicitar acesso à escola · Sonata" },
      {
        property: "og:description",
        content: "Fluxo de solicitação e aprovação de acesso por escola e sala.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <AccessRequestsPage />
    </RequireAuth>
  ),
});

type Tenant = { id: string; name: string; owner_id: string };
type Req = {
  id: string;
  tenant_id: string;
  user_id: string;
  user_email: string | null;
  requested_role: string;
  room: string | null;
  message: string | null;
  status: string;
  review_note: string | null;
  created_at: string;
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendente",
  approved: "Aprovada",
  rejected: "Recusada",
};

function AccessRequestsPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [rows, setRows] = useState<Req[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [tenantId, setTenantId] = useState("");
  const [role, setRole] = useState("student");
  const [room, setRoom] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    setLoading(true);
    const { data: s } = await supabase.auth.getSession();
    const uid = s.session?.user.id ?? null;
    setUserId(uid);
    setEmail(s.session?.user.email ?? null);
    if (uid) {
      const { data: roleRows } = await supabase.from("user_roles").select("role").eq("user_id", uid);
      setIsAdmin((roleRows ?? []).some((r: any) => r.role === "admin"));
    }
    const { data: t } = await supabase.from("tenants").select("id, name, owner_id");
    setTenants((t ?? []) as Tenant[]);
    const { data: r } = await (supabase as any)
      .from("access_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    setRows((r ?? []) as Req[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    if (!tenantId) return toast.error("Escolha uma escola.");
    if (!userId) return;
    setSaving(true);
    const { error } = await (supabase as any).from("access_requests").insert({
      tenant_id: tenantId,
      user_id: userId,
      user_email: email,
      requested_role: role,
      room: room.trim() || null,
      message: message.trim().slice(0, 500) || null,
      status: "pending",
    });
    setSaving(false);
    if (error) {
      toast.error(
        error.message.includes("duplicate")
          ? "Você já tem uma solicitação pendente para esta escola."
          : `Erro ao solicitar acesso: ${error.message}`,
      );
      return;
    }
    toast.success("Solicitação enviada! O administrador da escola vai avaliar.");
    setRoom("");
    setMessage("");
    load();
  };

  const review = async (id: string, approve: boolean) => {
    setSaving(true);
    try {
      await reviewAccessRequest({ data: { requestId: id, approve } });
      toast.success(approve ? "Acesso liberado e permissões atualizadas." : "Solicitação recusada.");
      load();
    } catch (e: any) {
      toast.error(e?.message ?? "Não foi possível revisar a solicitação.");
    } finally {
      setSaving(false);
    }
  };

  const mine = rows.filter((r) => r.user_id === userId);
  const toReview = rows.filter(
    (r) =>
      r.user_id !== userId &&
      (isAdmin || tenants.find((t) => t.id === r.tenant_id)?.owner_id === userId),
  );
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
          <KeyRound className="h-6 w-6 text-primary" /> Solicitações de acesso
        </h1>
        <Button variant="outline" size="sm" className="ml-auto" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>

      <section className="mb-8 rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-medium">Solicitar acesso</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
          >
            <option value="">Selecione a escola...</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="student">Aluno</option>
            <option value="teacher">Professor</option>
          </select>
          <Input
            placeholder="Sala (opcional), ex: sala-1"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
          />
          <Textarea
            placeholder="Mensagem para o administrador (opcional)"
            value={message}
            maxLength={500}
            onChange={(e) => setMessage(e.target.value)}
            className="sm:col-span-2"
          />
        </div>
        <Button className="mt-4" onClick={submit} disabled={saving}>
          Enviar solicitação
        </Button>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-medium">Minhas solicitações</h2>
        <div className="space-y-2">
          {mine.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm"
            >
              <span className="font-medium">{schoolName(r.tenant_id)}</span>
              <span className="text-muted-foreground">{r.requested_role}</span>
              {r.room && <span className="font-mono text-xs text-muted-foreground">{r.room}</span>}
              <span
                className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                  r.status === "approved"
                    ? "bg-emerald-500/10 text-emerald-400"
                    : r.status === "rejected"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-amber-500/10 text-amber-400"
                }`}
              >
                {STATUS_LABEL[r.status] ?? r.status}
              </span>
            </div>
          ))}
          {mine.length === 0 && (
            <p className="text-sm text-muted-foreground">Você ainda não fez solicitações.</p>
          )}
        </div>
      </section>

      {(isAdmin || toReview.length > 0) && (
        <section>
          <h2 className="mb-3 text-lg font-medium">Para aprovar</h2>
          <div className="space-y-2">
            {toReview.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm"
              >
                <span className="font-medium">{r.user_email ?? r.user_id}</span>
                <span className="text-muted-foreground">
                  {schoolName(r.tenant_id)} · {r.requested_role}
                  {r.room ? ` · ${r.room}` : ""}
                </span>
                {r.message && <span className="text-muted-foreground">“{r.message}”</span>}
                {r.status === "pending" ? (
                  <div className="ml-auto flex gap-2">
                    <Button size="sm" disabled={saving} onClick={() => review(r.id, true)}>
                      <Check className="mr-1 h-4 w-4" /> Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => review(r.id, false)}
                    >
                      <X className="mr-1 h-4 w-4" /> Recusar
                    </Button>
                  </div>
                ) : (
                  <span className="ml-auto text-xs text-muted-foreground">
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                )}
              </div>
            ))}
            {toReview.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma solicitação pendente.</p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}