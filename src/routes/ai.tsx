import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Sparkles,
  ArrowLeft,
  Clock,
  PlayCircle,
  Target,
  Activity,
  Music,
  Dumbbell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { RequireAuth } from "@/components/RequireAuth";

export const Route = createFileRoute("/ai")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "AI Practice Coach · Sonata" }] }),
  component: () => (
    <RequireAuth roles={["student","teacher","admin"]}>
      <AIPracticeCoachPage />
    </RequireAuth>
  ),
});

type FocusArea = "misto" | "ritmo" | "repertorio" | "tecnica";

type RoutineItem = {
  id: string;
  title: string;
  duration: number; // in minutes
  type: "warmup" | "rhythm" | "repertoire" | "technique";
  icon: any;
  color: string;
  path: string;
};

function AIPracticeCoachPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [timeAvailable, setTimeAvailable] = useState<number>(30);
  const [focus, setFocus] = useState<FocusArea>("misto");
  const [isGenerating, setIsGenerating] = useState(false);
  const [routine, setRoutine] = useState<RoutineItem[] | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setRoutine(null);
    toast.loading("IA analisando seu perfil e montando o treino perfeito...", { id: "ai-gen" });

    // Simulate AI generation delay
    await new Promise((r) => setTimeout(r, 2000));

    // Basic logic to split time
    const items: RoutineItem[] = [];

    // Always 5 mins warmup
    const warmupTime = 5;
    const remainingTime = timeAvailable - warmupTime;

    items.push({
      id: "1",
      title: "Afinação e Aquecimento Articular",
      duration: warmupTime,
      type: "warmup",
      icon: Activity,
      color: "bg-teal-500",
      path: "/tools/tuner",
    });

    if (focus === "misto") {
      const rhythmTime = Math.floor(remainingTime * 0.4);
      const repTime = remainingTime - rhythmTime;
      items.push({
        id: "2",
        title: "Percepção Rítmica (Lição Pendente)",
        duration: rhythmTime,
        type: "rhythm",
        icon: Target,
        color: "bg-violet-500",
        path: "/tools/rhythm-training",
      });
      items.push({
        id: "3",
        title: "Revisão de Repertório (Smart Player)",
        duration: repTime,
        type: "repertoire",
        icon: Music,
        color: "bg-amber-500",
        path: "/tools/smart-player",
      });
    } else if (focus === "ritmo") {
      items.push({
        id: "2",
        title: "Treino Extensivo de Ritmo e Precisão",
        duration: remainingTime,
        type: "rhythm",
        icon: Target,
        color: "bg-violet-500",
        path: "/tools/rhythm-training",
      });
    } else if (focus === "repertorio") {
      items.push({
        id: "2",
        title: "Leitura à Primeira Vista e Repertório",
        duration: remainingTime,
        type: "repertoire",
        icon: Music,
        color: "bg-amber-500",
        path: "/tools/smart-player",
      });
    } else if (focus === "tecnica") {
      const techTime = Math.floor(remainingTime * 0.7);
      const repTime = remainingTime - techTime;
      items.push({
        id: "2",
        title: "Exercícios de Velocidade com Metrônomo",
        duration: techTime,
        type: "technique",
        icon: Dumbbell,
        color: "bg-indigo-500",
        path: "/tools/metronome",
      });
      if (repTime > 0) {
        items.push({
          id: "3",
          title: "Aplicação Prática no Repertório",
          duration: repTime,
          type: "repertoire",
          icon: Music,
          color: "bg-amber-500",
          path: "/tools/smart-player",
        });
      }
    }

    setRoutine(items);
    setIsGenerating(false);
    toast.success("Rotina Gerada com Sucesso!", { id: "ai-gen" });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate({ to: "/dashboard", search: { school: search.school } })}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-lg font-bold">AI Practice Coach</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="grid md:grid-cols-2 gap-10 items-start">
          {/* Left Column: Form */}
          <div className="space-y-8 animate-slide-up">
            <div>
              <h1 className="text-4xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400 mb-4">
                O que vamos treinar hoje?
              </h1>
              <p className="text-zinc-400 text-lg">
                Diga quanto tempo você tem e eu monto a rotina perfeita cruzando as ferramentas da
                plataforma.
              </p>
            </div>

            <Card className="bg-[#0b0f26] border-white/5 shadow-2xl">
              <CardContent className="p-8 space-y-8">
                {/* Tempo */}
                <div className="space-y-4">
                  <label className="text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Tempo Disponível
                  </label>
                  <div className="grid grid-cols-4 gap-3">
                    {[15, 30, 45, 60].map((t) => (
                      <button
                        key={t}
                        onClick={() => setTimeAvailable(t)}
                        className={cn(
                          "py-3 rounded-xl font-bold transition-all border",
                          timeAvailable === t
                            ? "bg-purple-600 border-purple-500 text-white shadow-[0_0_15px_rgba(147,51,234,0.4)]"
                            : "bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10 hover:text-white",
                        )}
                      >
                        {t}m
                      </button>
                    ))}
                  </div>
                </div>

                {/* Foco */}
                <div className="space-y-4">
                  <label className="text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                    <Target className="w-4 h-4" /> Foco Principal
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: "misto", label: "Misto / Equilibrado" },
                      { id: "ritmo", label: "Percepção Rítmica" },
                      { id: "repertorio", label: "Repertório (Músicas)" },
                      { id: "tecnica", label: "Técnica / Velocidade" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setFocus(f.id as FocusArea)}
                        className={cn(
                          "py-4 px-4 rounded-xl font-bold transition-all border text-left flex items-center justify-between",
                          focus === f.id
                            ? "bg-indigo-600 border-indigo-500 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]"
                            : "bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10 hover:text-white",
                        )}
                      >
                        {f.label}
                        {focus === f.id && (
                          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full h-14 text-lg font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 transition-opacity rounded-xl"
                >
                  {isGenerating ? "Criando Rotina Inteligente..." : "Gerar Treino Mágico"}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Routine Timeline */}
          <div className="relative">
            {!routine && !isGenerating && (
              <div className="h-full min-h-[400px] border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center text-center p-8 text-zinc-500">
                <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                <p>
                  Configure seu treino ao lado e<br />
                  veja a mágica acontecer aqui.
                </p>
              </div>
            )}

            {isGenerating && (
              <div className="h-full min-h-[400px] border border-white/5 bg-[#0b0f26] rounded-3xl flex flex-col items-center justify-center p-8">
                <div className="w-16 h-16 relative mb-6">
                  <div className="absolute inset-0 rounded-full border-t-2 border-purple-500 animate-spin" />
                  <div className="absolute inset-2 rounded-full border-r-2 border-indigo-500 animate-spin animation-delay-150" />
                  <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-purple-400 animate-pulse" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Analisando seu perfil...</h3>
                <p className="text-zinc-500 text-sm text-center">
                  Buscando aulas pendentes e pontos fracos no seu histórico.
                </p>
              </div>
            )}

            {routine && !isGenerating && (
              <div className="animate-slide-up bg-[#0b0f26] border border-white/5 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

                <h3 className="text-2xl font-display font-bold text-white mb-8 flex items-center gap-3">
                  Sua Playlist de Hoje{" "}
                  <span className="bg-white/10 text-xs px-3 py-1 rounded-full text-zinc-300 font-sans tracking-widest uppercase">
                    {timeAvailable} min
                  </span>
                </h3>

                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-[1.4rem] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/10 before:to-transparent">
                  {routine.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
                      >
                        {/* Timeline Marker */}
                        <div
                          className={cn(
                            "flex items-center justify-center w-10 h-10 rounded-full border-4 border-[#0b0f26] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10",
                            item.color,
                          )}
                        >
                          <Icon className="w-4 h-4 text-white" />
                        </div>

                        {/* Content Card */}
                        <div className="w-[calc(100%-3rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <span
                              className={cn(
                                "text-xs font-bold px-2 py-0.5 rounded-md text-white uppercase tracking-wider",
                                item.color,
                              )}
                            >
                              {item.duration} min
                            </span>
                          </div>
                          <h4 className="font-bold text-base text-zinc-200 mb-4">{item.title}</h4>

                          <Button
                            onClick={() =>
                              navigate({ to: item.path, search: { school: search.school } })
                            }
                            className="w-full bg-white/10 hover:bg-white/20 text-white gap-2 h-10 rounded-xl"
                          >
                            <PlayCircle className="w-4 h-4" /> Iniciar Etapa
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
