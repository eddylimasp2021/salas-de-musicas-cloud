import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { SoundfontEngine } from "@/lib/soundfont-engine";

interface VirtualXylophoneProps {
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

export function VirtualXylophone({ title, description }: VirtualXylophoneProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    const newEngine = new SoundfontEngine("xylophone");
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
      engine.stopNote(midi.toString(), 0.5);
    }, 400);
  };

  // MIDI 40 (E2) to 76 (E5)
  const allNotes = Array.from({ length: 76 - 40 + 1 }, (_, i) => getNoteData(40 + i));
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

      <div className="w-full bg-[#8b5a2b] p-8 md:p-12 rounded-lg shadow-2xl border-4 border-[#613f1d] relative mb-12 flex flex-col justify-center items-center overflow-x-auto">
        <div className="min-w-max relative pb-10 pt-4 flex flex-col items-center">
          {/* Top Row (Accidentals) */}
          <div className="flex gap-2 mb-2 px-10 relative">
            <div className="absolute w-full h-4 bg-[#613f1d] top-1/2 -translate-y-1/2 left-0 shadow-inner z-0"></div>
            {allNotes.map((note, idx) => {
              // We need to keep the visual spacing aligning with the naturals row below.
              // A natural note adds a "gap" in the top row if it doesn't have an accidental after it (like E and B).
              if (!note.isAccidental) {
                // If the NEXT note is an accidental, we render a placeholder to space things out?
                // Actually, the easiest way to align is to render ALL notes but make naturals invisible in the top row.
                return <div key={`top-${note.midi}`} className="w-10 opacity-0" />;
              }

              // Length decreases as pitch goes up
              const height = 180 - idx * 1.5;

              return (
                <div
                  key={note.midi}
                  onMouseDown={() => playNote(note.midi)}
                  className={`w-10 rounded-sm cursor-pointer z-10 transition-all shadow-md flex flex-col items-center justify-end pb-2
                    ${activeNotes.has(note.midi) ? "bg-[#333] brightness-75 scale-95" : "bg-[#444] hover:brightness-110"}
                  `}
                  style={{
                    height: `${height}px`,
                    borderBottom: "4px solid #222",
                    borderTop: "2px solid #555",
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-zinc-700 mt-2 absolute top-2"></div>
                  <div className="w-2 h-2 rounded-full bg-zinc-700 mb-2"></div>
                </div>
              );
            })}
          </div>

          {/* Bottom Row (Naturals) */}
          <div className="flex gap-2 relative">
            <div className="absolute w-full h-4 bg-[#613f1d] top-1/2 -translate-y-1/2 left-0 shadow-inner z-0"></div>
            {allNotes.map((note, idx) => {
              if (note.isAccidental) return null; // Only naturals

              const height = 220 - idx * 1.5;
              return (
                <div
                  key={note.midi}
                  onMouseDown={() => playNote(note.midi)}
                  className={`w-10 rounded-sm cursor-pointer z-10 transition-all shadow-md flex flex-col items-center justify-between py-2
                    ${activeNotes.has(note.midi) ? "bg-[#c2a077] brightness-90 scale-95" : "bg-[#d2b48c] hover:brightness-110"}
                  `}
                  style={{
                    height: `${height}px`,
                    borderBottom: "6px solid #b08d6a",
                    borderTop: "2px solid #e3cbb1",
                  }}
                >
                  <div className="w-2 h-2 rounded-full bg-[#8b5a2b]"></div>
                  <span className={`text-[#5c3a21] font-bold text-xs ${showNotes ? "opacity-100" : "opacity-0"} transition-opacity`}>{note.name}</span>
                  <div className="w-2 h-2 rounded-full bg-[#8b5a2b]"></div>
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
