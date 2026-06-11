import React, { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, RotateCcw, Activity, Ear, EyeOff, Trophy, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

type Phase = "idle" | "sync" | "blind" | "result" | "timeout";

export function PerceptionMode() {
  const [bpm, setBpm] = useState(100);
  const [phase, setPhase] = useState<Phase>("idle");
  const [syncBeat, setSyncBeat] = useState(0);
  const [blindTapsCount, setBlindTapsCount] = useState(0);
  
  // Results
  const [userBpm, setUserBpm] = useState(0);
  const [steadiness, setSteadiness] = useState(0); // 0-100%
  const [score, setScore] = useState(0); // 0-100
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<any>(null);
  const timeoutRef = useRef<any>(null);
  
  const phaseRef = useRef(phase);
  const tapsRef = useRef<number[]>([]);
  const tapFeedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  const playSound = (freq: number, type: OscillatorType = "sine", duration = 0.1) => {
    if (!audioCtxRef.current) return;
    const osc = audioCtxRef.current.createOscillator();
    const gainNode = audioCtxRef.current.createGain();
    
    osc.type = type;
    osc.frequency.value = freq;
    
    osc.connect(gainNode);
    gainNode.connect(audioCtxRef.current.destination);
    
    gainNode.gain.setValueAtTime(0.3, audioCtxRef.current.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + duration);
    
    osc.start();
    osc.stop(audioCtxRef.current.currentTime + duration);
  };

  const showTapFeedback = () => {
    if (tapFeedbackRef.current) {
      tapFeedbackRef.current.style.transform = "scale(1.2)";
      tapFeedbackRef.current.style.opacity = "1";
      setTimeout(() => {
        if (tapFeedbackRef.current) {
          tapFeedbackRef.current.style.transform = "scale(1)";
          tapFeedbackRef.current.style.opacity = "0";
        }
      }, 150);
    }
  };

  const startGame = () => {
    initAudio();
    setPhase("sync");
    setSyncBeat(0);
    setBlindTapsCount(0);
    tapsRef.current = [];
    
    const intervalMs = (60 / bpm) * 1000;
    let count = 0;
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    // Play first beat immediately
    playSound(1000, "square", 0.1);
    setSyncBeat(1);
    count++;
    
    timerRef.current = setInterval(() => {
      if (count < 8) {
        playSound(count % 4 === 0 ? 1000 : 800, "square", 0.1);
        count++;
        setSyncBeat(count);
      } else {
        // Switch to blind phase
        clearInterval(timerRef.current);
        setPhase("blind");
        startFailTimeout();
      }
    }, intervalMs);
  };

  const startFailTimeout = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const intervalMs = (60 / bpm) * 1000;
    // If user takes more than 3 beats to tap, they failed
    timeoutRef.current = setTimeout(() => {
      setPhase("timeout");
      toast.error("Você parou de bater! O teste foi cancelado.");
    }, intervalMs * 3);
  };

  const handleTap = useCallback(() => {
    const currentPhase = phaseRef.current;
    
    if (currentPhase === "idle" || currentPhase === "result" || currentPhase === "timeout") return;
    
    initAudio();
    showTapFeedback();

    if (currentPhase === "sync") {
      // Just visual feedback during sync, but we can play a tiny tick if they want
      playSound(300, "triangle", 0.05);
    } 
    else if (currentPhase === "blind") {
      // Silent tap, record time
      const now = Date.now();
      tapsRef.current.push(now);
      setBlindTapsCount(tapsRef.current.length);
      
      // Keep playing a tiny thud so they know the screen registered the touch
      playSound(150, "sine", 0.05);
      
      startFailTimeout(); // reset timeout
      
      if (tapsRef.current.length >= 16) {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        calculateResults();
      }
    }
  }, [bpm]);

  const calculateResults = () => {
    const taps = tapsRef.current;
    if (taps.length < 2) return;
    
    const intervals: number[] = [];
    for (let i = 1; i < taps.length; i++) {
      intervals.push(taps[i] - taps[i - 1]);
    }
    
    // Average Interval -> User BPM
    const sum = intervals.reduce((a, b) => a + b, 0);
    const avgInterval = sum / intervals.length;
    const calcUserBpm = 60000 / avgInterval;
    
    // Steadiness (Standard Deviation of intervals)
    const variance = intervals.reduce((acc, val) => acc + Math.pow(val - avgInterval, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);
    // Convert stdDev to a 0-100 score (if stdDev is 0, steadiness is 100. If stdDev > 100ms, steadiness drops)
    const steadinessScore = Math.max(0, 100 - (stdDev / avgInterval) * 200);
    
    // Accuracy (How close User BPM is to Target BPM)
    const bpmDiff = Math.abs(bpm - calcUserBpm);
    const accuracyScore = Math.max(0, 100 - (bpmDiff / bpm) * 200);
    
    // Final score combines both
    const finalScore = (steadinessScore * 0.6) + (accuracyScore * 0.4);
    
    setUserBpm(Math.round(calcUserBpm * 10) / 10);
    setSteadiness(Math.round(steadinessScore));
    setScore(Math.round(finalScore));
    setPhase("result");
  };

  // Keyboard and Touch listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        e.preventDefault();
        handleTap();
      }
    };

    const handlePointerDown = (e: TouchEvent | MouseEvent) => {
      if ((e.target as HTMLElement).closest('button')) return;
      if (phaseRef.current === "sync" || phaseRef.current === "blind") {
        e.preventDefault();
        handleTap();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("touchstart", handlePointerDown as EventListener, { passive: false });
    window.addEventListener("mousedown", handlePointerDown as EventListener);
    
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", handlePointerDown as EventListener);
      window.removeEventListener("mousedown", handlePointerDown as EventListener);
      if (timerRef.current) clearInterval(timerRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [handleTap]);

  return (
    <div className="flex flex-col items-center justify-center py-10 animate-fade-in w-full max-w-3xl mx-auto">
      
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-3 flex items-center justify-center gap-3">
          <Ear className="w-8 h-8 text-violet-400" /> Teste de Percepção
        </h2>
        <p className="text-zinc-400 text-sm max-w-lg mx-auto">
          O metrônomo vai tocar por 8 batidas para você sincronizar. Depois, haverá um "apagão" de áudio. 
          Você deve continuar batendo exatamente no mesmo andamento por mais 16 batidas.
        </p>
      </div>

      {/* Main Game Area */}
      <div 
        className={`relative w-full h-80 rounded-3xl border transition-all duration-700 flex flex-col items-center justify-center overflow-hidden
          ${phase === "idle" ? "bg-[#0b0f26] border-white/10" : ""}
          ${phase === "sync" ? "bg-violet-900/20 border-violet-500/50" : ""}
          ${phase === "blind" ? "bg-black border-zinc-800" : ""}
          ${phase === "result" || phase === "timeout" ? "bg-[#0b0f26] border-white/10" : ""}
        `}
      >
        {/* Visual Tap Indicator */}
        <div 
          ref={tapFeedbackRef}
          className="absolute inset-0 bg-white/10 opacity-0 pointer-events-none transition-all duration-150 rounded-3xl"
        />

        {phase === "idle" && (
          <div className="flex flex-col items-center z-10">
            <div className="text-6xl font-bold text-white mb-2">{bpm} <span className="text-2xl text-zinc-500">BPM</span></div>
            <Slider 
              value={[bpm]} 
              onValueChange={(val) => setBpm(val[0])} 
              min={60} max={180} step={5}
              className="w-64 mb-8"
            />
            <Button onClick={startGame} size="lg" className="bg-violet-600 hover:bg-violet-700 rounded-2xl gap-2 font-bold px-8 py-6 text-lg">
              <Play className="w-5 h-5 fill-current" /> Iniciar Teste
            </Button>
            <p className="text-xs text-zinc-500 mt-4">Aperte ESPAÇO ou toque na tela para jogar.</p>
          </div>
        )}

        {phase === "sync" && (
          <div className="flex flex-col items-center z-10 animate-fade-in">
            <Activity className="w-16 h-16 text-violet-400 mb-6 animate-pulse" />
            <h3 className="text-2xl font-bold text-white tracking-widest uppercase">Sincronize</h3>
            <p className="text-violet-300 font-medium mt-2">Batida {syncBeat} de 8</p>
            <div className="flex gap-2 mt-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className={`w-3 h-3 rounded-full transition-all ${i < syncBeat ? "bg-violet-500 scale-125" : "bg-white/10"}`} />
              ))}
            </div>
          </div>
        )}

        {phase === "blind" && (
          <div className="flex flex-col items-center z-10 animate-fade-in">
            <EyeOff className="w-16 h-16 text-zinc-700 mb-6" />
            <h3 className="text-2xl font-bold text-zinc-500 tracking-widest uppercase">Apagão! Continue...</h3>
            <p className="text-zinc-600 font-medium mt-2">Batida {blindTapsCount} de 16</p>
          </div>
        )}

        {phase === "timeout" && (
          <div className="flex flex-col items-center z-10 animate-fade-in">
            <AlertTriangle className="w-16 h-16 text-red-500 mb-4" />
            <h3 className="text-2xl font-bold text-white mb-2">Tempo Esgotado</h3>
            <p className="text-zinc-400 mb-6">Você parou de bater no meio do teste.</p>
            <Button onClick={() => setPhase("idle")} variant="outline" className="rounded-2xl border-white/10 text-white">
              <RotateCcw className="w-4 h-4 mr-2" /> Tentar Novamente
            </Button>
          </div>
        )}

        {phase === "result" && (
          <div className="flex flex-col items-center z-10 animate-slide-up w-full px-8">
            <div className="flex items-center gap-3 mb-6">
              <Trophy className={`w-8 h-8 ${score >= 80 ? "text-yellow-400" : score >= 50 ? "text-zinc-300" : "text-red-400"}`} />
              <h3 className="text-3xl font-bold text-white">Pontuação: {score}</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4 w-full max-w-md mb-8">
              <div className="bg-black/40 border border-white/5 rounded-2xl p-4 text-center">
                <div className="text-sm text-zinc-500 mb-1">Seu Tempo (Alvo: {bpm})</div>
                <div className={`text-2xl font-bold ${Math.abs(userBpm - bpm) <= 2 ? "text-green-400" : Math.abs(userBpm - bpm) <= 5 ? "text-yellow-400" : "text-red-400"}`}>
                  {userBpm} <span className="text-sm">BPM</span>
                </div>
              </div>
              <div className="bg-black/40 border border-white/5 rounded-2xl p-4 text-center">
                <div className="text-sm text-zinc-500 mb-1">Estabilidade</div>
                <div className="text-2xl font-bold text-violet-400">
                  {steadiness}%
                </div>
              </div>
            </div>

            <Button onClick={() => setPhase("idle")} className="bg-white/10 hover:bg-white/20 text-white rounded-2xl border border-white/5">
              <RotateCcw className="w-4 h-4 mr-2" /> Jogar Novamente
            </Button>
          </div>
        )}
      </div>

    </div>
  );
}
