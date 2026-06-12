import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { SoundfontEngine } from "@/lib/soundfont-engine";

interface VirtualGlockenspielProps {
  title: string;
  description: React.ReactNode;
}

const noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const getNoteData = (midi: number) => {
  const noteClass = midi % 12;
  const isAccidental = [1, 3, 6, 8, 10].includes(noteClass);
  const name = noteNames[noteClass];
  const octave = Math.floor(midi / 12) - 1;
  return { midi, name, octave, isAccidental };
};

export function VirtualGlockenspiel({ title, description }: VirtualGlockenspielProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    const newEngine = new SoundfontEngine("glockenspiel");
    setEngine(newEngine);
    return () => {
      // cleanup
    };
  }, []);

  const playNote = (midi: number) => {
    if (!engine) return;
    setActiveNotes((prev) => new Set(prev).add(midi));
    engine.playNote(midi, midi.toString());
    setTimeout(() => {
      setActiveNotes((prev) => {
        const next = new Set(prev);
        next.delete(midi);
        return next;
      });
      engine.stopNote(midi.toString(), 1.5); // Glockenspiel rings longer
    }, 400);
  };

  // MIDI 72 (C5) to 108 (C8)
  const allNotes = Array.from({ length: 108 - 72 + 1 }, (_, i) => getNoteData(72 + i));
  const naturals = allNotes.filter((n) => !n.isAccidental);
  const accidentals = allNotes.filter((n) => n.isAccidental);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full bg-zinc-100 p-2 rounded-md">
        <Button
          variant={showNotes ? "default" : "outline"}
          className={
            showNotes
              ? "bg-blue-600 hover:bg-blue-700 text-white font-medium"
              : "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
          }
          onClick={() => setShowNotes(!showNotes)}
        >
          Mostrar Notas
        </Button>
      </div>

      <div className="w-full bg-[#1c2a33] p-8 md:p-12 rounded-lg shadow-2xl border-4 border-[#0d161c] relative mb-12 flex flex-col justify-center items-center overflow-x-auto">
        <div className="min-w-max relative pb-10 pt-4 flex flex-col items-center">
          {/* Top Row (Accidentals) */}
          <div className="flex gap-2 mb-2 px-10 relative">
            <div className="absolute w-full h-4 bg-[#0d161c] top-1/2 -translate-y-1/2 left-0 shadow-inner z-0"></div>
            {allNotes.map((note, idx) => {
              if (!note.isAccidental) {
                return <div key={`top-${note.midi}`} className="w-10 opacity-0" />;
              }

              const height = 180 - idx * 1.5;

              return (
                <div
                  key={note.midi}
                  onMouseDown={() => playNote(note.midi)}
                  className={`w-10 rounded-sm cursor-pointer z-10 transition-all shadow-md flex flex-col items-center justify-end pb-2
                    ${activeNotes.has(note.midi) ? "bg-[#555] brightness-75 scale-95" : "bg-zinc-700 hover:brightness-110"}
                  `}
                  style={{
                    height: `${height}px`,
                    borderBottom: "4px solid #333",
                    borderTop: "2px solid #aaa",
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-zinc-900 mt-2 absolute top-2"></div>
                  <div className="w-2 h-2 rounded-full bg-zinc-900 mb-2"></div>
                </div>
              );
            })}
          </div>

          {/* Bottom Row (Naturals) */}
          <div className="flex gap-2 relative">
            <div className="absolute w-full h-4 bg-[#0d161c] top-1/2 -translate-y-1/2 left-0 shadow-inner z-0"></div>
            {allNotes.map((note, idx) => {
              if (note.isAccidental) return null;

              const height = 220 - idx * 1.5;
              return (
                <div
                  key={note.midi}
                  onMouseDown={() => playNote(note.midi)}
                  className={`w-10 rounded-sm cursor-pointer z-10 transition-all shadow-md flex flex-col items-center justify-between py-2
                    ${activeNotes.has(note.midi) ? "bg-[#b0b0b0] brightness-90 scale-95" : "bg-zinc-300 hover:brightness-110"}
                  `}
                  style={{
                    height: `${height}px`,
                    borderBottom: "6px solid #888",
                    borderTop: "2px solid #fff",
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-zinc-500 shadow-inner"></div>
                  <span className={`text-zinc-800 font-bold text-xs ${showNotes ? "opacity-100" : "opacity-0"} transition-opacity`}>{note.name}</span>
                  <div className="w-2 h-2 rounded-full bg-zinc-500 shadow-inner"></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm w-full text-gray-700">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">{title}</h2>
        {description}
      </div>
    </div>
  );
}
