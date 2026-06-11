import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Play, Guitar, Piano } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";
import {
  ROOT_NOTES,
  ChordType,
  getGuitarShape,
  getPianoNotes,
  GuitarChordShape,
} from "@/lib/chord-db";

const CHORD_TYPES: { value: ChordType; label: string }[] = [
  { value: "major", label: "Maior" },
  { value: "minor", label: "m" },
  { value: "7", label: "7" },
  { value: "m7", label: "m7" },
  { value: "maj7", label: "maj7" },
  { value: "dim", label: "dim" },
  { value: "aug", label: "aug" },
  { value: "9", label: "9" },
];

export function ChordDictionary() {
  const [root, setRoot] = useState<string>("C");
  const [type, setType] = useState<ChordType>("major");
  const [instrument, setInstrument] = useState<"guitar" | "piano">("guitar");

  const engineRef = useRef<SoundfontEngine | null>(null);

  useEffect(() => {
    engineRef.current = new SoundfontEngine();
    return () => {
      engineRef.current?.stopAll();
    };
  }, []);

  useEffect(() => {
    // Switch instrument sound
    engineRef.current?.switchInstrument(instrument === "guitar" ? "guitar-acoustic" : "piano");
  }, [instrument]);

  const playChord = () => {
    if (!engineRef.current) return;
    engineRef.current.init(); // Ensure audio context starts during user gesture

    if (instrument === "guitar") {
      // For guitar, we play the notes of the frets. Standard tuning E2=40, A2=45, D3=50, G3=55, B3=59, E4=64
      const stringRoots = [40, 45, 50, 55, 59, 64];
      const shape = getGuitarShape(root, type);
      shape.frets.forEach((fret, index) => {
        if (fret !== -1) {
          // Add a slight arpeggio delay for realism
          setTimeout(() => {
            engineRef.current?.playNote(stringRoots[index] + fret);
          }, index * 40);
        }
      });
    } else {
      const notes = getPianoNotes(root, type, 4); // Root in 4th octave
      notes.forEach((note) => engineRef.current?.playNote(note));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-card p-6 rounded-xl border shadow-sm">
        <div className="space-y-4 w-full md:w-auto">
          <div>
            <p className="text-sm text-muted-foreground mb-2">Tônica</p>
            <div className="flex flex-wrap gap-1">
              {ROOT_NOTES.map((n) => (
                <Button
                  key={n}
                  variant={root === n ? "default" : "outline"}
                  size="sm"
                  onClick={() => setRoot(n)}
                  className="w-10 h-10"
                >
                  {n}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-muted-foreground mb-2">Tipo de Acorde</p>
            <div className="flex flex-wrap gap-1">
              {CHORD_TYPES.map((t) => (
                <Button
                  key={t.value}
                  variant={type === t.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setType(t.value)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="text-4xl font-bold text-primary min-w-[100px] text-center">
            {root}
            {type === "major" ? "" : type}
          </div>

          <ToggleGroup
            type="single"
            value={instrument}
            onValueChange={(v) => v && setInstrument(v as any)}
          >
            <ToggleGroupItem value="guitar" aria-label="Violão">
              <Guitar className="h-4 w-4 mr-2" /> Violão
            </ToggleGroupItem>
            <ToggleGroupItem value="piano" aria-label="Teclado">
              <Piano className="h-4 w-4 mr-2" /> Teclado
            </ToggleGroupItem>
          </ToggleGroup>

          <Button size="lg" onClick={playChord} className="w-full">
            <Play className="h-5 w-5 mr-2" /> Ouvir Acorde
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-8 flex justify-center items-center min-h-[400px] bg-accent/10">
          {instrument === "guitar" ? (
            <GuitarVisualizer shape={getGuitarShape(root, type)} />
          ) : (
            <PianoVisualizer notes={getPianoNotes(root, type, 4)} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ----------------------------------------------------------------------------
// GUITAR VISUALIZER
// ----------------------------------------------------------------------------

function GuitarVisualizer({ shape }: { shape: GuitarChordShape }) {
  const numFrets = 5;
  const numStrings = 6;
  const stringSpacing = 30;
  const fretSpacing = 50;

  const width = (numStrings - 1) * stringSpacing + 60;
  const height = numFrets * fretSpacing + 60;

  return (
    <div className="flex flex-col items-center">
      <svg width={width} height={height} className="bg-transparent">
        <g transform="translate(30, 40)">
          {/* Base Fret Indicator */}
          {shape.baseFret > 1 && (
            <text x="-25" y="25" fontSize="16" fill="currentColor" fontWeight="bold">
              {shape.baseFret}fr
            </text>
          )}

          {/* Nut (Thick line if baseFret === 1) */}
          {shape.baseFret === 1 && (
            <line
              x1="0"
              y1="0"
              x2={(numStrings - 1) * stringSpacing}
              y2="0"
              stroke="currentColor"
              strokeWidth="6"
            />
          )}

          {/* Frets (Horizontal lines) */}
          {Array.from({ length: numFrets + 1 }).map((_, i) => (
            <line
              key={`fret-${i}`}
              x1="0"
              y1={i * fretSpacing}
              x2={(numStrings - 1) * stringSpacing}
              y2={i * fretSpacing}
              stroke="currentColor"
              strokeWidth={i === 0 && shape.baseFret === 1 ? 0 : 2}
            />
          ))}

          {/* Strings (Vertical lines) */}
          {Array.from({ length: numStrings }).map((_, i) => (
            <line
              key={`string-${i}`}
              x1={i * stringSpacing}
              y1="0"
              x2={i * stringSpacing}
              y2={numFrets * fretSpacing}
              stroke="currentColor"
              strokeWidth={1 + (numStrings - i) * 0.3} // Thicker strings for bass
            />
          ))}

          {/* Markers (X and O) for strings */}
          {shape.frets.map((fret, i) => {
            if (fret === -1) {
              return (
                <text
                  key={`mute-${i}`}
                  x={i * stringSpacing}
                  y="-15"
                  textAnchor="middle"
                  fontSize="16"
                  fill="currentColor"
                  fontWeight="bold"
                >
                  X
                </text>
              );
            }
            if (fret === 0) {
              return (
                <circle
                  key={`open-${i}`}
                  cx={i * stringSpacing}
                  cy="-20"
                  r="5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              );
            }
            return null;
          })}

          {/* Finger Dots */}
          {shape.frets.map((fret, i) => {
            if (fret > 0) {
              const relativeFret = fret - shape.baseFret;
              if (relativeFret >= 0 && relativeFret < numFrets) {
                return (
                  <circle
                    key={`dot-${i}`}
                    cx={i * stringSpacing}
                    cy={relativeFret * fretSpacing + fretSpacing / 2}
                    r="9"
                    fill="hsl(var(--primary))"
                  />
                );
              }
            }
            return null;
          })}
        </g>
      </svg>
    </div>
  );
}

// ----------------------------------------------------------------------------
// PIANO VISUALIZER
// ----------------------------------------------------------------------------

function PianoVisualizer({ notes }: { notes: number[] }) {
  // We'll draw 2 octaves starting from C3 (midi 48) to B4 (midi 71)
  const startMidi = 48; // C3
  const endMidi = 71; // B4

  const whiteKeys = [0, 2, 4, 5, 7, 9, 11];
  const isWhite = (midi: number) => whiteKeys.includes(midi % 12);

  // Calculate total white keys to determine width
  let totalWhiteKeys = 0;
  for (let i = startMidi; i <= endMidi; i++) {
    if (isWhite(i)) totalWhiteKeys++;
  }

  const whiteKeyWidth = 40;
  const whiteKeyHeight = 160;
  const blackKeyWidth = 24;
  const blackKeyHeight = 100;
  const svgWidth = totalWhiteKeys * whiteKeyWidth;

  const activeNotes = new Set(notes);

  let currentX = 0;
  const whiteKeysRender = [];
  const blackKeysRender = [];

  for (let midi = startMidi; midi <= endMidi; midi++) {
    const isActive = activeNotes.has(midi);

    if (isWhite(midi)) {
      whiteKeysRender.push(
        <rect
          key={midi}
          x={currentX}
          y={0}
          width={whiteKeyWidth}
          height={whiteKeyHeight}
          fill={isActive ? "hsl(var(--primary))" : "white"}
          stroke="#ccc"
          strokeWidth="1"
          rx="4"
          ry="4"
        />,
      );

      // Draw a black key if the next note is black
      if (midi < endMidi && !isWhite(midi + 1)) {
        const nextIsActive = activeNotes.has(midi + 1);
        blackKeysRender.push(
          <rect
            key={midi + 1}
            x={currentX + whiteKeyWidth - blackKeyWidth / 2}
            y={0}
            width={blackKeyWidth}
            height={blackKeyHeight}
            fill={nextIsActive ? "hsl(var(--primary))" : "#333"}
            rx="2"
            ry="2"
          />,
        );
      }

      currentX += whiteKeyWidth;
    }
  }

  return (
    <div className="overflow-x-auto w-full flex justify-center py-4">
      <svg width={svgWidth} height={whiteKeyHeight} className="drop-shadow-lg rounded-b-md">
        {whiteKeysRender}
        {blackKeysRender}
      </svg>
    </div>
  );
}
