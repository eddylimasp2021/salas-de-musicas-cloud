import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Play, RefreshCcw, Guitar, Piano, Volume2, Trophy } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CHORD_INTERVALS, ROOT_NOTES } from "@/lib/chord-db";

type GameMode = "notes" | "chords" | "intervals";
type GameState = "menu" | "playing" | "gameover";

// Utility for getting note name from midi (ignoring octave for simple note mode)
const getNoteName = (midi: number) => {
  const notes = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  return notes[midi % 12];
};

const INTERVAL_NAMES: Record<number, string> = {
  1: "2ª Menor",
  2: "2ª Maior",
  3: "3ª Menor",
  4: "3ª Maior",
  5: "4ª Justa",
  7: "5ª Justa",
  12: "Oitava",
};

export function EarTraining() {
  const [gameState, setGameState] = useState<GameState>("menu");
  const [mode, setMode] = useState<GameMode>("notes");
  const [instrument, setInstrument] = useState<"piano" | "guitar">("piano");

  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);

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

  const startGame = (selectedMode: GameMode) => {
    engineRef.current?.init(); // Ensure audio context is started during user gesture
    setMode(selectedMode);
    setGameState("playing");
    setLives(3);
    setScore(0);
    setFeedback(null);
    generateQuestion(selectedMode);
  };

  const generateQuestion = (currentMode: GameMode) => {
    let question: any = {};
    let opts: string[] = [];

    if (currentMode === "notes") {
      // Pick a random note between C3 (48) and B4 (71)
      const midi = Math.floor(Math.random() * 24) + 48;
      const answer = getNoteName(midi);
      question = { type: "note", midi, answer };

      // Generate 3 wrong options
      const allNotes = [...ROOT_NOTES].filter((n) => n !== answer);
      const wrong = allNotes.sort(() => 0.5 - Math.random()).slice(0, 3);
      opts = [answer, ...wrong].sort(() => 0.5 - Math.random());
    } else if (currentMode === "chords") {
      // Pick random root and major or minor
      const rootMidi = Math.floor(Math.random() * 12) + 60; // C4 to B4
      const isMajor = Math.random() > 0.5;
      const answer = isMajor ? "Maior" : "Menor";
      const intervals = isMajor ? CHORD_INTERVALS["major"] : CHORD_INTERVALS["minor"];
      const notes = intervals.map((i) => rootMidi + i);
      question = { type: "chord", notes, answer };
      opts = ["Maior", "Menor"];
    } else if (currentMode === "intervals") {
      // Pick random root and an interval
      const rootMidi = Math.floor(Math.random() * 12) + 60; // C4 to B4
      const intervalKeys = Object.keys(INTERVAL_NAMES).map(Number);
      const interval = intervalKeys[Math.floor(Math.random() * intervalKeys.length)];
      const answer = INTERVAL_NAMES[interval];

      question = { type: "interval", notes: [rootMidi, rootMidi + interval], answer };

      // Generate wrong options
      const allIntNames = Object.values(INTERVAL_NAMES).filter((n) => n !== answer);
      const wrong = allIntNames.sort(() => 0.5 - Math.random()).slice(0, 3);
      opts = [answer, ...wrong].sort(() => 0.5 - Math.random());
    }

    setCurrentQuestion(question);
    setOptions(opts);

    // Play automatically after a short delay
    setTimeout(() => playQuestion(question), 500);
  };

  const playQuestion = (q = currentQuestion) => {
    if (!engineRef.current || !q) return;

    engineRef.current.stopAll();

    if (q.type === "note") {
      engineRef.current.playNote(q.midi);
    } else if (q.type === "chord") {
      q.notes.forEach((n: number) => engineRef.current?.playNote(n));
    } else if (q.type === "interval") {
      // Arpeggiate intervals
      engineRef.current.playNote(q.notes[0]);
      setTimeout(() => {
        engineRef.current?.playNote(q.notes[1]);
      }, 500);
    }
  };

  const handleAnswer = (opt: string) => {
    if (feedback !== null) return; // Prevent multiple clicks

    if (opt === currentQuestion.answer) {
      setFeedback("correct");
      setScore((s) => s + 1);
      setTimeout(() => {
        setFeedback(null);
        generateQuestion(mode);
      }, 1000);
    } else {
      setFeedback("wrong");
      const newLives = lives - 1;
      setLives(newLives);

      if (newLives <= 0) {
        if (score > highScore) setHighScore(score);
        setTimeout(() => setGameState("gameover"), 1000);
      } else {
        setTimeout(() => {
          setFeedback(null);
          generateQuestion(mode);
        }, 1500);
      }
    }
  };

  if (gameState === "menu") {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="text-center p-8 border-2 shadow-md">
          <Volume2 className="h-16 w-16 mx-auto mb-6 text-primary" />
          <h2 className="text-3xl font-bold mb-2">Treinamento de Ouvido</h2>
          <p className="text-muted-foreground mb-8">
            Desenvolva seu ouvido musical adivinhando as notas, acordes ou intervalos tocados.
          </p>

          <div className="flex justify-center mb-8">
            <ToggleGroup
              type="single"
              value={instrument}
              onValueChange={(v) => v && setInstrument(v as any)}
            >
              <ToggleGroupItem value="piano" aria-label="Teclado" className="px-6 py-3">
                <Piano className="h-5 w-5 mr-2" /> Teclado
              </ToggleGroupItem>
              <ToggleGroupItem value="guitar" aria-label="Violão" className="px-6 py-3">
                <Guitar className="h-5 w-5 mr-2" /> Violão
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              size="lg"
              className="h-24 flex-col gap-2 text-lg"
              onClick={() => startGame("notes")}
            >
              Notas Simples
              <span className="text-xs font-normal opacity-80">Qual é a nota tocada?</span>
            </Button>
            <Button
              size="lg"
              className="h-24 flex-col gap-2 text-lg"
              onClick={() => startGame("chords")}
            >
              Acordes
              <span className="text-xs font-normal opacity-80">Maior ou Menor?</span>
            </Button>
            <Button
              size="lg"
              className="h-24 flex-col gap-2 text-lg"
              onClick={() => startGame("intervals")}
            >
              Intervalos
              <span className="text-xs font-normal opacity-80">Qual a distância?</span>
            </Button>
          </div>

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
          <h2 className="text-4xl font-black text-destructive mb-2">Game Over!</h2>
          <p className="text-xl mb-6">
            Sua pontuação final foi: <span className="font-bold text-primary">{score}</span>
          </p>
          <div className="space-y-4">
            <Button size="lg" className="w-full" onClick={() => startGame(mode)}>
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

      <Card className="p-12 text-center relative overflow-hidden">
        {feedback === "correct" && (
          <div className="absolute inset-0 bg-green-500/20 z-0 animate-in fade-in" />
        )}
        {feedback === "wrong" && (
          <div className="absolute inset-0 bg-red-500/20 z-0 animate-in fade-in" />
        )}

        <div className="relative z-10 space-y-8">
          <Button
            size="lg"
            variant="secondary"
            className="w-32 h-32 rounded-full mx-auto"
            onClick={() => playQuestion()}
          >
            <Play className="h-12 w-12 ml-2" />
          </Button>

          <p className="text-lg font-medium text-muted-foreground">
            {mode === "notes" && "Qual nota foi tocada?"}
            {mode === "chords" && "Este acorde é Maior ou Menor?"}
            {mode === "intervals" && "Qual é o intervalo tocado?"}
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-lg mx-auto">
            {options.map((opt) => (
              <Button
                key={opt}
                size="lg"
                variant={
                  feedback === "correct" && opt === currentQuestion.answer
                    ? "default"
                    : feedback === "wrong" && opt === currentQuestion.answer
                      ? "default" // show correct if wrong
                      : feedback === "wrong"
                        ? "outline"
                        : "outline"
                }
                className={`h-16 text-xl font-bold ${feedback === "wrong" && opt === currentQuestion.answer ? "bg-green-600 hover:bg-green-600 text-white" : ""} ${feedback === "correct" && opt === currentQuestion.answer ? "bg-green-600 hover:bg-green-600 text-white" : ""}`}
                onClick={() => handleAnswer(opt)}
                disabled={feedback !== null}
              >
                {opt}
              </Button>
            ))}
          </div>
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
