import { RequireAuth } from "@/components/RequireAuth";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Award,
  ArrowLeft,
  Download,
  CheckCircle,
  Plus,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/certificates")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  component: () => (
    <RequireAuth>
      <CertificatesPage />
    </RequireAuth>
  ),
});

interface Certificate {
  id: string;
  course_name: string;
  instructor_name: string;
  verification_code: string;
  issue_date?: string;
  created_at: string;
  user_id: string;
  tenant_id: string;
}

function CertificatesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [tenant, setTenant] = useState<any>(null);
  const [profile, setProfile] = useState<{ display_name: string; avatar_url?: string } | null>(
    null,
  );
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [isIssuing, setIsIssuing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newCert, setNewCert] = useState({
    course_name: "",
    instructor_name: "",
    recipient_name: "",
  });
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<Certificate | null | false>(null);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const certRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchData();
  }, [search.school]);

  const fetchData = async () => {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }
    setUserId(session.user.id);

    const { data: r } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();
    let currentRole = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    const { data: p } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", session.user.id)
      .maybeSingle();
    if (p)
      setProfile({ display_name: p.display_name || "", avatar_url: p.avatar_url || undefined });

    // Resolve tenant
    let currentTenant = null;
    if (search.school) {
      const { data: t } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", search.school)
        .maybeSingle();
      currentTenant = t;
    } else {
      const { data: mySchools } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (mySchools && mySchools.length > 0) {
        const { data: t } = await supabase
          .from("tenants")
          .select("*")
          .eq("id", mySchools[0].tenant_id)
          .maybeSingle();
        currentTenant = t;
      } else if (currentRole === "teacher" || currentRole === "admin") {
        const { data: owned } = await supabase
          .from("tenants")
          .select("*")
          .eq("owner_id", session.user.id)
          .limit(1);
        if (owned && owned.length > 0) currentTenant = owned[0];
      }
    }

    if (currentTenant) {
      setTenant(currentTenant);
      // Admin/teacher sees all certs of the tenant; student sees own
      const query = (supabase as any)
        .from("certificates")
        .select("*")
        .eq("tenant_id", currentTenant.id)
        .order("created_at", { ascending: false });
      if (currentRole === "student") query.eq("user_id", session.user.id);
      const { data: certs } = await query;
      if (certs) setCertificates(certs);
    }
    setLoading(false);
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !newCert.course_name) return;
    setIsIssuing(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setIsIssuing(false);
      return;
    }

    const verificationCode = `SON-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const { data, error } = await (supabase as any)
      .from("certificates")
      .insert([
        {
          tenant_id: tenant.id,
          user_id: session.user.id,
          course_name: newCert.course_name,
          instructor_name: newCert.instructor_name || tenant.name,
          verification_code: verificationCode,
        },
      ])
      .select()
      .single();

    if (error) {
      toast.error("Erro ao emitir certificado: " + error.message);
    } else {
      toast.success("Certificado emitido com sucesso! 🎓");
      setCertificates((c) => [data, ...c]);
      setNewCert({ course_name: "", instructor_name: "", recipient_name: "" });
      setShowForm(false);
    }
    setIsIssuing(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir este certificado?")) return;
    const { error } = await (supabase as any).from("certificates").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir");
      return;
    }
    setCertificates((c) => c.filter((cert) => cert.id !== id));
    toast.success("Certificado removido.");
  };

  const handleVerify = async () => {
    if (!verifyCode.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    const { data } = await (supabase as any)
      .from("certificates")
      .select("*")
      .eq("verification_code", verifyCode.trim().toUpperCase())
      .maybeSingle();
    setVerifyResult(data ?? false);
    setVerifying(false);
  };

  const handleDownload = (cert: Certificate) => {
    setPreviewCert(cert);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando certificados...</div>
      </div>
    );

  const displayName = profile?.display_name || "Aluno";
  const schoolName = tenant?.name || "Sonata";

  return (
    <div className="min-h-screen bg-background pb-20 print:bg-white">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60 print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 glow">
              <Award className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none tracking-tight">
                Certificados
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Conquistas e diplomas de {schoolName}
              </p>
            </div>
          </div>
          {(role === "teacher" || role === "admin") && (
            <Button onClick={() => setShowForm(true)} className="rounded-full shadow-glow gap-2">
              <Plus className="h-4 w-4" /> Emitir Certificado
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 print:hidden">
        {/* Hero stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10 animate-slide-up">
          <div className="glass-panel rounded-2xl p-6 text-center">
            <div className="text-4xl font-display font-bold text-amber-400 mb-1">
              {certificates.length}
            </div>
            <div className="text-sm text-muted-foreground">Certificados Emitidos</div>
          </div>
          <div className="glass-panel rounded-2xl p-6 text-center">
            <div className="text-4xl font-display font-bold text-green-400 mb-1">
              {certificates.length}
            </div>
            <div className="text-sm text-muted-foreground">Verificados e Válidos</div>
          </div>
          <div className="glass-panel rounded-2xl p-6 text-center">
            <div className="text-4xl font-display font-bold text-primary mb-1">
              {schoolName.slice(0, 1).toUpperCase()}
            </div>
            <div className="text-sm text-muted-foreground">Escola Emissora</div>
          </div>
        </div>

        {/* Certificates grid */}
        <div className="mb-14 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          <h2 className="font-display text-2xl font-bold mb-6">
            {role === "student" ? "Suas Conquistas" : "Todos os Certificados"}
          </h2>

          {certificates.length === 0 ? (
            <div className="glass-panel rounded-3xl p-16 text-center">
              <Award className="w-16 h-16 text-amber-400/20 mx-auto mb-4" />
              <h3 className="font-display text-2xl font-bold mb-2">Nenhum certificado ainda</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                {role === "student"
                  ? "Complete cursos para receber seus certificados aqui."
                  : "Emita o primeiro certificado para um aluno!"}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="group relative glass-panel rounded-3xl overflow-hidden hover:border-amber-400/40 transition-colors"
                >
                  {/* Decorative glow */}
                  <div className="absolute top-0 right-0 w-48 h-48 bg-amber-400/5 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

                  <div className="relative p-8 text-center">
                    {/* Badge de válido */}
                    <div className="flex justify-end mb-2">
                      <Badge className="bg-green-500/15 text-green-400 border-green-500/20 gap-1 text-xs">
                        <CheckCircle className="h-3 w-3" /> Válido
                      </Badge>
                    </div>

                    {/* Ícone */}
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-400/15 mx-auto mb-5 ring-4 ring-amber-400/10">
                      <Award className="h-9 w-9 text-amber-400" />
                    </div>

                    <p className="text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground mb-2">
                      Certificado de Conclusão
                    </p>
                    <h3 className="font-display text-2xl font-bold mb-1">{cert.course_name}</h3>
                    <p className="text-sm text-muted-foreground mb-5">
                      Instrutor: <strong className="text-foreground">{cert.instructor_name}</strong>
                    </p>

                    <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground border-t border-border/30 pt-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider mb-1">
                          Emitido em
                        </p>
                        <p className="font-mono">
                          {new Date(cert.issue_date || cert.created_at).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                      <div className="w-px h-8 bg-border/40" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider mb-1">
                          Código
                        </p>
                        <p className="font-mono text-primary">{cert.verification_code}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between px-6 py-4 border-t border-border/30 bg-background/20">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full gap-2 border-amber-400/20 hover:bg-amber-400/10 hover:text-amber-400"
                      onClick={() => handleDownload(cert)}
                    >
                      <Download className="h-3.5 w-3.5" /> Imprimir / PDF
                    </Button>
                    {(role === "admin" || (role === "teacher" && cert.user_id === userId)) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 transition-all"
                        onClick={() => handleDelete(cert.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Verifier */}
        <div
          className="glass-panel rounded-3xl p-8 animate-slide-up"
          style={{ animationDelay: "0.25s" }}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">Verificar Autenticidade</h2>
              <p className="text-muted-foreground text-sm">
                Insira o código de verificação do certificado
              </p>
            </div>
          </div>
          <div className="flex gap-3 max-w-lg">
            <Input
              placeholder="Ex: SON-AB12-CD34"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
              className="font-mono rounded-xl border-border/50 bg-background/50 focus:ring-2 focus:ring-primary/40"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleVerify();
              }}
            />
            <Button
              onClick={handleVerify}
              disabled={verifying}
              className="rounded-xl gap-2 shrink-0"
            >
              <Search className="h-4 w-4" /> {verifying ? "Verificando..." : "Verificar"}
            </Button>
          </div>
          {verifyResult === false && (
            <div className="mt-4 flex items-center gap-2 text-destructive text-sm font-medium">
              <X className="h-4 w-4" /> Certificado não encontrado ou inválido.
            </div>
          )}
          {verifyResult && (
            <div className="mt-4 p-4 rounded-2xl bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2 text-green-400 font-semibold mb-2">
                <CheckCircle className="h-4 w-4" /> Certificado Autêntico e Válido
              </div>
              <p className="text-sm text-muted-foreground">
                Curso: <strong className="text-foreground">{verifyResult.course_name}</strong> ·
                Instrutor:{" "}
                <strong className="text-foreground">{verifyResult.instructor_name}</strong> · Data:{" "}
                <strong className="text-foreground">
                  {new Date(verifyResult.created_at).toLocaleDateString("pt-BR")}
                </strong>
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Issue form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="glass-panel rounded-3xl p-8 w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">Emitir Certificado</h2>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setShowForm(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleIssue} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Nome do Curso *
                </label>
                <Input
                  required
                  placeholder="Ex: Masterclass de Piano Jazz"
                  value={newCert.course_name}
                  onChange={(e) => setNewCert({ ...newCert, course_name: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Nome do Instrutor
                </label>
                <Input
                  placeholder={`Ex: ${profile?.display_name || "Professor"}`}
                  value={newCert.instructor_name}
                  onChange={(e) => setNewCert({ ...newCert, instructor_name: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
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
                  disabled={isIssuing}
                  className="flex-1 rounded-full shadow-glow bg-amber-500 hover:bg-amber-600 text-white"
                >
                  {isIssuing ? "Emitindo..." : "🎓 Emitir"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Print preview (only visible on print) */}
      {previewCert && (
        <div className="hidden print:flex print:flex-col print:items-center print:justify-center print:min-h-screen print:bg-white">
          <div
            ref={certRef}
            style={{
              width: "210mm",
              minHeight: "148mm",
              padding: "24mm",
              background: "linear-gradient(135deg, #0F0A19 0%, #1a1040 100%)",
              color: "white",
              fontFamily: "serif",
              textAlign: "center",
              border: "8px solid #8B5CF6",
              borderRadius: "8px",
            }}
          >
            <div
              style={{
                fontSize: 11,
                letterSpacing: "0.3em",
                textTransform: "uppercase",
                color: "#8B5CF6",
                marginBottom: 16,
              }}
            >
              {schoolName} — Certificado Oficial
            </div>
            <div style={{ fontSize: 42, marginBottom: 8 }}>🏆</div>
            <div
              style={{
                fontSize: 28,
                fontWeight: "bold",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: "#F0C040",
                marginBottom: 8,
              }}
            >
              Certificado de Conclusão
            </div>
            <p style={{ fontSize: 14, color: "#A0A0A0", marginBottom: 8 }}>
              Certificamos que o(a) aluno(a)
            </p>
            <div style={{ fontSize: 26, fontWeight: "bold", marginBottom: 8 }}>{displayName}</div>
            <p style={{ fontSize: 14, color: "#A0A0A0", marginBottom: 4 }}>
              concluiu com êxito o curso de
            </p>
            <div style={{ fontSize: 22, fontWeight: "bold", color: "#C084FC", marginBottom: 20 }}>
              {previewCert.course_name}
            </div>
            <p style={{ fontSize: 13, color: "#A0A0A0" }}>
              Instrutor: <strong style={{ color: "white" }}>{previewCert.instructor_name}</strong>
            </p>
            <div
              style={{
                marginTop: 32,
                borderTop: "1px solid #333",
                paddingTop: 16,
                fontSize: 11,
                color: "#666",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>Data: {new Date(previewCert.created_at).toLocaleDateString("pt-BR")}</span>
              <span>Código: {previewCert.verification_code}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
