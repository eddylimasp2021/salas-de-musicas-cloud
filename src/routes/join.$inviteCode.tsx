import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { acceptSchoolInviteServer, lookupSchoolInvite } from "@/lib/invites.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Music2, CheckCircle2, XCircle, Clock, Loader2, PartyPopper } from "lucide-react";

export const Route = createFileRoute("/join/$inviteCode")({
  component: JoinPage,
});

function JoinPage() {
  const { inviteCode } = Route.useParams();
  const navigate = useNavigate();
  const lookupInviteFn = useServerFn(lookupSchoolInvite);
  const acceptInviteFn = useServerFn(acceptSchoolInviteServer);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [invite, setInvite] = useState<any>(null);
  const [school, setSchool] = useState<any>(null);
  const [status, setStatus] = useState<"valid" | "invalid" | "expired" | "used" | "joined">(
    "valid",
  );
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    fetchInvite();
  }, [inviteCode]);

  const fetchInvite = async () => {
    setLoading(true);
    const {
      data: { session: s },
    } = await supabase.auth.getSession();
    setSession(s);

    const cleanCode = inviteCode.trim();
    if (!cleanCode || cleanCode === "undefined" || cleanCode === "null") {
      setStatus("invalid");
      setLoading(false);
      return;
    }
    let inv: any = null;
    let schoolData: any = null;
    let serverExpired = false;

    try {
      const serverRes: any = await lookupInviteFn({ data: { code: cleanCode } });
      if (serverRes?.status === "found") {
        inv = serverRes.invite;
        schoolData = serverRes.school;
        serverExpired = Boolean(serverRes.isExpired);
      } else if (serverRes?.status === "invalid") {
        setStatus("invalid");
        setLoading(false);
        return;
      }
    } catch {
      // Fallback to client query if server lookup is unavailable
    }

    if (!inv) {
      // Query school_invites without embedding tenants(*) so RLS on tenants never breaks anon/non-member reads.
      // Note: Postgres RLS policy public_read_invite_by_code already checks (status = 'active' AND expires_at > now()).
      const { data: clientInv, error } = await (supabase as any)
        .from("school_invites")
        .select("id, tenant_id, code, email, role, status, max_uses, used_count, expires_at")
        .eq("code", cleanCode)
        .maybeSingle();

      if (error || !clientInv) {
        setStatus("invalid");
        setLoading(false);
        return;
      }
      inv = clientInv;

      const { data: t } = await supabase
        .from("tenants")
        .select("id, name, slug, theme_color")
        .eq("id", inv.tenant_id)
        .maybeSingle();
      schoolData = t ?? null;
    }

    if (serverExpired) {
      setStatus("expired");
      setLoading(false);
      return;
    }
    if (inv.status === "revoked") {
      setStatus("invalid");
      setLoading(false);
      return;
    }
    if (inv.used_count >= inv.max_uses) {
      setStatus("used");
      setLoading(false);
      return;
    }

    setInvite(inv);
    setSchool(schoolData);

    // Check if already member
    if (s) {
      const { data: existing } = await supabase
        .from("tenant_members")
        .select("id")
        .eq("user_id", s.user.id)
        .eq("tenant_id", inv.tenant_id)
        .maybeSingle();
      if (existing) {
        setStatus("joined");
      }
    }
    setLoading(false);
  };

  const acceptInvite = async () => {
    if (!invite || !session) {
      // Save invite code to localStorage and redirect to login
      localStorage.setItem("pending_invite", inviteCode);
      navigate({ to: "/auth" });
      return;
    }
    setJoining(true);
    try {
      const serverAccept: any = await acceptInviteFn({ data: { code: inviteCode.trim() } }).catch(
        () => ({ fallback: true }),
      );

      if (serverAccept && serverAccept.fallback === false) {
        if (serverAccept.error) {
          toast.error(serverAccept.error);
          setJoining(false);
          return;
        }
        const joinedSchool = serverAccept.school || school;
        if (joinedSchool) setSchool(joinedSchool);
        setStatus("joined");
        toast.success(`Bem-vindo(a) à ${joinedSchool?.name || "escola"}! 🎉`);
        setJoining(false);
        return;
      }

      if (
        invite.email &&
        session.user?.email?.toLowerCase() !== String(invite.email).trim().toLowerCase()
      ) {
        toast.error(`Este convite é exclusivo para o e-mail ${invite.email}.`);
        setJoining(false);
        return;
      }

      // Add to tenant_members (client fallback)
      const { error: memberError } = await supabase.from("tenant_members").insert([
        {
          tenant_id: invite.tenant_id,
          user_id: session.user.id,
        },
      ]);

      let joinedSchool = school;
      if (!joinedSchool) {
        const { data: t } = await supabase
          .from("tenants")
          .select("id, name, slug, theme_color")
          .eq("id", invite.tenant_id)
          .maybeSingle();
        if (t) {
          joinedSchool = t;
          setSchool(t);
        }
      }

      // Set role
      if (!memberError) {
        await supabase
          .from("user_roles")
          .upsert([{ user_id: session.user.id, role: invite.role }], { onConflict: "user_id" });
        // Update invite usage
        await (supabase as any)
          .from("school_invites")
          .update({
            used_count: (invite.used_count || 0) + 1,
            used_by: session.user.id,
            used_at: new Date().toISOString(),
            status: invite.used_count + 1 >= invite.max_uses ? "used" : "active",
          })
          .eq("id", invite.id);

        setStatus("joined");
        toast.success(`Bem-vindo(a) à ${joinedSchool?.name || "escola"}! 🎉`);
      } else {
        if (memberError.code === "23505") {
          // Already member
          setStatus("joined");
        } else {
          toast.error("Erro ao aceitar convite.");
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "Erro ao processar convite.");
    }
    setJoining(false);
  };

  // Handle redirect back from auth with pending invite
  useEffect(() => {
    const pending = localStorage.getItem("pending_invite");
    if (pending === inviteCode && session && invite) {
      localStorage.removeItem("pending_invite");
      acceptInvite();
    }
  }, [session, invite]);

  // Auto-redirect whenever status transitions to "joined" (including returning members)
  useEffect(() => {
    if (status !== "joined") return;
    const dest = invite?.role === "student" ? "/student" : "/dashboard";
    const timer = setTimeout(
      () => navigate({ to: dest, search: { school: school?.slug } }),
      1800,
    );
    return () => clearTimeout(timer);
  }, [status, invite?.role, school?.slug, navigate]);

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-primary glow mb-4">
            <Music2 className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold">Sonata</h1>
          <p className="text-muted-foreground text-sm mt-1">Plataforma de Ensino Musical</p>
        </div>

        <div className="glass-panel rounded-3xl p-8">
          {/* INVALID */}
          {status === "invalid" && (
            <div className="text-center">
              <XCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
              <h2 className="font-display text-xl font-bold mb-2">Convite inválido</h2>
              <p className="text-muted-foreground text-sm">
                Este link de convite não existe ou foi revogado.
              </p>
              <Button className="mt-6 rounded-full w-full" onClick={() => navigate({ to: "/" })}>
                Voltar ao início
              </Button>
            </div>
          )}

          {/* EXPIRED */}
          {status === "expired" && (
            <div className="text-center">
              <Clock className="h-16 w-16 text-amber-400 mx-auto mb-4" />
              <h2 className="font-display text-xl font-bold mb-2">Convite expirado</h2>
              <p className="text-muted-foreground text-sm">
                Este convite já não é mais válido. Peça um novo link ao professor.
              </p>
              <Button className="mt-6 rounded-full w-full" onClick={() => navigate({ to: "/" })}>
                Voltar ao início
              </Button>
            </div>
          )}

          {/* USED */}
          {status === "used" && (
            <div className="text-center">
              <XCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="font-display text-xl font-bold mb-2">Convite esgotado</h2>
              <p className="text-muted-foreground text-sm">
                O número máximo de usos deste convite foi atingido.
              </p>
              <Button className="mt-6 rounded-full w-full" onClick={() => navigate({ to: "/" })}>
                Voltar ao início
              </Button>
            </div>
          )}

          {/* JOINED */}
          {status === "joined" && (
            <div className="text-center">
              <PartyPopper className="h-16 w-16 text-primary mx-auto mb-4" />
              <h2 className="font-display text-2xl font-bold mb-2">Você já faz parte! 🎉</h2>
              <p className="text-muted-foreground text-sm mb-6">
                {school ? `Você é membro da escola ${school.name}.` : "Bem-vindo(a)!"}
              </p>
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mb-4">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />{" "}
                {invite?.role === "student"
                  ? "Redirecionando para a Área do Aluno..."
                  : "Redirecionando para o dashboard..."}
              </div>
              <Button
                className="rounded-full w-full shadow-glow"
                onClick={() =>
                  navigate({
                    to: invite?.role === "student" ? "/student" : "/dashboard",
                    search: { school: school?.slug },
                  })
                }
              >
                {invite?.role === "student"
                  ? "Ir para Área do Aluno agora"
                  : "Ir para o Dashboard agora"}
              </Button>
            </div>
          )}

          {/* VALID */}
          {status === "valid" && invite && (
            <div>
              {/* School info */}
              <div className="text-center mb-8">
                <div
                  className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl font-bold text-white"
                  style={{ backgroundColor: school?.theme_color || "#8B5CF6" }}
                >
                  {(school?.name || "E").charAt(0)}
                </div>
                <h2 className="font-display text-2xl font-bold mb-1">Você foi convidado!</h2>
                <p className="text-muted-foreground text-sm">
                  Para entrar na escola{" "}
                  <strong className="text-foreground">{school?.name || "da plataforma Sonata"}</strong>{" "}
                  como{" "}
                  <span className="text-primary font-medium">
                    {invite.role === "teacher" ? "Professor" : "Aluno"}
                  </span>
                  .
                </p>
              </div>

              {/* Details */}
              <div className="space-y-2 mb-8">
                {[
                  { label: "Escola", value: school?.name || "Escola Sonata" },
                  { label: "Sua função", value: invite.role === "teacher" ? "Professor" : "Aluno" },
                  {
                    label: "Expira em",
                    value: new Date(invite.expires_at).toLocaleDateString("pt-BR"),
                  },
                  {
                    label: "Usos restantes",
                    value: `${invite.max_uses - invite.used_count} de ${invite.max_uses}`,
                  },
                ].map((d) => (
                  <div
                    key={d.label}
                    className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                  >
                    <span className="text-sm text-muted-foreground">{d.label}</span>
                    <span className="text-sm font-medium">{d.value}</span>
                  </div>
                ))}
              </div>

              {/* Features */}
              <div className="glass rounded-2xl p-4 mb-6 bg-primary/5 border border-primary/15">
                <p className="text-xs font-semibold text-primary mb-2">O que você terá acesso:</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    "Aulas ao vivo",
                    "Cursos gravados",
                    "Comunidade",
                    "Certificados",
                    "Ferramentas musicais",
                    "IA Musical",
                  ].map((f) => (
                    <div
                      key={f}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-400 shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
              </div>

              <Button
                className="w-full rounded-full shadow-glow text-base py-6 gap-2"
                onClick={acceptInvite}
                disabled={joining}
              >
                {joining ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Entrando...
                  </>
                ) : session ? (
                  "✅ Aceitar Convite e Entrar"
                ) : (
                  "🔐 Criar conta e Entrar"
                )}
              </Button>
              {!session && (
                <p className="text-xs text-muted-foreground text-center mt-3">
                  Você será redirecionado para criar uma conta gratuita.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
