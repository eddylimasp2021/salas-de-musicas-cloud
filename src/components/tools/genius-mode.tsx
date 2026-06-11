import React, { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Play,
  RotateCcw,
  Volume2,
  Trophy,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

// Game configurations
const PADS = [
  {
    id: 0,
    colorClass: "bg-green-500",
    shadowClass: "shadow-[0_0_30px_rgba(34,197,94,0.6)]",
    note: 329.63,
    key: "ArrowUp",
    icon: <ArrowUp className="w-6 h-6 text-black/40" />,
  }, // Green
  {
    id: 1,
    colorClass: "bg-yellow-400",
    shadowClass: "shadow-[0_0_30px_rgba(250,204,21,0.6)]",
    note: 277.18,
    key: "ArrowRight",
    icon: <ArrowRight className="w-6 h-6 text-black/40" />,
  }, // Yellow
  {
    id: 2,
    colorClass: "bg-blue-500",
    shadowClass: "shadow-[0_0_30px_rgba(59,130,246,0.6)]",
    note: 220.0,
    key: "ArrowDown",
    icon: <ArrowDown className="w-6 h-6 text-black/40" />,
  }, // Blue
  {
    id: 3,
    colorClass: "bg-red-500",
    shadowClass: "shadow-[0_0_30px_rgba(239,68,68,0.6)]",
    note: 440.0,
    key: "ArrowLeft",
    icon: <ArrowLeft className="w-6 h-6 text-black/40" />,
  }, // Red
];

type GamePhase = "idle" | "countdown" | "watch" | "play" | "gameover";

export function GeniusMode() {
  const [bpm, setBpm] = useState(100);
  const [phase, setPhase] = useState<GamePhase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  // Audio Context
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<any>(null);

  // Game refs to avoid stale closures in event listeners and intervals
  const phaseRef = useRef(phase);
  const sequenceRef = useRef(sequence);
  const userIndexRef = useRef(0);
  const playbackIndexRef = useRef(0);
  const countdownRef = useRef(0);
  const lastBeatTimeRef = useRef(0);
  const expectedBeatTimesRef = useRef<number[]>([]);
  const isDemoRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
    sequenceRef.current = sequence;
  }, [phase, sequence]);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  const playSound = (freq: number, type: OscillatorType = "sine", duration = 0.3) => {
    if (!audioCtxRef.current) return;
    const osc = audioCtxRef.current.createOscillator();
    const gainNode = audioCtxRef.current.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    osc.connect(gainNode);
    gainNode.connect(audioCtxRef.current.destination);

    gainNode.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + duration);

    osc.start();
    osc.stop(audioCtxRef.current.currentTime + duration);
  };

  const playMetronomeClick = (isAccent = false) => {
    playSound(isAccent ? 1200 : 800, "square", 0.05);
  };

  const startGame = (isDemo = false) => {
    isDemoRef.current = isDemo;
    initAudio();
    const firstPad = Math.floor(Math.random() * 4);
    setSequence([firstPad]);
    sequenceRef.current = [firstPad];
    setScore(0);
    startRound();
  };

  const startRound = () => {
    setPhase("countdown");
    phaseRef.current = "countdown";
    countdownRef.current = 4; // 4 beats of metronome before watch phase
    playbackIndexRef.current = 0;
    userIndexRef.current = 0;
    setActivePad(null);

    const intervalMs = (60 / bpm) * 1000;

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      gameTick();
    }, intervalMs);
  };

  const gameTick = () => {
    const currentPhase = phaseRef.current;

    // Always play metronome tick
    playMetronomeClick();

    if (currentPhase === "countdown") {
      countdownRef.current -= 1;
      if (countdownRef.current <= 0) {
        setPhase("watch");
        phaseRef.current = "watch";
      }
    } else if (currentPhase === "watch") {
      const idx = playbackIndexRef.current;
      const seq = sequenceRef.current;

      if (idx < seq.length) {
        // Light up pad
        const padId = seq[idx];
        setActivePad(padId);
        playSound(PADS[padId].note, "triangle", 0.4);

        // Turn off light shortly after
        setTimeout(() => setActivePad(null), (60 / bpm) * 1000 * 0.5);

        playbackIndexRef.current += 1;
      } else {
        // Finished playing sequence, wait one beat then switch to play
        setPhase("play");
        phaseRef.current = "play";
        setActivePad(null);

        // Setup expected times for the user's turn
        const intervalMs = (60 / bpm) * 1000;
        const now = Date.now();
        expectedBeatTimesRef.current = Array.from({ length: seq.length }).map(
          (_, i) => now + (i + 1) * intervalMs,
        );

        if (isDemoRef.current) {
          expectedBeatTimesRef.current.forEach((time, index) => {
            const padId = seq[index];
            // Simulate perfect click just 50ms after the exact expected beat
            const delay = time - now + 50;
            setTimeout(() => {
              if (phaseRef.current === "play" && isDemoRef.current) {
                handlePadClick(padId);
              }
            }, delay);
          });
        }
      }
    } else if (currentPhase === "play") {
      // In play phase, the metronome just ticks.
      // We check if the user missed a beat.
      const seq = sequenceRef.current;
      const userIdx = userIndexRef.current;
      const now = Date.now();

      if (userIdx < seq.length) {
        const expectedTime = expectedBeatTimesRef.current[userIdx];
        if (now > expectedTime + 400) {
          // Missed the time window entirely
          handleGameOver("Você perdeu o compasso!");
        }
      }
    }
  };

  const handlePadClick = useCallback(
    (padId: number) => {
      if (phaseRef.current !== "play") return;
      initAudio();

      const seq = sequenceRef.current;
      const userIdx = userIndexRef.current;
      const expectedPad = seq[userIdx];
      const expectedTime = expectedBeatTimesRef.current[userIdx];
      const now = Date.now();

      // Check timing
      const timeDiff = Math.abs(now - expectedTime);
      const tolerance = 350; // ms tolerance

      if (timeDiff > tolerance) {
        handleGameOver("Fora do tempo! Aperte junto com o metrônomo.");
        return;
      }

      if (padId !== expectedPad) {
        handleGameOver("Cor errada!");
        return;
      }

      // Correct!
      playSound(PADS[padId].note, "triangle", 0.4);
      setActivePad(padId);
      setTimeout(() => setActivePad(null), 200);

      userIndexRef.current += 1;

      if (userIndexRef.current >= seq.length) {
        // Round won
        setPhase("countdown"); // wait before next round
        phaseRef.current = "countdown";
        setScore(seq.length);
        if (seq.length > highScore) setHighScore(seq.length);

        toast.success("Boa! Preparando próxima rodada...");

        // Add next note
        const nextSeq = [...seq, Math.floor(Math.random() * 4)];
        setSequence(nextSeq);
        sequenceRef.current = nextSeq;

        // The gameTick interval is still running, so it will naturally handle the countdown.
        countdownRef.current = 2; // 2 beats pause before watching again
        playbackIndexRef.current = 0;
        userIndexRef.current = 0;
      }
    },
    [bpm, highScore],
  );

  const handleGameOver = (reason: string) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase("gameover");
    phaseRef.current = "gameover";
    setActivePad(null);
    playSound(150, "sawtooth", 0.8);
    toast.error(`Game Over: ${reason}`);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== "play") return;
      const pad = PADS.find((p) => p.key === e.key);
      if (pad) {
        e.preventDefault();
        handlePadClick(pad.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePadClick]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-4 py-8 animate-fade-in w-full max-w-4xl mx-auto">
      {/* Header / Stats */}
      <div className="w-full flex justify-between items-center mb-8 px-6 py-4 bg-black/20 rounded-2xl border border-white/5">
        <div className="flex flex-col">
          <span className="text-zinc-400 text-sm">Pontuação</span>
          <span className="text-3xl font-bold font-display text-white">{score}</span>
        </div>

        {phase === "idle" || phase === "gameover" ? (
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm text-zinc-400">Velocidade (BPM)</span>
            <div className="flex items-center gap-4">
              <span className="text-xs">{bpm}</span>
              <Slider
                value={[bpm]}
                onValueChange={(val) => setBpm(val[0])}
                min={60}
                max={180}
                step={5}
                className="w-32"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <span className="text-sm text-zinc-400 uppercase tracking-widest font-semibold mb-1">
              Fase
            </span>
            {phase === "countdown" && (
              <span className="text-yellow-400 font-bold animate-pulse">PREPARE-SE</span>
            )}
            {phase === "watch" && (
              <span className="text-blue-400 font-bold animate-pulse">MEMORIZE</span>
            )}
            {phase === "play" && (
              <span className="text-green-400 font-bold animate-pulse">SUA VEZ (NO TEMPO!)</span>
            )}
          </div>
        )}

        <div className="flex flex-col items-end">
          <span className="text-zinc-400 text-sm">Recorde</span>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <span className="text-3xl font-bold font-display text-white">{highScore}</span>
          </div>
        </div>
      </div>

      {/* 3D Simon Game Board */}
      <div className="relative w-[320px] h-[320px] md:w-[450px] md:h-[450px] bg-zinc-900 rounded-full p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-8 border-zinc-800 flex items-center justify-center">
        {/* The 4 pads */}
        <div className="grid grid-cols-2 grid-rows-2 gap-4 w-full h-full relative z-10">
          {/* Top Left - Green */}
          <button
            onClick={() => handlePadClick(0)}
            className={`
              rounded-tl-full transition-all duration-75 
              ${PADS[0].colorClass} 
              ${activePad === 0 ? `brightness-150 ${PADS[0].shadowClass} scale-[0.98]` : "brightness-75 opacity-80 hover:brightness-100"}
              border-t-4 border-l-4 border-white/20
              flex items-center justify-center
            `}
          >
            {PADS[0].icon}
          </button>

          {/* Top Right - Yellow */}
          <button
            onClick={() => handlePadClick(1)}
            className={`
              rounded-tr-full transition-all duration-75 
              ${PADS[1].colorClass} 
              ${activePad === 1 ? `brightness-150 ${PADS[1].shadowClass} scale-[0.98]` : "brightness-75 opacity-80 hover:brightness-100"}
              border-t-4 border-r-4 border-white/20
              flex items-center justify-center
            `}
          >
            {PADS[1].icon}
          </button>

          {/* Bottom Left - Red (Note: array index 3 is Red, but layout wise let's put Blue in bottom-left and Red in bottom-right to match image or array. Let's match array.) */}
          <button
            onClick={() => handlePadClick(3)}
            className={`
              rounded-bl-full transition-all duration-75 
              ${PADS[3].colorClass} 
              ${activePad === 3 ? `brightness-150 ${PADS[3].shadowClass} scale-[0.98]` : "brightness-75 opacity-80 hover:brightness-100"}
              border-b-4 border-l-4 border-white/20
              flex items-center justify-center
            `}
          >
            {PADS[3].icon}
          </button>

          {/* Bottom Right - Blue */}
          <button
            onClick={() => handlePadClick(2)}
            className={`
              rounded-br-full transition-all duration-75 
              ${PADS[2].colorClass} 
              ${activePad === 2 ? `brightness-150 ${PADS[2].shadowClass} scale-[0.98]` : "brightness-75 opacity-80 hover:brightness-100"}
              border-b-4 border-r-4 border-white/20
              flex items-center justify-center
            `}
          >
            {PADS[2].icon}
          </button>
        </div>

        {/* Center Console */}
        <div className="absolute inset-0 m-auto w-[120px] h-[120px] md:w-[160px] md:h-[160px] bg-zinc-800 rounded-full z-20 shadow-[inset_0_5px_20px_rgba(0,0,0,0.5)] border-[6px] border-zinc-900 flex flex-col items-center justify-center">
          <div className="text-zinc-500 font-display font-black tracking-widest text-lg md:text-xl mb-2 drop-shadow-md">
            GENIUS
          </div>

          {phase === "idle" || phase === "gameover" ? (
            <div className="flex gap-2">
              <Button
                onClick={() => startGame(false)}
                size="lg"
                className="rounded-full w-14 h-14 md:w-16 md:h-16 bg-red-600 hover:bg-red-500 border-4 border-zinc-900 shadow-[0_0_15px_rgba(220,38,38,0.5)] flex items-center justify-center"
              >
                <Play className="w-6 h-6 md:w-8 md:h-8 text-white ml-1" fill="currentColor" />
              </Button>
              <Button
                onClick={() => startGame(true)}
                title="Demonstração Automática"
                variant="outline"
                size="lg"
                className="rounded-full w-14 h-14 md:w-16 md:h-16 bg-zinc-800 hover:bg-zinc-700 border-4 border-zinc-900 shadow-[0_0_15px_rgba(255,255,255,0.1)] flex items-center justify-center text-xl md:text-2xl"
              >
                🤖
              </Button>
            </div>
          ) : (
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-zinc-900/50 border-4 border-zinc-900 flex items-center justify-center animate-pulse">
              <Volume2 className="w-8 h-8 text-zinc-500" />
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-12 text-center max-w-lg text-zinc-400">
        <h3 className="text-white font-bold mb-2">Como Jogar</h3>
        <p className="text-sm mb-4">
          Aperte o botão <strong>Iniciar</strong>. O jogo vai piscar uma sequência de cores no tempo
          do metrônomo. Quando for sua vez, repita a sequência <strong>exatamente no ritmo</strong>{" "}
          das batidas.
        </p>
        <p className="text-xs bg-zinc-900 py-2 px-4 rounded-xl border border-white/5 inline-block">
          Dica: Use as setas do teclado para ser mais rápido! (↑ Verde, → Amarelo, ↓ Azul, ←
          Vermelho)
        </p>
      </div>
    </div>
  );
}
