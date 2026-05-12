import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Sparkles, ArrowLeft, Mic, Trophy, Target, History, Play, Square, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/ai")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  component: AIPage,
});

function AIPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  
  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  
  // Gamification state
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [sessions, setSessions] = useState<any[]>([]);

  // Practice state
  const [isPracticing, setIsPracticing] = useState(false);
  const [practiceTime, setPracticeTime] = useState(0);

  useEffect(() => {
    fetchData();
  }, [search.school]);

  const fetchData = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate({ to: "/auth" }); return; }

    let currentTenant = null;
    if (search.school) {
      const { data: t } = await supabase.from("tenants").select("*").eq("slug", search.school).maybeSingle();
      currentTenant = t;
    }

    if (currentTenant) {
      setTenant(currentTenant);
      
      // Fetch or create gamification profile
      let { data: gamification } = await (supabase as any).from("gamification_profiles")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("tenant_id", currentTenant.id)
        .maybeSingle();

      if (!gamification) {
        // Create if doesn't exist
        const { data: newGami } = await (supabase as any).from("gamification_profiles").insert([{
          user_id: session.user.id,
          tenant_id: currentTenant.id,
          xp: 0,
          level: 1
        }]).select().single();
        gamification = newGami;
      }
      
      if (gamification) {
        setXp(gamification.xp);
        setLevel(gamification.level);
      }

      // Fetch past sessions
      const { data: pastSessions } = await (supabase as any).from("ai_practice_sessions")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("tenant_id", currentTenant.id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (pastSessions) setSessions(pastSessions);
    }
    setLoading(false);
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPracticing) {
      interval = setInterval(() => setPracticeTime(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isPracticing]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleStopPractice = async () => {
    setIsPracticing(false);
    
    if (practiceTime < 5) {
      toast.error("Prática muito curta para análise!");
      setPracticeTime(0);
      return;
    }

    toast.loading("IA Sonata analisando sua performance...", { id: "analysis" });
    
    // Simulate AI processing delay
    await new Promise(r => setTimeout(r, 2000));

    // Generate random AI feedback
    const feedbacks = [
      "Ótima afinação! Tente manter o tempo um pouco mais constante nas passagens rápidas.",
      "Você manteve um ritmo perfeito. A articulação das notas também melhorou bastante.",
      "Notei uma leve hesitação na mudança de acordes. Continue praticando as transições lentas.",
      "Excelente dinâmica! A expressividade musical está muito presente."
    ];
    const randomFeedback = feedbacks[Math.floor(Math.random() * feedbacks.length)];
    const score = Math.floor(Math.random() * 20) + 80; // 80 to 100
    const earnedXp = Math.floor(practiceTime * 1.5) + score; // Base XP formula

    const { data: { session } } = await supabase.auth.getSession();
    if (session && tenant) {
      // Save session
      const { data: newSession } = await (supabase as any).from("ai_practice_sessions").insert([{
        user_id: session.user.id,
        tenant_id: tenant.id,
        duration_minutes: Math.ceil(practiceTime / 60),
        ai_feedback: randomFeedback,
        score: score
      }]).select().single();

      if (newSession) setSessions([newSession, ...sessions]);

      // Update XP
      const newXp = xp + earnedXp;
      const newLevel = Math.floor(newXp / 500) + 1; // 500 XP per level
      
      await (supabase as any).from("gamification_profiles").update({
        xp: newXp,
        level: newLevel
      }).eq("user_id", session.user.id).eq("tenant_id", tenant.id);

      setXp(newXp);
      if (newLevel > level) {
        setLevel(newLevel);
        toast.success(`Subiu para o Nível ${newLevel}! Parabéns!`, { id: "analysis", duration: 5000 });
      } else {
        toast.success(`Análise concluída! +${earnedXp} XP ganhos.`, { id: "analysis" });
      }
    }
    setPracticeTime(0);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="text-muted-foreground">Iniciando IA Musical...</div></div>;

  const xpProgress = (xp % 500) / 500 * 100;

  return (
    <div className="min-h-screen bg-muted/20 pb-20">
      <header className="border-b bg-background sticky top-0 z-40">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-4">
          <Link to="/dashboard" search={{ school: tenant?.slug }}>
            <Button variant="ghost" size="icon" className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary">
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Sonata AI & Gamificação</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          
          {/* Left Column: Gamification Stats */}
          <div className="space-y-6">
            <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" /> Seu Progresso
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-6 mt-2">
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 border-4 border-primary text-primary font-display text-3xl font-bold shadow-[0_0_15px_rgba(var(--primary),0.3)]">
                    {level}
                  </div>
                  <div className="mt-2 font-semibold uppercase tracking-widest text-xs text-muted-foreground">Nível Musical</div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-muted-foreground">XP Total</span>
                    <span className="font-bold">{xp} / {(level) * 500}</span>
                  </div>
                  <Progress value={xpProgress} className="h-2" />
                  <p className="text-[10px] text-center text-muted-foreground">Faltam {500 - (xp % 500)} XP para o próximo nível</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Conquistas Recentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                    <Award className="w-8 h-8 text-amber-400" />
                    <div>
                      <div className="text-sm font-semibold">Primeiros Passos</div>
                      <div className="text-xs text-muted-foreground">Realizou sua primeira prática</div>
                    </div>
                  </div>
                  {level >= 2 && (
                    <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                      <Target className="w-8 h-8 text-blue-400" />
                      <div>
                        <div className="text-sm font-semibold">Consistente</div>
                        <div className="text-xs text-muted-foreground">Chegou ao Nível 2</div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: AI Practice */}
          <div className="md:col-span-2 space-y-6">
            <Card className="border-2 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
              <CardHeader>
                <CardTitle className="font-display text-2xl flex items-center gap-2">
                  <Mic className="w-6 h-6 text-primary" /> Estúdio de Prática Inteligente
                </CardTitle>
                <CardDescription>
                  Toque seu instrumento. A Sonata AI vai ouvir, analisar sua performance e conceder XP!
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-10">
                <div className={`text-6xl font-display font-bold tabular-nums mb-8 transition-colors ${isPracticing ? 'text-primary' : 'text-foreground'}`}>
                  {formatTime(practiceTime)}
                </div>
                
                {isPracticing ? (
                  <div className="flex flex-col items-center">
                    <div className="flex gap-1 mb-8 h-12 items-center">
                      {[1,2,3,4,5,6,7].map(i => (
                        <div key={i} className="w-2 bg-primary rounded-full animate-pulse" style={{ height: `${Math.random() * 100}%`, animationDelay: `${i * 0.1}s` }} />
                      ))}
                    </div>
                    <Button size="lg" variant="destructive" onClick={handleStopPractice} className="rounded-full h-14 px-8 text-lg font-bold shadow-lg shadow-destructive/20 animate-in fade-in zoom-in">
                      <Square className="w-5 h-5 mr-2 fill-current" /> Finalizar e Analisar
                    </Button>
                  </div>
                ) : (
                  <Button size="lg" onClick={() => setIsPracticing(true)} className="rounded-full h-14 px-8 text-lg font-bold shadow-lg shadow-primary/20">
                    <Play className="w-5 h-5 mr-2 fill-current" /> Iniciar Prática Guiada
                  </Button>
                )}
              </CardContent>
            </Card>

            <div>
              <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                <History className="w-5 h-5" /> Histórico de Feedbacks da IA
              </h3>
              <div className="space-y-4">
                {sessions.length === 0 ? (
                  <div className="text-center p-8 border border-dashed rounded-xl text-muted-foreground">
                    Você ainda não tem sessões analisadas.
                  </div>
                ) : (
                  sessions.map(session => (
                    <Card key={session.id} className="bg-background">
                      <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4">
                        <div className="flex-shrink-0 text-center sm:text-left">
                          <div className="text-3xl font-display font-bold text-primary">{session.score}</div>
                          <div className="text-[10px] uppercase font-bold text-muted-foreground">Score</div>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-foreground/90 italic">"{session.ai_feedback}"</p>
                          <div className="mt-2 text-xs text-muted-foreground flex gap-3">
                            <span>⏱ {session.duration_minutes} min</span>
                            <span>📅 {new Date(session.created_at).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
