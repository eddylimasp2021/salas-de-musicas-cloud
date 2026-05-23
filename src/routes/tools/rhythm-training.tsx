import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  Music,
  Waves,
  Footprints,
  Trophy,
  Play,
  Mic,
  AudioLines,
  Flame,
  CheckCircle2,
  ArrowLeft,
  X,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  HelpCircle,
} from "lucide-react";

export const Route = createFileRoute("/tools/rhythm-training")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "Treino de Ritmo · Sonata" }] }),
  component: RhythmTrainingPage,
});

const exercises = [
  {
    id: "palmas",
    title: "Bata Palmas",
    description: "Acompanhe o ritmo básico de 4/4 batendo palmas",
    difficulty: "Fácil",
    icon: "👏",
    bpm: 100,
    pattern: [1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    id: "metronomo",
    title: "Siga o Metrônomo",
    description: "Mantenha o tempo sincronizado perfeitamente com os cliques",
    difficulty: "Fácil",
    icon: "🎵",
    bpm: 120,
    pattern: [1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    id: "repita",
    title: "Repita o Ritmo",
    description: "Ouça o padrão sincopado e repita logo em seguida",
    difficulty: "Médio",
    icon: "🎧",
    bpm: 90,
    pattern: [1, 0, 1, 1, 0, 1, 1, 0],
  },
  {
    id: "complete",
    title: "Complete o Ritmo",
    description: "Identifique e preencha a batida que falta",
    difficulty: "Médio",
    icon: "🥁",
    bpm: 110,
    pattern: [1, 1, 0, 1, 1, 0, 1, 1],
  },
  {
    id: "pes",
    title: "Ritmo com os Pés",
    description: "Marque as cabeças de tempo usando os pés",
    difficulty: "Difícil",
    icon: "👣",
    bpm: 80,
    pattern: [1, 0, 0, 1, 1, 0, 0, 1],
  },
];

function RhythmTrainingPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  // Navigation context
  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"exercises" | "progress" | "stats">("exercises");

  // User Stats (State initialized with some fun starter values)
  const [accuracy, setAccuracy] = useState(78);
  const [streak, setStreak] = useState(5);
  const [completedCount, setCompletedCount] = useState(24);
  const [score, setScore] = useState(1250);

  // Active game modal state
  const [activeExercise, setActiveExercise] = useState<typeof exercises[0] | null>(null);
  const [gameState, setGameState] = useState<"idle" | "listening" | "playing" | "finished">("idle");
  const [gameScore, setGameScore] = useState(0);
  const [gameAccuracy, setGameAccuracy] = useState(0);
  const [taps, setTaps] = useState<{ beat: number; status: "perfect" | "good" | "miss" | "early" | "late"; diff: number }[]>([]);
  const [currentBeatIndex, setCurrentBeatIndex] = useState(-1);
  const [isMuted, setIsMuted] = useState(false);

  // Audio Context Ref
  const audioContextRef = useRef<AudioContext | null>(null);
  const gameTimerRef = useRef<any>(null);
  const lastBeatTimeRef = useRef<number>(0);
  const expectedBeatTimesRef = useRef<number[]>([]);

  useEffect(() => {
    fetchTenant();
  }, [search.school]);

  const fetchTenant = async () => {
    setLoading(true);
    if (search.school) {
      const { data: t } = await supabase.from("tenants").select("*").eq("slug", search.school).maybeSingle();
      if (t) setTenant(t);
    }
    setLoading(false);
  };

  // Play audio sound helper
  const playSound = (freq: number, type: "sine" | "triangle" | "square" = "sine", duration = 0.1) => {
    if (isMuted) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.error("Audio error", e);
    }
  };

  // Start the interactive training game
  const startTraining = (exercise: typeof exercises[0]) => {
    // Initialize Web Audio API on click to comply with browser policy
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    setActiveExercise(exercise);
    setGameState("listening");
    setTaps([]);
    setGameScore(0);
    setGameAccuracy(0);
    setCurrentBeatIndex(-1);

    // Sequence timing
    const intervalMs = (60 / exercise.bpm) * 1000;
    expectedBeatTimesRef.current = [];

    // Phase 1: Demonstration (Listen to the rhythm)
    let beatCount = 0;
    playSound(600, "triangle", 0.15); // Start sound

    gameTimerRef.current = setInterval(() => {
      if (beatCount < 8) {
        // Play metronome clicks and demonstrate rhythm
        const isNote = exercise.pattern[beatCount] === 1;
        setCurrentBeatIndex(beatCount);

        if (isNote) {
          playSound(880, "sine", 0.08); // High note for rhythm beats
        } else {
          playSound(440, "sine", 0.04); // Low note for silent beats
        }
        beatCount++;
      } else if (beatCount === 8) {
        // Switch to "playing" mode (User's turn)
        setGameState("playing");
        setCurrentBeatIndex(-1);
        playSound(1000, "square", 0.2); // Start signal for player
        lastBeatTimeRef.current = Date.now();
        
        // Save the timestamps of expected beats
        const now = Date.now();
        expectedBeatTimesRef.current = Array.from({ length: 8 }).map((_, idx) => {
          return now + idx * intervalMs;
        });

        // Start user interval
        let userBeat = 0;
        clearInterval(gameTimerRef.current);

        gameTimerRef.current = setInterval(() => {
          if (userBeat < 8) {
            setCurrentBeatIndex(userBeat);
            // metronome click background helper
            playSound(440, "sine", 0.02);
            userBeat++;
          } else {
            // End of exercise
            clearInterval(gameTimerRef.current);
            calculateResults();
          }
        }, intervalMs);
      }
    }, intervalMs);
  };

  // Handle user tap/click/space keypress
  const handleUserTap = useCallback(() => {
    if (gameState !== "playing" || currentBeatIndex < 0 || currentBeatIndex >= 8) return;

    // Check if user already tapped for this beat index to prevent double taps
    if (taps.some((t) => t.beat === currentBeatIndex)) return;

    const now = Date.now();
    const targetTime = expectedBeatTimesRef.current[currentBeatIndex];
    const diff = now - targetTime; // Positive: late, Negative: early
    const absDiff = Math.abs(diff);

    // Play user tap feedback sound
    playSound(523.25, "triangle", 0.06); // C5 note

    let status: "perfect" | "good" | "miss" | "early" | "late" = "miss";
    let points = 0;

    // If beat pattern has a note at this index:
    const isRhythmBeat = activeExercise?.pattern[currentBeatIndex] === 1;

    if (isRhythmBeat) {
      if (absDiff <= 55) {
        status = "perfect";
        points = 150;
      } else if (absDiff <= 130) {
        status = "good";
        points = 80;
      } else if (absDiff <= 250) {
        status = diff < 0 ? "early" : "late";
        points = 40;
      } else {
        status = "miss";
        points = 0;
      }
    } else {
      // User tapped on a silent beat
      status = "miss";
      points = 0;
    }

    setTaps((prev) => [...prev, { beat: currentBeatIndex, status, diff }]);
    setGameScore((prev) => prev + points);
  }, [gameState, currentBeatIndex, taps, activeExercise]);

  // Listener for keyboard spacebar tap
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleUserTap();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUserTap]);

  // Stop/Close game
  const closeTraining = () => {
    if (gameTimerRef.current) {
      clearInterval(gameTimerRef.current);
    }
    setGameState("idle");
    setActiveExercise(null);
    setCurrentBeatIndex(-1);
  };

  // Calculate results at the end of the round
  const calculateResults = () => {
    if (!activeExercise) return;
    setGameState("finished");

    // Total rhythm beats that should have been hit
    const targetBeatsCount = activeExercise.pattern.filter((b) => b === 1).length;
    
    // User hits
    const hitTaps = taps.filter((t) => t.status !== "miss");
    const perfectCount = taps.filter((t) => t.status === "perfect").length;
    const goodCount = taps.filter((t) => t.status === "good").length;
    const offsetCount = taps.filter((t) => t.status === "early" || t.status === "late").length;

    // Accuracy formula: (Perfect*1 + Good*0.7 + Offset*0.4) / Target
    let hitScoreSum = perfectCount * 1.0 + goodCount * 0.7 + offsetCount * 0.4;
    
    // Penalize incorrect taps on silent beats
    const incorrectTapsCount = taps.length - hitTaps.length;
    hitScoreSum = Math.max(0, hitScoreSum - incorrectTapsCount * 0.3);

    const finalAccuracy = Math.min(100, Math.round((hitScoreSum / targetBeatsCount) * 100));
    setGameAccuracy(finalAccuracy);

    // Sound finale
    if (finalAccuracy >= 80) {
      playSound(523.25, "sine", 0.15); // C5
      setTimeout(() => playSound(659.25, "sine", 0.15), 100); // E5
      setTimeout(() => playSound(783.99, "sine", 0.3), 200); // G5
    } else {
      playSound(300, "triangle", 0.3); // Low buzzer
    }
  };

  // Save session & update general stats
  const saveResults = () => {
    if (!activeExercise) return;
    
    // Update stats
    setScore((s) => s + gameScore);
    setCompletedCount((c) => c + 1);
    setAccuracy((a) => Math.round((a * completedCount + gameAccuracy) / (completedCount + 1)));
    
    toast.success(`Pontos salvos! +${gameScore} Pontos adicinados ao seu nível.`, {
      icon: "🎉",
    });
    
    closeTraining();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050816]">
        <div className="text-zinc-400">Iniciando Treino de Ritmo...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* HEADER */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" search={{ school: tenant?.slug }}>
              <Button variant="ghost" size="icon" className="rounded-full hover:bg-white/10 text-white">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
                <Music className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
                  Treino de Ritmo
                </h1>
                <p className="text-xs text-zinc-400">
                  Desenvolva seu senso rítmico com exercícios progressivos e interativos
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
            <Button variant="outline" className="border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl gap-2">
              <HelpCircle className="h-4 w-4" /> Ajuda
            </Button>
          </div>
        </div>
      </header>

      {/* DASHBOARD */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* TABS */}
        <div className="flex border-b border-white/5 mb-8">
          {[
            { id: "exercises", label: "Exercícios" },
            { id: "progress", label: "Meu Progresso" },
            { id: "stats", label: "Estatísticas & Conquistas" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-3 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? "border-violet-500 text-white font-bold"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "exercises" && (
          <div className="animate-slide-up">
            {/* STATS OVERVIEW CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { title: "Nível Atual", value: "Iniciante 1", icon: AudioLines, color: "from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-400", sub: "Ritmo Básico" },
                { title: "Precisão Média", value: `${accuracy}%`, icon: Music, color: "from-green-500/20 to-emerald-500/10 border-green-500/30 text-green-400", sub: "+12% esta semana" },
                { title: "Sequência", value: `${streak} dias`, icon: Flame, color: "from-orange-500/20 to-red-500/10 border-orange-500/30 text-orange-400", sub: "Melhor: 12 dias" },
                { title: "Exercícios", value: `${completedCount}`, icon: CheckCircle2, color: "from-purple-500/20 to-indigo-500/10 border-purple-500/30 text-purple-400", sub: "Total de 120" },
                { title: "Pontos Totais", value: `${score.toLocaleString()}`, icon: Trophy, color: "from-yellow-500/20 to-amber-500/10 border-yellow-500/30 text-yellow-400", sub: "Patente Bronze" },
              ].map((s, idx) => {
                const Icon = s.icon;
                return (
                  <div key={idx} className={`bg-gradient-to-b ${s.color} border rounded-3xl p-5 flex flex-col justify-between`}>
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-medium text-zinc-300">{s.title}</span>
                      <Icon className="w-5 h-5 opacity-70" />
                    </div>
                    <div className="mt-4">
                      <div className="text-2xl font-bold tracking-tight">{s.value}</div>
                      <span className="text-[10px] text-zinc-400 block mt-1">{s.sub}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* EXERCISES SECTION */}
            <div className="mt-10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-400" /> Exercícios Recomendados
                </h2>
                <span className="text-zinc-400 text-xs">Exibindo {exercises.length} módulos</span>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">
                {exercises.map((exercise, index) => (
                  <div
                    key={index}
                    className="bg-[#0b0f26] border border-white/5 rounded-3xl p-5 hover:border-violet-500/50 hover:bg-[#0f1433] transition-all duration-300 flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-4xl bg-white/5 w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          {exercise.icon}
                        </div>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${
                            exercise.difficulty === "Fácil"
                              ? "bg-green-500/10 text-green-400 border border-green-500/20"
                              : exercise.difficulty === "Médio"
                              ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                              : "bg-red-500/10 text-red-400 border border-red-500/20"
                          }`}
                        >
                          {exercise.difficulty}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold">{exercise.title}</h3>
                      <p className="text-zinc-400 mt-2 text-xs leading-relaxed min-h-[36px]">
                        {exercise.description}
                      </p>

                      {/* Rhythm Pattern Preview */}
                      <div className="mt-4 flex gap-1 items-end h-8 bg-black/40 rounded-lg p-2 justify-center">
                        {exercise.pattern.map((beat, bIdx) => (
                          <div
                            key={bIdx}
                            className={`w-1.5 rounded-full transition-all ${
                              beat === 1 ? "bg-violet-500 h-full w-2" : "bg-zinc-700 h-1/3"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-6">
                      <Button
                        onClick={() => startTraining(exercise)}
                        className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-2xl py-2.5 text-xs font-semibold gap-2 transition-all"
                      >
                        <Play size={12} className="fill-current" />
                        Começar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* HOW IT WORKS & TIPS */}
            <div className="mt-12 grid lg:grid-cols-2 gap-6">
              
              {/* How it works */}
              <div className="bg-[#0b0f26] rounded-3xl border border-white/5 p-8">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <AudioLines className="w-5 h-5 text-violet-400" /> Como funciona o Treinamento
                </h3>
                
                <div className="space-y-6">
                  {[
                    { step: "1", title: "Ouça a Demonstração", desc: "A IA executa o padrão de ritmo primeiro. Preste atenção no compasso.", icon: Mic },
                    { step: "2", title: "Repita o Padrão", desc: "Quando o sinal acender, toque exatamente em cima das batidas usando a barra de espaço ou clicando.", icon: Waves },
                    { step: "3", title: "Feedback em Tempo Real", desc: "Nosso sistema calcula a diferença de milissegundos e mostra se você acertou no tempo.", icon: AudioLines },
                    { step: "4", title: "Ganhe XP e Suba", desc: "Sua precisão se converte em pontuação e ajuda você a subir seu nível musical no Sonata.", icon: Trophy },
                  ].map((s, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center font-bold text-xs shrink-0 mt-1">
                        {s.step}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm text-white">{s.title}</h4>
                        <p className="text-zinc-400 text-xs mt-1 leading-relaxed">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tips */}
              <div className="bg-[#0b0f26] rounded-3xl border border-white/5 p-8 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <Footprints className="w-5 h-5 text-violet-400" /> Dicas para Melhorar o Ritmo
                  </h3>
                  
                  <div className="space-y-3">
                    {[
                      "Pratique pelo menos 10 minutos todos os dias para consolidar a memória muscular.",
                      "Use fones de ouvido para discernir melhor as subdivisões mais rápidas.",
                      "Domine os exercícios lentos antes de aumentar o BPM.",
                      "Sinta o tempo no seu corpo (balance a cabeça ou marque com os pés).",
                      "Treine com o metrônomo tradicional na aba de Ferramentas.",
                    ].map((tip, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-black/30 border border-white/5 rounded-2xl px-4 py-3 text-xs text-zinc-300">
                        <Footprints className="text-violet-400 w-4 h-4 shrink-0" />
                        <p>{tip}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-white/5 flex items-center gap-3 bg-violet-500/5 p-4 rounded-2xl border border-violet-500/10">
                  <Sparkles className="w-5 h-5 text-violet-400 shrink-0" />
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Sua precisão atual de <strong>{accuracy}%</strong> coloca você no top 30% da escola Sonata. Continue praticando para desbloquear a patente Bronze Superior!
                  </p>
                </div>
              </div>

            </div>

            {/* DIFFICULTY METER */}
            <div className="mt-10 bg-gradient-to-r from-violet-900/10 via-blue-900/10 to-transparent border border-white/5 rounded-2xl p-6">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-4">Grade Curricular de Dificuldade</h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
                {[
                  { name: "Iniciante", desc: "Básico de ritmo" },
                  { name: "Básico", desc: "Ritmos simples" },
                  { name: "Intermediário", desc: "Ritmos compostos" },
                  { name: "Avançado", desc: "Padrões complexos" },
                  { name: "Expert", desc: "Síncopas profissionais" },
                ].map((d, i) => (
                  <div key={i} className="bg-black/20 rounded-xl p-3 border border-white/5">
                    <span className="text-xs font-bold text-white block">{d.name}</span>
                    <span className="text-[10px] text-zinc-400 block mt-1">{d.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "progress" && (
          <div className="space-y-6 animate-slide-up">
            <Card className="bg-[#0b0f26] border-white/5 text-white">
              <CardHeader>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-violet-400">
                  <AudioLines className="w-5 h-5" /> Curva de Aprendizado Rítmico
                </CardTitle>
                <CardDescription className="text-zinc-400 text-xs">Acompanhamento de consistência nas últimas 4 semanas.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-end gap-3 px-4 pb-4 border-b border-white/10 bg-black/20 rounded-xl justify-between pt-8">
                  {[45, 60, 55, 70, 68, 75, 78].map((val, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                      <div className="text-xs font-semibold text-violet-400">{val}%</div>
                      <div className="w-full bg-gradient-to-t from-violet-600 to-blue-500 rounded-t-md opacity-80" style={{ height: `${val * 1.5}px` }} />
                      <div className="text-[10px] text-zinc-500">Dia {idx + 15}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-[#0b0f26] border-white/5 text-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Distribuição de Batidas</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {[
                    { label: "Perfeito (Perfect)", pct: 42, color: "bg-green-500" },
                    { label: "Excelente (Good)", pct: 36, color: "bg-blue-500" },
                    { label: "Atrasado/Adiantado", pct: 15, color: "bg-yellow-500" },
                    { label: "Não Acertou (Miss)", pct: 7, color: "bg-red-500" },
                  ].map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-400">{item.label}</span>
                        <span className="font-semibold">{item.pct}%</span>
                      </div>
                      <Progress value={item.pct} className="h-1.5 bg-black/40" indicatorClassName={item.color} />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="bg-[#0b0f26] border-white/5 text-white flex flex-col justify-between">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Feedback da Inteligência Artificial</CardTitle>
                </CardHeader>
                <CardContent className="text-zinc-300 text-xs leading-relaxed space-y-4">
                  <p className="italic bg-black/30 border border-white/5 p-4 rounded-xl">
                    "Você demonstra uma consistência impressionante em andamentos lentos (80-100 BPM). No entanto, em exercícios mais rápidos como 'Siga o Metrônomo' a 120 BPM, nota-se uma tendência de adiantar as notas de cabeça de tempo. Recomendamos focar na escuta prévia de 2 compassos."
                  </p>
                  <div className="flex gap-2">
                    <span className="text-[10px] bg-violet-500/20 text-violet-400 border border-violet-500/30 px-2 py-0.5 rounded">Foco: 120 BPM</span>
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded">Recomendação: Sincronia</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === "stats" && (
          <div className="space-y-6 animate-slide-up">
            <Card className="bg-[#0b0f26] border-white/5 text-white">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-violet-400 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" /> Medalhas & Conquistas Desbloqueadas
                </CardTitle>
                <CardDescription className="text-zinc-400 text-xs">Desafios extras para incentivar sua prática diária.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  {[
                    { title: "Metrônomo de Aço", desc: "Atingiu 95% de precisão no modo rápido", unlocked: true, date: "22/05/2026", xp: "+500 XP" },
                    { title: "Sempre no Tempo", desc: "Manteve o ritmo por 16 compassos seguidos", unlocked: true, date: "18/05/2026", xp: "+300 XP" },
                    { title: "Consistência Absoluta", desc: "Completou 7 dias seguidos de treino", unlocked: false, xp: "+1.000 XP" },
                  ].map((item, idx) => (
                    <div key={idx} className={`p-5 rounded-2xl border flex flex-col justify-between ${
                      item.unlocked ? "bg-white/5 border-violet-500/20" : "bg-black/20 border-white/5 opacity-50"
                    }`}>
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-sm font-bold text-white">{item.title}</span>
                          <Trophy className={`w-5 h-5 ${item.unlocked ? "text-yellow-400" : "text-zinc-500"}`} />
                        </div>
                        <p className="text-zinc-400 text-xs">{item.desc}</p>
                      </div>
                      <div className="mt-5 flex justify-between items-center text-[10px] text-zinc-500 font-mono">
                        <span>{item.xp}</span>
                        <span>{item.unlocked ? `Desbloqueado: ${item.date}` : "Bloqueado"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      </main>

      {/* RHYTHM PRACTICE MODAL GAME OVERLAY */}
      {activeExercise && gameState !== "idle" && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0b0f26] border border-white/10 w-full max-w-xl rounded-3xl p-6 relative overflow-hidden shadow-2xl">
            
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{activeExercise.icon}</span>
                <div>
                  <h3 className="font-bold text-base">{activeExercise.title}</h3>
                  <span className="text-xs text-zinc-400">{activeExercise.bpm} BPM · Compassos 4/4</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={closeTraining} className="text-zinc-400 hover:text-white rounded-full hover:bg-white/5">
                <X className="w-5 h-5" />
              </Button>
            </div>

            {gameState === "listening" && (
              <div className="py-8 text-center space-y-6">
                <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto text-amber-500 border border-amber-500/20 animate-pulse">
                  <Volume2 className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-amber-400">FASE 1: OUÇA O RITMO</h4>
                  <p className="text-zinc-400 text-xs mt-2 max-w-sm mx-auto leading-relaxed">
                    Preste atenção no metrônomo e no padrão luminoso abaixo antes de sua vez de tocar!
                  </p>
                </div>

                {/* Light beat track */}
                <div className="flex justify-center gap-2 mt-4 max-w-xs mx-auto">
                  {activeExercise.pattern.map((beat, bIdx) => (
                    <div
                      key={bIdx}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                        bIdx === currentBeatIndex
                          ? beat === 1
                            ? "bg-violet-500 scale-110 shadow-glow"
                            : "bg-zinc-600 scale-105"
                          : "bg-zinc-800 text-zinc-500"
                      }`}
                    >
                      <span className="text-xs font-bold">{bIdx + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {gameState === "playing" && (
              <div className="py-6 text-center space-y-6">
                <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto text-green-400 border border-green-500/20 animate-bounce">
                  <Play className="w-10 h-10 fill-current" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-green-400">FASE 2: SUA VEZ!</h4>
                  <p className="text-zinc-300 text-xs mt-2">
                    Aperte a <kbd className="bg-white/10 px-1.5 py-0.5 rounded font-mono text-[10px]">BARRA DE ESPAÇO</kbd> ou clique no botão abaixo sincronizado com as batidas!
                  </p>
                </div>

                {/* Tap track container */}
                <div className="flex justify-center gap-2 max-w-xs mx-auto">
                  {activeExercise.pattern.map((beat, bIdx) => {
                    // Check if user has hit/missed this beat
                    const tapResult = taps.find((t) => t.beat === bIdx);
                    
                    return (
                      <div
                        key={bIdx}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                          tapResult
                            ? tapResult.status === "perfect"
                              ? "bg-green-500 border border-green-400 shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                              : tapResult.status === "good"
                              ? "bg-blue-500 border border-blue-400"
                              : "bg-red-500 border border-red-400"
                            : bIdx === currentBeatIndex
                            ? "bg-zinc-300 scale-110 text-black font-bold"
                            : "bg-zinc-800 text-zinc-500"
                        }`}
                      >
                        <span className="text-xs font-bold">
                          {tapResult
                            ? tapResult.status === "perfect"
                              ? "✓"
                              : tapResult.status === "good"
                              ? "ok"
                              : "x"
                            : bIdx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleUserTap}
                    className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-90 active:scale-95 transition-all text-white font-bold py-6 px-4 rounded-2xl shadow-lg flex flex-col items-center justify-center gap-1"
                  >
                    <span className="text-lg uppercase tracking-wider">TAP!</span>
                    <span className="text-[10px] opacity-75 font-normal">Pressione para marcar o tempo</span>
                  </button>
                </div>
              </div>
            )}

            {gameState === "finished" && (
              <div className="py-6 text-center space-y-6">
                <div className="w-20 h-20 bg-violet-500/10 rounded-full flex items-center justify-center mx-auto text-violet-400 border border-violet-500/20">
                  <Trophy className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="font-bold text-xl text-white">TREINO CONCLUÍDO!</h4>
                  <p className="text-zinc-400 text-xs mt-1">Veja seus resultados e salve seu progresso.</p>
                </div>

                {/* Score panel */}
                <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-black/40 border border-white/5 p-5 rounded-2xl">
                  <div>
                    <span className="text-[10px] text-zinc-500 block uppercase font-bold">Precisão</span>
                    <span className="text-2xl font-bold text-violet-400">{gameAccuracy}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block uppercase font-bold">Pontos Obtidos</span>
                    <span className="text-2xl font-bold text-green-400">+{gameScore} XP</span>
                  </div>
                </div>

                {/* Detailed taps breakdown */}
                <div className="max-w-sm mx-auto text-left space-y-2">
                  <span className="text-xs text-zinc-400 font-semibold block">Análise das batidas:</span>
                  <div className="flex gap-1.5 flex-wrap">
                    {taps.map((t, idx) => (
                      <span
                        key={idx}
                        className={`text-[9px] px-2 py-0.5 rounded font-medium ${
                          t.status === "perfect"
                            ? "bg-green-500/10 text-green-400 border border-green-500/20"
                            : t.status === "good"
                            ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                            : "bg-red-500/10 text-red-400 border border-red-500/20"
                        }`}
                      >
                        Batida {t.beat + 1}: {t.status.toUpperCase()} ({t.diff > 0 ? `+${t.diff}` : t.diff}ms)
                      </span>
                    ))}
                    {taps.length === 0 && (
                      <span className="text-xs text-zinc-500 italic">Nenhum toque registrado.</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => startTraining(activeExercise)}
                    variant="outline"
                    className="flex-1 border-white/10 text-white hover:bg-white/5 rounded-xl gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Repetir
                  </Button>
                  <Button
                    onClick={saveResults}
                    className="flex-1 bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-2 shadow-lg shadow-violet-900/20 font-bold"
                  >
                    Salvar e Sair
                  </Button>
                </div>
              </div>
            )}

            {/* Bottom mini-hint */}
            <div className="text-center text-[10px] text-zinc-500 border-t border-white/5 pt-4 mt-4">
              Dica: A precisão perfeita exige toque com menos de 55ms de desvio.
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
