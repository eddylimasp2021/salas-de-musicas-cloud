import React, { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Settings, Edit2, Play, Square, Circle, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { SoundfontEngine } from "@/lib/soundfont-engine";

interface VirtualStringsProps {
  instrumentName: string;
  openStrings: number[]; // MIDI notes of open strings, from top string (highest pitch) to bottom string (lowest pitch)
  fretsCount: number;
  title: string;
  description: React.ReactNode;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_LABELS = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];

function getNoteLabel(midi: number) {
  return NOTE_LABELS[midi % 12];
}

export function VirtualStrings({ instrumentName, openStrings, fretsCount, title, description }: VirtualStringsProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [volume, setVolume] = useState(50);
  const [showNotes, setShowNotes] = useState(false);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  
  // Mark mode
  const [isMarkMode, setIsMarkMode] = useState(false);
  const [markedNotes, setMarkedNotes] = useState<Set<string>>(new Set());

  useEffect(() => {
    const newEngine = new SoundfontEngine(instrumentName);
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
      setMarkedNotes(prev => {
        const next = new Set(prev);
        if (next.has(noteId)) next.delete(noteId);
        else next.add(noteId);
        return next;
      });
      return;
    }

    if (engine) {
      setActiveNotes(prev => new Set(prev).add(noteId));
      engine.playNote(midi, noteId);
    }
  };

  const stopFret = (stringIdx: number, fretIdx: number) => {
    if (isMarkMode) return;
    const noteId = `${stringIdx}-${fretIdx}`;
    
    setActiveNotes(prev => {
      const next = new Set(prev);
      next.delete(noteId);
      return next;
    });

    if (engine) {
      engine.stopNote(noteId, 0.5); // Strings ring out a bit
    }
  };

  const playMarkedNotes = () => {
    if (!engine || markedNotes.size === 0) return;
    markedNotes.forEach(noteId => {
      const [strIdx, frIdx] = noteId.split('-').map(Number);
      const midi = openStrings[strIdx] + frIdx;
      
      setActiveNotes(prev => new Set(prev).add(noteId));
      engine.playNote(midi, noteId);
      
      setTimeout(() => {
        setActiveNotes(prev => {
          const next = new Set(prev);
          next.delete(noteId);
          return next;
        });
        engine.stopNote(noteId, 0.5);
      }, 1000);
    });
  };

  // Keyboard mapping for the 4 lowest strings
  const keyboardRows = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='], 
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç', 'º', '~'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-', '', '']   
  ];

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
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
  }, [openStrings, isMarkMode, engine, activeNotes]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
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
  }, [openStrings, isMarkMode, engine]);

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
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="bg-white/5 border-white/10 hover:bg-white/10 text-zinc-300">
              <Settings className="w-4 h-4 mr-2" />
              Definições
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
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
                <Slider value={[volume]} onValueChange={v => setVolume(v[0])} max={100} step={1} />
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Button 
          variant={isMarkMode ? "default" : "outline"} 
          className={!isMarkMode ? "bg-white/5 border-white/10 hover:bg-white/10 text-zinc-300" : "bg-violet-600 hover:bg-violet-700 text-white"}
          onClick={() => setIsMarkMode(!isMarkMode)}
        >
          <Edit2 className="w-4 h-4 mr-2" />
          Marcar
        </Button>

        {isMarkMode && markedNotes.size > 0 && (
          <Button variant="default" className="bg-green-600 hover:bg-green-700 text-white" onClick={playMarkedNotes}>
            <Play className="w-4 h-4 mr-2" />
            Tocar
          </Button>
        )}
      </div>

      {/* FRETBOARD */}
      <div className="w-full overflow-x-auto pb-8">
        <div className="min-w-[800px] bg-[#3e2723] rounded-sm p-1 shadow-2xl relative border-y-4 border-[#2d1b15]">
          {openStrings.map((openMidi, sIdx) => (
            <div key={sIdx} className="flex relative h-10 w-full group">
              {/* The string line */}
              <div 
                className="absolute top-1/2 left-0 right-0 h-1 bg-zinc-300 shadow-sm pointer-events-none transform -translate-y-1/2 z-10"
                style={{ opacity: 0.8, height: `${1 + (openStrings.length - sIdx) * 0.3}px` }} 
              />
              
              {/* Frets */}
              {Array.from({ length: fretsCount + 1 }).map((_, fIdx) => {
                const noteId = `${sIdx}-${fIdx}`;
                const isActive = activeNotes.has(noteId);
                const isMarked = markedNotes.has(noteId);
                const midi = openMidi + fIdx;
                const label = getNoteLabel(midi);

                return (
                  <div 
                    key={fIdx} 
                    className={`
                      relative flex-1 border-r border-[#1a100b] border-opacity-50
                      flex items-center justify-center cursor-pointer
                      ${fIdx === 0 ? 'bg-[#1a100b] max-w-[40px]' : 'hover:bg-white/10'}
                    `}
                    onMouseDown={() => playFret(sIdx, fIdx)}
                    onMouseUp={() => stopFret(sIdx, fIdx)}
                    onMouseLeave={() => stopFret(sIdx, fIdx)}
                    onTouchStart={(e) => { e.preventDefault(); playFret(sIdx, fIdx); }}
                    onTouchEnd={(e) => { e.preventDefault(); stopFret(sIdx, fIdx); }}
                  >
                    {/* Fret Markers (dots) - common on frets 3, 5, 7, 9, 12, 15, 17, 19, 21 */}
                    {sIdx === Math.floor(openStrings.length / 2) && fIdx > 0 && [3, 5, 7, 9, 15, 17, 19, 21].includes(fIdx) && (
                      <div className="absolute top-1/2 left-1/2 w-4 h-4 bg-white/20 rounded-full transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0" />
                    )}
                    {/* Double dots for 12 */}
                    {sIdx === Math.floor(openStrings.length / 2) && fIdx === 12 && (
                      <>
                        <div className="absolute top-0 left-1/2 w-4 h-4 bg-white/20 rounded-full transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0" />
                        <div className="absolute bottom-0 left-1/2 w-4 h-4 bg-white/20 rounded-full transform -translate-x-1/2 translate-y-1/2 pointer-events-none z-0" />
                      </>
                    )}

                    {/* Note indicator */}
                    <div className={`
                      z-20 w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-100 select-none
                      ${isActive ? 'bg-zinc-200 text-black scale-110 shadow-lg' : 
                        isMarked ? 'bg-violet-600 text-white shadow-md' : 
                        showNotes ? 'bg-zinc-800/80 text-zinc-300' : 'opacity-0'}
                    `}>
                      {label}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* INSTRUCTIONS TEXT */}
      <div className="w-full text-left space-y-6 text-zinc-300 px-4">
        <div>
          <h2 className="text-xl font-bold text-white mb-3">{title}</h2>
          {description}
        </div>
      </div>

    </div>
  );
}
