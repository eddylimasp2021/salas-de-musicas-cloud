import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Play, Pause, RotateCcw, Music, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import "abcjs/abcjs-audio.css";

// We import abcjs dynamically to avoid SSR issues if any, but since Vite handles it, we can just import.
import abcjs from "abcjs";

export const Route = createFileRoute("/tools/smart-player")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "Smart Player · Sonata" }] }),
  component: SmartPlayerPage,
});

// A sample ABC Notation (Blues riff in A)
const SAMPLE_ABC = `
X:1
T:Blues Riff (Exemplo)
M:4/4
L:1/8
Q:1/4=120
K:A
"A7" A,C E^D E2 z2 | A,C E^D E2 z2 | "D7" D,F, A,^G, A,2 z2 | "A7" A,C E^D E2 z2 |
"E7" E,G, B,^A, B,2 z2 | "D7" D,F, A,^G, A,2 z2 | "A7" A,C E^D E2 z2 | E,8 |]
`;

function SmartPlayerPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const paperRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [synthControl, setSynthControl] = useState<any>(null);

  useEffect(() => {
    if (!paperRef.current) return;

    // 1. Render Visual Sheet Music
    const visualObj = abcjs.renderAbc(paperRef.current, SAMPLE_ABC, {
      responsive: "resize",
      add_classes: true,
      foregroundColor: "#e2e8f0", // tailwind slate-200
    })[0];

    // 2. Setup Synth and Audio Controls
    if (abcjs.synth.supportsAudio()) {
      const synth = new abcjs.synth.SynthController();
      synth.load("#audio-controls", null, {
        displayLoop: true,
        displayRestart: true,
        displayPlay: true,
        displayProgress: true,
        displayWarp: true,
      });

      setSynthControl(synth);

      const createAudio = new abcjs.synth.CreateSynth();
      createAudio.init({ visualObj: visualObj }).then(() => {
        synth.setTune(visualObj, false, { chordsOff: false }).then(() => {
          // Ready
        });
      });
    }
  }, []);

  // Custom CSS for ABCJS to match dark theme
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      .abcjs-note { fill: #e2e8f0; }
      .abcjs-staff { fill: #94a3b8; }
      .abcjs-cursor { fill: #6366f1; opacity: 0.5; }
      .abcjs-audio-container { background: transparent !important; color: white !important; }
      .abcjs-btn { fill: white !important; }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* HEADER */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate({ to: "/dashboard", search: { school: search.school } })}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                <Music className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold">
                Smart Player
                <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full ml-2 align-middle border border-amber-500/30">
                  PREMIUM
                </span>
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-8 flex flex-col gap-6">
        {/* INFO CARD */}
        <div className="bg-[#0b0f26] border border-white/5 rounded-3xl p-6 md:p-8 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold font-display text-white">Blues Riff (Exemplo)</h2>
            <p className="text-zinc-400 mt-1">
              Acompanhe a partitura iterativa. O áudio é sincronizado com o cursor.
            </p>
          </div>
          <Button
            variant="outline"
            className="border-white/10 hover:bg-white/5 text-zinc-300 gap-2 rounded-xl"
          >
            <Download className="w-4 h-4" /> Exportar PDF
          </Button>
        </div>

        {/* SHEET MUSIC VIEWER */}
        <div className="bg-zinc-900 border border-white/10 rounded-3xl p-8 overflow-x-auto shadow-2xl relative min-h-[300px]">
          <div ref={paperRef} id="paper" className="w-full" />
        </div>

        {/* CONTROLS */}
        <div className="bg-black/40 border border-white/5 rounded-3xl p-6 backdrop-blur-md">
          <div id="audio-controls" ref={audioRef} className="w-full"></div>

          {/* Fallback styling info */}
          <div className="mt-4 text-center text-xs text-zinc-500 font-mono">
            Dica: Use os controles acima para diminuir a velocidade, repetir o compasso ou alterar o
            tom.
          </div>
        </div>
      </main>
    </div>
  );
}
