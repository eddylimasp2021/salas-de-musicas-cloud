import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Music2, Play, Square, Settings2, Activity, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/tools/metronome")({
  head: () => ({ meta: [{ title: "Metrônomo · Sonata" }] }),
  component: MetronomePage,
});

function MetronomePage() {
  const [bpm, setBpm] = useState(120);
  const [isPlaying, setIsPlaying] = useState(false);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState(4);
  const [currentBeat, setCurrentBeat] = useState(0);

  // Web Audio API refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef(0);
  const currentBeatRef = useRef(0);
  const timerIDRef = useRef<number | null>(null);
  const scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)
  const lookahead = 25; // How frequently to call scheduling function (ms)

  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume();
    }
  };

  const playClick = (time: number, isDownbeat: boolean) => {
    if (!audioContextRef.current) return;

    const osc = audioContextRef.current.createOscillator();
    const gainNode = audioContextRef.current.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioContextRef.current.destination);

    // Higher pitch for the downbeat (first beat of the measure)
    osc.frequency.value = isDownbeat ? 880 : 440;

    // Envelope for a sharp click
    gainNode.gain.setValueAtTime(1, time);
    gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    osc.start(time);
    osc.stop(time + 0.1);
  };

  const scheduler = useCallback(() => {
    if (!audioContextRef.current) return;

    // While there are notes that will need to play before the next interval,
    // schedule them and advance the pointer.
    while (nextNoteTimeRef.current < audioContextRef.current.currentTime + scheduleAheadTime) {
      // Set UI state (might lag slightly behind audio, but ok for visual)
      const beat = currentBeatRef.current;
      const timeUntilNote = nextNoteTimeRef.current - audioContextRef.current.currentTime;
      setTimeout(() => setCurrentBeat(beat), Math.max(0, timeUntilNote * 1000));

      playClick(nextNoteTimeRef.current, beat === 0);

      // Advance time and beat
      const secondsPerBeat = 60.0 / bpm;
      nextNoteTimeRef.current += secondsPerBeat;
      currentBeatRef.current = (currentBeatRef.current + 1) % beatsPerMeasure;
    }
    timerIDRef.current = window.setTimeout(scheduler, lookahead);
  }, [bpm, beatsPerMeasure]);

  useEffect(() => {
    if (isPlaying) {
      initAudio();
      if (audioContextRef.current) {
        // Start playing immediately
        nextNoteTimeRef.current = audioContextRef.current.currentTime + 0.05;
        currentBeatRef.current = 0;
        scheduler();
      }
    } else {
      if (timerIDRef.current !== null) {
        window.clearTimeout(timerIDRef.current);
        timerIDRef.current = null;
      }
      setCurrentBeat(0);
    }

    return () => {
      if (timerIDRef.current !== null) {
        window.clearTimeout(timerIDRef.current);
      }
    };
  }, [isPlaying, scheduler]);

  // Restart logic if BPM changes while playing
  useEffect(() => {
    if (isPlaying && audioContextRef.current) {
      // Just keep playing, scheduler will naturally adapt to the new BPM reference
      // but if we wanted an instant update, we'd clear and restart.
    }
  }, [bpm]);

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background sticky top-0 z-40">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Ferramentas Musicais</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-12">
        <Card className="border-2 border-primary/10 shadow-xl shadow-primary/5">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
              <Activity className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="font-display text-3xl">Metrônomo Profissional</CardTitle>
            <CardDescription>Estude no tempo certo com precisão digital.</CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="text-center mb-10">
              <div className="text-7xl font-display font-bold text-gradient inline-block">
                {bpm}
              </div>
              <div className="text-muted-foreground uppercase tracking-widest font-semibold mt-1">
                BPM
              </div>
            </div>

            <div className="flex items-center gap-4 mb-10">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setBpm((b) => Math.max(30, b - 1))}
                className="h-12 w-12 rounded-full flex-shrink-0"
              >
                -
              </Button>
              <Slider
                value={[bpm]}
                min={30}
                max={280}
                step={1}
                onValueChange={(val) => setBpm(val[0])}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setBpm((b) => Math.min(280, b + 1))}
                className="h-12 w-12 rounded-full flex-shrink-0"
              >
                +
              </Button>
            </div>

            <div className="flex justify-center gap-3 mb-10">
              {Array.from({ length: beatsPerMeasure }).map((_, i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full transition-all duration-100 ${
                    !isPlaying
                      ? "bg-muted"
                      : i === currentBeat
                        ? i === 0
                          ? "bg-primary scale-125 shadow-[0_0_15px_rgba(var(--primary),0.5)]"
                          : "bg-primary/60 scale-110"
                        : "bg-muted"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between border-t pt-6">
              <div className="space-y-1">
                <div className="text-sm font-medium">Compasso</div>
                <div className="flex items-center gap-2">
                  {[2, 3, 4, 5, 6, 7].map((beat) => (
                    <button
                      key={beat}
                      onClick={() => setBeatsPerMeasure(beat)}
                      className={`w-8 h-8 rounded-md text-sm font-semibold transition-colors ${
                        beatsPerMeasure === beat
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {beat}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                size="lg"
                onClick={() => setIsPlaying(!isPlaying)}
                className={`h-16 px-8 rounded-full font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                  isPlaying ? "bg-red-500 hover:bg-red-600 shadow-red-500/25" : ""
                }`}
              >
                {isPlaying ? (
                  <>
                    <Square className="mr-2 h-6 w-6 fill-current" /> Parar
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-6 w-6 fill-current" /> Iniciar
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
