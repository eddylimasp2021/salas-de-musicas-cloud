import { RequireAuth } from "@/components/RequireAuth";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Music2,
  Users,
  BookOpen,
  Mic2,
  Award,
  LogOut,
  Sparkles,
  ShieldAlert,
  CreditCard,
  ClipboardCheck,
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  Bell,
  Clock,
  ArrowRight,
  BarChart3,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { visibleMenu, type Role } from "@/lib/menu-config";

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "Dashboard · Sonata" }] }),
  component: () => (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  ),
});

type Profile = { display_name: string | null; avatar_url: string | null };
type Tenant = { id: string; name: string; slug: string; theme_color: string | null };

// ── Mini Bar Chart (pure CSS/SVG — no library needed) ───────────────────────
function MiniBarChart({ data, color = "#7c3aed" }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-16 w-full">
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-t-sm transition-all duration-500"
          style={{
            height: `${(v / max) * 100}%`,
            background: color,
            opacity: 0.7 + (i / data.length) * 0.3,
          }}
          title={`${v}`}
        />
      ))}
    </div>
  );
}

// ── Mini Sparkline (SVG) ────────────────────────────────────────────────────
function Sparkline({ data, color = "#22c55e" }: { data: number[]; color?: string }) {
  const max = Math.max(...data, 1);
  const w = 80;
  const h = 32;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * h}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={((data.length - 1) / (data.length - 1)) * w}
        cy={h - (data[data.length - 1] / max) * h}
        r="3"
        fill={color}
      />
    </svg>
  );
}

// ── Weekday labels ───────────────────────────────────────────────────────────
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
function getLast7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return WEEKDAYS[d.getDay()];
  });
}

function Dashboard() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [role, setRole] = useState<string>("student");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [viewRole, setViewRole] = useState<Role | null>(() => {
    if (typeof window === "undefined") return null;
    const saved = window.sessionStorage.getItem("sonata_superadmin_view_role");
    return saved === "admin" || saved === "teacher" || saved === "student" ? saved : null;
  });
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Core stats
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    courses: 0,
    subscriptions: 0,
    revenue: 0,
  });
  const [membersList, setMembersList] = useState<any[]>([]);

  // Chart data (last 7 days)
  const [weeklyNewStudents, setWeeklyNewStudents] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [weeklyRevenue, setWeeklyRevenue] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);

  // Widgets
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate({ to: "/auth" });
        return;
      }

      setUserId(session.user.id);

      const [{ data: p }, { data: r }] = await Promise.all([
        supabase
          .from("profiles")
          .select("display_name, avatar_url")
          .eq("id", session.user.id)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", session.user.id).maybeSingle(),
      ]);

      let currentRole = r?.role || "student";
      const superAdmin = session.user.email === "eddylimainformatica@gmail.com";
      if (superAdmin) currentRole = "admin";
      if (mounted) {
        setProfile(p);
        setRole(currentRole);
        setIsSuperAdmin(superAdmin);
      }

      let currentTenant = null;
      if (search.school) {
        const { data: t } = await supabase
          .from("tenants")
          .select("*")
          .eq("slug", search.school)
          .maybeSingle();
        if (t) currentTenant = t;
      }
      if (!currentTenant) {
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
          if (t) currentTenant = t;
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
        if (mounted) setTenant(currentTenant);

        // Fetch all stats in parallel
        Promise.all([
          supabase
            .from("tenant_members")
            .select("user_id, created_at")
            .eq("tenant_id", currentTenant.id),
          (supabase as any)
            .from("courses")
            .select("id")
            .eq("tenant_id", currentTenant.id)
            .eq("is_published", true),
          supabase
            .from("subscriptions")
            .select("id, created_at")
            .eq("tenant_id", currentTenant.id)
            .eq("status", "active"),
          (supabase as any)
            .from("payments")
            .select("amount, created_at, status, user_id, products:product_id(name)")
            .eq("tenant_id", currentTenant.id)
            .order("created_at", { ascending: false })
            .limit(50),
          (supabase as any)
            .from("calendar_events")
            .select("id, title, start_time, end_time, type")
            .eq("tenant_id", currentTenant.id)
            .gte("start_time", new Date().toISOString())
            .order("start_time")
            .limit(5),
        ]).then(async ([membersRes, coursesRes, subsRes, paymentsRes, eventsRes]) => {
          if (!mounted) return;

          // Members breakdown
          let studentsCount = 0;
          let teachersCount = 0;
          let combinedMembers: any[] = [];
          const memberCreatedDates: string[] = [];

          if (membersRes.data && membersRes.data.length > 0) {
            const userIds = membersRes.data.map((m) => m.user_id);
            memberCreatedDates.push(...membersRes.data.map((m) => m.created_at));
            const [{ data: profiles }, { data: roles }] = await Promise.all([
              supabase.from("profiles").select("id, display_name, avatar_url").in("id", userIds),
              supabase.from("user_roles").select("user_id, role").in("user_id", userIds),
            ]);
            if (profiles) {
              combinedMembers = profiles.map((p) => {
                const ur = roles?.find((r) => r.user_id === p.id)?.role || "student";
                if (ur === "student") studentsCount++;
                if (ur === "teacher" || ur === "admin") teachersCount++;
                return { ...p, role: ur };
              });
            }
          }

          // Revenue from payments
          const payments: any[] = paymentsRes.data || [];
          const totalRevenue = payments
            .filter((p: any) => p.status === "succeeded")
            .reduce((s: any, p: any) => s + Number(p.amount), 0);
          const pending = payments.filter((p: any) => ["pending", "processing"].includes(p.status));

          // Weekly new students (last 7 days buckets)
          const now = Date.now();
          const weekStudents = Array(7).fill(0);
          memberCreatedDates.forEach((d) => {
            const daysAgo = Math.floor((now - new Date(d).getTime()) / 86400000);
            if (daysAgo < 7) weekStudents[6 - daysAgo]++;
          });

          // Weekly revenue (last 7 days)
          const weekRev = Array(7).fill(0);
          payments
            .filter((p: any) => p.status === "succeeded")
            .forEach((p: any) => {
              const daysAgo = Math.floor((now - new Date(p.created_at).getTime()) / 86400000);
              if (daysAgo < 7) weekRev[6 - daysAgo] += Number(p.amount);
            });

          // Recent activity feed
          const activity = [
            ...payments.slice(0, 5).map((p: any) => ({
              type: p.status === "succeeded" ? "payment_ok" : "payment_fail",
              text: `Pagamento de ${p.products?.name || "plano"} ${p.status === "succeeded" ? "aprovado" : "falhou"}`,
              date: p.created_at,
            })),
            ...combinedMembers.slice(0, 3).map((m) => ({
              type: "new_member",
              text: `${m.display_name || "Aluno"} entrou na escola`,
              date: new Date().toISOString(),
            })),
          ]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 6);

          if (mounted) {
            setStats({
              students: studentsCount,
              teachers: teachersCount,
              courses: coursesRes.data?.length || 0,
              subscriptions: subsRes.data?.length || 0,
              revenue: totalRevenue,
            });
            setMembersList(combinedMembers);
            setWeeklyNewStudents(weekStudents);
            setWeeklyRevenue(weekRev);
            setPendingPayments(pending.slice(0, 4));
            setUpcomingEvents((eventsRes.data || []).slice(0, 4));
            setRecentActivity(activity);
          }
        });

        if (!search.school)
          navigate({ to: "/dashboard", search: { school: currentTenant.slug }, replace: true });
      } else {
        navigate({ to: "/schools", replace: true });
        return;
      }

      if (mounted) setLoading(false);
    };

    init();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) navigate({ to: "/auth" });
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate, search.school]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // ── Export CSV ─────────────────────────────────────────────────────────────
  const exportCSV = useCallback(async () => {
    if (!tenant) return;
    toast.loading("Gerando relatório...", { id: "csv" });
    try {
      const { data: payments } = await supabase
        .from("payments")
        .select(
          "amount, status, payment_method, created_at, products:product_id(name), profiles:user_id(display_name)",
        )
        .eq("tenant_id", tenant.id)
        .order("created_at", { ascending: false });

      const rows = [
        ["Data", "Aluno", "Plano", "Método", "Valor (R$)", "Status"],
        ...(payments || []).map((p) => [
          new Date(p.created_at).toLocaleString("pt-BR"),
          (p as any).profiles?.display_name || "-",
          (p as any).products?.name || "-",
          p.payment_method === "pix" ? "PIX" : "Cartão",
          Number(p.amount).toFixed(2),
          p.status,
        ]),
      ];

      const csv = rows.map((r) => r.map((c) => `"${c}"`).join(";")).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sonata-relatorio-${tenant.slug}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Relatório exportado!", { id: "csv" });
    } catch (_) {
      toast.error("Erro ao exportar.", { id: "csv" });
    }
  }, [tenant]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="text-muted-foreground text-sm">Carregando dashboard...</div>
        </div>
      </div>
    );
  }

  const displayStats = [
    {
      icon: Users,
      label: "Alunos",
      value: stats.students.toString(),
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      sparkData: weeklyNewStudents,
      sparkColor: "#60a5fa",
      trend: weeklyNewStudents[6] > weeklyNewStudents[5] ? "up" : "flat",
    },
    {
      icon: Mic2,
      label: "Professores",
      value: stats.teachers.toString(),
      color: "text-purple-400",
      bg: "bg-purple-500/10",
      sparkData: null,
      sparkColor: null,
      trend: null,
    },
    {
      icon: BookOpen,
      label: "Cursos",
      value: stats.courses.toString(),
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      sparkData: null,
      sparkColor: null,
      trend: null,
    },
    {
      icon: CreditCard,
      label: "Assinaturas",
      value: stats.subscriptions.toString(),
      color: "text-green-400",
      bg: "bg-green-500/10",
      sparkData: null,
      sparkColor: null,
      trend: "up",
    },
    {
      icon: DollarSign,
      label: "Receita Total",
      value: `R$\u00a0${stats.revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      sparkData: weeklyRevenue,
      sparkColor: "#34d399",
      trend: weeklyRevenue[6] > weeklyRevenue[5] ? "up" : "flat",
    },
  ];

  const effectiveRole: Role = (
    isSuperAdmin && viewRole ? viewRole : role
  ) as Role;

  const handleSwitchViewRole = (nextRole: Role) => {
    setViewRole(nextRole);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("sonata_superadmin_view_role", nextRole);
    }
  };

  const tools = visibleMenu(effectiveRole).filter(
    (t) => !["/student", "/admin", "/schools"].includes(t.path),
  );
  const handleNavClick = (e: React.MouseEvent, item: (typeof tools)[number]) => {
    if (item.requiresSchool && !tenant) {
      e.preventDefault();
      toast.error("Selecione uma escola", {
        description: `${item.title} precisa de uma escola ativa.`,
      });
    }
  };

  const weekDays = getLast7Days();

  return (
    <div className="min-h-screen">
      {/* HEADER */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary glow">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Sonata</span>
          </Link>
          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <div
                className="flex items-center rounded-lg border border-primary/20 bg-primary/5 p-0.5"
                title="Alternar visão (exclusivo Super Admin)"
              >
                {(
                  [
                    ["admin", "Admin"],
                    ["teacher", "Professor"],
                    ["student", "Aluno"],
                  ] as const
                ).map(([rKey, rLabel]) => {
                  const active = effectiveRole === rKey;
                  return (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => handleSwitchViewRole(rKey)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {rLabel}
                    </button>
                  );
                })}
              </div>
            )}
            {effectiveRole === "admin" && (
              <>
                <Link to="/audit">
                  <Button variant="outline" size="sm" className="flex gap-2 h-8">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline text-xs">Auditoria</span>
                  </Button>
                </Link>
                <Link to="/admin">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex gap-2 h-8 text-red-400 border-red-500/20 hover:bg-red-500/10"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline text-xs">Admin</span>
                  </Button>
                </Link>
              </>
            )}
            {(effectiveRole === "teacher" || effectiveRole === "admin") && (
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:flex gap-2 h-8"
                onClick={exportCSV}
              >
                <Download className="h-3.5 w-3.5" />
                <span className="text-xs">Exportar CSV</span>
              </Button>
            )}
            {(effectiveRole === "student" || effectiveRole === "teacher" || isSuperAdmin) && (
              <Link to="/student" search={{ school: tenant?.slug }}>
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden sm:flex gap-2 h-8 bg-primary/10 border-primary/30 text-primary hover:bg-primary/20"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span className="text-xs">Minha Área</span>
                </Button>
              </Link>
            )}
            <span className="hidden sm:inline text-xs px-3 py-1 rounded-full glass capitalize">
              {effectiveRole}
            </span>
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {profile?.display_name}
            </span>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* GREETING */}
        <div className="mb-8 animate-slide-up">
          <div className="flex items-center gap-3 mb-3">
            <div className="px-3 py-1.5 text-xs rounded-full border border-primary/20 bg-primary/10 text-primary inline-flex items-center gap-2 glow">
              <span
                className="w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]"
                style={{ backgroundColor: tenant?.theme_color || "var(--primary)" }}
              />
              Escola Ativa: <span className="font-semibold text-foreground">{tenant?.name}</span>
            </div>
            <Link
              to="/schools"
              className="text-xs text-muted-foreground hover:text-primary hover:underline transition-colors"
            >
              Alternar escola
            </Link>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                Olá,{" "}
                <span
                  className="text-gradient"
                  style={{
                    backgroundImage: `linear-gradient(to right, ${tenant?.theme_color || "#1E40AF"}, #8B5CF6)`,
                  }}
                >
                  {profile?.display_name || "musicista"}
                </span>{" "}
                👋
              </h1>
              <p className="text-muted-foreground mt-2">
                Aqui está o pulso da escola{" "}
                <strong className="text-foreground">{tenant?.name}</strong> hoje.
              </p>
            </div>
            {(effectiveRole === "teacher" || effectiveRole === "admin") && (
              <Button
                variant="outline"
                size="sm"
                className="hidden md:flex gap-2 rounded-xl"
                onClick={exportCSV}
              >
                <Download className="h-4 w-4" /> Exportar Relatório CSV
              </Button>
            )}
          </div>
        </div>

        {/* STATS CARDS */}
        <div
          className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8 animate-slide-up"
          style={{ animationDelay: "0.1s" }}
        >
          {displayStats.map((s) => (
            <div
              key={s.label}
              className="glass-panel rounded-2xl p-5 hover:border-primary/30 transition-all duration-300 group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
                {s.trend === "up" && <TrendingUp className="w-3.5 h-3.5 text-green-400" />}
                {s.trend === "flat" && (
                  <TrendingDown className="w-3.5 h-3.5 text-muted-foreground" />
                )}
              </div>
              <div className={`font-display text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
              {s.sparkData && (
                <div className="mt-3">
                  <Sparkline data={s.sparkData} color={s.sparkColor!} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* CHARTS ROW */}
        {(effectiveRole === "teacher" || effectiveRole === "admin") && (
          <div
            className="grid md:grid-cols-2 gap-6 mb-8 animate-slide-up"
            style={{ animationDelay: "0.15s" }}
          >
            {/* New students bar chart */}
            <div className="glass-panel rounded-2xl p-6 border border-border/30">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-blue-400" /> Novos Alunos — Últimos 7 dias
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Entradas na escola por dia</p>
                </div>
                <div className="text-2xl font-bold text-blue-400">
                  {weeklyNewStudents.reduce((a, b) => a + b, 0)}
                </div>
              </div>
              <MiniBarChart data={weeklyNewStudents} color="#3b82f6" />
              <div className="flex justify-between mt-2">
                {weekDays.map((d) => (
                  <span key={d} className="text-[10px] text-muted-foreground flex-1 text-center">
                    {d}
                  </span>
                ))}
              </div>
            </div>

            {/* Revenue bar chart */}
            <div className="glass-panel rounded-2xl p-6 border border-border/30">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" /> Receita — Últimos 7 dias
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Pagamentos aprovados por dia
                  </p>
                </div>
                <div className="text-2xl font-bold text-emerald-400">
                  R${" "}
                  {weeklyRevenue
                    .reduce((a, b) => a + b, 0)
                    .toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </div>
              </div>
              <MiniBarChart data={weeklyRevenue} color="#10b981" />
              <div className="flex justify-between mt-2">
                {weekDays.map((d) => (
                  <span key={d} className="text-[10px] text-muted-foreground flex-1 text-center">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODULE GRID */}
        <h2
          className="font-display text-xl font-bold mb-4 animate-slide-up"
          style={{ animationDelay: "0.2s" }}
        >
          Módulos da Plataforma
        </h2>

        {/* 🥁 RHYTHM TRAINING HIGHLIGHT BANNER */}
        <div className="mb-5 animate-slide-up" style={{ animationDelay: "0.22s" }}>
          <Link
            to="/tools/rhythm-training"
            search={{ school: tenant?.slug }}
            className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-900/20 to-blue-900/10 hover:border-violet-400/60 hover:from-violet-900/30 transition-all group relative overflow-hidden block"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-violet-600/5 to-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-16 h-16 rounded-2xl bg-violet-500/20 flex items-center justify-center text-3xl shrink-0 group-hover:scale-110 transition-transform">
              🥁
            </div>
            <div className="flex-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                <span className="font-display font-bold text-base">Treino de Ritmo</span>
                <span className="text-[9px] font-bold bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full">
                  NOVO • INICIANTE
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Aprenda percepção rítmica do zero com 5 lições guiadas. Bolha visual, imitação de
                padrões e feedback em tempo real!
              </p>
              <div className="flex flex-wrap gap-3 mt-2 justify-center sm:justify-start">
                {[
                  "🎓 Lição do Zero",
                  "👀 Ver e Imitar",
                  "🎯 Feedback Imediato",
                  "📈 Exercícios Progressivos",
                ].map((t) => (
                  <span
                    key={t}
                    className="text-[10px] text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="shrink-0 text-violet-400 group-hover:translate-x-1 transition-transform">
              <ArrowRight className="w-5 h-5" />
            </div>
          </Link>
        </div>

        <div
          className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-10 animate-slide-up"
          style={{ animationDelay: "0.25s" }}
        >
          {tools.map((t) => (
            <Link
              to={t.path}
              search={{ school: tenant?.slug }}
              key={t.title}
              onClick={(e) => handleNavClick(e, t)}
              className="text-left glass-panel rounded-2xl p-5 hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 group block relative overflow-hidden"
            >
              <div
                className="absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl opacity-0 group-hover:opacity-30 transition-opacity"
                style={{ background: "var(--primary)" }}
              />
              {t.badge && (
                <span className="absolute top-3 right-3 text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/20">
                  {t.badge}
                </span>
              )}
              <div
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${t.color} mb-3 group-hover:scale-110 transition-transform`}
              >
                <t.icon className="h-4 w-4" />
              </div>
              <div className="font-display font-semibold text-sm">{t.title}</div>
              <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{t.desc}</div>
            </Link>
          ))}
        </div>

        {/* BOTTOM WIDGETS ROW */}
        <div
          className="grid md:grid-cols-3 gap-6 animate-slide-up"
          style={{ animationDelay: "0.3s" }}
        >
          {/* Members list */}
          <div className="glass-panel rounded-2xl p-6 border border-primary/10">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-primary" /> Membros ({membersList.length})
            </h3>
            {membersList.length === 0 ? (
              <p className="text-muted-foreground text-xs">Nenhum membro encontrado.</p>
            ) : (
              <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                {membersList.map((m) => (
                  <div key={m.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs overflow-hidden shrink-0">
                      {m.avatar_url ? (
                        <img
                          src={m.avatar_url}
                          alt={m.display_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        m.display_name?.substring(0, 2).toUpperCase() || "US"
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-xs truncate">
                        {m.display_name || "Usuário"}
                      </div>
                      <div className="text-[10px] text-muted-foreground capitalize">
                        {m.role === "admin"
                          ? "Admin"
                          : m.role === "teacher"
                            ? "Professor"
                            : "Aluno"}
                      </div>
                    </div>
                    {m.role !== "student" && (
                      <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming events */}
          <div className="glass-panel rounded-2xl p-6 border border-primary/10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Calendar className="w-4 h-4 text-cyan-400" /> Próximas Aulas
              </h3>
              <Link
                to="/calendar"
                search={{ school: tenant?.slug }}
                className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
              >
                Ver todas <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-6">
                <Calendar className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Nenhuma aula agendada.</p>
                <Link to="/calendar" search={{ school: tenant?.slug }}>
                  <Button size="sm" variant="outline" className="mt-3 rounded-xl text-xs h-7">
                    Agendar
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((ev: any) => (
                  <div key={ev.id} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-cyan-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-cyan-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-xs truncate">{ev.title}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {new Date(ev.start_time).toLocaleDateString("pt-BR", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                        {" · "}
                        {new Date(ev.start_time).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending payments OR recent activity */}
          <div className="glass-panel rounded-2xl p-6 border border-primary/10">
            {(effectiveRole === "teacher" || effectiveRole === "admin") && pendingPayments.length > 0 ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400" /> Pagamentos Pendentes
                  </h3>
                  <Link
                    to="/payments"
                    search={{ school: tenant?.slug }}
                    className="text-[10px] text-primary hover:underline flex items-center gap-0.5"
                  >
                    Ver todos <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="space-y-3">
                  {pendingPayments.map((p: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 bg-amber-500/5 border border-amber-500/10 rounded-xl px-3 py-2.5"
                    >
                      <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium truncate">
                          {(p as any).products?.name || "Plano"}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Aguardando confirmação
                        </div>
                      </div>
                      <div className="text-xs font-bold text-amber-400">
                        R$ {Number(p.amount).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h3 className="font-semibold text-sm flex items-center gap-2 mb-4">
                  <Bell className="w-4 h-4 text-violet-400" /> Atividade Recente
                </h3>
                {recentActivity.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhuma atividade recente.</p>
                ) : (
                  <div className="space-y-3">
                    {recentActivity.map((a: any, i: number) => (
                      <div key={i} className="flex items-start gap-3">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${a.type === "payment_ok" ? "bg-green-500/10" : a.type === "payment_fail" ? "bg-red-500/10" : "bg-blue-500/10"}`}
                        >
                          {a.type === "payment_ok" && (
                            <DollarSign className="w-3.5 h-3.5 text-green-400" />
                          )}
                          {a.type === "payment_fail" && (
                            <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                          )}
                          {a.type === "new_member" && (
                            <Users className="w-3.5 h-3.5 text-blue-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-foreground leading-tight">{a.text}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {new Date(a.date).toLocaleDateString("pt-BR")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* School overview panel */}
        <div
          className="mt-6 glass-panel rounded-2xl p-6 border border-primary/10 relative overflow-hidden group animate-slide-up"
          style={{ animationDelay: "0.35s" }}
        >
          <div className="absolute inset-0 bg-gradient-primary opacity-5 group-hover:opacity-10 transition-opacity duration-700" />
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <Sparkles className="h-8 w-8 text-primary animate-pulse-glow" />
              <div>
                <h3 className="font-display text-lg font-bold">Plataforma Multi-Tenant</h3>
                <p className="text-muted-foreground text-sm">
                  Dados isolados de{" "}
                  <strong className="text-gradient font-bold">{tenant?.name}</strong>. Alunos e
                  professores só acessam esta escola.
                </p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link to="/schools">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl gap-2 bg-background/50 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
                >
                  Alternar Escola
                </Button>
              </Link>
              {(effectiveRole === "teacher" || effectiveRole === "admin") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl gap-2 sm:hidden"
                  onClick={exportCSV}
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
