import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SoundfontEngine } from "@/lib/soundfont-engine";

interface VirtualDrumsProps {
  title: string;
  description: React.ReactNode;
}

export function VirtualDrums({ title, description }: VirtualDrumsProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [activePad, setActivePad] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(true);

  useEffect(() => {
    const newEngine = new SoundfontEngine("drums");
    setEngine(newEngine);
    return () => {
      // cleanup
    };
  }, []);

  const playPad = (padId: string) => {
    if (!engine) return;
    setActivePad(padId);
    engine.playNote(0, padId);
    setTimeout(() => setActivePad(null), 150);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      const keyMap: Record<string, string> = {
        a: "bass",
        s: "snare-drum",
        d: "hihat-closed", // hihat
        f: "tom1",
        g: "tom2",
        h: "floor-tom",
        j: "crash",
        k: "ride",
        x: "snare-stick",
        c: "hihat-foot",
        v: "hihat-open",
      };

      const padId = keyMap[e.key.toLowerCase()];
      if (padId) {
        if (padId === "hihat-closed") {
          playPad("hihat");
        } else {
          playPad(padId);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [engine]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full bg-zinc-100 p-2 rounded-md">
        <Button
          variant="outline"
          className="bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
          onClick={() => toast("Kits de bateria alternativos (Rock, Jazz, Eletrônica) estarão disponíveis em breve!")}
        >
          Bateria
        </Button>
        <Button
          variant={showShortcuts ? "default" : "outline"}
          className={
            showShortcuts
              ? "bg-blue-600 hover:bg-blue-700 text-white font-medium"
              : "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
          }
          onClick={() => setShowShortcuts(!showShortcuts)}
        >
          Mostrar atalhos
        </Button>
      </div>

      <div className="w-full relative mb-12 flex justify-center items-center">
        <div className="relative w-full max-w-4xl">
          <img
            src="/images/drum-kit-standard.png"
            alt="Virtual Drum Kit"
            className="w-full h-auto pointer-events-none select-none"
            style={{
              filter: "drop-shadow(0 10px 15px rgba(0,0,0,0.1))",
            }}
          />

          {/* Hit Zones Overlay */}
          <div className="absolute inset-0">
            {/* Crash Cymbal */}
            <div
              onClick={() => playPad("crash")}
              className={`absolute top-[15%] left-[15%] w-[18%] h-[15%] rounded-[50%] cursor-pointer transition-colors duration-100 z-20 ${activePad === "crash" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Hi-Hat */}
            <div
              onClick={() => playPad("hihat")}
              className={`absolute top-[40%] left-[8%] w-[16%] h-[14%] rounded-[50%] cursor-pointer transition-colors duration-100 z-10 ${activePad === "hihat" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Snare */}
            <div
              onClick={() => playPad("snare-drum")}
              className={`absolute top-[50%] left-[25%] w-[16%] h-[16%] rounded-[50%] cursor-pointer transition-colors duration-100 z-30 ${activePad === "snare-drum" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Tom 1 */}
            <div
              onClick={() => playPad("tom1")}
              className={`absolute top-[30%] left-[34%] w-[14%] h-[16%] rounded-[50%] cursor-pointer transition-colors duration-100 z-20 ${activePad === "tom1" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Tom 2 */}
            <div
              onClick={() => playPad("tom2")}
              className={`absolute top-[30%] right-[34%] w-[14%] h-[16%] rounded-[50%] cursor-pointer transition-colors duration-100 z-20 ${activePad === "tom2" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Floor Tom */}
            <div
              onClick={() => playPad("floor-tom")}
              className={`absolute top-[52%] right-[19%] w-[18%] h-[24%] rounded-[50%] cursor-pointer transition-colors duration-100 z-20 ${activePad === "floor-tom" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Ride Cymbal */}
            <div
              onClick={() => playPad("ride")}
              className={`absolute top-[18%] right-[10%] w-[20%] h-[18%] rounded-[50%] cursor-pointer transition-colors duration-100 z-20 ${activePad === "ride" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
            {/* Kick / Bass Drum */}
            <div
              onClick={() => playPad("bass")}
              className={`absolute bottom-[10%] left-[38%] w-[24%] h-[35%] rounded-[50%] cursor-pointer transition-colors duration-100 z-10 ${activePad === "bass" ? "bg-white/30" : "hover:bg-white/10"}`}
            />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 w-full text-gray-700">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">{title}</h2>
        {description}
        {showShortcuts && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-gray-50 p-4 rounded-md">
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">A</kbd> Bumbo
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">S</kbd> Caixa
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">D</kbd> Chimbal
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">F</kbd> Tom 1
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">G</kbd> Tom 2
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">H</kbd> Surdo
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">J</kbd> Prato Ataque
            </div>
            <div>
              <kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">K</kbd> Prato Condução
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
