import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Square } from "lucide-react";
import { toast } from "sonner";
import { SoundfontEngine } from "@/lib/soundfont-engine";
import { Groove } from "./virtual-strings";

interface VirtualXylophoneProps {
  title: string;
  description: React.ReactNode;
  grooves?: Groove[];
}

const noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const getNoteData = (midi: number) => {
  const noteClass = midi % 12;
  const isAccidental = [1, 3, 6, 8, 10].includes(noteClass);
  const name = noteNames[noteClass];
  const octave = Math.floor(midi / 12) - 1;
  return { midi, name, octave, isAccidental };
};

const NOTE_ALIASES: Record<string, number> = {
  c: 0, do: 0, "dó": 0,
  "c#": 1, db: 1, "do#": 1, "dó#": 1, reb: 1,
  d: 2, re: 2, "ré": 2,
  "d#": 3, eb: 3, "re#": 3, "ré#": 3, mib: 3,
  e: 4, mi: 4,
  f: 5, fa: 5, "fá": 5,
  "f#": 6, gb: 6, "fa#": 6, "fá#": 6, solb: 6,
  g: 7, sol: 7,
  "g#": 8, ab: 8, "sol#": 8, lab: 8, "láb": 8,
  a: 9, la: 9, "lá": 9,
  "a#": 10, bb: 10, "la#": 10, "lá#": 10, sib: 10,
  b: 11, si: 11,
};

function parsePitchedCustomNotes(text: string, defaultOctave: number): number[] {
  const sequence: number[] = [];
  const tokens = text.toLowerCase().split(/[\s,;-]+/);

  for (const token of tokens) {
    if (!token) continue;
    let notePart = token;
    let octave = defaultOctave;

    const match = token.match(/^([a-z#áéíóú]+)(\d+)?$/);
    if (match) {
      notePart = match[1];
      if (match[2]) octave = parseInt(match[2], 10);
    }

    if (notePart in NOTE_ALIASES) {
      const midiClass = NOTE_ALIASES[notePart];
      const midiNumber = (octave + 1) * 12 + midiClass;
      sequence.push(midiNumber);
    } else if (token === "pause" || token === "pausa" || token === "_") {
      sequence.push(-1);
    }
  }

  return sequence;
}

export function VirtualXylophone({ title, description, grooves }: VirtualXylophoneProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [showNotes, setShowNotes] = useState(false);

  // Custom Notes
  const [customNotesText, setCustomNotesText] = useState("");
  const [isPlayingCustom, setIsPlayingCustom] = useState(false);
  const customTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastCustomNoteRef = useRef<number | null>(null);

  // Groove state
  const [selectedGrooveIdx, setSelectedGrooveIdx] = useState<string>("");
  const [isPlayingGroove, setIsPlayingGroove] = useState(false);
  const [grooveSpeed, setGrooveSpeed] = useState<number>(1);
  const grooveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const toggleGroove = () => {
    if (isPlayingGroove) {
      setIsPlayingGroove(false);
      if (grooveTimeoutRef.current) clearTimeout(grooveTimeoutRef.current);
      if (lastCustomNoteRef.current !== null && lastCustomNoteRef.current !== -1) {
        if (engine) engine.stopNote(lastCustomNoteRef.current.toString(), 0);
        setActiveNotes((prev) => {
          const next = new Set(prev);
          if (lastCustomNoteRef.current) next.delete(lastCustomNoteRef.current);
          return next;
        });
      }
      return;
    }

    if (!grooves || !selectedGrooveIdx) return;
    const groove = grooves[parseInt(selectedGrooveIdx)];
    if (!groove) return;

    setIsPlayingGroove(true);
    let step = 0;
    const baseTempo = groove.tempo;

    const playStep = () => {
      if (lastCustomNoteRef.current !== null && lastCustomNoteRef.current !== -1) {
        if (engine) engine.stopNote(lastCustomNoteRef.current.toString(), 0);
        const lcn = lastCustomNoteRef.current;
        setActiveNotes((prev) => {
          const next = new Set(prev);
          next.delete(lcn);
          return next;
        });
      }

      const rawNote = groove.sequence[step];
      if (rawNote) {
        const midiNotes = parsePitchedCustomNotes(rawNote, 5);
        const midiNote = midiNotes[0];
        if (midiNote && midiNote !== -1) {
          if (engine) engine.playNote(midiNote, midiNote.toString());
          setActiveNotes((prev) => new Set(prev).add(midiNote));
          lastCustomNoteRef.current = midiNote;
        } else {
          lastCustomNoteRef.current = null;
        }
      } else {
        lastCustomNoteRef.current = null;
      }

      step = (step + 1) % groove.sequence.length;
      grooveTimeoutRef.current = setTimeout(playStep, baseTempo / grooveSpeed);
    };

    playStep();
  };

  useEffect(() => {
    return () => {
      if (grooveTimeoutRef.current) clearTimeout(grooveTimeoutRef.current);
    };
  }, []);

  const toggleCustomNotes = () => {
    if (isPlayingCustom) {
      setIsPlayingCustom(false);
      if (customTimeoutRef.current) clearTimeout(customTimeoutRef.current);
      if (lastCustomNoteRef.current !== null && lastCustomNoteRef.current !== -1) {
        if (engine) engine.stopNote(lastCustomNoteRef.current.toString(), 0);
        setActiveNotes((prev) => {
          const next = new Set(prev);
          if (lastCustomNoteRef.current) next.delete(lastCustomNoteRef.current);
          return next;
        });
      }
      return;
    }

    const sequence = parsePitchedCustomNotes(customNotesText, 4);
    if (sequence.length === 0) {
      toast.error("Não entendi essas notas. Tente algo como 'Do Re Mi' ou 'C4 D4'");
      return;
    }

    setIsPlayingCustom(true);
    let step = 0;
    const baseTempo = 300; 

    const playStep = () => {
      if (lastCustomNoteRef.current !== null && lastCustomNoteRef.current !== -1) {
        if (engine) engine.stopNote(lastCustomNoteRef.current.toString(), 0);
        const lcn = lastCustomNoteRef.current; // capture for closure
        setActiveNotes((prev) => {
          const next = new Set(prev);
          next.delete(lcn);
          return next;
        });
      }

      const midiNote = sequence[step];
      if (midiNote !== -1) {
        if (engine) engine.playNote(midiNote, midiNote.toString());
        setActiveNotes((prev) => new Set(prev).add(midiNote));
        lastCustomNoteRef.current = midiNote;
      } else {
        lastCustomNoteRef.current = null;
      }

      step = (step + 1) % sequence.length;
      customTimeoutRef.current = setTimeout(playStep, baseTempo);
    };

    playStep();
  };

  useEffect(() => {
    return () => {
      if (customTimeoutRef.current) clearTimeout(customTimeoutRef.current);
    };
  }, []);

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
      <div className="flex flex-wrap items-center gap-4 mb-8">
        <Button
          variant={showNotes ? "default" : "outline"}
          onClick={() => setShowNotes(!showNotes)}
        >
          {showNotes ? "Ocultar Notas" : "Mostrar Notas"}
        </Button>

        <div className="flex items-center gap-2 ml-auto border-l border-zinc-200 pl-4">
          {grooves && grooves.length > 0 && (
            <div className="flex items-center gap-2 mr-2 pr-4 border-r border-zinc-200">
              <Select value={selectedGrooveIdx} onValueChange={setSelectedGrooveIdx}>
                <SelectTrigger className="w-[160px] bg-white border-zinc-200 text-zinc-700 font-medium h-10">
                  <SelectValue placeholder="Escolher Ritmo" />
                </SelectTrigger>
                <SelectContent>
                  {grooves.map((g, idx) => (
                    <SelectItem key={idx} value={idx.toString()}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={grooveSpeed.toString()} onValueChange={(v) => setGrooveSpeed(Number(v))}>
                <SelectTrigger className="w-[85px] bg-white border-zinc-200 text-zinc-700 font-medium h-10">
                  <SelectValue placeholder="Veloc." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0.5">0.5x</SelectItem>
                  <SelectItem value="0.75">0.75x</SelectItem>
                  <SelectItem value="1">1x</SelectItem>
                  <SelectItem value="1.25">1.25x</SelectItem>
                  <SelectItem value="1.5">1.5x</SelectItem>
                  <SelectItem value="2">2x</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant={isPlayingGroove ? "default" : "outline"}
                className={
                  !isPlayingGroove
                    ? "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium h-10"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white font-medium h-10"
                }
                onClick={toggleGroove}
                disabled={selectedGrooveIdx === ""}
              >
                {isPlayingGroove ? <Square className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                {isPlayingGroove ? "Parar" : "Tocar Ritmo"}
              </Button>
            </div>
          )}

          <Input 
            value={customNotesText}  
            onChange={(e) => setCustomNotesText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                toggleCustomNotes();
              }
            }}
            placeholder="Ex: Do Re Mi ou C4 D4"
            className="w-full max-w-[280px] bg-white text-zinc-900 text-sm h-10 border-zinc-200"
          />
          <Button 
            onClick={toggleCustomNotes} 
            disabled={!customNotesText.trim()}
            variant={isPlayingCustom ? "default" : "outline"}
            className={
              isPlayingCustom
                ? "bg-amber-500 hover:bg-amber-600 text-white font-medium h-10"
                : "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium h-10"
            }
          >
            {isPlayingCustom ? <Square className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
            {isPlayingCustom ? "Parar Texto" : "Tocar Texto"}
          </Button>
        </div>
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
