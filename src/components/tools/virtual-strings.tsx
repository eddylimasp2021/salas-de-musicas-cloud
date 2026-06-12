import React, { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Settings, Edit2, Play, Square, Circle, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SoundfontEngine } from "@/lib/soundfont-engine";

export interface Groove {
  name: string;
  tempo: number;
  sequence: (string | null)[];
}

interface VirtualStringsProps {
  instrumentName: string;
  openStrings: number[]; // MIDI notes of open strings, from top string (highest pitch) to bottom string (lowest pitch)
  fretsCount: number;
  title: string;
  description: React.ReactNode;
  grooves?: Groove[];
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTE_LABELS = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];

const NOTE_ALIASES: Record<string, number> = {
  "c": 0, "do": 0, "dó": 0, "c#": 1, "db": 1, "do#": 1, "dó#": 1, "reb": 1,
  "d": 2, "re": 2, "ré": 2, "d#": 3, "eb": 3, "re#": 3, "ré#": 3, "mib": 3,
  "e": 4, "mi": 4, 
  "f": 5, "fa": 5, "fá": 5, "f#": 6, "gb": 6, "fa#": 6, "fá#": 6, "solb": 6,
  "g": 7, "sol": 7, "g#": 8, "ab": 8, "sol#": 8, "lab": 8, "láb": 8,
  "a": 9, "la": 9, "lá": 9, "a#": 10, "bb": 10, "la#": 10, "lá#": 10, "sib": 10,
  "b": 11, "si": 11
};

function getNoteLabel(midi: number) {
  return NOTE_LABELS[midi % 12];
}

export function VirtualStrings({
  instrumentName,
  openStrings,
  fretsCount,
  title,
  description,
  grooves,
}: VirtualStringsProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [volume, setVolume] = useState(50);
  const [showNotes, setShowNotes] = useState(false);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());

  // Groove state
  const [selectedGrooveIdx, setSelectedGrooveIdx] = useState<string>("");
  const [isPlayingGroove, setIsPlayingGroove] = useState(false);
  const [grooveSpeed, setGrooveSpeed] = useState<number>(1);
  const grooveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Custom Notes Input
  const [customNotesText, setCustomNotesText] = useState("");
  const [isPlayingCustom, setIsPlayingCustom] = useState(false);
  const customTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mark mode
  const [isMarkMode, setIsMarkMode] = useState(false);
  const [markedNotes, setMarkedNotes] = useState<Set<string>>(new Set());

  const [currentSound, setCurrentSound] = useState(instrumentName);

  useEffect(() => {
    setCurrentSound(instrumentName);
  }, [instrumentName]);

  useEffect(() => {
    const newEngine = new SoundfontEngine(currentSound);
    setEngine(newEngine);
    // Preload
    newEngine.loadSoundfont();
    return () => {
      // cleanup if needed
    };
  }, [instrumentName]);

  useEffect(() => {
    if (engine) {
      engine.setVolume(volume / 100);
    }
  }, [volume, engine]);

  const playFret = (stringIdx: number, fretIdx: number) => {
    const midi = openStrings[stringIdx] + fretIdx;
    const noteId = `${stringIdx}-${fretIdx}`;

    if (isMarkMode) {
      setMarkedNotes((prev) => {
        const next = new Set(prev);
        if (next.has(noteId)) next.delete(noteId);
        else next.add(noteId);
        return next;
      });
      return;
    }

    if (engine) {
      // Mute any other currently ringing note on the same string (Harp effect fix)
      setActiveNotes((prev) => {
        const next = new Set(prev);
        for (const activeId of next) {
          const [actStr] = activeId.split("-").map(Number);
          if (actStr === stringIdx && activeId !== noteId) {
            next.delete(activeId);
            engine.stopNote(activeId, 0.05); // Quick fade for choke
          }
        }
        next.add(noteId);
        return next;
      });
      engine.playNote(midi, noteId);
    }
  };

  const stopFret = (stringIdx: number, fretIdx: number) => {
    if (isMarkMode) return;
    const noteId = `${stringIdx}-${fretIdx}`;

    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(noteId);
      return next;
    });

    if (engine) {
      engine.stopNote(noteId, 0.5); // Strings ring out a bit
    }
  };

  const lastGrooveNoteRef = useRef<string | null>(null);
  const lastCustomNoteRef = useRef<string | null>(null);

  const stopGroove = useCallback(() => {
    setIsPlayingGroove(false);
    if (grooveTimeoutRef.current) {
      clearTimeout(grooveTimeoutRef.current);
      grooveTimeoutRef.current = null;
    }
    if (lastGrooveNoteRef.current && engine) {
      engine.stopNote(lastGrooveNoteRef.current, 0.05);
      const noteId = lastGrooveNoteRef.current;
      setActiveNotes((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
      lastGrooveNoteRef.current = null;
    }
  }, [engine]);

  const toggleGroove = () => {
    if (isPlayingGroove) {
      stopGroove();
      return;
    }

    if (!grooves || selectedGrooveIdx === "" || !engine) return;
    const groove = grooves[Number(selectedGrooveIdx)];
    if (!groove) return;

    setIsPlayingGroove(true);
    let step = 0;

    const playStep = () => {
      const noteId = groove.sequence[step];
      
      if (lastGrooveNoteRef.current) {
         engine.stopNote(lastGrooveNoteRef.current, 0.05);
      }
      
      setActiveNotes((prev) => {
        const next = new Set(prev);
        if (lastGrooveNoteRef.current) next.delete(lastGrooveNoteRef.current);
        if (noteId) next.add(noteId);
        return next;
      });

      if (noteId) {
        const [strIdx, frIdx] = noteId.split("-").map(Number);
        const midi = openStrings[strIdx] + frIdx;
        engine.playNote(midi, noteId);
      }
      
      lastGrooveNoteRef.current = noteId;

      step = (step + 1) % groove.sequence.length;
      grooveTimeoutRef.current = setTimeout(playStep, groove.tempo / grooveSpeed);
    };

    playStep();
  };

  const stopCustom = useCallback(() => {
    setIsPlayingCustom(false);
    if (customTimeoutRef.current) {
      clearTimeout(customTimeoutRef.current);
      customTimeoutRef.current = null;
    }
    if (lastCustomNoteRef.current && engine) {
      engine.stopNote(lastCustomNoteRef.current, 0.05);
      const noteId = lastCustomNoteRef.current;
      setActiveNotes((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
      lastCustomNoteRef.current = null;
    }
  }, [engine]);

  const findNoteOnFretboard = (targetPitchClass: number, prevMidi?: number) => {
    const options: { str: number; fret: number; midi: number }[] = [];
    for (let s = 0; s < openStrings.length; s++) {
      for (let f = 0; f <= fretsCount; f++) {
        const midi = openStrings[s] + f;
        if (midi % 12 === targetPitchClass) {
          options.push({ str: s, fret: f, midi });
        }
      }
    }
    if (options.length === 0) return null;
    
    if (prevMidi) {
       options.sort((a, b) => Math.abs(a.midi - prevMidi) - Math.abs(b.midi - prevMidi));
    } else {
       options.sort((a, b) => a.midi - b.midi);
    }
    return options[0];
  };

  const parseCustomNotes = (text: string) => {
    // Regex to match any valid note, cipher, accidental, pause, or tab format. 
    // This allows users to type "domisol" without spaces and still have it work!
    const noteRegex = /(do#|dó#|reb|re#|ré#|mib|fa#|fá#|solb|sol#|lab|láb|la#|lá#|sib|do|dó|re|ré|mi|fa|fá|sol|la|lá|si|c#|db|d#|eb|f#|gb|g#|ab|a#|bb|c|d|e|f|g|a|b|pausa|rest|p|\d+-\d+)/gi;
    
    const tokens = text.match(noteRegex);
    const sequence: (string | null)[] = [];
    
    if (!tokens) return sequence;

    let prevMidi: number | undefined = undefined;

    for (const token of tokens) {
      if (!token) continue;
      
      const lower = token.toLowerCase();
      if (["pausa", "p", "rest"].includes(lower)) {
         sequence.push(null);
         continue;
      }

      const tabMatch = token.match(/^(\d+)-(\d+)$/);
      if (tabMatch) {
         const s = parseInt(tabMatch[1]);
         const f = parseInt(tabMatch[2]);
         if (s >= 0 && s < openStrings.length && f >= 0 && f <= fretsCount) {
           sequence.push(`${s}-${f}`);
           prevMidi = openStrings[s] + f;
         }
         continue;
      }

      const pitchClass = NOTE_ALIASES[lower];
      if (pitchClass !== undefined) {
        const found = findNoteOnFretboard(pitchClass, prevMidi);
        if (found) {
          sequence.push(`${found.str}-${found.fret}`);
          prevMidi = found.midi;
        }
      }
    }
    return sequence;
  };

  const toggleCustomNotes = () => {
    if (isPlayingCustom) {
      stopCustom();
      return;
    }

    if (!customNotesText.trim() || !engine) return;
    
    // We REMOVED the line that stopped the groove, so both can play at the same time!

    const sequence = parseCustomNotes(customNotesText);
    if (sequence.length === 0) {
      toast.error("Não entendi essas notas. Tente algo como 'Do Re Mi' ou 'C D E'");
      return;
    }

    setIsPlayingCustom(true);
    let step = 0;
    const baseTempo = 300; 

    const playStep = () => {
      const noteId = sequence[step];
      
      if (lastCustomNoteRef.current) {
         engine.stopNote(lastCustomNoteRef.current, 0.05);
      }
      
      setActiveNotes((prev) => {
        const next = new Set(prev);
        if (lastCustomNoteRef.current) next.delete(lastCustomNoteRef.current);
        if (noteId) next.add(noteId);
        return next;
      });

      if (noteId) {
        const [strIdx, frIdx] = noteId.split("-").map(Number);
        const midi = openStrings[strIdx] + frIdx;
        engine.playNote(midi, noteId);
      }
      
      lastCustomNoteRef.current = noteId;

      step = (step + 1) % sequence.length;
      customTimeoutRef.current = setTimeout(playStep, baseTempo / grooveSpeed);
    };

    playStep();
  };

  useEffect(() => {
    return () => {
      if (grooveTimeoutRef.current) clearTimeout(grooveTimeoutRef.current);
      if (customTimeoutRef.current) clearTimeout(customTimeoutRef.current);
    };
  }, []);

  const playMarkedNotes = async () => {
    if (!engine) return;
    
    let notesToPlay = Array.from(markedNotes);

    if (notesToPlay.length === 0) {
      // If nothing is marked, play the open strings (strum)
      notesToPlay = openStrings.map((_, sIdx) => `${sIdx}-0`);
    }

    // To strum, we usually play from lowest pitch string to highest.
    // In our openStrings array, index 0 is the highest pitch, and the last index is the lowest.
    // So we sort by string index descending.
    const sortedNotes = notesToPlay.sort((a, b) => {
      const strIdxA = Number(a.split("-")[0]);
      const strIdxB = Number(b.split("-")[0]);
      return strIdxB - strIdxA;
    });

    for (let i = 0; i < sortedNotes.length; i++) {
      const noteId = sortedNotes[i];
      const [strIdx, frIdx] = noteId.split("-").map(Number);
      const midi = openStrings[strIdx] + frIdx;

      setActiveNotes((prev) => new Set(prev).add(noteId));
      engine.playNote(midi, noteId);

      // Delay for strumming effect
      await new Promise((r) => setTimeout(r, 60));
    }

    // Wait a bit, then turn off all visual active states and stop audio
    setTimeout(() => {
      sortedNotes.forEach((noteId) => {
        setActiveNotes((prev) => {
          const next = new Set(prev);
          next.delete(noteId);
          return next;
        });
        engine.stopNote(noteId, 0.5);
      });
    }, 1500);
  };

  // Keyboard mapping for the 4 lowest strings
  const keyboardRows = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="],
    ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "[", "]"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ç", "º", "~"],
    ["z", "x", "c", "v", "b", "n", "m", ",", ".", "-", "", ""],
  ];

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.repeat || isMarkMode) return;
      const keyStr = e.key.toLowerCase();
      for (let r = 0; r < keyboardRows.length; r++) {
        const fretIdx = keyboardRows[r].indexOf(keyStr);
        if (fretIdx !== -1) {
          const stringIdx = openStrings.length > 4 ? openStrings.length - 4 + r : r;
          if (stringIdx >= 0 && stringIdx < openStrings.length) {
            playFret(stringIdx, fretIdx);
          }
        }
      }
    },
    [openStrings, isMarkMode, engine, activeNotes],
  );

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (isMarkMode) return;
      const keyStr = e.key.toLowerCase();
      for (let r = 0; r < keyboardRows.length; r++) {
        const fretIdx = keyboardRows[r].indexOf(keyStr);
        if (fretIdx !== -1) {
          const stringIdx = openStrings.length > 4 ? openStrings.length - 4 + r : r;
          if (stringIdx >= 0 && stringIdx < openStrings.length) {
            stopFret(stringIdx, fretIdx);
          }
        }
      }
    },
    [openStrings, isMarkMode, engine],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      {/* TOOLBAR */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full bg-zinc-100 p-2 rounded-md">
        <Button
          variant={isMarkMode ? "default" : "outline"}
          className={
            !isMarkMode
              ? "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
              : "bg-blue-600 hover:bg-blue-700 text-white font-medium"
          }
          onClick={() => setIsMarkMode(!isMarkMode)}
        >
          Marcar
        </Button>
        <Button
          variant={showNotes ? "default" : "outline"}
          className={
            !showNotes
              ? "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
              : "bg-blue-600 hover:bg-blue-700 text-white font-medium"
          }
          onClick={() => setShowNotes(!showNotes)}
        >
          Mostrar
        </Button>
        <Button
          variant="outline"
          className="bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
          onClick={playMarkedNotes}
        >
          Tocar
        </Button>
        <Button
          variant="outline"
          className="bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
          onClick={() => window.location.href = "/tools/tuner"}
        >
          Afinador
        </Button>
        <Select value={currentSound} onValueChange={setCurrentSound}>
          <SelectTrigger className="w-[180px] bg-white border-zinc-200 text-zinc-700 font-medium h-10">
            <SelectValue placeholder="Som" />
          </SelectTrigger>
          <SelectContent>
            {openStrings.length === 6 ? (
              <>
                <SelectItem value="guitar-electric">Guitarra Elétrica</SelectItem>
                <SelectItem value="guitar-acoustic">Violão Acústico</SelectItem>
                <SelectItem value="guitar-nylon">Violão de Nylon</SelectItem>
              </>
            ) : openStrings.length === 4 && instrumentName === "bass-electric" ? (
              <>
                <SelectItem value="bass-electric">Baixo Elétrico Original</SelectItem>
                <SelectItem value="guitar-electric">Baixo Elétrico (Palheta)</SelectItem>
                <SelectItem value="guitar-acoustic">Baixo Acústico</SelectItem>
                <SelectItem value="guitar-nylon">Baixo de Nylon (Acústico)</SelectItem>
              </>
            ) : (
              <SelectItem value="guitar-nylon">Ukulele</SelectItem>
            )}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 ml-4 pl-4 border-l border-zinc-300">
          <span className="text-sm font-medium text-zinc-600">Vol:</span>
          <Slider
            className="w-24 mr-2"
            value={[volume]}
            onValueChange={(v) => setVolume(v[0])}
            max={100}
            step={1}
          />
        </div>

        {grooves && grooves.length > 0 && (
          <div className="flex items-center gap-2 ml-4 pl-4 border-l border-zinc-300">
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
                  ? "bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              }
              onClick={toggleGroove}
              disabled={selectedGrooveIdx === ""}
            >
              {isPlayingGroove ? <Square className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              {isPlayingGroove ? "Parar" : "Tocar Ritmo"}
            </Button>
          </div>
        )}

        <div className="flex items-center gap-2 ml-auto border-l border-zinc-300 pl-4 flex-1 justify-end">
          <Input 
            value={customNotesText} 
            onChange={(e) => setCustomNotesText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                toggleCustomNotes();
              }
            }}
            placeholder="Ex: Do Re Mi Fa Sol ou 3-0 3-5"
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

        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              className="bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-medium ml-auto"
            >
              <Settings className="w-4 h-4 mr-2" />
              Definições
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-white border-zinc-200 text-zinc-900">
            <DialogHeader>
              <DialogTitle>Definições</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="flex items-center justify-between">
                <Label>Mostrar nomes das notas</Label>
                <Switch checked={showNotes} onCheckedChange={setShowNotes} />
              </div>
              <div className="space-y-2">
                <Label>Volume ({volume}%)</Label>
                <Slider
                  value={[volume]}
                  onValueChange={(v) => setVolume(v[0])}
                  max={100}
                  step={1}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* FRETBOARD */}
      <div className="w-full overflow-x-auto pb-8">
        <div className="min-w-[800px] relative flex shadow-md bg-[#e6e6e6]">
          {/* Fret 0 / Wooden Nut */}
          <div
            className="w-[50px] bg-[#d2a679] border-r-[6px] border-[#f5f5f5] flex flex-col justify-between py-1 relative z-20 rounded-l-md overflow-hidden"
            style={{ backgroundImage: "linear-gradient(90deg, #e4ba8c, #c89d70)" }}
          >
            {openStrings.map((openMidi, sIdx) => {
              const label = getNoteLabel(openMidi);
              return (
                <div
                  key={`nut-${sIdx}`}
                  className="h-10 flex items-center justify-center text-white font-medium text-xs drop-shadow-md cursor-pointer hover:bg-black/10 transition-colors"
                  onMouseDown={() => playFret(sIdx, 0)}
                  onMouseUp={() => stopFret(sIdx, 0)}
                  onMouseLeave={() => stopFret(sIdx, 0)}
                >
                  {label}
                </div>
              );
            })}
          </div>

          {/* Frets Container */}
          <div className="flex-1 flex flex-col relative bg-[#f9f9f9]">
            {openStrings.map((openMidi, sIdx) => (
              <div key={`string-${sIdx}`} className="flex relative h-10 w-full group">
                {/* The string line */}
                <div
                  className={`absolute top-1/2 left-0 right-0 bg-[#b0b0b0] shadow-sm pointer-events-none transform -translate-y-1/2 z-10 ${
                    Array.from(activeNotes).some((n) => n.startsWith(`${sIdx}-`))
                      ? "string-vibrating"
                      : ""
                  }`}
                  style={{
                    height: `${2 + (openStrings.length - sIdx) * 0.4}px`,
                    boxShadow: "0 2px 2px rgba(0,0,0,0.1), inset 0 1px 1px rgba(255,255,255,0.8)",
                    background: "linear-gradient(to bottom, #d9d9d9 0%, #8c8c8c 50%, #d9d9d9 100%)",
                  }}
                />

                {/* Frets */}
                {Array.from({ length: fretsCount }).map((_, fIndex) => {
                  const fIdx = fIndex + 1; // Start from fret 1
                  const noteId = `${sIdx}-${fIdx}`;
                  const isActive = activeNotes.has(noteId);
                  const isMarked = markedNotes.has(noteId);
                  const midi = openMidi + fIdx;
                  const label = getNoteLabel(midi);

                  return (
                    <div
                      key={`fret-${fIdx}`}
                      className={`
                        relative flex-1 border-r-4 border-[#b0b0b0]
                        flex items-center justify-center cursor-pointer
                        hover:bg-black/5 transition-colors
                      `}
                      onMouseDown={() => playFret(sIdx, fIdx)}
                      onMouseUp={() => stopFret(sIdx, fIdx)}
                      onMouseLeave={() => stopFret(sIdx, fIdx)}
                      onTouchStart={(e) => {
                        e.preventDefault();
                        playFret(sIdx, fIdx);
                      }}
                      onTouchEnd={(e) => {
                        e.preventDefault();
                        stopFret(sIdx, fIdx);
                      }}
                    >
                      {/* Fret Markers (dots) */}
                      {sIdx === Math.floor(openStrings.length / 2) &&
                        [3, 5, 7, 9, 15, 17, 19, 21].includes(fIdx) && (
                          <div className="absolute top-1/2 left-1/2 w-4 h-4 bg-[#7a7a7a] rounded-full transform -translate-x-1/2 -translate-y-[150%] pointer-events-none z-0 shadow-inner" />
                        )}
                      {/* Double dots for 12 */}
                      {sIdx === Math.floor(openStrings.length / 2) && fIdx === 12 && (
                        <>
                          <div className="absolute top-1/2 left-1/2 w-4 h-4 bg-[#7a7a7a] rounded-full transform -translate-x-1/2 -translate-y-[250%] pointer-events-none z-0 shadow-inner" />
                          <div className="absolute top-1/2 left-1/2 w-4 h-4 bg-[#7a7a7a] rounded-full transform -translate-x-1/2 -translate-y-[50%] pointer-events-none z-0 shadow-inner" />
                        </>
                      )}

                      {/* Note indicator */}
                      <div
                        className={`
                        z-20 w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-100 select-none
                        ${
                          isActive
                            ? "bg-[#78b350] text-white scale-110 shadow-md"
                            : isMarked
                              ? "bg-blue-600 text-white shadow-sm"
                              : showNotes
                                ? "bg-zinc-800 text-white shadow-sm"
                                : "opacity-0"
                        }
                      `}
                      >
                        {label}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* INSTRUCTIONS TEXT */}
      <div className="w-full text-left space-y-6 text-zinc-700 px-4 mt-8">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 mb-3">{title}</h2>
          {description}
        </div>
      </div>

      <style>{`
        @keyframes stringVibrate {
          0% { transform: translateY(-50%) translateY(0px); }
          25% { transform: translateY(-50%) translateY(1px); }
          50% { transform: translateY(-50%) translateY(0px); }
          75% { transform: translateY(-50%) translateY(-1px); }
          100% { transform: translateY(-50%) translateY(0px); }
        }
        .string-vibrating {
          animation: stringVibrate 0.04s infinite linear;
          /* Blur slightly to simulate fast movement */
          filter: blur(0.5px);
        }
      `}</style>
    </div>
  );
}
