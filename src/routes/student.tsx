import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  BookOpen,
  Award,
  Calendar,
  Music2,
  Star,
  Target,
  TrendingUp,
  Download,
  Edit3,
  Save,
  X,
  User2,
  PlayCircle,
  Clock,
  CheckCircle2,
  Flame,
  Plus,
  Trash2,
  BarChart3,
  PenLine,
  Trophy,
  Zap,
} from "lucide-react";

export const Route = createFileRoute("/student")({
  validateSearch: (s: Record<string, unknown>): { school?: string } => ({
    school: s.school as string,
  }),
  component: StudentPage,
});

function StudentPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [tenant, setTenant] = useState<any>(null);
  const [gamification, setGamification] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [userId, setUserId] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    display_name: "",
    bio: "",
    instrument: "",
    music_style: "",
  });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  // Practice diary state
  const [practiceLog, setPracticeLog] = useState<any[]>([]);
  const [newEntry, setNewEntry] = useState({ minutes: "", notes: "", instrument: "" });
  const [addingEntry, setAddingEntry] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const [weeklyMinutes, setWeeklyMinutes] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [goalMinutes, setGoalMinutes] = useState(30);
  const [editGoal, setEditGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("30");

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
    setUserId(session.user.id);

    const [{ data: p }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle(),
    ]);
    if (p) {
      const pp = p as any;
      setProfile(pp);
      setEditForm({
        display_name: pp.display_name || "",
        bio: pp.bio || "",
        instrument: pp.instrument || "",
        music_style: pp.music_style || "",
      });
    }

    // Tenant
    let t: any = null;
    if (search.school) {
      const { data } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", search.school)
        .maybeSingle();
      t = data;
    } else {
      const { data: m } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (m?.length) {
        const { data } = await supabase
          .from("tenants")
          .select("*")
          .eq("id", m[0].tenant_id)
          .maybeSingle();
        t = data;
      }
    }
    if (t) {
      setTenant(t);
      const [
        { data: g },
        { data: c },
        { data: certs },
        { data: ev },
        { data: logs },
        { data: goal },
      ] = await Promise.all([
        (supabase as any)
          .from("gamification_profiles")
          .select("*")
          .eq("user_id", session.user.id)
          .eq("tenant_id", t.id)
          .maybeSingle(),
        (supabase as any).from("courses").select("*").eq("tenant_id", t.id).limit(6),
        (supabase as any)
          .from("certificates")
          .select("*")
          .eq("user_id", session.user.id)
          .eq("tenant_id", t.id),
        (supabase as any)
          .from("calendar_events")
          .select("*")
          .eq("tenant_id", t.id)
          .gte("start_time", new Date().toISOString())
          .order("start_time")
          .limit(5),
        (supabase as any)
          .from("practice_diary")
          .select("*")
          .eq("user_id", session.user.id)
          .eq("tenant_id", t.id)
          .order("practiced_at", { ascending: false })
          .limit(20),
        (supabase as any)
          .from("practice_goals")
          .select("*")
          .eq("user_id", session.user.id)
          .eq("tenant_id", t.id)
          .maybeSingle(),
      ]);
      if (g) setGamification(g);
      if (c) setCourses(c);
      if (certs) setCertificates(certs);
      if (ev) setEvents(ev);
      if (logs) {
        setPracticeLog(logs);
        const now = Date.now();
        const week = Array(7).fill(0);
        logs.forEach((l: any) => {
          const d = Math.floor((now - new Date(l.practiced_at).getTime()) / 86400000);
          if (d < 7) week[6 - d] += Number(l.minutes || 0);
        });
        setWeeklyMinutes(week);
      }
      if (goal?.daily_goal_minutes) {
        setGoalMinutes(goal.daily_goal_minutes);
        setGoalInput(String(goal.daily_goal_minutes));
      }
    }
    setLoading(false);
  };

  const saveProfile = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update(editForm as any)
      .eq("id", userId);
    if (error) {
      toast.error("Erro ao salvar perfil.");
    } else {
      setProfile({ ...profile, ...editForm });
      setEditingProfile(false);
      toast.success("Perfil atualizado!");
    }
    setSaving(false);
  };

  const xp = gamification?.xp_points ?? 0;
  const level = gamification?.level ?? 1;
  const xpToNext = level * 500;
  const pct = Math.min(100, Math.round(((xp % xpToNext) / xpToNext) * 100));
  const streak = gamification?.streak_days ?? 0;

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando área do aluno...</div>
      </div>
    );

  const TABS = [
    { id: "overview", label: "📊 Visão Geral" },
    { id: "courses", label: "📚 Cursos" },
    { id: "schedule", label: "📅 Agenda" },
    { id: "practice", label: "🎯 Prática" },
    { id: "achievements", label: "🏆 Conquistas" },
    { id: "profile", label: "🎵 Perfil" },
  ];

  // Practice diary handlers
  const savePracticeEntry = async () => {
    const mins = parseInt(newEntry.minutes);
    if (!mins || mins <= 0 || !userId || !tenant) return;
    setSavingEntry(true);
    try {
      const { data, error } = await (supabase as any)
        .from("practice_diary")
        .insert([
          {
            user_id: userId,
            tenant_id: tenant.id,
            minutes: mins,
            notes: newEntry.notes,
            instrument: newEntry.instrument || profile?.instrument || "",
            practiced_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();
      if (!error && data) {
        setPracticeLog((prev) => [data, ...prev]);
        setWeeklyMinutes((prev) => {
          const w = [...prev];
          w[6] += mins;
          return w;
        });
        toast.success(`+${mins} min registrados! Bom trabalho! 🎵`);
        setNewEntry({ minutes: "", notes: "", instrument: "" });
        setAddingEntry(false);
      } else {
        toast.error("Erro ao salvar. A tabela practice_diary pode não existir.");
      }
    } catch (_) {
      toast.error("Tabela de diário não encontrada. Crie a tabela practice_diary no Supabase.");
    }
    setSavingEntry(false);
  };

  const deleteEntry = async (id: string) => {
    try {
      await (supabase as any).from("practice_diary").delete().eq("id", id);
      setPracticeLog((prev) => prev.filter((l) => l.id !== id));
      toast.success("Entrada removida.");
    } catch (_) {}
  };

  const saveGoal = async () => {
    const g = parseInt(goalInput);
    if (!g || g <= 0) return;
    setGoalMinutes(g);
    setEditGoal(false);
    try {
      await (supabase as any).from("practice_goals").upsert(
        [
          {
            user_id: userId,
            tenant_id: tenant?.id,
            daily_goal_minutes: g,
          },
        ],
        { onConflict: "user_id,tenant_id" },
      );
      toast.success("Meta atualizada!");
    } catch (_) {}
  };

  const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const getLast7Days = () =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return WEEKDAYS[d.getDay()];
    });
  const maxWeekMin = Math.max(...weeklyMinutes, 1);
  const todayMinutes = weeklyMinutes[6];
  const totalWeekMinutes = weeklyMinutes.reduce((a, b) => a + b, 0);
  const goalAchievedToday = todayMinutes >= goalMinutes;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" search={{ school: tenant?.slug }}>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 rounded-full bg-primary/10 items-center justify-center overflow-hidden">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} className="w-full h-full object-cover" />
              ) : (
                <User2 className="h-5 w-5 text-primary" />
              )}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none">
                {profile?.display_name || "Aluno"}
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Nível {level} · {xp} XP · {tenant?.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {streak > 0 && (
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold">
                <Flame className="h-3.5 w-3.5" /> {streak} dias seguidos
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-4 pb-3 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${activeTab === t.id ? "bg-primary text-primary-foreground" : "glass text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-slide-up">
            {/* XP bar */}
            <div className="glass-panel rounded-3xl p-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold">
                    Olá, {profile?.display_name?.split(" ")[0] || "Aluno"}! 👋
                  </h2>
                  <p className="text-muted-foreground text-sm mt-1">
                    Continue praticando para subir de nível!
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-display text-3xl font-bold text-primary">{xp}</div>
                  <div className="text-xs text-muted-foreground">pontos XP</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-14">Nível {level}</span>
                <div className="flex-1 h-3 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-primary rounded-full transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground w-14 text-right">
                  Nível {level + 1}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                {xp % xpToNext} / {xpToNext} XP para o próximo nível
              </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  icon: BookOpen,
                  label: "Cursos",
                  value: courses.length,
                  color: "text-blue-400",
                  bg: "bg-blue-500/10",
                },
                {
                  icon: Award,
                  label: "Certificados",
                  value: certificates.length,
                  color: "text-amber-400",
                  bg: "bg-amber-500/10",
                },
                {
                  icon: Calendar,
                  label: "Próximas Aulas",
                  value: events.length,
                  color: "text-cyan-400",
                  bg: "bg-cyan-500/10",
                },
                {
                  icon: Flame,
                  label: "Dias Seguidos",
                  value: streak,
                  color: "text-orange-400",
                  bg: "bg-orange-500/10",
                },
              ].map((s) => (
                <div key={s.label} className="glass-panel rounded-2xl p-5">
                  <div
                    className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-3`}
                  >
                    <s.icon className={`h-5 w-5 ${s.color}`} />
                  </div>
                  <div className={`text-2xl font-display font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div className="glass-panel rounded-3xl p-6">
              <h3 className="font-display font-bold mb-4">Acesso Rápido</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[
                  { label: "Studio ao Vivo", path: "/studio", icon: "🎙️" },
                  { label: "Afinador", path: "/tools/tuner", icon: "🎵" },
                  { label: "Metrônomo", path: "/tools/metronome", icon: "🥁" },
                  { label: "Treino de Ritmo", path: "/tools/rhythm-training", icon: "👏" },
                  { label: "Roda das Quintas", path: "/tools/circle-of-fifths", icon: "🎡" },
                  { label: "Dicionário de Acordes", path: "/tools/chord-dictionary", icon: "🎸" },
                  { label: "Percepção Musical", path: "/tools/ear-training", icon: "👂" },
                  { label: "Leitura de Partitura", path: "/tools/sight-reading", icon: "🎼" },
                  { label: "Mapeamento de Braço", path: "/tools/fretboard-trainer", icon: "🛹" },
                  { label: "Dicionário de Escalas", path: "/tools/scale-dictionary", icon: "🎹" },
                  { label: "Comunidade", path: "/community", icon: "💬" },
                ].map((a) => (
                  <Link
                    key={a.label}
                    to={a.path}
                    search={{ school: tenant?.slug }}
                    className="glass rounded-xl p-4 text-center hover:border-primary/40 transition-all hover:-translate-y-0.5 block"
                  >
                    <div className="text-2xl mb-1">{a.icon}</div>
                    <div className="text-xs font-medium">{a.label}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* COURSES */}
        {activeTab === "courses" && (
          <div className="space-y-6 animate-slide-up">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Meus Cursos</h2>
              <Link to="/courses" search={{ school: tenant?.slug }}>
                <Button variant="outline" size="sm" className="rounded-full">
                  Ver todos
                </Button>
              </Link>
            </div>
            {courses.length === 0 ? (
              <div className="glass-panel rounded-3xl p-16 text-center">
                <BookOpen className="h-16 w-16 text-primary/20 mx-auto mb-4" />
                <h3 className="font-display text-xl font-bold mb-2">Nenhum curso ainda</h3>
                <p className="text-muted-foreground text-sm">
                  Assine um plano para acessar os cursos da escola.
                </p>
                <Link to="/billing" search={{ school: tenant?.slug }}>
                  <Button className="mt-4 rounded-full shadow-glow">Ver Planos</Button>
                </Link>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {courses.map((c) => {
                  const thumb =
                    c.thumbnail_url ||
                    (c.video_url?.includes("youtube")
                      ? `https://img.youtube.com/vi/${c.video_url.match(/(?:v=|youtu\.be\/|shorts\/)([^&?/]+)/)?.[1]}/hqdefault.jpg`
                      : null);
                  return (
                    <Link
                      key={c.id}
                      to="/courses"
                      search={{ school: tenant?.slug }}
                      className="group glass-panel rounded-2xl overflow-hidden hover:border-primary/40 transition-all"
                    >
                      <div className="aspect-video bg-muted/40 relative flex items-center justify-center overflow-hidden">
                        {thumb ? (
                          <img
                            src={thumb}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <PlayCircle className="h-10 w-10 text-primary/30" />
                        )}
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-primary/90 flex items-center justify-center">
                            <PlayCircle className="h-6 w-6 text-white" />
                          </div>
                        </div>
                      </div>
                      <div className="p-4">
                        <h4 className="font-semibold text-sm mb-1">{c.title}</h4>
                        {c.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {c.description}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SCHEDULE */}
        {activeTab === "schedule" && (
          <div className="space-y-6 animate-slide-up">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Próximas Aulas</h2>
              <Link to="/calendar" search={{ school: tenant?.slug }}>
                <Button variant="outline" size="sm" className="rounded-full">
                  Ver calendário completo
                </Button>
              </Link>
            </div>
            {events.length === 0 ? (
              <div className="glass-panel rounded-3xl p-16 text-center">
                <Calendar className="h-16 w-16 text-primary/20 mx-auto mb-4" />
                <h3 className="font-display text-xl font-bold mb-2">Sem aulas agendadas</h3>
                <p className="text-muted-foreground text-sm">
                  Nenhuma aula próxima. Verifique o calendário da escola.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {events.map((ev) => (
                  <div key={ev.id} className="glass-panel rounded-2xl p-6 flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 flex flex-col items-center justify-center shrink-0">
                      <span className="text-xs text-muted-foreground">
                        {new Date(ev.start_time)
                          .toLocaleDateString("pt-BR", { month: "short" })
                          .toUpperCase()}
                      </span>
                      <span className="text-xl font-display font-bold text-primary">
                        {new Date(ev.start_time).getDate()}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold">{ev.title}</h4>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        <Clock className="h-3.5 w-3.5 inline mr-1" />
                        {new Date(ev.start_time).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {ev.end_time &&
                          ` – ${new Date(ev.end_time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`}
                      </p>
                      {ev.description && (
                        <p className="text-xs text-muted-foreground mt-1">{ev.description}</p>
                      )}
                    </div>
                    {ev.meeting_url && (
                      <a href={ev.meeting_url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" className="rounded-full gap-1.5 shadow-glow">
                          <PlayCircle className="h-3.5 w-3.5" /> Entrar
                        </Button>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PRACTICE DIARY */}
        {activeTab === "practice" && (
          <div className="space-y-6 animate-slide-up">
            {/* Header + add button */}
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Diário de Prática</h2>
              <Button
                size="sm"
                className="rounded-full gap-2 shadow-glow"
                onClick={() => setAddingEntry((v) => !v)}
              >
                {addingEntry ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {addingEntry ? "Cancelar" : "Registrar Prática"}
              </Button>
            </div>

            {/* Add entry form */}
            {addingEntry && (
              <div className="glass-panel rounded-3xl p-6 border border-primary/20 animate-slide-up">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <PenLine className="w-4 h-4 text-primary" /> Nova Sessão de Prática
                </h3>
                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1.5">
                      Duração (minutos) *
                    </label>
                    <Input
                      type="number"
                      min="1"
                      max="480"
                      placeholder="30"
                      value={newEntry.minutes}
                      onChange={(e) => setNewEntry({ ...newEntry, minutes: e.target.value })}
                      className="rounded-xl border-border/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1.5">
                      Instrumento
                    </label>
                    <Input
                      placeholder={profile?.instrument || "Ex: Violão"}
                      value={newEntry.instrument}
                      onChange={(e) => setNewEntry({ ...newEntry, instrument: e.target.value })}
                      className="rounded-xl border-border/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1.5">
                      O que praticou?
                    </label>
                    <Input
                      placeholder="Ex: Acordes, escalas, música..."
                      value={newEntry.notes}
                      onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })}
                      className="rounded-xl border-border/50"
                    />
                  </div>
                </div>
                <Button
                  onClick={savePracticeEntry}
                  disabled={savingEntry || !newEntry.minutes}
                  className="rounded-xl gap-2"
                >
                  {savingEntry ? (
                    "Salvando..."
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Salvar Sessão
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Stats + goal row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  label: "Hoje",
                  value: `${todayMinutes}min`,
                  sub: goalAchievedToday ? "Meta atingida! 🎉" : `Meta: ${goalMinutes}min`,
                  color: goalAchievedToday ? "text-green-400" : "text-blue-400",
                  bg: goalAchievedToday ? "bg-green-500/10" : "bg-blue-500/10",
                  icon: goalAchievedToday ? Trophy : Target,
                },
                {
                  label: "Esta semana",
                  value: `${totalWeekMinutes}min`,
                  sub: `${Math.round((totalWeekMinutes / 60) * 10) / 10}h total`,
                  color: "text-violet-400",
                  bg: "bg-violet-500/10",
                  icon: BarChart3,
                },
                {
                  label: "Sessões (30d)",
                  value: practiceLog.length.toString(),
                  sub: "registros",
                  color: "text-amber-400",
                  bg: "bg-amber-500/10",
                  icon: PenLine,
                },
                {
                  label: "Meta diária",
                  value: `${goalMinutes}min`,
                  sub: "clique para editar",
                  color: "text-cyan-400",
                  bg: "bg-cyan-500/10",
                  icon: Zap,
                },
              ].map((s, i) => (
                <div
                  key={s.label}
                  className={`glass-panel rounded-2xl p-4 cursor-pointer hover:border-primary/30 transition-all ${i === 3 ? "hover:bg-cyan-500/5" : ""}`}
                  onClick={i === 3 ? () => setEditGoal(true) : undefined}
                >
                  <div
                    className={`w-8 h-8 rounded-xl ${s.bg} flex items-center justify-center mb-3`}
                  >
                    <s.icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <div className={`text-xl font-display font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{s.sub}</div>
                </div>
              ))}
            </div>

            {/* Edit goal inline */}
            {editGoal && (
              <div className="flex items-center gap-3 glass-panel rounded-2xl p-4 border border-cyan-500/20 animate-slide-up">
                <Target className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-sm">Meta diária de prática:</span>
                <Input
                  type="number"
                  min="5"
                  max="480"
                  className="w-24 h-8 rounded-xl text-sm"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                />
                <span className="text-sm text-muted-foreground">min/dia</span>
                <Button size="sm" className="h-8 rounded-xl gap-1" onClick={saveGoal}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Salvar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 rounded-xl"
                  onClick={() => setEditGoal(false)}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}

            {/* Today's goal progress bar */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Progresso de Hoje</span>
                <span className="text-sm font-bold text-primary">
                  {todayMinutes}/{goalMinutes} min
                </span>
              </div>
              <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${goalAchievedToday ? "bg-gradient-to-r from-green-500 to-emerald-400" : "bg-gradient-primary"}`}
                  style={{ width: `${Math.min(100, (todayMinutes / goalMinutes) * 100)}%` }}
                />
              </div>
              {goalAchievedToday && (
                <p className="text-xs text-green-400 mt-2 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Meta do dia concluída! Continue
                  praticando para superar seu recorde.
                </p>
              )}
            </div>

            {/* Weekly bar chart */}
            <div className="glass-panel rounded-3xl p-6">
              <h3 className="font-semibold text-sm flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-primary" /> Prática nos Últimos 7 Dias
              </h3>
              <div className="flex items-end gap-2 h-20">
                {weeklyMinutes.map((v, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[9px] text-muted-foreground">{v > 0 ? `${v}` : ""}</span>
                    <div
                      className={`w-full rounded-t-lg transition-all duration-700 ${v >= goalMinutes ? "bg-green-500" : "bg-primary/60"}`}
                      style={{ height: `${Math.max(4, (v / maxWeekMin) * 64)}px` }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex mt-2">
                {getLast7Days().map((d) => (
                  <span key={d} className="flex-1 text-center text-[10px] text-muted-foreground">
                    {d}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-4 mt-3 text-[10px] text-muted-foreground">
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-sm bg-green-500" /> Meta atingida
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-sm bg-primary/60" /> Abaixo da meta
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-sm border border-border/40" /> Sem prática
                </div>
              </div>
            </div>

            {/* Log entries list */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" /> Histórico de Sessões
              </h3>
              {practiceLog.length === 0 ? (
                <div className="glass-panel rounded-2xl p-12 text-center">
                  <Music2 className="w-12 h-12 text-primary/20 mx-auto mb-4" />
                  <p className="text-muted-foreground">Nenhuma sessão registrada ainda.</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Clique em "Registrar Prática" para começar seu diário musical!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {practiceLog.map((entry: any) => (
                    <div
                      key={entry.id}
                      className="flex items-center gap-4 glass-panel rounded-xl px-4 py-3 hover:border-primary/20 transition-colors group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <Music2 className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{entry.minutes} minutos</span>
                          {entry.instrument && (
                            <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                              {entry.instrument}
                            </span>
                          )}
                        </div>
                        {entry.notes && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {entry.notes}
                          </p>
                        )}
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(entry.practiced_at).toLocaleDateString("pt-BR", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteEntry(entry.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ACHIEVEMENTS */}
        {activeTab === "achievements" && (
          <div className="space-y-6 animate-slide-up">
            <h2 className="font-display text-2xl font-bold">Conquistas</h2>
            <div className="grid md:grid-cols-2 gap-5">
              {/* Certificates */}
              <div className="glass-panel rounded-3xl p-6">
                <h3 className="font-display font-bold text-lg flex items-center gap-2 mb-4">
                  <Award className="h-5 w-5 text-amber-400" /> Certificados ({certificates.length})
                </h3>
                {certificates.length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-6">
                    Nenhum certificado ainda. Complete cursos para ganhar!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/5 border border-amber-500/15"
                      >
                        <Award className="h-8 w-8 text-amber-400 shrink-0" />
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{cert.course_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(cert.created_at).toLocaleDateString("pt-BR")}
                          </p>
                        </div>
                        <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
                <Link to="/certificates" search={{ school: tenant?.slug }}>
                  <Button variant="outline" size="sm" className="w-full mt-4 rounded-full">
                    Ver todos os certificados
                  </Button>
                </Link>
              </div>

              {/* XP Badges */}
              <div className="glass-panel rounded-3xl p-6">
                <h3 className="font-display font-bold text-lg flex items-center gap-2 mb-4">
                  <Star className="h-5 w-5 text-purple-400" /> Badges de Nível
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { emoji: "🎵", label: "Iniciante", req: 1, unlocked: level >= 1 },
                    { emoji: "🎸", label: "Aprendiz", req: 2, unlocked: level >= 2 },
                    { emoji: "🥁", label: "Praticante", req: 3, unlocked: level >= 3 },
                    { emoji: "🎹", label: "Músico", req: 5, unlocked: level >= 5 },
                    { emoji: "🎺", label: "Avançado", req: 8, unlocked: level >= 8 },
                    { emoji: "🏆", label: "Mestre", req: 10, unlocked: level >= 10 },
                  ].map((b) => (
                    <div
                      key={b.label}
                      className={`rounded-xl p-3 text-center border transition-all ${b.unlocked ? "bg-primary/10 border-primary/30" : "bg-white/3 border-white/5 opacity-50"}`}
                    >
                      <div className="text-2xl mb-1">{b.emoji}</div>
                      <div className="text-xs font-medium">{b.label}</div>
                      <div className="text-[10px] text-muted-foreground">Nível {b.req}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {activeTab === "profile" && (
          <div className="space-y-6 animate-slide-up max-w-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Perfil Musical</h2>
              {!editingProfile ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full gap-2"
                  onClick={() => setEditingProfile(true)}
                >
                  <Edit3 className="h-3.5 w-3.5" /> Editar
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => setEditingProfile(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    className="rounded-full gap-2 shadow-glow"
                    onClick={saveProfile}
                    disabled={saving}
                  >
                    <Save className="h-3.5 w-3.5" /> {saving ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              )}
            </div>

            <div className="glass-panel rounded-3xl p-8 space-y-6">
              {/* Avatar + name */}
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden ring-4 ring-primary/20">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} className="w-full h-full object-cover" />
                  ) : (
                    <User2 className="h-10 w-10 text-primary" />
                  )}
                </div>
                <div className="flex-1">
                  {editingProfile ? (
                    <Input
                      value={editForm.display_name}
                      onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                      className="rounded-xl border-border/50 bg-background/50 font-display text-xl font-bold"
                      placeholder="Seu nome"
                    />
                  ) : (
                    <h3 className="font-display text-2xl font-bold">
                      {profile?.display_name || "Aluno"}
                    </h3>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">
                    Nível {level} · {xp} XP
                  </p>
                </div>
              </div>

              <div className="grid gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Bio / Apresentação
                  </label>
                  {editingProfile ? (
                    <textarea
                      className="w-full bg-background/50 border border-border/40 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                      rows={3}
                      placeholder="Conte um pouco sobre você..."
                      value={editForm.bio}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground bg-white/3 rounded-xl px-4 py-3 min-h-[60px]">
                      {profile?.bio || "Nenhuma bio adicionada ainda."}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                      <Music2 className="h-3.5 w-3.5 inline mr-1" />
                      Instrumento Principal
                    </label>
                    {editingProfile ? (
                      <Input
                        value={editForm.instrument}
                        onChange={(e) => setEditForm({ ...editForm, instrument: e.target.value })}
                        placeholder="Ex: Violão, Piano..."
                        className="rounded-xl border-border/50 bg-background/50"
                      />
                    ) : (
                      <p className="text-sm bg-white/3 rounded-xl px-4 py-2.5">
                        {profile?.instrument || "Não informado"}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                      <Star className="h-3.5 w-3.5 inline mr-1" />
                      Estilo Musical
                    </label>
                    {editingProfile ? (
                      <Input
                        value={editForm.music_style}
                        onChange={(e) => setEditForm({ ...editForm, music_style: e.target.value })}
                        placeholder="Ex: MPB, Jazz, Rock..."
                        className="rounded-xl border-border/50 bg-background/50"
                      />
                    ) : (
                      <p className="text-sm bg-white/3 rounded-xl px-4 py-2.5">
                        {profile?.music_style || "Não informado"}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
