import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { SoundfontEngine } from "@/lib/soundfont-engine";

interface VirtualDrumsProps {
  title: string;
  description: React.ReactNode;
}

export function VirtualDrums({ title, description }: VirtualDrumsProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [activePad, setActivePad] = useState<string | null>(null);

  useEffect(() => {
    const newEngine = new SoundfontEngine('drums');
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
        'a': 'bass',
        's': 'snare-drum',
        'd': 'hihat-closed', // hihat
        'f': 'tom1',
        'g': 'tom2',
        'h': 'floor-tom',
        'j': 'crash',
        'k': 'ride',
        'x': 'snare-stick',
        'c': 'hihat-foot',
        'v': 'hihat-open'
      };

      const padId = keyMap[e.key.toLowerCase()];
      if (padId) {
        if (padId === 'hihat-closed') {
          playPad('hihat');
        } else {
          playPad(padId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [engine]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full bg-zinc-100 p-2 rounded-md">
        <Button variant="outline" className="bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium">
          Mostrar Teclas
        </Button>
      </div>

      <div className="w-full bg-[#333] p-12 rounded-xl shadow-2xl border-4 border-[#222] relative mb-12 flex justify-center items-center overflow-hidden">
        
        {/* Background glow for atmosphere */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/20 to-black/40 pointer-events-none"></div>

        <div className="relative w-full max-w-3xl aspect-[16/9] flex items-center justify-center">
          
          {/* CRASH CYMBAL */}
          <div 
            onClick={() => playPad('crash')}
            className={`absolute top-[10%] left-[10%] w-[25%] h-[40%] rounded-full bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-600 border border-yellow-700 shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center ${activePad === 'crash' ? 'scale-95 brightness-125' : 'hover:brightness-110'}`}
            style={{boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5), 0 10px 20px rgba(0,0,0,0.5)'}}
          >
            <div className="w-1/4 h-1/4 rounded-full bg-yellow-900 opacity-20"></div>
            <div className="absolute text-yellow-900/50 font-bold text-xl">CRASH</div>
          </div>

          {/* RIDE CYMBAL */}
          <div 
            onClick={() => playPad('ride')}
            className={`absolute top-[15%] right-[10%] w-[30%] h-[45%] rounded-full bg-gradient-to-br from-yellow-200 via-yellow-500 to-yellow-700 border border-yellow-800 shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center ${activePad === 'ride' ? 'scale-95 brightness-125' : 'hover:brightness-110'}`}
            style={{boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5), 0 10px 20px rgba(0,0,0,0.5)'}}
          >
            <div className="w-1/5 h-1/5 rounded-full bg-yellow-900 opacity-20"></div>
            <div className="absolute text-yellow-900/50 font-bold text-xl">RIDE</div>
          </div>

          {/* HI-HAT */}
          <div 
            onClick={() => playPad('hihat')}
            className={`absolute top-[35%] left-[0%] w-[20%] h-[30%] rounded-full bg-gradient-to-br from-yellow-100 via-yellow-400 to-yellow-600 border border-yellow-700 shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center ${activePad === 'hihat' ? 'scale-95 brightness-125' : 'hover:brightness-110'}`}
            style={{boxShadow: 'inset 0 0 15px rgba(0,0,0,0.4), 0 8px 15px rgba(0,0,0,0.4)'}}
          >
             <div className="w-1/4 h-1/4 rounded-full bg-yellow-900 opacity-20"></div>
             <div className="absolute text-yellow-900/50 font-bold text-sm">HI-HAT</div>
          </div>

          {/* TOM 1 */}
          <div 
            onClick={() => playPad('tom1')}
            className={`absolute top-[25%] left-[30%] w-[20%] h-[25%] rounded-full bg-gradient-to-b from-gray-100 to-gray-400 border-[8px] border-[#555] shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center ${activePad === 'tom1' ? 'scale-95 brightness-90' : 'hover:brightness-110'}`}
          >
            <div className="absolute text-gray-500 font-bold text-sm">TOM 1</div>
          </div>

          {/* TOM 2 */}
          <div 
            onClick={() => playPad('tom2')}
            className={`absolute top-[25%] right-[30%] w-[22%] h-[28%] rounded-full bg-gradient-to-b from-gray-100 to-gray-400 border-[8px] border-[#555] shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center ${activePad === 'tom2' ? 'scale-95 brightness-90' : 'hover:brightness-110'}`}
          >
            <div className="absolute text-gray-500 font-bold text-sm">TOM 2</div>
          </div>

          {/* FLOOR TOM */}
          <div 
            onClick={() => playPad('floor-tom')}
            className={`absolute bottom-[10%] right-[15%] w-[25%] h-[35%] rounded-full bg-gradient-to-b from-gray-100 to-gray-400 border-[10px] border-[#444] shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center ${activePad === 'floor-tom' ? 'scale-95 brightness-90' : 'hover:brightness-110'}`}
          >
            <div className="absolute text-gray-500 font-bold text-lg">FLOOR TOM</div>
          </div>

          {/* SNARE DRUM */}
          <div 
            onClick={() => playPad('snare-drum')}
            className={`absolute bottom-[15%] left-[20%] w-[25%] h-[30%] rounded-full bg-gradient-to-b from-white to-gray-300 border-[10px] border-zinc-200 shadow-xl cursor-pointer transition-transform duration-75 flex items-center justify-center z-10 ${activePad === 'snare-drum' ? 'scale-95 brightness-90' : 'hover:brightness-110'}`}
            style={{boxShadow: '0 15px 30px rgba(0,0,0,0.6)'}}
          >
            <div className="absolute text-gray-400 font-bold text-lg">SNARE</div>
          </div>

          {/* BASS DRUM (KICK) */}
          <div 
            onClick={() => playPad('bass')}
            className={`absolute bottom-[0%] left-[50%] -translate-x-1/2 w-[35%] h-[45%] rounded-full bg-gradient-to-b from-black to-zinc-900 border-[12px] border-zinc-800 shadow-2xl cursor-pointer transition-transform duration-75 flex items-center justify-center z-0 ${activePad === 'bass' ? 'scale-95 brightness-150' : 'hover:brightness-125'}`}
            style={{boxShadow: 'inset 0 0 50px rgba(255,255,255,0.1), 0 20px 40px rgba(0,0,0,0.8)'}}
          >
            <div className="w-[60%] h-[60%] rounded-full border-2 border-zinc-700 opacity-30 flex items-center justify-center">
               <div className="text-zinc-600 font-black text-2xl tracking-widest">KICK</div>
            </div>
          </div>

        </div>

      </div>

      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm w-full text-gray-700">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">{title}</h2>
        {description}
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-gray-50 p-4 rounded-md">
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">A</kbd> Bumbo</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">S</kbd> Caixa</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">D</kbd> Chimbal</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">F</kbd> Tom 1</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">G</kbd> Tom 2</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">H</kbd> Surdo</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">J</kbd> Prato Ataque</div>
          <div><kbd className="bg-white px-2 py-1 border rounded shadow-sm mr-2">K</kbd> Prato Condução</div>
        </div>
      </div>
    </div>
  );
}
