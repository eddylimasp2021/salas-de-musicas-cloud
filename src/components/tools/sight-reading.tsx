import { useState, useRef, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, RefreshCcw, Volume2, Trophy, Music } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";

type GameState = "menu" | "playing" | "gameover";

interface StaffNote {
  midi: number;
  name: string;
  y: number;
  ledgerLines: number[];
}

// C4 to A5 in Treble Clef
const NOTES: StaffNote[] = [
  { midi: 81, name: "A", y: 10, ledgerLines: [10] }, // A5
  { midi: 79, name: "G", y: 15, ledgerLines: [] }, // G5
  { midi: 77, name: "F", y: 20, ledgerLines: [] }, // F5 (top line)
  { midi: 76, name: "E", y: 25, ledgerLines: [] }, // E5
  { midi: 74, name: "D", y: 30, ledgerLines: [] }, // D5
  { midi: 72, name: "C", y: 35, ledgerLines: [] }, // C5
  { midi: 71, name: "B", y: 40, ledgerLines: [] }, // B4
  { midi: 69, name: "A", y: 45, ledgerLines: [] }, // A4
  { midi: 67, name: "G", y: 50, ledgerLines: [] }, // G4
  { midi: 65, name: "F", y: 55, ledgerLines: [] }, // F4
  { midi: 64, name: "E", y: 60, ledgerLines: [] }, // E4 (bottom line)
  { midi: 62, name: "D", y: 65, ledgerLines: [] }, // D4
  { midi: 60, name: "C", y: 70, ledgerLines: [70] }, // C4
];

const NOTE_NAMES = ["C", "D", "E", "F", "G", "A", "B"];

export function SightReading() {
  const [gameState, setGameState] = useState<GameState>("menu");
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const [currentNote, setCurrentNote] = useState<StaffNote | null>(null);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  const engineRef = useRef<SoundfontEngine | null>(null);

  useEffect(() => {
    engineRef.current = new SoundfontEngine();
    // Default to piano for sight reading
    engineRef.current.switchInstrument("piano");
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
    const randomIdx = Math.floor(Math.random() * NOTES.length);
    const newNote = NOTES[randomIdx];
    setCurrentNote(newNote);

    // Play the note
    engineRef.current?.stopAll();
    engineRef.current?.playNote(newNote.midi);
  };

  const handleAnswer = (noteName: string) => {
    if (feedback !== null || !currentNote) return; // Prevent multiple clicks

    setSelectedNote(noteName);

    if (noteName === currentNote.name) {
      setFeedback("correct");
      setScore((s) => s + 1);
      setTimeout(() => {
        setFeedback(null);
        setSelectedNote(null);
        generateQuestion();
      }, 800);
    } else {
      setFeedback("wrong");
      const newLives = lives - 1;
      setLives(newLives);

      // Play a wrong sound effect or chord? Or just the correct note again
      engineRef.current?.stopAll();
      engineRef.current?.playNote(currentNote.midi); // remind them of the correct note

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

  if (gameState === "menu") {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="text-center p-8 border-2 shadow-md">
          <Music className="h-16 w-16 mx-auto mb-6 text-primary" />
          <h2 className="text-3xl font-bold mb-2">Leitura de Partitura</h2>
          <p className="text-muted-foreground mb-8">
            Treine sua leitura à primeira vista. Identifique a nota na pauta (Clave de Sol) o mais
            rápido possível!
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
    <div className="max-w-2xl mx-auto space-y-6">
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

      <Card className="p-8 text-center relative overflow-hidden bg-[#faf8f5] dark:bg-[#1a1c23]">
        {/* Background feedback flashes */}
        {feedback === "correct" && (
          <div className="absolute inset-0 bg-green-500/20 z-0 animate-in fade-in" />
        )}
        {feedback === "wrong" && (
          <div className="absolute inset-0 bg-red-500/20 z-0 animate-in fade-in" />
        )}

        <div className="relative z-10 space-y-12">
          <div className="flex justify-center mt-8 mb-4">
            {/* The SVG Staff */}
            <svg
              width="300"
              height="120"
              viewBox="0 0 300 120"
              className="drop-shadow-sm text-foreground"
            >
              {/* 5 Staff Lines (E4 to F5) */}
              {[20, 30, 40, 50, 60].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="300"
                  y2={y}
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              ))}

              {/* Treble Clef (𝄞) */}
              <text x="10" y="65" fontSize="70" fontFamily="serif" fill="currentColor">
                𝄞
              </text>

              {/* The Note */}
              {currentNote && (
                <g transform="translate(150, 0)">
                  {/* Ledger lines */}
                  {currentNote.ledgerLines.map((ly) => (
                    <line
                      key={`ledger-${ly}`}
                      x1="-15"
                      y1={ly}
                      x2="15"
                      y2={ly}
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Notehead */}
                  <ellipse
                    cx="0"
                    cy={currentNote.y}
                    rx="6"
                    ry="5"
                    fill="currentColor"
                    transform={`rotate(-15 0 ${currentNote.y})`}
                  />

                  {/* Stem */}
                  {currentNote.y >= 40 ? ( // B4 or below: stem goes up
                    <line
                      x1="5.5"
                      y1={currentNote.y}
                      x2="5.5"
                      y2={currentNote.y - 30}
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  ) : (
                    // Above B4: stem goes down
                    <line
                      x1="-5.5"
                      y1={currentNote.y}
                      x2="-5.5"
                      y2={currentNote.y + 30}
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  )}
                </g>
              )}
            </svg>
          </div>

          <div className="flex justify-center flex-wrap gap-3 max-w-lg mx-auto">
            {NOTE_NAMES.map((note) => {
              let variant: "default" | "outline" | "secondary" = "outline";
              let btnClass = "w-16 h-16 text-2xl font-bold rounded-2xl";

              if (feedback !== null) {
                if (note === currentNote?.name) {
                  // This is the correct answer
                  variant = "default";
                  btnClass += " bg-green-500 hover:bg-green-600 text-white";
                } else if (note === selectedNote && feedback === "wrong") {
                  // This is the wrong answer the user clicked
                  variant = "default";
                  btnClass += " bg-red-500 hover:bg-red-600 text-white";
                } else {
                  // Unselected, keep faded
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
              A nota correta era {currentNote?.name}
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
