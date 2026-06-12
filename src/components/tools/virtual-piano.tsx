import React, { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Settings, Circle, Edit2, Play, Square, X, Download } from "lucide-react";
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
import { toast } from "sonner";
import { Groove } from "./virtual-strings";

// --- Audio Synth Engine (Acoustic Grand Piano Samples) ---
const AVAILABLE_SAMPLES = [
  "A0",
  "C1",
  "Ds1",
  "Fs1",
  "A1",
  "C2",
  "Ds2",
  "Fs2",
  "A2",
  "C3",
  "Ds3",
  "Fs3",
  "A3",
  "C4",
  "Ds4",
  "Fs4",
  "A4",
  "C5",
  "Ds5",
  "Fs5",
  "A5",
  "C6",
  "Ds6",
  "Fs6",
  "A6",
  "C7",
  "Ds7",
  "Fs7",
  "A7",
  "C8",
];

const MIDI_MAP: Record<string, number> = {
  C: 0,
  "C#": 1,
  D: 2,
  "D#": 3,
  E: 4,
  F: 5,
  "F#": 6,
  G: 7,
  "G#": 8,
  A: 9,
  "A#": 10,
  B: 11,
};

function getMidiNumber(noteStr: string) {
  let note = noteStr.slice(0, -1);
  if (note === "Ds") note = "D#";
  if (note === "Fs") note = "F#";
  const octave = parseInt(noteStr.slice(-1));
  return (octave + 1) * 12 + MIDI_MAP[note];
}

const SAMPLE_MIDI = AVAILABLE_SAMPLES.map((s) => ({ note: s, midi: getMidiNumber(s) }));

function getBestSample(midi: number) {
  let bestSample = SAMPLE_MIDI[0];
  let minDiff = Math.abs(midi - bestSample.midi);
  for (const s of SAMPLE_MIDI) {
    const diff = Math.abs(midi - s.midi);
    if (diff < minDiff) {
      minDiff = diff;
      bestSample = s;
    }
  }
  return { file: bestSample.note + ".mp3", offset: midi - bestSample.midi };
}

class PianoSynth {
  audioCtx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  activeSources: Map<number, { source: AudioBufferSourceNode; gain: GainNode }> = new Map();
  volume: number = 0.5;
  buffers: Map<string, AudioBuffer> = new Map();

  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
  }

  async getBuffer(file: string) {
    if (this.buffers.has(file)) return this.buffers.get(file);
    if (!this.audioCtx) return null;
    const url = `https://tonejs.github.io/audio/salamander/${file}`;
    try {
      const res = await fetch(url);
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
      this.buffers.set(file, audioBuffer);
      return audioBuffer;
    } catch (e) {
      console.error("Failed to load sample", file, e);
      return null;
    }
  }

  setVolume(vol: number) {
    this.volume = vol;
    if (this.masterGain) {
      this.masterGain.gain.value = vol;
    }
  }

  async playNote(midiNote: number) {
    this.init();
    if (!this.audioCtx || !this.masterGain) return;

    if (this.activeSources.has(midiNote)) {
      this.stopNote(midiNote);
    }

    const { file, offset } = getBestSample(midiNote);

    let buffer = this.buffers.get(file);
    if (!buffer) {
      const loaded = await this.getBuffer(file);
      if (!loaded) return;
      buffer = loaded;
    }

    // Ensure it hasn't been stopped while loading
    if (this.activeSources.has(midiNote) && this.activeSources.get(midiNote)?.source.buffer) {
      // already playing from another rapid trigger
      this.stopNote(midiNote);
    }

    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    // Pitch shift according to the offset
    source.playbackRate.value = Math.pow(2, offset / 12);

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(1, this.audioCtx.currentTime);

    source.connect(gain);
    gain.connect(this.masterGain);

    source.start();
    this.activeSources.set(midiNote, { source, gain });
  }

  stopNote(midiNote: number) {
    if (!this.audioCtx) return;
    const active = this.activeSources.get(midiNote);
    if (active) {
      active.gain.gain.cancelScheduledValues(this.audioCtx.currentTime);
      active.gain.gain.setValueAtTime(active.gain.gain.value, this.audioCtx.currentTime);
      active.gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.3);
      active.source.stop(this.audioCtx.currentTime + 0.3);
      this.activeSources.delete(midiNote);
    }
  }
}

const synth = new PianoSynth();

// --- Key Mappings ---
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTE_LABELS = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];
const NOTE_LABELS_FLAT = [
  "Dó",
  "Réb",
  "Ré",
  "Mib",
  "Mi",
  "Fá",
  "Solb",
  "Sol",
  "Láb",
  "Lá",
  "Sib",
  "Si",
];
const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];

// Musicca mapping roughly:
// White: Q W E R T Y U I O P [ ] \ a s d f
// Black: 2 3   5 6 7   9 0   =   backspace
// We'll define a straight array of shortcuts for 29 keys
const SHORTCUTS = [
  "q",
  "2",
  "w",
  "3",
  "e",
  "r",
  "5",
  "t",
  "6",
  "y",
  "7",
  "u",
  "i",
  "9",
  "o",
  "0",
  "p",
  "[",
  "=",
  "]",
  "a",
  "\\",
  "s",
  "z",
  "x",
  "d",
  "c",
  "f",
  "v",
];

interface PianoKey {
  id: number;
  midi: number;
  noteName: string;
  labelSharp: string;
  labelFlat: string;
  isBlack: boolean;
  shortcut: string;
}

function generateKeys(startOctave: number = 3, numKeys: number = 29): PianoKey[] {
  const keys: PianoKey[] = [];
  const startMidi = (startOctave + 1) * 12; // C3 is MIDI 48
  for (let i = 0; i < numKeys; i++) {
    const midi = startMidi + i;
    const noteIdx = midi % 12;
    keys.push({
      id: i,
      midi,
      noteName: NOTE_NAMES[noteIdx],
      labelSharp: NOTE_LABELS[noteIdx],
      labelFlat: NOTE_LABELS_FLAT[noteIdx],
      isBlack: IS_BLACK[noteIdx],
      shortcut: SHORTCUTS[i] || "",
    });
  }
  return keys;
}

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

interface VirtualPianoProps {
  grooves?: Groove[];
}

export function VirtualPiano({ grooves }: VirtualPianoProps = {}) {
  const [octaveShift, setOctaveShift] = useState(0);
  const [keys, setKeys] = useState<PianoKey[]>([]);
  const [activeKeys, setActiveKeys] = useState<Set<number>>(new Set());
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [volume, setVolume] = useState(50);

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
        synth.stopNote(lastCustomNoteRef.current);
        setActiveKeys((prev) => {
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
        synth.stopNote(lastCustomNoteRef.current);
        const lcn = lastCustomNoteRef.current;
        setActiveKeys((prev) => {
          const next = new Set(prev);
          next.delete(lcn);
          return next;
        });
      }

      const rawNote = groove.sequence[step];
      if (rawNote) {
        const midiNotes = parsePitchedCustomNotes(rawNote, 4);
        const midiNote = midiNotes[0];
        if (midiNote && midiNote !== -1) {
          synth.playNote(midiNote);
          setActiveKeys((prev) => new Set(prev).add(midiNote));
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
        synth.stopNote(lastCustomNoteRef.current);
        setActiveKeys((prev) => {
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
        synth.stopNote(lastCustomNoteRef.current);
        const lcn = lastCustomNoteRef.current; // capture for closure
        setActiveKeys((prev) => {
          const next = new Set(prev);
          next.delete(lcn);
          return next;
        });
      }

      const midiNote = sequence[step];
      if (midiNote !== -1) {
        synth.playNote(midiNote);
        setActiveKeys((prev) => new Set(prev).add(midiNote));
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

  // Modes
  const [isMarkMode, setIsMarkMode] = useState(false);
  const [markedKeys, setMarkedKeys] = useState<Set<number>>(new Set());

  // Recording
  const [isRecording, setIsRecording] = useState(false);
  const [recordedNotes, setRecordedNotes] = useState<
    { midi: number; time: number; type: "on" | "off" }[]
  >([]);
  const [recordStartTime, setRecordStartTime] = useState(0);
  const [isPlayingRecord, setIsPlayingRecord] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [hasRecording, setHasRecording] = useState(false);

  useEffect(() => {
    setKeys(generateKeys(3 + octaveShift));
  }, [octaveShift]);

  useEffect(() => {
    synth.setVolume(volume / 100);
  }, [volume]);

  // Handle Recording Timer
  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - recordStartTime) / 1000));
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRecording, recordStartTime]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.repeat) return;
      const keyStr = e.key.toLowerCase();
      const keyObj = keys.find((k) => k.shortcut === keyStr);
      if (keyObj) {
        pressKey(keyObj.midi);
      }
    },
    [keys, isMarkMode, isRecording, recordStartTime],
  );

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      const keyStr = e.key.toLowerCase();
      const keyObj = keys.find((k) => k.shortcut === keyStr);
      if (keyObj) {
        releaseKey(keyObj.midi);
      }
    },
    [keys, isRecording, recordStartTime],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const pressKey = (midi: number) => {
    if (isMarkMode) {
      setMarkedKeys((prev) => {
        const next = new Set(prev);
        if (next.has(midi)) next.delete(midi);
        else next.add(midi);
        return next;
      });
      return;
    }

    setActiveKeys((prev) => new Set(prev).add(midi));
    synth.playNote(midi);

    if (isRecording) {
      setRecordedNotes((prev) => [
        ...prev,
        { midi, time: Date.now() - recordStartTime, type: "on" },
      ]);
    }
  };

  const releaseKey = (midi: number) => {
    if (isMarkMode) return;

    setActiveKeys((prev) => {
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });
    synth.stopNote(midi);

    if (isRecording) {
      setRecordedNotes((prev) => [
        ...prev,
        { midi, time: Date.now() - recordStartTime, type: "off" },
      ]);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      setHasRecording(true);
    } else {
      setIsRecording(true);
      setRecordStartTime(Date.now());
      setRecordedNotes([]);
      setRecordingDuration(0);
      setHasRecording(false);
      setIsMarkMode(false);
    }
  };

  const playRecording = () => {
    if (recordedNotes.length === 0 || isPlayingRecord) return;
    setIsPlayingRecord(true);

    recordedNotes.forEach((noteEvent) => {
      setTimeout(() => {
        if (noteEvent.type === "on") {
          setActiveKeys((prev) => new Set(prev).add(noteEvent.midi));
          synth.playNote(noteEvent.midi);
        } else {
          setActiveKeys((prev) => {
            const next = new Set(prev);
            next.delete(noteEvent.midi);
            return next;
          });
          synth.stopNote(noteEvent.midi);
        }
      }, noteEvent.time);
    });

    const lastEventTime = recordedNotes[recordedNotes.length - 1]?.time || 0;
    setTimeout(() => {
      setIsPlayingRecord(false);
    }, lastEventTime + 500);
  };

  const discardRecording = () => {
    setHasRecording(false);
    setRecordedNotes([]);
    setRecordingDuration(0);
  };

  const playMarkedKeys = () => {
    if (markedKeys.size === 0) return;
    markedKeys.forEach((midi) => {
      setActiveKeys((prev) => new Set(prev).add(midi));
      synth.playNote(midi);
      setTimeout(() => {
        setActiveKeys((prev) => {
          const next = new Set(prev);
          next.delete(midi);
          return next;
        });
        synth.stopNote(midi);
      }, 500); // play for half a second
    });
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      {/* TOOLBAR */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8 w-full">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              className="bg-white/5 border-white/10 hover:bg-white/10 text-zinc-300"
            >
              <Settings className="w-4 h-4 mr-2" />
              Definições
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
            <DialogHeader>
              <DialogTitle>Definições do Piano</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="flex items-center justify-between">
                <Label>Mostrar atalhos do teclado</Label>
                <Switch checked={showShortcuts} onCheckedChange={setShowShortcuts} />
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
              <div className="space-y-2">
                <Label>Oitava ({octaveShift > 0 ? `+${octaveShift}` : octaveShift})</Label>
                <Slider
                  value={[octaveShift]}
                  onValueChange={(v) => setOctaveShift(v[0])}
                  min={-2}
                  max={2}
                  step={1}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {hasRecording ? (
          <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-md px-3 py-1.5">
            <span className="text-sm font-medium text-green-400 mr-2">
              {formatTime(recordingDuration)}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 px-2 text-green-400 hover:text-green-300 hover:bg-green-500/20"
              onClick={playRecording}
              disabled={isPlayingRecord}
            >
              <Play className="w-4 h-4 mr-1" /> Ouvir
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 px-2 text-zinc-400 hover:text-white hover:bg-white/10"
              onClick={discardRecording}
              disabled={isPlayingRecord}
            >
              <X className="w-4 h-4 mr-1" /> Descartar
            </Button>
          </div>
        ) : (
          <Button
            variant={isRecording ? "destructive" : "outline"}
            className={
              !isRecording ? "bg-white/5 border-white/10 hover:bg-white/10 text-zinc-300" : ""
            }
            onClick={toggleRecording}
          >
            {isRecording ? (
              <Square className="w-4 h-4 mr-2" />
            ) : (
              <Circle fill="currentColor" className="text-red-500 w-4 h-4 mr-2" />
            )}
            {isRecording ? `Parar Gravação (${formatTime(recordingDuration)})` : "Gravar"}
          </Button>
        )}

        <Button
          variant={isMarkMode ? "default" : "outline"}
          className={
            !isMarkMode
              ? "bg-white/5 border-white/10 hover:bg-white/10 text-zinc-300"
              : "bg-violet-600 hover:bg-violet-700 text-white"
          }
          onClick={() => {
            setIsMarkMode(!isMarkMode);
            setHasRecording(false);
            setIsRecording(false);
          }}
        >
          <Edit2 className="w-4 h-4 mr-2" />
          Marcar
        </Button>

        {isMarkMode && markedKeys.size > 0 && (
          <Button
            variant="default"
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={playMarkedKeys}
          >
            <Play className="w-4 h-4 mr-2" />
            Tocar
          </Button>
        )}

        <div className="flex items-center gap-2 ml-auto border-l border-zinc-700 pl-4">
          {grooves && grooves.length > 0 && (
            <div className="flex items-center gap-2 mr-2 pr-4 border-r border-zinc-700">
              <Select value={selectedGrooveIdx} onValueChange={setSelectedGrooveIdx}>
                <SelectTrigger className="w-[160px] bg-zinc-800 border-zinc-700 text-zinc-100 font-medium h-10">
                  <SelectValue placeholder="Escolher Ritmo" />
                </SelectTrigger>
                <SelectContent>
                  {grooves.map((g, idx) => (
                    <SelectItem key={idx} value={idx.toString()}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={grooveSpeed.toString()} onValueChange={(v) => setGrooveSpeed(Number(v))}>
                <SelectTrigger className="w-[85px] bg-zinc-800 border-zinc-700 text-zinc-100 font-medium h-10">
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
                    ? "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-300 font-medium h-10"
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
            className="w-full max-w-[280px] bg-zinc-800 text-zinc-100 text-sm h-10 border-zinc-700"
          />
          <Button 
            onClick={toggleCustomNotes} 
            disabled={!customNotesText.trim()}
            variant={isPlayingCustom ? "default" : "outline"}
            className={
              isPlayingCustom
                ? "bg-amber-500 hover:bg-amber-600 text-white font-medium h-10"
                : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-300 font-medium h-10"
            }
          >
            {isPlayingCustom ? <Square className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
            {isPlayingCustom ? "Parar Texto" : "Tocar Texto"}
          </Button>
        </div>
      </div>

      {/* PIANO KEYBOARD */}
      <div className="relative flex select-none mb-12 shadow-2xl rounded-xl p-2 bg-zinc-800 border border-zinc-700 overflow-x-auto max-w-full">
        {keys
          .filter((k) => !k.isBlack)
          .map((whiteKey, idx) => {
            const isActive = activeKeys.has(whiteKey.midi);
            const isMarked = markedKeys.has(whiteKey.midi);
            return (
              <div
                key={whiteKey.midi}
                onMouseDown={() => pressKey(whiteKey.midi)}
                onMouseUp={() => releaseKey(whiteKey.midi)}
                onMouseLeave={() => releaseKey(whiteKey.midi)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  pressKey(whiteKey.midi);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  releaseKey(whiteKey.midi);
                }}
                className={`
                relative w-12 sm:w-16 h-48 sm:h-64 border-x border-b border-zinc-300 rounded-b-md
                flex flex-col justify-end pb-3 items-center cursor-pointer transition-colors
                ${isActive ? "bg-zinc-200" : isMarked ? "bg-violet-200" : "bg-white hover:bg-zinc-50"}
              `}
                style={{
                  boxShadow: isActive
                    ? "inset 0 0 10px rgba(0,0,0,0.2)"
                    : "inset 0 -3px 5px rgba(0,0,0,0.1)",
                }}
              >
                <span className="text-[10px] sm:text-xs font-semibold text-zinc-500 uppercase">
                  {showShortcuts ? whiteKey.shortcut : whiteKey.labelSharp}
                </span>
              </div>
            );
          })}

        {/* Black keys container overlay */}
        <div className="absolute top-2 left-2 right-2 flex pointer-events-none">
          {keys.map((key, i) => {
            if (!key.isBlack) {
              // We need a spacer for white keys, except we only space where black keys would be.
              // Actually, black keys are positioned relative to the white keys.
              // It's easier to absolute position black keys.
              return null;
            }

            // Calculate absolute position based on how many white keys came before it
            const whiteKeysBefore = keys.slice(0, i).filter((k) => !k.isBlack).length;

            const isActive = activeKeys.has(key.midi);
            const isMarked = markedKeys.has(key.midi);

            return (
              <div
                key={key.midi}
                className="pointer-events-auto absolute z-10"
                style={{
                  // The offset is: whiteKeysBefore * whiteKeyWidth - (blackKeyWidth / 2)
                  // using % for fluid width
                  left: `calc(${whiteKeysBefore} * (100% / 17) - (100% / 17 / 3))`,
                  width: `calc(100% / 17 / 1.5)`,
                }}
              >
                <div
                  onMouseDown={() => pressKey(key.midi)}
                  onMouseUp={() => releaseKey(key.midi)}
                  onMouseLeave={() => releaseKey(key.midi)}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    pressKey(key.midi);
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    releaseKey(key.midi);
                  }}
                  className={`
                    w-full h-28 sm:h-40 rounded-b-md flex flex-col justify-end pb-3 items-center cursor-pointer transition-colors
                    ${isActive ? "bg-zinc-700" : isMarked ? "bg-violet-800" : "bg-zinc-900 hover:bg-zinc-800"}
                  `}
                  style={{
                    boxShadow: isActive
                      ? "inset 0 0 10px rgba(0,0,0,0.8)"
                      : "2px 2px 5px rgba(0,0,0,0.3), inset 0 -3px 5px rgba(255,255,255,0.1)",
                  }}
                >
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[9px] sm:text-[10px] font-semibold text-zinc-300 uppercase leading-none">
                      {showShortcuts ? key.shortcut : key.labelSharp}
                    </span>
                    {!showShortcuts && (
                      <span className="text-[9px] sm:text-[10px] font-semibold text-zinc-400 uppercase leading-none">
                        {key.labelFlat}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* INSTRUCTIONS TEXT */}
      <div className="w-full text-left space-y-6 text-zinc-300 px-4">
        <div>
          <h2 className="text-xl font-bold text-white mb-3">Tocar piano online</h2>
          <p className="text-sm leading-relaxed">
            Usa o teclado do teu computador ou clica nas teclas do piano para o tocares. A fila
            superior de teclas do teclado corresponde às teclas brancas, e a fila de algarismos
            corresponde às teclas pretas. Podes tocar múltiplas notas simultaneamente.
          </p>
          <br />
          <p className="text-sm leading-relaxed">
            Clica em "Definições" para personalizares o piano. Uma janela pop-up vai aparecer, onde
            vais poder escolher mostrar os atalhos do teclado em vez dos nomes das notas, ajustar o
            volume, e mudar a oitava se quiseres tocar notas mais agudas ou mais graves.
          </p>
          <br />
          <p className="text-sm leading-relaxed">
            Clica no botão "Gravar" para gravares o que estás a tocar. Podes gravar até um máximo de
            5 minutos. Clica no botão outra vez para parares a gravação. Podes usar o mesmo botão
            para reproduzires a gravação novamente, descarregá-la, ou começares uma nova.
          </p>
          <br />
          <p className="text-sm leading-relaxed">
            Clica no botão "Marcar" para marcares notas no piano. Toca as notas marcadas clicando em
            "Tocar" (visível apenas após as notas terem sido marcadas) ou na barra de espaços. Podes
            salvar ou partilhar as tuas marcações copiando o endereço web na janela do teu
            navegador.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-3">Exercícios de piano online grátis</h2>
          <p className="text-sm leading-relaxed">
            Experimenta os nossos{" "}
            <a href="#" className="text-violet-400 hover:underline">
              exercícios de piano grátis
            </a>{" "}
            e aprende a tocar notas, intervalos, acordes e escalas no piano. Irás também encontrar
            vários outros exercícios musicais que irão expandir o teu conhecimento musical e
            ajudar-te a tocar piano melhor.
          </p>
        </div>
      </div>
    </div>
  );
}
