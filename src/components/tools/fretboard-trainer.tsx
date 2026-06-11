import { useState, useRef, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, RefreshCcw, Trophy, Guitar } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";

type GameState = "menu" | "playing" | "gameover";

interface FretPosition {
  string: number; // 1 to 6 (1=High E, 6=Low E)
  fret: number; // 0 to 12
  midi: number;
  name: string; // C, D, E...
}

const STRINGS_MIDI = [
  64, // 1: E4
  59, // 2: B3
  55, // 3: G3
  50, // 4: D3
  45, // 5: A2
  40, // 6: E2
];

const NOTE_NAMES_12 = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

// Generate all natural notes up to fret 12
const NATURAL_NOTES: FretPosition[] = [];
for (let string = 1; string <= 6; string++) {
  const openMidi = STRINGS_MIDI[string - 1];
  for (let fret = 0; fret <= 12; fret++) {
    const midi = openMidi + fret;
    const name = NOTE_NAMES_12[midi % 12];
    if (!name.includes("#") && !name.includes("b")) {
      NATURAL_NOTES.push({ string, fret, midi, name });
    }
  }
}

const NATURAL_NOTE_NAMES = ["C", "D", "E", "F", "G", "A", "B"];

export function FretboardTrainer() {
  const [gameState, setGameState] = useState<GameState>("menu");
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const [currentPosition, setCurrentPosition] = useState<FretPosition | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  const engineRef = useRef<SoundfontEngine | null>(null);

  useEffect(() => {
    engineRef.current = new SoundfontEngine();
    engineRef.current.switchInstrument("guitar-acoustic");
    return () => {
      engineRef.current?.stopAll();
    };
  }, []);

  const startGame = () => {
    engineRef.current?.init(); // Ensure audio context starts during user gesture
    setGameState("playing");
    setLives(3);
    setScore(0);
    setFeedback(null);
    setSelectedNote(null);
    generateQuestion();
  };

  const generateQuestion = () => {
    const randomIdx = Math.floor(Math.random() * NATURAL_NOTES.length);
    const newPos = NATURAL_NOTES[randomIdx];
    setCurrentPosition(newPos);
  };

  const handleAnswer = (noteName: string) => {
    if (feedback !== null || !currentPosition) return;

    setSelectedNote(noteName);

    if (noteName === currentPosition.name) {
      setFeedback("correct");
      setScore((s) => s + 1);
      engineRef.current?.stopAll();
      engineRef.current?.playNote(currentPosition.midi);

      setTimeout(() => {
        setFeedback(null);
        setSelectedNote(null);
        generateQuestion();
      }, 800);
    } else {
      setFeedback("wrong");
      const newLives = lives - 1;
      setLives(newLives);

      engineRef.current?.stopAll();
      engineRef.current?.playNote(currentPosition.midi); // show correct sound anyway

      if (newLives <= 0) {
        if (score > highScore) setHighScore(score);
        setTimeout(() => setGameState("gameover"), 1000);
      } else {
        setTimeout(() => {
          setFeedback(null);
          setSelectedNote(null);
          generateQuestion();
        }, 1200);
      }
    }
  };

  // SVG DRAWING PARAMS
  const BOARD_W = 800;
  const BOARD_H = 150;
  const NUT_X = 50;
  const FRET_WIDTH = (BOARD_W - NUT_X) / 12; // about 62.5

  const getStringY = (str: number) => {
    // Strings 1 to 6. Y goes from top to bottom.
    return 25 + (str - 1) * 20;
  };

  const getFretX = (fret: number) => {
    return NUT_X + fret * FRET_WIDTH;
  };

  const getDotX = (fret: number) => {
    if (fret === 0) return NUT_X / 2; // Open string mark
    return NUT_X + fret * FRET_WIDTH - FRET_WIDTH / 2;
  };

  if (gameState === "menu") {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="text-center p-8 border-2 shadow-md">
          <Guitar className="h-16 w-16 mx-auto mb-6 text-primary" />
          <h2 className="text-3xl font-bold mb-2">Mapeamento de Braço</h2>
          <p className="text-muted-foreground mb-8">
            Encontre e memorize as notas no braço do violão. Clique no nome da nota que corresponde
            à marcação vermelha.
          </p>

          <Button size="lg" className="h-16 px-12 text-xl shadow-glow" onClick={startGame}>
            Começar Treino
          </Button>

          {highScore > 0 && (
            <div className="mt-8 flex items-center justify-center text-amber-500 font-bold">
              <Trophy className="mr-2 h-5 w-5" /> Recorde: {highScore}
            </div>
          )}
        </Card>
      </div>
    );
  }

  if (gameState === "gameover") {
    return (
      <div className="max-w-md mx-auto text-center space-y-6">
        <Card className="p-8 border-destructive/50 border-2">
          <h2 className="text-4xl font-black text-destructive mb-2">Fim de Jogo</h2>
          <p className="text-xl mb-6">
            Você identificou <span className="font-bold text-primary">{score}</span> notas!
          </p>
          <div className="space-y-4">
            <Button size="lg" className="w-full" onClick={startGame}>
              <RefreshCcw className="mr-2 h-5 w-5" /> Tentar Novamente
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => setGameState("menu")}
            >
              Voltar ao Menu
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // PLAYING STATE
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-card p-4 rounded-xl border">
        <div className="flex gap-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart
              key={i}
              className={`h-8 w-8 ${i < lives ? "fill-destructive text-destructive" : "text-muted-foreground/30"}`}
            />
          ))}
        </div>
        <div className="text-2xl font-black font-display text-primary">Pontos: {score}</div>
      </div>

      <Card className="p-8 text-center relative overflow-hidden bg-white dark:bg-[#1a1c23]">
        {/* Background feedback flashes */}
        {feedback === "correct" && (
          <div className="absolute inset-0 bg-green-500/20 z-0 animate-in fade-in" />
        )}
        {feedback === "wrong" && (
          <div className="absolute inset-0 bg-red-500/20 z-0 animate-in fade-in" />
        )}

        <div className="relative z-10 space-y-12">
          {/* Fretboard SVG */}
          <div className="flex justify-center mt-4 mb-4 overflow-x-auto pb-4">
            <svg
              width="800"
              height="150"
              viewBox="0 0 800 150"
              className="drop-shadow-sm min-w-[600px] w-full max-w-full"
            >
              {/* Board Background */}
              <rect x={NUT_X} y="15" width={BOARD_W - NUT_X} height="120" fill="#3E2723" rx="2" />
              {/* Nut */}
              <rect x={NUT_X - 6} y="15" width="6" height="120" fill="#f5f5dc" />

              {/* Inlays (Dots) */}
              {[3, 5, 7, 9].map((fret) => (
                <circle
                  key={fret}
                  cx={getDotX(fret)}
                  cy={getStringY(3) + 10}
                  r="6"
                  fill="#f5f5dc"
                  opacity="0.6"
                />
              ))}
              {/* 12th fret double dot */}
              <circle cx={getDotX(12)} cy={getStringY(2) + 10} r="5" fill="#f5f5dc" opacity="0.6" />
              <circle cx={getDotX(12)} cy={getStringY(4) + 10} r="5" fill="#f5f5dc" opacity="0.6" />

              {/* Frets (Vertical Lines) */}
              {Array.from({ length: 12 }).map((_, i) => (
                <line
                  key={i}
                  x1={getFretX(i + 1)}
                  y1="15"
                  x2={getFretX(i + 1)}
                  y2="135"
                  stroke="#b0b0b0"
                  strokeWidth="3"
                />
              ))}

              {/* Strings (Horizontal Lines) */}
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

              {/* Fret numbers below */}
              {Array.from({ length: 13 }).map((_, i) => (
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

              {/* Question Marker */}
              {currentPosition && (
                <g className="animate-in zoom-in duration-300">
                  <circle
                    cx={getDotX(currentPosition.fret)}
                    cy={getStringY(currentPosition.string)}
                    r="12"
                    fill="var(--destructive)"
                    stroke="white"
                    strokeWidth="2"
                    className="shadow-xl"
                  />
                  {feedback === "wrong" && (
                    <text
                      x={getDotX(currentPosition.fret)}
                      y={getStringY(currentPosition.string) + 4}
                      fontSize="12"
                      fill="white"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {currentPosition.name}
                    </text>
                  )}
                </g>
              )}
            </svg>
          </div>

          <div className="flex justify-center flex-wrap gap-3 max-w-xl mx-auto">
            {NATURAL_NOTE_NAMES.map((note) => {
              let variant: "default" | "outline" | "secondary" = "outline";
              let btnClass = "w-16 h-16 text-2xl font-bold rounded-2xl";

              if (feedback !== null) {
                if (note === currentPosition?.name) {
                  // Correct answer
                  variant = "default";
                  btnClass += " bg-green-500 hover:bg-green-600 text-white";
                } else if (note === selectedNote && feedback === "wrong") {
                  // Wrong clicked
                  variant = "default";
                  btnClass += " bg-red-500 hover:bg-red-600 text-white";
                } else {
                  btnClass += " opacity-50";
                }
              }

              return (
                <Button
                  key={note}
                  size="lg"
                  variant={variant}
                  className={btnClass}
                  onClick={() => handleAnswer(note)}
                  disabled={feedback !== null}
                >
                  {note}
                </Button>
              );
            })}
          </div>

          {feedback === "wrong" && (
            <p className="text-destructive font-bold animate-in slide-in-from-bottom-2">
              A nota correta era {currentPosition?.name}
            </p>
          )}
        </div>
      </Card>

      <div className="text-center">
        <Button variant="ghost" onClick={() => setGameState("menu")}>
          Sair do Jogo
        </Button>
      </div>
    </div>
  );
}
