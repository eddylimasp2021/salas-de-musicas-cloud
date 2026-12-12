import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  ArrowLeft,
  Mail,
  Link2,
  Copy,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
  Users,
  Send,
  RefreshCw,
} from "lucide-react";

export const Route = createFileRoute("/invites")({
  validateSearch: (s: Record<string, unknown>): { school?: string } => ({
    school: s.school as string,
  }),
  component: InvitesPage,
});

function InvitesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<any>(null);
  const [role, setRole] = useState("student");
  const [invites, setInvites] = useState<any[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ email: "", role: "student", maxUses: "1", days: "7" });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [search.school]);

  const fetchAll = async () => {
    setLoading(true);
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
    let cr = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") cr = "admin";
    setRole(cr);
    if (cr === "student") {
      toast.error("Acesso restrito a professores.");
      navigate({ to: "/dashboard" });
      return;
    }

    let t: any = null;
    if (search.school) {
      const { data } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", search.school)
        .maybeSingle();
      t = data;
    } else {
      const { data: owned } = await supabase
        .from("tenants")
        .select("*")
        .eq("owner_id", session.user.id)
        .limit(1);
      if (owned?.length) t = owned[0];
    }
    if (!t) {
      toast.error("Escola não encontrada.");
      navigate({ to: "/dashboard" });
      return;
    }
    setTenant(t);

    const { data: inv } = await (supabase as any)
      .from("school_invites")
      .select("*")
      .eq("tenant_id", t.id)
      .order("created_at", { ascending: false });
    if (inv) setInvites(inv);
    setLoading(false);
  };

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setCreating(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const expires = new Date();
    expires.setDate(expires.getDate() + parseInt(form.days));
    const generatedCode =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
        : Math.random().toString(36).slice(2, 14);

    const { data, error } = await (supabase as any)
      .from("school_invites")
      .insert([
        {
          tenant_id: tenant.id,
          created_by: session?.user.id,
          code: generatedCode,
          email: form.email || null,
          role: form.role,
          max_uses: parseInt(form.maxUses),
          expires_at: expires.toISOString(),
        },
      ])
      .select()
      .single();

    if (error) {
      toast.error("Erro ao criar convite.");
    } else {
      setInvites([data, ...invites]);
      toast.success("Convite criado!");
      setShowForm(false);
      setForm({ email: "", role: "student", maxUses: "1", days: "7" });
    }
    setCreating(false);
  };

  const revokeInvite = async (id: string) => {
    if (!confirm("Revogar este convite?")) return;
    await (supabase as any).from("school_invites").update({ status: "revoked" }).eq("id", id);
    setInvites(invites.map((i) => (i.id === id ? { ...i, status: "revoked" } : i)));
    toast.success("Convite revogado.");
  };

  const deleteInvite = async (id: string) => {
    if (!confirm("Excluir este convite permanentemente?")) return;
    await (supabase as any).from("school_invites").delete().eq("id", id);
    setInvites(invites.filter((i) => i.id !== id));
    toast.success("Convite excluído.");
  };

  const getInviteCode = (codeOrInv: any): string | null => {
    const raw =
      typeof codeOrInv === "string"
        ? codeOrInv
        : codeOrInv?.code || codeOrInv?.invite_code || codeOrInv?.id;
    const clean = String(raw ?? "").trim();
    if (!clean || clean === "undefined" || clean === "null") return null;
    return clean;
  };

  const copyLink = (code: string) => {
    const clean = getInviteCode(code);
    if (!clean) {
      toast.error("Código do convite indisponível. Gere um novo convite.");
      return;
    }
    const url = `${window.location.origin}/join/${clean}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado para a área de transferência!");
  };

  const shareWhatsApp = (code: string, schoolName: string) => {
    const clean = getInviteCode(code);
    if (!clean) {
      toast.error("Código do convite indisponível. Gere um novo convite.");
      return;
    }
    const url = `${window.location.origin}/join/${clean}`;
    const msg = encodeURIComponent(
      `🎵 Você foi convidado para a escola *${schoolName}* na plataforma Sonata!\n\nClique no link para aceitar o convite:\n${url}`,
    );
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  const shareEmail = (code: string, email: string, schoolName: string) => {
    const clean = getInviteCode(code);
    if (!clean) {
      toast.error("Código do convite indisponível. Gere um novo convite.");
      return;
    }
    const url = `${window.location.origin}/join/${clean}`;
    const sub = encodeURIComponent(`Convite para ${schoolName} - Sonata`);
    const body = encodeURIComponent(
      `Olá!\n\nVocê foi convidado para participar da escola ${schoolName} na plataforma Sonata de ensino musical.\n\nClique no link para aceitar:\n${url}\n\nO convite expira em 7 dias.\n\nAté logo!`,
    );
    window.open(`mailto:${email}?subject=${sub}&body=${body}`);
  };

  const statusBadge = (inv: any) => {
    const expired = new Date(inv.expires_at) < new Date();
    if (inv.status === "revoked")
      return (
        <Badge className="bg-red-500/15 text-red-400 border-red-500/20 text-xs gap-1">
          <XCircle className="h-3 w-3" />
          Revogado
        </Badge>
      );
    if (expired)
      return (
        <Badge className="bg-muted/50 text-muted-foreground text-xs gap-1">
          <Clock className="h-3 w-3" />
          Expirado
        </Badge>
      );
    if (inv.status === "used" || inv.used_count >= inv.max_uses)
      return (
        <Badge className="bg-green-500/15 text-green-400 border-green-500/20 text-xs gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Usado
        </Badge>
      );
    return (
      <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/20 text-xs gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Ativo
      </Badge>
    );
  };

  const isActive = (inv: any) =>
    inv.status === "active" &&
    new Date(inv.expires_at) > new Date() &&
    inv.used_count < inv.max_uses;

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando convites...</div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" search={{ school: tenant?.slug }}>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 glow">
              <Send className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none">Convites de Alunos</h1>
              <p className="text-xs text-muted-foreground mt-1">{tenant?.name}</p>
            </div>
          </div>
          <Button onClick={() => setShowForm(true)} className="rounded-full shadow-glow gap-2">
            <Plus className="h-4 w-4" /> Novo Convite
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 animate-slide-up">
          {[
            {
              label: "Total de Convites",
              value: invites.length,
              color: "text-primary",
              bg: "bg-primary/10",
            },
            {
              label: "Ativos",
              value: invites.filter(isActive).length,
              color: "text-blue-400",
              bg: "bg-blue-500/10",
            },
            {
              label: "Utilizados",
              value: invites.filter((i) => i.used_count > 0).length,
              color: "text-green-400",
              bg: "bg-green-500/10",
            },
          ].map((s) => (
            <div key={s.label} className="glass-panel rounded-2xl p-5 text-center">
              <div className={`text-3xl font-display font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Info box */}
        <div className="glass rounded-2xl p-5 border border-primary/20 bg-primary/5 animate-slide-up">
          <div className="flex gap-3">
            <Link2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-primary mb-1">Como funciona?</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Gere um link de convite e compartilhe com seus alunos via{" "}
                <strong className="text-foreground">WhatsApp, E-mail ou copie o link</strong>. O
                aluno clica, faz login (ou se cadastra) e entra automaticamente na escola. Você pode
                definir quantas pessoas podem usar cada convite e por quantos dias ele é válido.
              </p>
            </div>
          </div>
        </div>

        {/* Invites List */}
        <div className="space-y-4 animate-slide-up">
          <h2 className="font-display font-bold text-lg">Convites Gerados</h2>
          {invites.length === 0 ? (
            <div className="glass-panel rounded-3xl p-16 text-center">
              <Send className="h-16 w-16 text-primary/20 mx-auto mb-4" />
              <h3 className="font-display text-xl font-bold mb-2">Nenhum convite gerado</h3>
              <p className="text-muted-foreground text-sm mb-6">
                Crie o primeiro convite para seus alunos entrarem na escola.
              </p>
              <Button onClick={() => setShowForm(true)} className="rounded-full shadow-glow gap-2">
                <Plus className="h-4 w-4" /> Gerar Primeiro Convite
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {invites.map((inv) => (
                <div key={inv.id} className="glass-panel rounded-2xl p-6">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        {statusBadge(inv)}
                        <Badge className="bg-muted/40 text-muted-foreground text-xs capitalize">
                          {inv.role === "teacher" ? "Professor" : "Aluno"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {inv.used_count}/{inv.max_uses} usos · expira{" "}
                          {new Date(inv.expires_at).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                      {inv.email && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                          <Mail className="h-3 w-3" /> Para:{" "}
                          <span className="text-foreground">{inv.email}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <code className="text-xs font-mono bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 text-muted-foreground truncate max-w-[280px]">
                          {window.location.origin}/join/{inv.code}
                        </code>
                        {isActive(inv) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-lg shrink-0"
                            onClick={() => copyLink(inv.code)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {isActive(inv) && (
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full gap-1.5 text-xs text-green-400 border-green-500/20 hover:bg-green-500/10"
                          onClick={() => shareWhatsApp(inv.code, tenant?.name)}
                        >
                          💬 WhatsApp
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full gap-1.5 text-xs"
                          onClick={() => shareEmail(inv.code, inv.email || "", tenant?.name)}
                        >
                          <Mail className="h-3.5 w-3.5" /> E-mail
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full gap-1.5 text-xs"
                          onClick={() => copyLink(inv.code)}
                        >
                          <Copy className="h-3.5 w-3.5" /> Copiar Link
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full text-amber-400 hover:bg-amber-500/10"
                          onClick={() => revokeInvite(inv.id)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 shrink-0"
                      onClick={() => deleteInvite(inv.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="glass-panel rounded-3xl p-8 w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">Novo Convite</h2>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setShowForm(false)}
              >
                ✕
              </Button>
            </div>
            <form onSubmit={createInvite} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  <Mail className="h-3.5 w-3.5 inline mr-1" />
                  E-mail do aluno (opcional)
                </label>
                <Input
                  type="email"
                  placeholder="aluno@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Se não informado, o link pode ser usado por qualquer pessoa.
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  <Users className="h-3.5 w-3.5 inline mr-1" />
                  Perfil do convidado
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="flex h-10 w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="student">Aluno</option>
                  <option value="teacher">Professor</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Usos máximos
                  </label>
                  <select
                    value={form.maxUses}
                    onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                    className="flex h-10 w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="1">1 pessoa</option>
                    <option value="5">5 pessoas</option>
                    <option value="10">10 pessoas</option>
                    <option value="25">25 pessoas</option>
                    <option value="100">100 pessoas</option>
                    <option value="999">Ilimitado</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Válido por
                  </label>
                  <select
                    value={form.days}
                    onChange={(e) => setForm({ ...form, days: e.target.value })}
                    className="flex h-10 w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="1">1 dia</option>
                    <option value="3">3 dias</option>
                    <option value="7">7 dias</option>
                    <option value="14">14 dias</option>
                    <option value="30">30 dias</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 rounded-full"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={creating}
                  className="flex-1 rounded-full shadow-glow gap-2"
                >
                  <Send className="h-4 w-4" />
                  {creating ? "Gerando..." : "Gerar Convite"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
