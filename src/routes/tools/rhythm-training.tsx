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
  Calendar,
  Zap,
  Star,
  Clock,
  Target,
  TrendingUp,
  Award,
  Gamepad2,
  Ear,
  Music2,
} from "lucide-react";

import { GeniusMode } from "@/components/tools/genius-mode";
import { PerceptionMode } from "@/components/tools/perception-mode";
import { VirtualInstruments } from "@/components/tools/virtual-instruments";

// ── Beginner Lessons ─────────────────────────────────────────────────────────
const BEGINNER_LESSONS = [
  {
    id: "feel",
    step: 1,
    emoji: "💓",
    title: "Sinta o Pulso",
    subtitle: "O ritmo começa no coração",
    bpm: 60,
    beats: 8,
    pattern: [1, 1, 1, 1, 1, 1, 1, 1],
    instruction:
      "Olhe a bolha pulsar. Não precisa fazer nada — apenas SINTA o tempo. Respire fundo.",
    taskLabel: "Agora bata junto com a bolha. Toque no tempo certo!",
    tip: "Imagine seu coração batendo. Cada batida é 1 tempo.",
    tolerance: 350,
  },
  {
    id: "steady",
    step: 2,
    emoji: "⏱️",
    title: "Mantenha o Tempo",
    subtitle: "Batidas iguais, sempre",
    bpm: 70,
    beats: 8,
    pattern: [1, 1, 1, 1, 1, 1, 1, 1],
    instruction: "Agora o desafio: manter 8 batidas IGUAIS sem apressar nem atrasar.",
    taskLabel: "Bata 8 vezes no tempo. A bolha mostra o ritmo!",
    tip: "Pense numa marcha militar: 1-2-3-4, 1-2-3-4. Sempre igual.",
    tolerance: 280,
  },
  {
    id: "half",
    step: 3,
    emoji: "✂️",
    title: "Divida o Tempo",
    subtitle: "Bata só nas partes fortes",
    bpm: 80,
    beats: 8,
    pattern: [1, 0, 1, 0, 1, 0, 1, 0],
    instruction: "O sistema toca 8 vezes. Você bate só nas 4 iluminadas! (1, 3, 5, 7)",
    taskLabel: "Bata apenas nas posições acesas (de 2 em 2)!",
    tip: "É como só bater no 1 e 3 de uma música. Ouça antes de tentar!",
    tolerance: 260,
  },
  {
    id: "rest",
    step: 4,
    emoji: "🤫",
    title: "Pausas e Silêncio",
    subtitle: "O que NÃO se toca também é ritmo",
    bpm: 75,
    beats: 8,
    pattern: [1, 0, 0, 1, 1, 0, 0, 1],
    instruction: "Agora há pausas! Bata nos pontos iluminados e AGUENTE nas partes escuras.",
    taskLabel: "Bata só onde brilha — segure nas pausas!",
    tip: "Silêncio é parte do ritmo. Contar mentalmente (1-2-3-4) ajuda muito!",
    tolerance: 240,
  },
  {
    id: "swing",
    step: 5,
    emoji: "🎸",
    title: "Variações Simples",
    subtitle: "Ritmos reais de música",
    bpm: 85,
    beats: 8,
    pattern: [1, 0, 1, 1, 0, 1, 0, 1],
    instruction: "Um padrão real de música! Ouça bem antes — é irregullar mas tem lógica.",
    taskLabel: "Repita o padrão: bata onde brilhasse!",
    tip: "Não tente memorizar os números — ouça o som e sinta o groove!",
    tolerance: 220,
  },
];

export const Route = createFileRoute("/tools/rhythm-training")({
  validateSearch: (search: Record<string, unknown>): { school?: string; data?: string } => {
    return { school: search.school as string | undefined, data: search.data as string | undefined };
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
  {
    id: "sincopa",
    title: "Síncopa Avançada",
    description: "Padrão sincopado complexo — tempo contra-tempo",
    difficulty: "Difícil",
    icon: "🔥",
    bpm: 95,
    pattern: [0, 1, 0, 1, 0, 0, 1, 0],
  },
  {
    id: "polirritmo",
    title: "Polirritmo",
    description: "Grupos de 3 dentro de uma grade de 8 — nível profissional",
    difficulty: "Expert",
    icon: "⚡",
    bpm: 75,
    pattern: [1, 0, 0, 1, 0, 0, 1, 0],
  },
];

// ── Pulse Visualizer Bar Component ──────────────────────────────────────────
function PulseBar({ active, beat }: { active: boolean; beat: number }) {
  return (
    <div
      className={`transition-all duration-75 rounded-full mx-px`}
      style={{
        width: 6,
        height: active ? `${48 + Math.sin(beat * 1.3) * 20}px` : "12px",
        background: active ? `hsl(${260 + beat * 8}, 85%, 65%)` : "rgba(255,255,255,0.08)",
        boxShadow: active ? `0 0 10px hsl(${260 + beat * 8}, 85%, 65%)` : "none",
      }}
    />
  );
}

// ── Musicca Lessons (Clone) ──────────────────────────────────────────────────
export const MUSICCA_LESSONS = [
  {
    id: "m1",
    step: 1,
    emoji: "1",
    title: "Introdução.",
    subtitle: "",
    bpm: 60,
    beats: 4,
    pattern: [1, 1, 1, 1], // Semínimas
    instruction: "Siga o pulso básico marcando as semínimas (1 tempo).",
    taskLabel: "Toque em todos os tempos.",
    tip: "Cada batida da bolha vale 1 tempo.",
    tolerance: 300,
  },
  {
    id: "m2",
    step: 2,
    emoji: "2",
    title: "Semibreves e mínimas.",
    subtitle: "",
    bpm: 60,
    beats: 8,
    pattern: [1, 0, 0, 0, 1, 0, 1, 0], // Semibreve (4), Mínima (2), Mínima (2)
    instruction: "Semibreves (4 tempos) e mínimas (2 tempos).",
    taskLabel: "Atenção: bata e segure o tempo na mente.",
    tip: "Não bata nos tempos vazios (0). Deixe o som soar.",
    tolerance: 300,
  },
  {
    id: "m3",
    step: 3,
    emoji: "3",
    title: "Mínimas e semínimas. Sem pausas.",
    subtitle: "",
    bpm: 60,
    beats: 8,
    pattern: [1, 0, 1, 1, 1, 0, 1, 1], // Mínima, Semínima, Semínima
    instruction: "Mistura de mínimas (2 tempos) e semínimas (1 tempo).",
    taskLabel: "Alterne entre notas longas e curtas.",
    tip: "Mantenha o pulso constante.",
    tolerance: 300,
  },
  {
    id: "m4",
    step: 4,
    emoji: "4",
    title: "Mínimas e semínimas.",
    subtitle: "",
    bpm: 60,
    beats: 8,
    pattern: [1, 0, 0, 1, 1, 0, 0, 1], // Mínima (2), Pausa (1), Semínima (1)
    instruction: "Inclui pausas. O silêncio também faz parte da música.",
    taskLabel: "Não bata durante o silêncio (pausas).",
    tip: "Respeite o vazio.",
    tolerance: 300,
  },
  {
    id: "m5",
    step: 5,
    emoji: "5",
    title: "Semibreves, mínimas, e semínimas.",
    subtitle: "",
    bpm: 60,
    beats: 16,
    pattern: [1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
    instruction: "O desafio final misturando todas as figuras rítmicas.",
    taskLabel: "Atenção máxima em todas as durações.",
    tip: "Cuidado com as transições.",
    tolerance: 300,
  },
];

// ── Default Exercise Presets ─────────────────────────────────────────────────────────
function DiffBadge({ diff }: { diff: string }) {
  const map: Record<string, string> = {
    Fácil: "bg-green-500/10 text-green-400 border-green-500/20",
    Médio: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    Difícil: "bg-red-500/10 text-red-400 border-red-500/20",
    Expert: "bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20",
  };
  return (
    <span
      className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${map[diff] ?? map["Fácil"]}`}
    >
      {diff}
    </span>
  );
}

// ── Countdown ring ───────────────────────────────────────────────────────────
function CountdownRing({ seconds, max }: { seconds: number; max: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const progress = (seconds / max) * circ;
  return (
    <svg width="88" height="88" className="rotate-[-90deg]">
      <circle cx="44" cy="44" r={r} stroke="rgba(255,255,255,0.06)" strokeWidth="5" fill="none" />
      <circle
        cx="44"
        cy="44"
        r={r}
        stroke="url(#cGrad)"
        strokeWidth="5"
        fill="none"
        strokeDasharray={`${progress} ${circ}`}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 1s linear" }}
      />
      <defs>
        <linearGradient id="cGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function RhythmTrainingPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [tenant, setTenant] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    | "beginner"
    | "exercises"
    | "challenge"
    | "history"
    | "stats"
    | "genius"
    | "perception"
    | "musicca"
    | "instruments"
  >((search as any).data ? "instruments" : "beginner");

  // ── Beginner mode state ───────────────────────────────────────────────────
  const [beginnerLesson, setBeginnerLesson] = useState<(typeof BEGINNER_LESSONS)[0] | null>(null);
  const [beginnerPhase, setBeginnerPhase] = useState<"intro" | "watch" | "play" | "result">(
    "intro",
  );
  const [beginnerBeat, setBeginnerBeat] = useState(-1); // current beat index being shown
  const [beginnerPulse, setBeginnerPulse] = useState(false); // big bubble pulse flash
  const [beginnerTaps, setBeginnerTaps] = useState<{ beat: number; diff: number; ok: boolean }[]>(
    [],
  );
  const [beginnerFeedback, setBeginnerFeedback] = useState(""); // live feedback text
  const [beginnerScore, setBeginnerScore] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const beginnerTimerRef = useRef<any>(null);
  const beginnerBeatExpectedRef = useRef<number[]>([]);
  const beginnerBeatRef = useRef(-1); // mirror of beginnerBeat for TAP handler (avoids stale closure)
  const isDemoRef = useRef(false);

  // Move completed-lesson side-effect OUT of render into an effect
  useEffect(() => {
    if (beginnerPhase === "result" && beginnerLesson) {
      const totalTargets = beginnerLesson.pattern.filter((b) => b === 1).length;
      const hits = beginnerTaps.filter((t) => t.ok).length;
      const pct = totalTargets > 0 ? Math.round((hits / totalTargets) * 100) : 0;
      if (pct >= 50 && !completedLessons.includes(beginnerLesson.id)) {
        setCompletedLessons((p) => [...p, beginnerLesson.id]);
        toast.success(
          beginnerLesson.step < 5
            ? `✅ Lição ${beginnerLesson.step} concluída! Próxima desbloqueada.`
            : "🏆 Você completou todas as 5 lições! Agora vá para Exercícios!",
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beginnerPhase]);

  // ── User Stats (loaded from Supabase / localStorage fallback) ──────────────
  const [accuracy, setAccuracy] = useState(0);
  const [streak, setStreak] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [sessionHistory, setSessionHistory] = useState<any[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);

  // ── Challenge of the Day ───────────────────────────────────────────────────
  const [challengeExercise] = useState(() => {
    const idx = new Date().getDay() % exercises.length;
    return exercises[idx];
  });
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [challengeCountdown, setChallengeCountdown] = useState(60);
  const [challengeActive, setChallengeActive] = useState(false);
  const challengeTimerRef = useRef<any>(null);

  // ── Pulse visualizer ───────────────────────────────────────────────────────
  const [pulseActive, setPulseActive] = useState(false);
  const [pulseFrame, setPulseFrame] = useState(0);
  const pulseAnimRef = useRef<any>(null);

  // ── Active game ────────────────────────────────────────────────────────────
  const [activeExercise, setActiveExercise] = useState<(typeof exercises)[0] | null>(null);
  const [isChallengeModeGame, setIsChallengeModeGame] = useState(false);
  const [gameState, setGameState] = useState<"idle" | "listening" | "playing" | "finished">("idle");
  const [gameScore, setGameScore] = useState(0);
  const [gameAccuracy, setGameAccuracy] = useState(0);
  const [taps, setTaps] = useState<
    { beat: number; status: "perfect" | "good" | "miss" | "early" | "late"; diff: number }[]
  >([]);
  const [currentBeatIndex, setCurrentBeatIndex] = useState(-1);
  const [isMuted, setIsMuted] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const gameTimerRef = useRef<any>(null);
  const lastBeatTimeRef = useRef<number>(0);
  const expectedBeatTimesRef = useRef<number[]>([]);

  // ── Init ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchInit();
  }, [search.school]);

  const fetchInit = async () => {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      setUserId(session.user.id);
      await loadStats(session.user.id);
    }
    if (search.school) {
      const { data: t } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", search.school)
        .maybeSingle();
      if (t) setTenant(t);
    }
    setLoading(false);
  };

  const loadStats = async (uid: string) => {
    setStatsLoading(true);
    try {
      // Try to load from rhythm_sessions table (may not exist yet — graceful fallback)
      const { data, error } = await (supabase as any)
        .from("rhythm_sessions")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!error && data && data.length > 0) {
        setSessionHistory(data);
        const total = data.length;
        const avgAcc = Math.round(
          data.reduce((s: number, r: any) => s + (r.accuracy || 0), 0) / total,
        );
        const totalScore = data.reduce((s: number, r: any) => s + (r.score || 0), 0);
        setCompletedCount(total);
        setAccuracy(avgAcc);
        setScore(totalScore);

        // Calculate streak: consecutive days
        const today = new Date().toDateString();
        let streakCount = 0;
        const checkDate = new Date();
        const sessionDays = new Set(data.map((r: any) => new Date(r.created_at).toDateString()));
        while (sessionDays.has(checkDate.toDateString())) {
          streakCount++;
          checkDate.setDate(checkDate.getDate() - 1);
        }
        setStreak(streakCount);

        // Check if challenge already done today
        const todaySessions = data.filter(
          (r: any) => new Date(r.created_at).toDateString() === today && r.is_challenge,
        );
        if (todaySessions.length > 0) setChallengeCompleted(true);
      } else {
        // Seed starter values if no data
        setAccuracy(0);
        setStreak(0);
        setCompletedCount(0);
        setScore(0);
        setSessionHistory([]);
      }
    } catch (_) {
      // Table may not exist yet — no-op
    }
    setStatsLoading(false);
  };

  // ── Pulse visualizer animation ─────────────────────────────────────────────
  const startPulse = useCallback(() => {
    setPulseActive(true);
    let frame = 0;
    pulseAnimRef.current = setInterval(() => {
      frame++;
      setPulseFrame(frame);
    }, 60);
  }, []);

  const stopPulse = useCallback(() => {
    setPulseActive(false);
    if (pulseAnimRef.current) clearInterval(pulseAnimRef.current);
  }, []);

  // ── Challenge countdown ────────────────────────────────────────────────────
  const startChallenge = () => {
    setChallengeActive(true);
    setChallengeCountdown(60);
    challengeTimerRef.current = setInterval(() => {
      setChallengeCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(challengeTimerRef.current);
          setChallengeActive(false);
          // Auto-start the challenge exercise
          startTraining(challengeExercise, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    // immediately trigger after 3 second warm-up
    setTimeout(() => {
      clearInterval(challengeTimerRef.current);
      setChallengeActive(false);
      startTraining(challengeExercise, true);
    }, 3000);
  };

  // ── Audio helper ───────────────────────────────────────────────────────────
  const playSound = (
    freq: number,
    type: "sine" | "triangle" | "square" = "sine",
    duration = 0.1,
  ) => {
    if (isMuted) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") ctx.resume();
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

  // ── Start training ─────────────────────────────────────────────────────────
  const startTraining = (exercise: (typeof exercises)[0], isChallenge = false, isDemo = false) => {
    isDemoRef.current = isDemo;
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    setActiveExercise(exercise);
    setIsChallengeModeGame(isChallenge);
    setGameState("listening");
    setTaps([]);
    setGameScore(0);
    setGameAccuracy(0);
    setCurrentBeatIndex(-1);
    startPulse();

    const intervalMs = (60 / exercise.bpm) * 1000;
    expectedBeatTimesRef.current = [];
    let beatCount = 0;
    playSound(600, "triangle", 0.15);

    gameTimerRef.current = setInterval(() => {
      if (beatCount < 8) {
        const isNote = exercise.pattern[beatCount] === 1;
        setCurrentBeatIndex(beatCount);
        if (isNote) {
          playSound(880, "sine", 0.08);
        } else {
          playSound(440, "sine", 0.04);
        }
        beatCount++;
      } else if (beatCount === 8) {
        setGameState("playing");
        setCurrentBeatIndex(-1);
        playSound(1000, "square", 0.2);
        lastBeatTimeRef.current = Date.now();
        const now = Date.now();
        expectedBeatTimesRef.current = Array.from({ length: 8 }).map(
          (_, idx) => now + idx * intervalMs,
        );

        let userBeat = 0;
        clearInterval(gameTimerRef.current);
        gameTimerRef.current = setInterval(() => {
          if (userBeat < 8) {
            setCurrentBeatIndex(userBeat);
            playSound(440, "sine", 0.02);
            if (isDemoRef.current && exercise.pattern[userBeat] === 1) {
              setTimeout(
                () => window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" })),
                50,
              );
            }
            userBeat++;
          } else {
            clearInterval(gameTimerRef.current);
            calculateResults();
          }
        }, intervalMs);
      }
    }, intervalMs);
  };

  // ── Handle tap ─────────────────────────────────────────────────────────────
  const handleUserTap = useCallback(() => {
    if (gameState !== "playing" || currentBeatIndex < 0 || currentBeatIndex >= 8) return;
    if (taps.some((t) => t.beat === currentBeatIndex)) return;

    const now = Date.now();
    const targetTime = expectedBeatTimesRef.current[currentBeatIndex];
    const diff = now - targetTime;
    const absDiff = Math.abs(diff);

    playSound(523.25, "triangle", 0.06);

    let status: "perfect" | "good" | "miss" | "early" | "late" = "miss";
    let points = 0;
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
      status = "miss";
      points = 0;
    }

    setTaps((prev) => [...prev, { beat: currentBeatIndex, status, diff }]);
    setGameScore((prev) => prev + points);
  }, [gameState, currentBeatIndex, taps, activeExercise]);

  const handleBeginnerTap = useCallback(() => {
    if (beginnerPhase !== "play" || !beginnerLesson) return;
    const curBeat = beginnerBeatRef.current;
    if (curBeat < 0 || curBeat >= beginnerLesson.beats) return;
    const expected = beginnerBeatExpectedRef.current[curBeat];
    if (!expected) return; // beat not yet fired

    if (beginnerTaps.some((t) => t.beat === curBeat)) return;

    const diff = Date.now() - expected;
    const absDiff = Math.abs(diff);
    const isTarget = beginnerLesson.pattern[curBeat] === 1;
    playSound(520, "triangle", 0.08);
    let fb = "";
    let ok = false;
    if (isTarget) {
      if (absDiff <= beginnerLesson.tolerance * 0.35) {
        fb = "🎯 Perfeito!";
        ok = true;
      } else if (absDiff <= beginnerLesson.tolerance * 0.65) {
        fb = "✅ Muito bom!";
        ok = true;
      } else if (absDiff <= beginnerLesson.tolerance) {
        fb = diff < 0 ? "⬆️ Um pouco antes — quase!" : "⬇️ Um pouco depois — quase!";
        ok = true;
      } else {
        fb = diff < 0 ? "⏩ Adiantado demais" : "⏪ Atrasado demais";
      }
    } else {
      fb = "❌ Aqui não — espere o próximo ●";
    }
    setBeginnerFeedback(fb);
    setTimeout(() => setBeginnerFeedback(""), 1000);
    const pts = ok
      ? absDiff <= beginnerLesson.tolerance * 0.35
        ? 100
        : absDiff <= beginnerLesson.tolerance * 0.65
          ? 70
          : 40
      : 0;
    setBeginnerScore((p) => p + pts);
    setBeginnerTaps((p) => [...p, { beat: curBeat, diff, ok }]);
  }, [beginnerPhase, beginnerLesson, beginnerTaps]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        e.preventDefault();
        if (activeTab === "beginner" && beginnerPhase === "play") {
          handleBeginnerTap();
        } else if (gameState === "playing") {
          handleUserTap();
        }
      }
    };

    const handlePointerDown = (e: TouchEvent | MouseEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      if (activeTab === "beginner" && beginnerPhase === "play") {
        e.preventDefault();
        handleBeginnerTap();
      } else if (gameState === "playing") {
        e.preventDefault();
        handleUserTap();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("touchstart", handlePointerDown as EventListener, { passive: false });
    window.addEventListener("mousedown", handlePointerDown as EventListener);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", handlePointerDown as EventListener);
      window.removeEventListener("mousedown", handlePointerDown as EventListener);
    };
  }, [handleUserTap, handleBeginnerTap, activeTab, beginnerPhase, gameState]);

  // ── Beginner Flow ────────────────────────────────────────────────────────
  const startBeginnerFlow = (isDemo: boolean) => {
    if (!beginnerLesson) return;
    isDemoRef.current = isDemo;
    setBeginnerPhase("watch");
    beginnerBeatRef.current = -1;
    setBeginnerBeat(-1);
    setBeginnerTaps([]);
    setBeginnerScore(0);
    const ivMs = (60 / beginnerLesson.bpm) * 1000;
    if (beginnerTimerRef.current) clearInterval(beginnerTimerRef.current);

    let watchStep = 0;
    const runWatchBeat = () => {
      if (watchStep < beginnerLesson.beats) {
        const active = beginnerLesson.pattern[watchStep] === 1;
        setBeginnerBeat(watchStep);
        beginnerBeatRef.current = watchStep;
        setBeginnerPulse(active);
        if (active) playSound(660, "sine", 0.12);
        else playSound(220, "sine", 0.02);
        setTimeout(() => setBeginnerPulse(false), ivMs * 0.3);
        watchStep++;
        beginnerTimerRef.current = setTimeout(runWatchBeat, ivMs);
      } else {
        setBeginnerBeat(-1);
        beginnerBeatRef.current = -1;
        beginnerTimerRef.current = setTimeout(() => {
          setBeginnerPhase("play");
          beginnerBeatExpectedRef.current = new Array(beginnerLesson.beats).fill(0);
          let pBeat = 0;
          const runPlayBeat = () => {
            if (pBeat < beginnerLesson.beats) {
              beginnerBeatExpectedRef.current[pBeat] = Date.now();
              setBeginnerBeat(pBeat);
              beginnerBeatRef.current = pBeat;
              const isActive = beginnerLesson.pattern[pBeat] === 1;
              if (isActive) {
                setBeginnerPulse(true);
                playSound(440, "sine", 0.04);
                if (isDemoRef.current)
                  setTimeout(
                    () => window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" })),
                    50,
                  );
              }
              setTimeout(() => setBeginnerPulse(false), ivMs * 0.3);
              pBeat++;
              beginnerTimerRef.current = setTimeout(runPlayBeat, ivMs);
            } else {
              setBeginnerBeat(-1);
              beginnerBeatRef.current = -1;
              beginnerTimerRef.current = setTimeout(() => setBeginnerPhase("result"), 500);
            }
          };
          beginnerTimerRef.current = setTimeout(runPlayBeat, ivMs);
        }, 1000);
      }
    };
    beginnerTimerRef.current = setTimeout(runWatchBeat, 400);
  };

  // ── Close game ─────────────────────────────────────────────────────────────
  const closeTraining = () => {
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    stopPulse();
    setGameState("idle");
    setActiveExercise(null);
    setCurrentBeatIndex(-1);
  };

  const calculateResults = () => {
    if (!activeExercise) return;
    setGameState("finished");
    stopPulse();

    const targetBeatsCount = activeExercise.pattern.filter((b) => b === 1).length;
    const hitTaps = taps.filter((t) => t.status !== "miss");
    const perfectCount = taps.filter((t) => t.status === "perfect").length;
    const goodCount = taps.filter((t) => t.status === "good").length;
    const offsetCount = taps.filter((t) => t.status === "early" || t.status === "late").length;
    let hitScoreSum = perfectCount * 1.0 + goodCount * 0.7 + offsetCount * 0.4;
    const incorrectTapsCount = taps.length - hitTaps.length;
    hitScoreSum = Math.max(0, hitScoreSum - incorrectTapsCount * 0.3);
    const finalAccuracy = Math.min(100, Math.round((hitScoreSum / targetBeatsCount) * 100));
    setGameAccuracy(finalAccuracy);

    if (finalAccuracy >= 80) {
      playSound(523.25, "sine", 0.15);
      setTimeout(() => playSound(659.25, "sine", 0.15), 100);
      setTimeout(() => playSound(783.99, "sine", 0.3), 200);
    } else {
      playSound(300, "triangle", 0.3);
    }
  };

  // ── Save results to Supabase ───────────────────────────────────────────────
  const saveResults = async () => {
    if (!activeExercise) return;

    // Optimistic UI update
    const newCompleted = completedCount + 1;
    const newScore = score + gameScore;
    const newAccuracy = Math.round((accuracy * completedCount + gameAccuracy) / newCompleted);
    setScore(newScore);
    setCompletedCount(newCompleted);
    setAccuracy(newAccuracy);

    if (isChallengeModeGame && gameAccuracy >= 60) {
      setChallengeCompleted(true);
      toast.success("🏆 Desafio do Dia concluído! Bônus de +500 XP aplicado.", { icon: "⚡" });
    } else {
      toast.success(`Pontos salvos! +${gameScore} XP adicionados ao seu nível.`, { icon: "🎉" });
    }

    // Persist to Supabase if user is authenticated
    if (userId) {
      try {
        const bonus = isChallengeModeGame && gameAccuracy >= 60 ? 500 : 0;
        await (supabase as any).from("rhythm_sessions").insert({
          user_id: userId,
          exercise_id: activeExercise.id,
          exercise_title: activeExercise.title,
          accuracy: gameAccuracy,
          score: gameScore + bonus,
          bpm: activeExercise.bpm,
          is_challenge: isChallengeModeGame,
          taps_json: JSON.stringify(taps),
        });
        // Reload stats from DB
        await loadStats(userId);
      } catch (_) {
        // Graceful fail — table may not exist yet
      }
    }

    closeTraining();
    setActiveTab("history");
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const levelFromScore = (s: number) => {
    if (s < 500) return { label: "Iniciante", next: 500, progress: (s / 500) * 100 };
    if (s < 2000) return { label: "Básico", next: 2000, progress: ((s - 500) / 1500) * 100 };
    if (s < 5000)
      return { label: "Intermediário", next: 5000, progress: ((s - 2000) / 3000) * 100 };
    if (s < 12000) return { label: "Avançado", next: 12000, progress: ((s - 5000) / 7000) * 100 };
    return { label: "Expert", next: 99999, progress: 100 };
  };
  const lvl = levelFromScore(score);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050816]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
          <div className="text-zinc-400 text-sm">Iniciando Treino de Ritmo...</div>
        </div>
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
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full hover:bg-white/10 text-white"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 shadow-lg shadow-violet-900/40">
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
            {/* Mini streak badge */}
            {streak > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 px-3 py-1.5 rounded-full">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-xs font-bold text-orange-400">{streak} dias</span>
              </div>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="border-white/10 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* TABS */}
        <div className="flex flex-wrap gap-1 bg-white/5 border border-white/5 rounded-2xl p-1 mb-8">
          {[
            { id: "beginner", label: "🔰 Iniciante", icon: HelpCircle },
            { id: "exercises", label: "Exercícios", icon: Music },
            { id: "perception", label: "Percepção", icon: Ear },
            { id: "musicca", label: "Ritmos", icon: Music2 },
            { id: "instruments", label: "Instrumentos", icon: AudioLines },
            { id: "genius", label: "Genius 3D", icon: Gamepad2 },
            { id: "challenge", label: "Desafio", icon: Zap },
            { id: "history", label: "Histórico", icon: Clock },
            { id: "stats", label: "Conquistas", icon: Trophy },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all ${
                  activeTab === tab.id
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-900/40"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── INSTRUMENTS TAB ───────────────────────────────────────────────────────── */}
        {activeTab === "instruments" && (
          <div className="animate-slide-up">
            <VirtualInstruments />
          </div>
        )}

        {/* ── BEGINNER TAB ──────────────────────────────────────────────────── */}
        {activeTab === "beginner" && !beginnerLesson && (
          <div className="animate-slide-up max-w-3xl mx-auto">
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 px-4 py-2 rounded-full text-green-400 text-sm font-semibold mb-4">
                  <HelpCircle className="w-4 h-4" /> Para quem nunca estudou ritmo
                </div>
                <h2 className="text-2xl font-bold mb-2">Aprenda Ritmo do Zero</h2>
                <p className="text-zinc-400 text-sm max-w-lg mx-auto">
                  5 lições curtas e progressivas. Cada lição você vê o ritmo pulsando na tela e
                  tenta imitar. Sem teoria — só prática!
                </p>
              </div>

              <div className="space-y-4">
                {BEGINNER_LESSONS.map((lesson, i) => {
                  const done = completedLessons.includes(lesson.id);
                  const locked = i > 0 && !completedLessons.includes(BEGINNER_LESSONS[i - 1].id);
                  return (
                    <div
                      key={lesson.id}
                      className={`flex items-center gap-5 p-5 rounded-3xl border transition-all ${
                        done
                          ? "border-green-500/30 bg-green-500/5"
                          : locked
                            ? "border-white/5 bg-black/20 opacity-50"
                            : "border-violet-500/30 bg-[#0b0f26] hover:border-violet-400/50 cursor-pointer hover:bg-[#0f1433]"
                      }`}
                      onClick={() => {
                        if (!locked) {
                          setBeginnerLesson(lesson);
                          setBeginnerPhase("intro");
                          setBeginnerTaps([]);
                          setBeginnerBeat(-1);
                          setBeginnerPulse(false);
                          setBeginnerFeedback("");
                          setBeginnerScore(0);
                        }
                      }}
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 ${
                          done ? "bg-green-500/10" : locked ? "bg-black/30" : "bg-violet-500/10"
                        }`}
                      >
                        {lesson.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] text-zinc-500">
                            Lição {lesson.step} de 5
                          </span>
                          {done && (
                            <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full font-bold">
                              ✓ Concluída
                            </span>
                          )}
                          {locked && (
                            <span className="text-[10px] bg-white/5 text-zinc-500 px-2 py-0.5 rounded-full">
                              🔒 Bloqueada
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-base mt-0.5">{lesson.title}</h3>
                        <p className="text-zinc-400 text-xs mt-0.5">{lesson.subtitle}</p>
                        <p className="text-zinc-500 text-[11px] mt-1">{lesson.tip}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-bold text-violet-400">{lesson.bpm}</div>
                        <div className="text-[10px] text-zinc-500">BPM</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {completedLessons.length === BEGINNER_LESSONS.length && (
                <div className="mt-8 p-6 rounded-3xl bg-gradient-to-r from-violet-900/30 to-blue-900/20 border border-violet-500/30 text-center">
                  <div className="text-4xl mb-3">🎉</div>
                  <h3 className="font-bold text-lg">Parabéns! Você completou todas as lições!</h3>
                  <p className="text-zinc-400 text-sm mt-1 mb-4">
                    Agora você já tem percepção rítmica básica. Vá para os Exercícios!
                  </p>
                  <Button
                    onClick={() => setActiveTab("exercises")}
                    className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2"
                  >
                    <Music className="w-4 h-4" /> Ir para Exercícios
                  </Button>
                </div>
              )}
            </>
          </div>
        )}

        {/* ── MUSICCA TAB ──────────────────────────────────────────────────── */}
        {activeTab === "musicca" && !beginnerLesson && (
          <div className="animate-slide-up max-w-4xl mx-auto">
            <div className="bg-white rounded shadow-sm overflow-hidden text-zinc-800 p-8 pb-12">
              <div className="text-sm text-zinc-500 mb-6 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-zinc-600">Ritmos</span>
                <span>→</span>
                <span>Semibreves, mínimas e semínimas</span>
                <span>→</span>
                <span className="font-semibold text-zinc-800">Imitação</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {MUSICCA_LESSONS.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="border border-zinc-200 rounded p-6 flex flex-col min-h-[200px] shadow-[0_2px_4px_rgba(0,0,0,0.02)]"
                  >
                    <div className="font-bold text-xl mb-3">{lesson.step}</div>
                    <div className="text-zinc-700 font-medium mb-auto leading-tight">
                      {lesson.title}
                    </div>
                    <button
                      onClick={() => {
                        setBeginnerLesson(lesson as any);
                        setBeginnerPhase("intro");
                        setBeginnerTaps([]);
                        setBeginnerBeat(-1);
                        setBeginnerPulse(false);
                        setBeginnerFeedback("");
                        setBeginnerScore(0);
                      }}
                      className={`mt-6 py-2 px-6 rounded text-center w-full max-w-[160px] mx-auto font-medium transition-colors ${
                        lesson.step === 1
                          ? "bg-[#7CB342] hover:bg-[#689F38] text-white border-transparent"
                          : "bg-white border border-zinc-300 text-zinc-600 hover:bg-zinc-50 border-solid"
                      }`}
                    >
                      Começar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {
          /* ── LESSON PLAYER (Shared) ─────────────────────────────────────── */
          (activeTab === "beginner" || activeTab === "musicca") && beginnerLesson && (
            <div className="animate-slide-up max-w-3xl mx-auto">
              <div>
                {/* Lesson header */}
                <div className="flex items-center gap-3 mb-6">
                  <button
                    onClick={() => {
                      setBeginnerLesson(null);
                      if (beginnerTimerRef.current) clearInterval(beginnerTimerRef.current);
                    }}
                    className="text-zinc-400 hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="text-2xl">{beginnerLesson.emoji}</div>
                  <div>
                    <h2 className="font-bold text-lg leading-none">{beginnerLesson.title}</h2>
                    <p className="text-zinc-400 text-xs mt-0.5">
                      Lição {beginnerLesson.step} de 5 · {beginnerLesson.bpm} BPM
                    </p>
                  </div>
                </div>

                {/* INTRO phase */}
                {beginnerPhase === "intro" && (
                  <div className="text-center space-y-6">
                    <div className="bg-[#0b0f26] border border-white/5 rounded-3xl p-8">
                      <p className="text-zinc-300 text-sm leading-relaxed mb-4">
                        {beginnerLesson.instruction}
                      </p>
                      <div className="bg-violet-500/10 border border-violet-500/20 rounded-2xl px-5 py-3 inline-block">
                        <p className="text-violet-300 text-xs">💡 {beginnerLesson.tip}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        onClick={() => startBeginnerFlow(false)}
                        className="flex-1 bg-violet-600 hover:bg-violet-700 rounded-xl gap-2 py-3 font-bold"
                      >
                        <Play className="w-4 h-4 fill-current" /> Tentar
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => startBeginnerFlow(true)}
                        className="flex-1 border-white/10 text-white hover:bg-white/5 rounded-xl gap-2 py-3 font-bold"
                      >
                        🤖 Demonstração
                      </Button>
                    </div>
                  </div>
                )}

                {/* WATCH / PLAY phase — big bubble */}
                {(beginnerPhase === "watch" || beginnerPhase === "play") && (
                  <div className="text-center space-y-6">
                    <div
                      className={`text-sm font-semibold px-4 py-2 rounded-full inline-block ${
                        beginnerPhase === "watch"
                          ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          : "bg-green-500/10 text-green-400 border border-green-500/20"
                      }`}
                    >
                      {beginnerPhase === "watch"
                        ? "👀 OBSERVE — aprenda o ritmo"
                        : "👇 SUA VEZ — toque abaixo!"}
                    </div>

                    {/* BIG PULSING BUBBLE */}
                    <div className="relative flex items-center justify-center my-6">
                      <div
                        className="rounded-full transition-all duration-75 flex items-center justify-center"
                        style={{
                          width: beginnerPulse ? 180 : 120,
                          height: beginnerPulse ? 180 : 120,
                          background: beginnerPulse
                            ? "radial-gradient(circle, #7c3aed 0%, #3b82f6 60%, transparent 100%)"
                            : "radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)",
                          boxShadow: beginnerPulse
                            ? "0 0 60px rgba(124,58,237,0.8), 0 0 120px rgba(59,130,246,0.4)"
                            : "none",
                        }}
                      >
                        <span className="text-3xl font-bold text-white select-none">
                          {beginnerBeat >= 0 ? beginnerBeat + 1 : ""}
                        </span>
                      </div>
                    </div>

                    {/* Pattern dots */}
                    <div className="flex justify-center gap-2">
                      {beginnerLesson.pattern.map((b, i) => (
                        <div
                          key={i}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold transition-all ${
                            i === beginnerBeat && b === 1
                              ? "bg-violet-500 scale-125 shadow-[0_0_16px_rgba(139,92,246,0.8)]"
                              : i === beginnerBeat
                                ? "bg-zinc-500 scale-110"
                                : b === 1
                                  ? "bg-violet-900/50 border border-violet-500/20"
                                  : "bg-zinc-800"
                          }`}
                        >
                          {b === 1 ? "●" : "○"}
                        </div>
                      ))}
                    </div>

                    {/* Feedback text */}
                    {beginnerFeedback && (
                      <div className="text-base font-bold text-yellow-300 animate-bounce">
                        {beginnerFeedback}
                      </div>
                    )}

                    {/* TAP button (play phase only) */}
                    {beginnerPhase === "play" && (
                      <button
                        onClick={handleBeginnerTap}
                        className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-90 active:scale-95 transition-all text-white font-bold py-6 rounded-2xl shadow-2xl shadow-violet-900/50 text-xl uppercase tracking-widest"
                      >
                        TAP! 👇
                      </button>
                    )}
                  </div>
                )}

                {/* RESULT phase — side effects handled by useEffect above */}
                {beginnerPhase === "result" &&
                  (() => {
                    const totalTargets = beginnerLesson.pattern.filter((b) => b === 1).length;
                    const hits = beginnerTaps.filter((t) => t.ok).length;
                    const pct = totalTargets > 0 ? Math.round((hits / totalTargets) * 100) : 0;
                    const passed = pct >= 50;
                    return (
                      <div className="text-center space-y-5">
                        <div
                          className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center text-4xl ${
                            passed
                              ? "bg-green-500/20 border-2 border-green-500"
                              : "bg-orange-500/20 border-2 border-orange-500"
                          }`}
                        >
                          {passed ? "🎉" : "💪"}
                        </div>
                        <div>
                          <h3 className="font-bold text-xl">
                            {passed ? "Muito bem!" : "Continue tentando!"}
                          </h3>
                          <p className="text-zinc-400 text-sm mt-1">
                            Você acertou {hits} de {totalTargets} batidas ({pct}%)
                          </p>
                          {!passed && (
                            <p className="text-zinc-500 text-xs mt-2">
                              Precisa de 50% para avançar. Pratique mais!
                            </p>
                          )}
                        </div>
                        {/* feedback per tap */}
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {beginnerTaps.length === 0 && (
                            <span className="text-xs text-zinc-500 italic">
                              Nenhum toque registrado — clique TAP! na próxima vez.
                            </span>
                          )}
                          {beginnerTaps.map((t, i) => (
                            <span
                              key={i}
                              className={`text-[10px] px-2 py-1 rounded-lg border font-mono ${
                                t.ok
                                  ? "bg-green-500/10 text-green-400 border-green-500/20"
                                  : "bg-red-500/10 text-red-400 border-red-500/20"
                              }`}
                            >
                              #{t.beat + 1} {t.diff > 0 ? "+" : ""}
                              {Math.round(t.diff)}ms {t.ok ? "✓" : "✗"}
                            </span>
                          ))}
                        </div>
                        <div className="flex gap-3">
                          <Button
                            variant="outline"
                            onClick={() => {
                              if (beginnerTimerRef.current) clearTimeout(beginnerTimerRef.current);
                              setBeginnerPhase("intro");
                              setBeginnerTaps([]);
                              setBeginnerScore(0);
                              setBeginnerBeat(-1);
                              beginnerBeatRef.current = -1;
                            }}
                            className="flex-1 border-white/10 text-white hover:bg-white/5 rounded-xl gap-2"
                          >
                            <RotateCcw className="w-4 h-4" /> Tentar de Novo
                          </Button>
                          {passed && (
                            <Button
                              onClick={() => {
                                const nextIdx =
                                  BEGINNER_LESSONS.findIndex((l) => l.id === beginnerLesson.id) + 1;
                                if (nextIdx < BEGINNER_LESSONS.length) {
                                  setBeginnerLesson(BEGINNER_LESSONS[nextIdx]);
                                  setBeginnerPhase("intro");
                                  setBeginnerTaps([]);
                                  setBeginnerScore(0);
                                  setBeginnerBeat(-1);
                                  beginnerBeatRef.current = -1;
                                } else {
                                  setBeginnerLesson(null);
                                }
                              }}
                              className="flex-1 bg-violet-600 hover:bg-violet-700 rounded-xl gap-2"
                            >
                              {beginnerLesson.step < 5 ? (
                                <>
                                  <Zap className="w-4 h-4" /> Próxima Lição
                                </>
                              ) : (
                                <>
                                  <Trophy className="w-4 h-4" /> Ver Conquistas
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                {/* END INTRO */}
              </div>
            </div>
          )
        }

        {/* ── EXERCISES TAB ─────────────────────────────────────────────────── */}
        {activeTab === "exercises" && (
          <div className="animate-slide-up">
            {/* STATS OVERVIEW */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              {[
                {
                  title: "Nível",
                  value: lvl.label,
                  icon: Star,
                  color: "from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-400",
                  sub: `${Math.round(lvl.progress)}% para o próximo`,
                },
                {
                  title: "Precisão",
                  value: accuracy > 0 ? `${accuracy}%` : "—",
                  icon: Target,
                  color: "from-green-500/20 to-emerald-500/10 border-green-500/30 text-green-400",
                  sub: "Média de todas as sessões",
                },
                {
                  title: "Sequência",
                  value: `${streak} dias`,
                  icon: Flame,
                  color: "from-orange-500/20 to-red-500/10 border-orange-500/30 text-orange-400",
                  sub: streak > 0 ? "Continue assim!" : "Faça seu primeiro treino",
                },
                {
                  title: "Exercícios",
                  value: `${completedCount}`,
                  icon: CheckCircle2,
                  color: "from-purple-500/20 to-indigo-500/10 border-purple-500/30 text-purple-400",
                  sub: "Total completos",
                },
                {
                  title: "XP Total",
                  value: score.toLocaleString("pt-BR"),
                  icon: Trophy,
                  color: "from-yellow-500/20 to-amber-500/10 border-yellow-500/30 text-yellow-400",
                  sub: "Pontos acumulados",
                },
              ].map((s, idx) => {
                const Icon = s.icon;
                return (
                  <div
                    key={idx}
                    className={`bg-gradient-to-b ${s.color} border rounded-3xl p-5 flex flex-col justify-between`}
                  >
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

            {/* Level progress bar */}
            <div className="mb-8 bg-[#0b0f26] border border-white/5 rounded-2xl p-5">
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm font-semibold text-violet-300">
                  Progresso de Nível — {lvl.label}
                </span>
                <span className="text-xs text-zinc-400">
                  {score.toLocaleString("pt-BR")} / {lvl.next.toLocaleString("pt-BR")} XP
                </span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-600 to-blue-500 rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, lvl.progress)}%` }}
                />
              </div>
            </div>

            {/* EXERCISES GRID */}
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-400" /> Exercícios
              </h2>
              <span className="text-zinc-400 text-xs">{exercises.length} módulos disponíveis</span>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {exercises.map((exercise, index) => (
                <div
                  key={index}
                  className="bg-[#0b0f26] border border-white/5 rounded-3xl p-5 hover:border-violet-500/50 hover:bg-[#0f1433] transition-all duration-300 flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-3xl bg-white/5 w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        {exercise.icon}
                      </div>
                      <DiffBadge diff={exercise.difficulty} />
                    </div>
                    <h3 className="text-base font-bold">{exercise.title}</h3>
                    <p className="text-zinc-400 mt-1 text-xs leading-relaxed min-h-[36px]">
                      {exercise.description}
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-[10px] text-zinc-500 bg-white/5 px-2 py-0.5 rounded-full">
                        {exercise.bpm} BPM
                      </span>
                    </div>
                    {/* Rhythm pattern preview */}
                    <div className="mt-3 flex gap-1 items-end h-7 bg-black/40 rounded-lg px-2 py-1 justify-center">
                      {exercise.pattern.map((beat, bIdx) => (
                        <div
                          key={bIdx}
                          className={`w-1.5 rounded-full transition-all ${beat === 1 ? "bg-violet-500 h-full" : "bg-zinc-700 h-1/3"}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 flex gap-2">
                    <Button
                      onClick={() => startTraining(exercise)}
                      className="flex-1 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl py-2 text-xs font-semibold gap-2"
                    >
                      <Play size={12} className="fill-current" /> Começar
                    </Button>
                    <Button
                      variant="outline"
                      title="Demonstração"
                      onClick={() => startTraining(exercise, false, true)}
                      className="border-white/10 text-white hover:bg-white/5 rounded-2xl py-2 px-3 text-xs font-semibold"
                    >
                      🤖
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tips */}
            <div className="mt-10 grid lg:grid-cols-2 gap-6">
              <div className="bg-[#0b0f26] rounded-3xl border border-white/5 p-8">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <AudioLines className="w-5 h-5 text-violet-400" /> Como funciona
                </h3>
                <div className="space-y-5">
                  {[
                    {
                      step: "1",
                      title: "Ouça a Demonstração",
                      desc: "O sistema executa o padrão de ritmo primeiro. Preste atenção no compasso.",
                      icon: Mic,
                    },
                    {
                      step: "2",
                      title: "Repita o Padrão",
                      desc: "Quando o sinal acender, toque usando a barra de espaço ou o botão TAP!",
                      icon: Waves,
                    },
                    {
                      step: "3",
                      title: "Feedback em Tempo Real",
                      desc: "O sistema calcula diferença em milissegundos: Perfeito ≤55ms, Bom ≤130ms.",
                      icon: AudioLines,
                    },
                    {
                      step: "4",
                      title: "Ganhe XP e Suba de Nível",
                      desc: "Sua precisão vira pontuação. Suba do Iniciante até o Expert!",
                      icon: TrendingUp,
                    },
                  ].map((s, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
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
              <div className="bg-[#0b0f26] rounded-3xl border border-white/5 p-8">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <Footprints className="w-5 h-5 text-violet-400" /> Dicas para Melhorar
                </h3>
                <div className="space-y-3">
                  {[
                    "Pratique pelo menos 10 minutos por dia para consolidar a memória muscular.",
                    "Use fones de ouvido para perceber melhor as subdivisões.",
                    "Domine os exercícios lentos antes de aumentar o BPM.",
                    "Sinta o tempo no corpo — balance a cabeça ou marque com os pés.",
                    "Faça o Desafio do Dia todos os dias para manter o streak e ganhar bônus!",
                  ].map((tip, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 bg-black/30 border border-white/5 rounded-2xl px-4 py-3 text-xs text-zinc-300"
                    >
                      <Footprints className="text-violet-400 w-4 h-4 shrink-0" />
                      <p>{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── PERCEPTION TAB ─────────────────────────────────────────────────── */}
        {activeTab === "perception" && <PerceptionMode />}

        {/* ── CHALLENGE TAB ─────────────────────────────────────────────────── */}
        {activeTab === "challenge" && (
          <div className="animate-slide-up max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 px-4 py-2 rounded-full text-yellow-400 text-sm font-semibold mb-4">
                <Zap className="w-4 h-4" /> Desafio do Dia
              </div>
              <h2 className="text-3xl font-bold">
                {new Date().toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h2>
              <p className="text-zinc-400 text-sm mt-2">
                Um novo exercício especial todos os dias. Bônus de +500 XP ao completar!
              </p>
            </div>

            {/* Challenge card */}
            <div
              className={`relative bg-gradient-to-b from-violet-900/30 to-blue-900/10 border rounded-3xl p-8 overflow-hidden ${challengeCompleted ? "border-green-500/30" : "border-violet-500/30"}`}
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-violet-600/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-600/10 rounded-full blur-3xl" />

              {challengeCompleted && (
                <div className="absolute top-4 right-4 flex items-center gap-2 bg-green-500/20 border border-green-500/30 px-3 py-1.5 rounded-full text-green-400 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Concluído hoje!
                </div>
              )}

              <div className="relative z-10">
                <div className="flex items-center gap-5 mb-6">
                  <div className="text-5xl bg-white/5 w-20 h-20 rounded-3xl flex items-center justify-center border border-white/10">
                    {challengeExercise.icon}
                  </div>
                  <div>
                    <DiffBadge diff={challengeExercise.difficulty} />
                    <h3 className="text-2xl font-bold mt-2">{challengeExercise.title}</h3>
                    <p className="text-zinc-400 text-sm mt-1">{challengeExercise.description}</p>
                  </div>
                </div>

                {/* Details */}
                <div className="grid grid-cols-3 gap-4 mb-8">
                  {[
                    { label: "BPM", value: challengeExercise.bpm },
                    { label: "Compasso", value: "4/4" },
                    { label: "Bônus XP", value: "+500" },
                  ].map((d) => (
                    <div
                      key={d.label}
                      className="bg-black/30 border border-white/5 rounded-2xl p-4 text-center"
                    >
                      <div className="text-xl font-bold text-violet-400">{d.value}</div>
                      <div className="text-xs text-zinc-500 mt-1">{d.label}</div>
                    </div>
                  ))}
                </div>

                {/* Rhythm pattern */}
                <div className="mb-8">
                  <span className="text-xs text-zinc-400 mb-3 block">Padrão rítmico:</span>
                  <div className="flex gap-2 items-end h-10 bg-black/40 rounded-2xl px-4 py-2 justify-center">
                    {challengeExercise.pattern.map((beat, bIdx) => (
                      <div
                        key={bIdx}
                        className={`w-2 rounded-full transition-all ${beat === 1 ? "bg-violet-500 h-full" : "bg-zinc-700 h-1/3"}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() =>
                      challengeCompleted
                        ? toast.info("Você já completou o desafio de hoje! Volte amanhã.")
                        : startChallenge()
                    }
                    className={`flex-1 py-4 rounded-2xl font-bold text-base gap-3 ${challengeCompleted ? "bg-green-600/20 text-green-400 border border-green-500/30 cursor-default" : "bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-90"}`}
                  >
                    {challengeCompleted ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" /> Desafio Completo!
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5" /> Aceitar Desafio
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => startTraining(challengeExercise, true, true)}
                    className="border-white/10 text-white hover:bg-white/5 rounded-2xl py-4 px-6 font-bold"
                  >
                    🤖 Demonstração
                  </Button>
                </div>
              </div>
            </div>

            {/* Weekly challenge streak calendar */}
            <div className="mt-6 bg-[#0b0f26] border border-white/5 rounded-3xl p-6">
              <h4 className="font-semibold mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-violet-400" /> Streak Semanal
              </h4>
              <div className="grid grid-cols-7 gap-2">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d, i) => {
                  const today = new Date().getDay();
                  const isPast = i < today;
                  const isToday = i === today;
                  return (
                    <div key={d} className="text-center">
                      <div className="text-[10px] text-zinc-500 mb-1">{d}</div>
                      <div
                        className={`w-8 h-8 rounded-xl mx-auto flex items-center justify-center text-xs font-bold ${isToday && challengeCompleted ? "bg-green-500 text-white" : isToday ? "bg-violet-500/30 border border-violet-500 text-violet-400" : isPast && streak > today - i ? "bg-violet-600 text-white" : "bg-white/5 text-zinc-600"}`}
                      >
                        {isToday && challengeCompleted
                          ? "✓"
                          : isToday
                            ? "•"
                            : isPast && streak > today - i
                              ? "✓"
                              : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── HISTORY TAB ───────────────────────────────────────────────────── */}
        {activeTab === "history" && (
          <div className="animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Clock className="w-5 h-5 text-violet-400" /> Histórico de Sessões
              </h2>
              <span className="text-zinc-400 text-xs">
                {sessionHistory.length} sessões registradas
              </span>
            </div>

            {statsLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
              </div>
            ) : sessionHistory.length === 0 ? (
              <div className="bg-[#0b0f26] border border-white/5 rounded-3xl p-16 text-center">
                <div className="text-5xl mb-4">🥁</div>
                <h3 className="text-lg font-bold mb-2">Nenhum treino registrado ainda</h3>
                <p className="text-zinc-400 text-sm">
                  Complete seu primeiro exercício e volte aqui para ver seu progresso!
                </p>
                <Button
                  onClick={() => setActiveTab("exercises")}
                  className="mt-6 bg-violet-600 hover:bg-violet-700 rounded-xl"
                >
                  Começar Agora
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {sessionHistory.map((session: any, idx: number) => (
                  <div
                    key={idx}
                    className="bg-[#0b0f26] border border-white/5 hover:border-violet-500/30 rounded-2xl p-5 flex items-center justify-between transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-400">
                        {session.is_challenge ? (
                          <Zap className="w-5 h-5 text-yellow-400" />
                        ) : (
                          <Music className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{session.exercise_title}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          {new Date(session.created_at).toLocaleDateString("pt-BR", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {session.bpm && <span className="ml-2">· {session.bpm} BPM</span>}
                          {session.is_challenge && (
                            <span className="ml-2 text-yellow-500">· ⚡ Desafio</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-right">
                      <div>
                        <div
                          className={`text-lg font-bold ${(session.accuracy || 0) >= 80 ? "text-green-400" : (session.accuracy || 0) >= 50 ? "text-yellow-400" : "text-red-400"}`}
                        >
                          {session.accuracy ?? "—"}%
                        </div>
                        <div className="text-[10px] text-zinc-500">Precisão</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-violet-400">
                          +{(session.score || 0).toLocaleString("pt-BR")}
                        </div>
                        <div className="text-[10px] text-zinc-500">XP</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── STATS & ACHIEVEMENTS TAB ───────────────────────────────────────── */}
        {activeTab === "stats" && (
          <div className="space-y-6 animate-slide-up">
            {/* Progress chart (simulated from real sessions) */}
            <Card className="bg-[#0b0f26] border-white/5 text-white">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-violet-400 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" /> Evolução da Precisão
                </CardTitle>
                <CardDescription className="text-zinc-400 text-xs">
                  Últimas {Math.min(7, sessionHistory.length)} sessões
                </CardDescription>
              </CardHeader>
              <CardContent>
                {sessionHistory.length === 0 ? (
                  <p className="text-zinc-500 text-sm py-4 text-center">
                    Sem dados ainda — complete alguns exercícios!
                  </p>
                ) : (
                  <div className="h-40 flex items-end gap-3 px-2 pb-2 bg-black/20 rounded-xl justify-between pt-6">
                    {[...sessionHistory]
                      .slice(0, 7)
                      .reverse()
                      .map((s: any, idx: number) => {
                        const acc = s.accuracy || 0;
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                            <div className="text-[10px] font-semibold text-violet-400">{acc}%</div>
                            <div
                              className="w-full bg-gradient-to-t from-violet-600 to-blue-500 rounded-t-md opacity-80"
                              style={{ height: `${Math.max(8, acc)}px` }}
                            />
                            <div className="text-[9px] text-zinc-500">
                              {new Date(s.created_at).toLocaleDateString("pt-BR", {
                                day: "2-digit",
                                month: "2-digit",
                              })}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Hit distribution */}
            {sessionHistory.length > 0 &&
              (() => {
                const allTaps = sessionHistory.flatMap((s: any) => {
                  try {
                    return JSON.parse(s.taps_json || "[]");
                  } catch {
                    return [];
                  }
                });
                const total = allTaps.length || 1;
                const perfect = Math.round(
                  (allTaps.filter((t: any) => t.status === "perfect").length / total) * 100,
                );
                const good = Math.round(
                  (allTaps.filter((t: any) => t.status === "good").length / total) * 100,
                );
                const offset = Math.round(
                  (allTaps.filter((t: any) => t.status === "early" || t.status === "late").length /
                    total) *
                    100,
                );
                const miss = Math.max(0, 100 - perfect - good - offset);
                return (
                  <Card className="bg-[#0b0f26] border-white/5 text-white">
                    <CardHeader>
                      <CardTitle className="text-base font-bold">
                        Distribuição das Batidas
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                      {[
                        { label: "Perfeito", pct: perfect, color: "bg-green-500" },
                        { label: "Bom", pct: good, color: "bg-blue-500" },
                        { label: "Atrasado/Adiantado", pct: offset, color: "bg-yellow-500" },
                        { label: "Errou", pct: miss, color: "bg-red-500" },
                      ].map((item) => (
                        <div key={item.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-400">{item.label}</span>
                            <span className="font-semibold">{item.pct}%</span>
                          </div>
                          <Progress value={item.pct} className="h-1.5 bg-black/40" />
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })()}

            {/* Achievements */}
            <Card className="bg-[#0b0f26] border-white/5 text-white">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-violet-400 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" /> Conquistas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  {[
                    {
                      title: "Primeiro Passo",
                      desc: "Complete seu primeiro exercício",
                      unlocked: completedCount >= 1,
                      xp: "+100 XP",
                    },
                    {
                      title: "Em Forma",
                      desc: "Complete 10 exercícios",
                      unlocked: completedCount >= 10,
                      xp: "+300 XP",
                    },
                    {
                      title: "Metrônomo de Aço",
                      desc: "Atinja 90%+ de precisão",
                      unlocked: accuracy >= 90,
                      xp: "+500 XP",
                    },
                    {
                      title: "Sempre no Tempo",
                      desc: "Complete o Desafio do Dia",
                      unlocked: challengeCompleted,
                      xp: "+500 XP",
                    },
                    {
                      title: "Semana Perfeita",
                      desc: "7 dias de streak consecutivos",
                      unlocked: streak >= 7,
                      xp: "+1.000 XP",
                    },
                    {
                      title: "Expert",
                      desc: "Atinja o nível Expert (12.000 XP)",
                      unlocked: score >= 12000,
                      xp: "+2.000 XP",
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${item.unlocked ? "bg-gradient-to-b from-violet-900/20 to-transparent border-violet-500/20" : "bg-black/20 border-white/5 opacity-50"}`}
                    >
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-sm font-bold text-white">{item.title}</span>
                          <Trophy
                            className={`w-5 h-5 ${item.unlocked ? "text-yellow-400" : "text-zinc-600"}`}
                          />
                        </div>
                        <p className="text-zinc-400 text-xs">{item.desc}</p>
                      </div>
                      <div className="mt-4 flex justify-between items-center text-[10px] text-zinc-500 font-mono">
                        <span className={item.unlocked ? "text-violet-400 font-bold" : ""}>
                          {item.xp}
                        </span>
                        <span>{item.unlocked ? "✓ Desbloqueado" : "Bloqueado"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
        {activeTab === "genius" && <GeniusMode />}
      </main>

      {/* ── GAME OVERLAY ──────────────────────────────────────────────────────── */}
      {activeExercise && gameState !== "idle" && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0b0f26] border border-white/10 w-full max-w-xl rounded-3xl p-6 relative overflow-hidden shadow-2xl">
            {/* Animated background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-violet-900/10 via-transparent to-blue-900/10 pointer-events-none" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{activeExercise.icon}</span>
                <div>
                  <h3 className="font-bold text-base">{activeExercise.title}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-zinc-400">{activeExercise.bpm} BPM · 4/4</span>
                    {isChallengeModeGame && (
                      <span className="text-[10px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded-full font-bold">
                        ⚡ DESAFIO
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={closeTraining}
                className="text-zinc-400 hover:text-white rounded-full hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* ── PULSE VISUALIZER (always shown during playing/listening) ── */}
            {(gameState === "listening" || gameState === "playing") && (
              <div className="flex items-center justify-center gap-0.5 h-14 mb-4 overflow-hidden">
                {Array.from({ length: 32 }).map((_, i) => (
                  <PulseBar key={i} active={pulseActive} beat={(pulseFrame + i * 3) % 32} />
                ))}
              </div>
            )}

            {/* ── LISTENING phase ── */}
            {gameState === "listening" && (
              <div className="py-4 text-center space-y-5 relative z-10">
                <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto text-amber-500 border border-amber-500/20 animate-pulse">
                  <Volume2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-amber-400">OUÇA O RITMO</h4>
                  <p className="text-zinc-400 text-xs mt-2 max-w-sm mx-auto leading-relaxed">
                    Preste atenção no padrão luminoso abaixo. Sua vez começa logo!
                  </p>
                </div>
                <div className="flex justify-center gap-2 max-w-xs mx-auto">
                  {activeExercise.pattern.map((beat, bIdx) => (
                    <div
                      key={bIdx}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-75 ${
                        bIdx === currentBeatIndex
                          ? beat === 1
                            ? "bg-violet-500 scale-125 shadow-[0_0_16px_rgba(139,92,246,0.8)]"
                            : "bg-zinc-600 scale-110"
                          : "bg-zinc-800 text-zinc-500"
                      }`}
                    >
                      <span className="text-xs font-bold">{bIdx + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── PLAYING phase ── */}
            {gameState === "playing" && (
              <div className="py-4 text-center space-y-5 relative z-10">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto text-green-400 border border-green-500/20">
                  <Play className="w-8 h-8 fill-current" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-green-400">SUA VEZ!</h4>
                  <p className="text-zinc-300 text-xs mt-1">
                    Aperte{" "}
                    <kbd className="bg-white/10 px-1.5 py-0.5 rounded font-mono text-[10px]">
                      ESPAÇO
                    </kbd>{" "}
                    ou clique no botão TAP!
                  </p>
                </div>
                {/* Beat track */}
                <div className="flex justify-center gap-2 max-w-xs mx-auto">
                  {activeExercise.pattern.map((beat, bIdx) => {
                    const tapResult = taps.find((t) => t.beat === bIdx);
                    return (
                      <div
                        key={bIdx}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-75 ${
                          tapResult
                            ? tapResult.status === "perfect"
                              ? "bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.6)]"
                              : tapResult.status === "good"
                                ? "bg-blue-500"
                                : "bg-red-500"
                            : bIdx === currentBeatIndex
                              ? "bg-zinc-200 scale-125 text-black font-bold"
                              : "bg-zinc-800 text-zinc-500"
                        }`}
                      >
                        <span className="text-xs font-bold">
                          {tapResult
                            ? tapResult.status === "perfect"
                              ? "✓"
                              : tapResult.status === "good"
                                ? "ok"
                                : "✗"
                            : bIdx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {/* Live score */}
                <div className="text-violet-400 font-bold text-lg">+{gameScore} XP</div>
                {/* TAP Button */}
                <button
                  onClick={handleUserTap}
                  className="w-full bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-90 active:scale-95 transition-all text-white font-bold py-5 px-4 rounded-2xl shadow-lg shadow-violet-900/40 flex flex-col items-center gap-1"
                >
                  <span className="text-xl uppercase tracking-widest">TAP!</span>
                  <span className="text-[10px] opacity-60 font-normal">Marque o tempo aqui</span>
                </button>
              </div>
            )}

            {/* ── FINISHED phase ── */}
            {gameState === "finished" && activeTab !== "genius" && (
              <div className="py-4 text-center space-y-5 relative z-10">
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto border ${gameAccuracy >= 80 ? "bg-violet-500/20 border-violet-500/40 text-violet-400" : "bg-orange-500/10 border-orange-500/30 text-orange-400"}`}
                >
                  <Trophy className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-xl text-white">TREINO CONCLUÍDO!</h4>
                  <p className="text-zinc-400 text-xs mt-1">
                    Salve seu progresso ou repita para melhorar.
                  </p>
                </div>

                {/* Results */}
                <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
                  <div className="bg-black/40 border border-white/5 rounded-2xl p-4">
                    <div
                      className={`text-2xl font-bold ${gameAccuracy >= 80 ? "text-green-400" : gameAccuracy >= 50 ? "text-yellow-400" : "text-red-400"}`}
                    >
                      {gameAccuracy}%
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-1">Precisão</div>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-2xl p-4">
                    <div className="text-2xl font-bold text-violet-400">+{gameScore}</div>
                    <div className="text-[10px] text-zinc-500 mt-1">XP Ganho</div>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-2xl p-4">
                    <div className="text-2xl font-bold text-blue-400">
                      {taps.filter((t) => t.status === "perfect").length}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-1">Perfeitos</div>
                  </div>
                </div>

                {isChallengeModeGame && gameAccuracy >= 60 && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl px-5 py-3 flex items-center gap-3">
                    <Zap className="w-5 h-5 text-yellow-400 shrink-0" />
                    <span className="text-yellow-400 text-sm font-bold">
                      Desafio do Dia completado! +500 XP bônus
                    </span>
                  </div>
                )}

                {/* Tap breakdown */}
                <div className="max-w-sm mx-auto text-left">
                  <span className="text-xs text-zinc-500 mb-2 block">Análise:</span>
                  <div className="flex gap-1.5 flex-wrap">
                    {taps.map((t, idx) => (
                      <span
                        key={idx}
                        className={`text-[9px] px-2 py-0.5 rounded font-medium border ${t.status === "perfect" ? "bg-green-500/10 text-green-400 border-green-500/20" : t.status === "good" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}
                      >
                        #{t.beat + 1} {t.status} ({t.diff > 0 ? `+${t.diff}` : t.diff}ms)
                      </span>
                    ))}
                    {taps.length === 0 && (
                      <span className="text-xs text-zinc-500 italic">Nenhum toque registrado.</span>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={() => startTraining(activeExercise, isChallengeModeGame)}
                    variant="outline"
                    className="flex-1 border-white/10 text-white hover:bg-white/5 rounded-xl gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Repetir
                  </Button>
                  <Button
                    onClick={saveResults}
                    className="flex-1 bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-2 font-bold shadow-lg shadow-violet-900/30"
                  >
                    Salvar e Sair
                  </Button>
                </div>
              </div>
            )}

            <div className="text-center text-[10px] text-zinc-600 border-t border-white/5 pt-4 mt-4">
              Perfeito ≤55ms · Bom ≤130ms · Atrasado/Adiantado ≤250ms
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
