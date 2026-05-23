import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Music2, Users, BookOpen, Mic2, Award, LogOut, Sparkles, ShieldAlert, CreditCard, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { visibleMenu, type Role } from "@/lib/menu-config";

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return {
      school: search.school as string | undefined,
    }
  },
  head: () => ({ meta: [{ title: "Dashboard · Sonata" }] }),
  component: Dashboard,
});

type Profile = { display_name: string | null; avatar_url: string | null };
type Tenant = { id: string; name: string; slug: string; theme_color: string | null };

function Dashboard() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [role, setRole] = useState<string>("student");
  const [loading, setLoading] = useState(true);
  
  // Real stats state
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    courses: 0,
    subscriptions: 0
  });
  
  const [membersList, setMembersList] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate({ to: "/auth" }); return; }
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase.from("profiles").select("display_name, avatar_url").eq("id", session.user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", session.user.id).maybeSingle(),
      ]);

      let currentRole = r?.role || "student";
      if (session.user.email === "eddylimainformatica@gmail.com") {
        currentRole = "admin";
      }
      setRole(currentRole);
      let currentTenant = null;
      if (search.school) {
        const { data: t } = await supabase.from("tenants").select("*").eq("slug", search.school).maybeSingle();
        if (t) currentTenant = t;
      }

      if (!currentTenant) {
        // Fallback to first available school
        const { data: mySchools } = await supabase.from("tenant_members").select("tenant_id").eq("user_id", session.user.id).limit(1);
        if (mySchools && mySchools.length > 0) {
          const { data: t } = await supabase.from("tenants").select("*").eq("id", mySchools[0].tenant_id).maybeSingle();
          if (t) currentTenant = t;
        } else if (currentRole === "teacher" || currentRole === "admin") {
          const { data: owned } = await supabase.from("tenants").select("*").eq("owner_id", session.user.id).limit(1);
          if (owned && owned.length > 0) currentTenant = owned[0];
        }
      }

      if (currentTenant) {
        setTenant(currentTenant);
        
        // Fetch Dashboard Stats for the tenant
        Promise.all([
          supabase.from("tenant_members").select("user_id").eq("tenant_id", currentTenant.id),
          (supabase as any).from("courses").select("id").eq("tenant_id", currentTenant.id).eq("is_published", true),
          supabase.from("subscriptions").select("id").eq("tenant_id", currentTenant.id).eq("status", "active")
        ]).then(async ([membersRes, coursesRes, subsRes]) => {
          if (!mounted) return;
          
          let studentsCount = 0;
          let teachersCount = 0;
          let combinedMembers: any[] = [];
          
          if (membersRes.data && membersRes.data.length > 0) {
            const userIds = membersRes.data.map(m => m.user_id);
            
            const [{ data: profiles }, { data: roles }] = await Promise.all([
              supabase.from("profiles").select("id, display_name, avatar_url").in("id", userIds),
              supabase.from("user_roles").select("user_id, role").in("user_id", userIds)
            ]);
            
            if (profiles) {
              combinedMembers = profiles.map(p => {
                const userRole = roles?.find(r => r.user_id === p.id)?.role || "student";
                if (userRole === "student") studentsCount++;
                if (userRole === "teacher" || userRole === "admin") teachersCount++;
                
                return { ...p, role: userRole };
              });
            }
          }
          
          if (mounted) {
            setStats({
              students: studentsCount,
              teachers: teachersCount,
              courses: coursesRes.data?.length || 0,
              subscriptions: subsRes.data?.length || 0
            });
            setMembersList(combinedMembers);
          }
        });

        // Ensure URL has the school param without pushing to history if we auto-resolved it
        if (!search.school) {
          navigate({ to: "/dashboard", search: { school: currentTenant.slug }, replace: true });
        }
      } else {
        // No school found, go to schools page
        navigate({ to: "/schools", replace: true });
        return;
      }

      setLoading(false);
    };
    init();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/auth" });
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, [navigate, search.school]);

  const signOut = async () => { await supabase.auth.signOut(); };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-muted-foreground">Carregando dashboard...</div></div>;
  }

  const displayStats = [
    { icon: Users, label: "Alunos", value: stats.students.toString(), color: "text-blue-400", bg: "bg-blue-500/10", trend: "+" },
    { icon: Mic2, label: "Professores", value: stats.teachers.toString(), color: "text-purple-400", bg: "bg-purple-500/10", trend: "" },
    { icon: BookOpen, label: "Cursos", value: stats.courses.toString(), color: "text-amber-400", bg: "bg-amber-500/10", trend: "" },
    { icon: CreditCard, label: "Assinaturas", value: stats.subscriptions.toString(), color: "text-green-400", bg: "bg-green-500/10", trend: "+" },
  ];

  const tools = visibleMenu(role as Role).filter((t) => !["/student", "/admin", "/schools"].includes(t.path));

  const handleNavClick = (e: React.MouseEvent, item: typeof tools[number]) => {
    if (item.requiresSchool && !tenant) {
      e.preventDefault();
      toast.error("Selecione uma escola", { description: `${item.title} precisa de uma escola ativa antes de abrir ${item.path}.` });
      console.warn("[menu-block] school required", item.path);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary glow">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Sonata</span>
          </Link>
          <div className="flex items-center gap-3">
            {role === "admin" && (
              <Link to="/audit">
                <Button variant="outline" size="sm" className="flex gap-2">
                  <ClipboardCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Auditoria</span>
                </Button>
              </Link>
            )}
            {role === "admin" && (
              <Link to="/admin">
                <Button variant="outline" size="sm" className="flex gap-2 text-red-400 border-red-500/20 hover:bg-red-500/10">
                  <ShieldAlert className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Button>
              </Link>
            )}
            {(role === "student" || role === "teacher") && (
              <Link to="/student" search={{ school: tenant?.slug }}>
                <Button variant="outline" size="sm" className="hidden sm:flex gap-2 bg-primary/10 border-primary/30 text-primary hover:bg-primary/20">
                  <Users className="h-4 w-4" />
                  Minha Área
                </Button>
              </Link>
            )}
            <span className="hidden sm:inline text-xs px-3 py-1 rounded-full glass capitalize">{role}</span>
            <span className="text-sm text-muted-foreground hidden sm:inline">{profile?.display_name}</span>
            <Button variant="ghost" size="sm" onClick={signOut}><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-10 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="px-3 py-1.5 text-xs rounded-full border border-primary/20 bg-primary/10 text-primary inline-flex items-center gap-2 glow">
              <span className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]" style={{ backgroundColor: tenant?.theme_color || "var(--primary)" }}></span>
              Escola Ativa: <span className="font-semibold text-foreground">{tenant?.name}</span>
            </div>
            <Link to="/schools" className="text-xs text-muted-foreground hover:text-primary hover:underline transition-colors">Alternar escola</Link>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
            Olá, <span className="text-gradient" style={{ backgroundImage: `linear-gradient(to right, ${tenant?.theme_color || '#1E40AF'}, #8B5CF6)` }}>{profile?.display_name || "musicista"}</span> 👋
          </h1>
          <p className="text-muted-foreground mt-3 text-lg">Aqui está o pulso da escola <strong className="text-foreground">{tenant?.name}</strong> hoje.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          {displayStats.map((s) => (
            <div key={s.label} className="glass-panel rounded-2xl p-6 hover:border-primary/30 transition-all duration-300 group">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`h-5 w-5 ${s.color}`} />
                </div>
                {s.trend && <span className="text-xs text-green-400 font-semibold bg-green-500/10 px-2 py-0.5 rounded-full">{s.trend} ativo</span>}
              </div>
              <div className={`font-display text-3xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <h2 className="font-display text-2xl font-bold mb-6 animate-slide-up" style={{ animationDelay: '0.3s' }}>Módulos da Plataforma</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-14 animate-slide-up" style={{ animationDelay: '0.4s' }}>
          {tools.map((t) => (
            <Link to={t.path} search={{ school: tenant?.slug }} key={t.title} onClick={(e) => handleNavClick(e, t)} className="text-left glass-panel rounded-2xl p-5 hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 group block relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 rounded-full blur-2xl opacity-0 group-hover:opacity-30 transition-opacity" style={{ background: "var(--primary)" }} />
              {t.badge && (
                <span className="absolute top-3 right-3 text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/20">{t.badge}</span>
              )}
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${t.color} mb-3 group-hover:scale-110 transition-transform`}>
                <t.icon className="h-5 w-5" />
              </div>
              <div className="font-display font-semibold text-sm">{t.title}</div>
              <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{t.desc}</div>
            </Link>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-8 animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <div className="glass-panel rounded-3xl p-8 border border-primary/20">
            <h3 className="font-display font-semibold text-xl flex items-center gap-3 mb-8">
              <Users className="w-5 h-5 text-primary" /> Membros da Escola
            </h3>
            {membersList.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nenhum membro encontrado.</p>
            ) : (
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                {membersList.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/30 transition-colors border border-transparent hover:border-border/50">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold overflow-hidden">
                      {m.avatar_url ? <img src={m.avatar_url} alt={m.display_name} className="w-full h-full object-cover" /> : m.display_name?.substring(0, 2).toUpperCase() || "US"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{m.display_name || "Usuário"}</div>
                      <div className="text-xs text-muted-foreground capitalize">{m.role === 'admin' ? 'Administrador' : m.role === 'teacher' ? 'Professor' : 'Aluno'}</div>
                    </div>
                    {m.role !== "student" && <Award className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="glass-panel rounded-3xl p-8 border border-primary/20 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-primary opacity-5 group-hover:opacity-10 transition-opacity duration-700" />
            <Sparkles className="h-10 w-10 text-primary mb-5 animate-pulse-glow" />
            <h3 className="font-display text-2xl font-bold mb-3 text-foreground">Visão Geral Multi-Tenant</h3>
            <p className="text-muted-foreground text-base mb-8 leading-relaxed relative z-10">
              Sua plataforma está operando no modo multi-tenant isolado. Todos os dados exibidos acima pertencem apenas à escola <strong className="text-gradient font-bold">{tenant?.name}</strong>. Professores e alunos só têm acesso aos recursos desta unidade.
            </p>
            <div className="flex gap-3 relative z-10">
              <Link to="/schools">
                <Button variant="outline" size="default" className="gap-2 bg-background/50 backdrop-blur hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all">Alternar Escola</Button>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
