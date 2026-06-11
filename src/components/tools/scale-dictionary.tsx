import { useState, useRef, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Play, Guitar, Piano, BookOpen } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";

const ROOT_NOTES = [
  { val: 0, label: "C" },
  { val: 1, label: "C#" },
  { val: 2, label: "D" },
  { val: 3, label: "Eb" },
  { val: 4, label: "E" },
  { val: 5, label: "F" },
  { val: 6, label: "F#" },
  { val: 7, label: "G" },
  { val: 8, label: "Ab" },
  { val: 9, label: "A" },
  { val: 10, label: "Bb" },
  { val: 11, label: "B" },
];

const SCALES = {
  major: { name: "Maior (Jônio)", intervals: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: "Menor Natural (Eólio)", intervals: [0, 2, 3, 5, 7, 8, 10] },
  pentatonic_major: { name: "Pentatônica Maior", intervals: [0, 2, 4, 7, 9] },
  pentatonic_minor: { name: "Pentatônica Menor", intervals: [0, 3, 5, 7, 10] },
  blues: { name: "Blues", intervals: [0, 3, 5, 6, 7, 10] },
};

const STRINGS_MIDI = [64, 59, 55, 50, 45, 40]; // 1:E4 to 6:E2

export function ScaleDictionary() {
  const [root, setRoot] = useState<number>(0); // 0 = C
  const [scaleType, setScaleType] = useState<keyof typeof SCALES>("major");
  const [instrument, setInstrument] = useState<"piano" | "guitar">("guitar");
  const [isPlaying, setIsPlaying] = useState(false);

  const engineRef = useRef<SoundfontEngine | null>(null);

  useEffect(() => {
    engineRef.current = new SoundfontEngine();
    return () => {
      engineRef.current?.stopAll();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.switchInstrument(instrument === "guitar" ? "guitar-acoustic" : "piano");
  }, [instrument]);

  const currentScale = SCALES[scaleType];

  const playScale = () => {
    if (!engineRef.current || isPlaying) return;
    setIsPlaying(true);
    engineRef.current.init(); // Ensure audio context starts during user gesture

    // Generate scale notes starting from C3 (midi 48) for piano, or E2 (40) for guitar
    const baseMidi = instrument === "piano" ? 48 : 40;

    // Find the first root note above the base
    let firstRoot = baseMidi;
    while (firstRoot % 12 !== root) {
      firstRoot++;
    }

    const scaleNotes: number[] = [];
    currentScale.intervals.forEach((interval) => {
      scaleNotes.push(firstRoot + interval);
    });
    // add octave
    scaleNotes.push(firstRoot + 12);

    let delay = 0;
    scaleNotes.forEach((midi, index) => {
      setTimeout(() => {
        engineRef.current?.playNote(midi);
        if (index === scaleNotes.length - 1) {
          setIsPlaying(false);
        }
      }, delay);
      delay += 400; // 400ms between notes
    });
  };

  const getNoteRole = (midi: number) => {
    const relativeInterval = (midi - root + 120) % 12;
    if (relativeInterval === 0) return "root";
    if (currentScale.intervals.includes(relativeInterval)) return "scale";
    return null;
  };

  // SVG Drawing Helpers - GUITAR
  const BOARD_W = 900;
  const BOARD_H = 150;
  const NUT_X = 50;
  const FRET_WIDTH = (BOARD_W - NUT_X) / 15;

  const getStringY = (str: number) => 25 + (str - 1) * 20;
  const getFretX = (fret: number) => NUT_X + fret * FRET_WIDTH;
  const getDotX = (fret: number) =>
    fret === 0 ? NUT_X / 2 : NUT_X + fret * FRET_WIDTH - FRET_WIDTH / 2;

  const renderGuitar = () => {
    const markers = [];
    for (let string = 1; string <= 6; string++) {
      const openMidi = STRINGS_MIDI[string - 1];
      for (let fret = 0; fret <= 15; fret++) {
        const midi = openMidi + fret;
        const role = getNoteRole(midi);
        if (role) {
          markers.push(
            <circle
              key={`${string}-${fret}`}
              cx={getDotX(fret)}
              cy={getStringY(string)}
              r="8"
              fill={role === "root" ? "var(--primary)" : "#4ade80"}
              stroke="white"
              strokeWidth="1.5"
              className="drop-shadow-md"
            />,
          );
        }
      }
    }

    return (
      <div className="overflow-x-auto pb-4 flex justify-center">
        <svg
          width={BOARD_W}
          height={BOARD_H}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className="min-w-[700px] w-full max-w-full"
        >
          <rect x={NUT_X} y="15" width={BOARD_W - NUT_X} height="120" fill="#3E2723" rx="2" />
          <rect x={NUT_X - 6} y="15" width="6" height="120" fill="#f5f5dc" />

          {/* Dots */}
          {[3, 5, 7, 9, 15].map((fret) => (
            <circle
              key={fret}
              cx={getDotX(fret)}
              cy={getStringY(3) + 10}
              r="6"
              fill="#f5f5dc"
              opacity="0.6"
            />
          ))}
          <circle cx={getDotX(12)} cy={getStringY(2) + 10} r="5" fill="#f5f5dc" opacity="0.6" />
          <circle cx={getDotX(12)} cy={getStringY(4) + 10} r="5" fill="#f5f5dc" opacity="0.6" />

          {Array.from({ length: 15 }).map((_, i) => (
            <line
              key={i}
              x1={getFretX(i + 1)}
              y1="15"
              x2={getFretX(i + 1)}
              y2="135"
              stroke="#b0b0b0"
              strokeWidth="2.5"
            />
          ))}

          {[1, 2, 3, 4, 5, 6].map((str) => (
            <line
              key={str}
              x1="0"
              y1={getStringY(str)}
              x2={BOARD_W}
              y2={getStringY(str)}
              stroke={str <= 2 ? "#e0e0e0" : "#d4af37"}
              strokeWidth={str * 0.4 + 0.5}
            />
          ))}

          {Array.from({ length: 16 }).map((_, i) => (
            <text
              key={i}
              x={getDotX(i)}
              y="148"
              fontSize="12"
              fill="currentColor"
              textAnchor="middle"
              className="opacity-50"
            >
              {i}
            </text>
          ))}

          {markers}
        </svg>
      </div>
    );
  };

  // SVG Drawing Helpers - PIANO
  const renderPiano = () => {
    const START_MIDI = 48; // C3
    const KEYS_TOTAL = 36; // 3 octaves

    // Calculate white keys count
    let whiteKeysCount = 0;
    const isBlack = (midi: number) => {
      const note = midi % 12;
      return [1, 3, 6, 8, 10].includes(note);
    };

    for (let i = 0; i < KEYS_TOTAL; i++) {
      if (!isBlack(START_MIDI + i)) whiteKeysCount++;
    }

    const keyWidth = 40;
    const pianoWidth = whiteKeysCount * keyWidth;
    const pianoHeight = 150;

    const whiteKeys = [];
    const blackKeys = [];

    let currentWhiteX = 0;

    for (let i = 0; i < KEYS_TOTAL; i++) {
      const midi = START_MIDI + i;
      const role = getNoteRole(midi);

      const fillColor = role === "root" ? "var(--primary)" : role === "scale" ? "#4ade80" : null;

      if (!isBlack(midi)) {
        whiteKeys.push(
          <g key={midi}>
            <rect
              x={currentWhiteX}
              y={0}
              width={keyWidth}
              height={pianoHeight}
              fill={fillColor || "white"}
              stroke="#ccc"
              strokeWidth="1"
              rx="4"
              className={fillColor ? "opacity-90" : ""}
            />
            {role === "root" && (
              <circle cx={currentWhiteX + keyWidth / 2} cy={pianoHeight - 20} r="6" fill="white" />
            )}
          </g>,
        );
        currentWhiteX += keyWidth;
      }
    }

    currentWhiteX = 0;
    for (let i = 0; i < KEYS_TOTAL; i++) {
      const midi = START_MIDI + i;
      if (isBlack(midi)) {
        const role = getNoteRole(midi);
        const fillColor =
          role === "root" ? "var(--primary)" : role === "scale" ? "#22c55e" : "black";
        blackKeys.push(
          <g key={midi}>
            <rect
              x={currentWhiteX - keyWidth * 0.35}
              y={0}
              width={keyWidth * 0.7}
              height={pianoHeight * 0.65}
              fill={fillColor}
              rx="2"
            />
            {role === "root" && (
              <circle cx={currentWhiteX} cy={pianoHeight * 0.65 - 15} r="4" fill="white" />
            )}
          </g>,
        );
      } else {
        currentWhiteX += keyWidth;
      }
    }

    return (
      <div className="overflow-x-auto pb-4 flex justify-center">
        <svg
          width={pianoWidth}
          height={pianoHeight}
          viewBox={`0 0 ${pianoWidth} ${pianoHeight}`}
          className="drop-shadow-lg min-w-[600px]"
        >
          {whiteKeys}
          {blackKeys}
        </svg>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Controls */}
        <Card className="p-6 md:col-span-1 space-y-6">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-primary" />
            <h2 className="font-bold text-lg">Parâmetros</h2>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium">Nota Tônica (Raiz)</label>
            <div className="grid grid-cols-4 gap-2">
              {ROOT_NOTES.map((n) => (
                <Button
                  key={n.val}
                  variant={root === n.val ? "default" : "outline"}
                  className={root === n.val ? "shadow-glow" : ""}
                  onClick={() => setRoot(n.val)}
                >
                  {n.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium">Tipo de Escala</label>
            <Select value={scaleType} onValueChange={(v: keyof typeof SCALES) => setScaleType(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SCALES).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3 pt-4 border-t border-border/50">
            <label className="text-sm font-medium">Visualização</label>
            <ToggleGroup
              type="single"
              value={instrument}
              onValueChange={(v) => v && setInstrument(v as any)}
              className="justify-start"
            >
              <ToggleGroupItem value="guitar" aria-label="Violão" className="px-4 py-2">
                <Guitar className="h-4 w-4 mr-2" /> Violão
              </ToggleGroupItem>
              <ToggleGroupItem value="piano" aria-label="Teclado" className="px-4 py-2">
                <Piano className="h-4 w-4 mr-2" /> Teclado
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <Button className="w-full gap-2 mt-4" size="lg" onClick={playScale} disabled={isPlaying}>
            <Play className={`w-4 h-4 ${isPlaying ? "animate-pulse text-amber-500" : ""}`} />
            {isPlaying ? "Tocando..." : "Ouvir Escala"}
          </Button>
        </Card>

        {/* Display Area */}
        <Card className="p-8 md:col-span-2 flex flex-col justify-center min-h-[400px] overflow-hidden bg-card/50">
          <div className="text-center mb-10">
            <h3 className="text-3xl font-display font-bold">
              Escala de{" "}
              <span className="text-primary">{ROOT_NOTES.find((n) => n.val === root)?.label}</span>{" "}
              {currentScale.name}
            </h3>
            <div className="flex items-center justify-center gap-4 mt-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-primary" /> Tônica
              </span>
              <span className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-green-400" /> Notas da Escala
              </span>
            </div>
          </div>

          <div className="w-full px-2">
            {instrument === "guitar" ? renderGuitar() : renderPiano()}
          </div>
        </Card>
      </div>
    </div>
  );
}
