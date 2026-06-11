import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Music2, ArrowLeft, Mic, MicOff } from "lucide-react";

export const Route = createFileRoute("/tools/tuner")({
  head: () => ({ meta: [{ title: "Afinador · Sonata" }] }),
  component: TunerPage,
});

const NOTE_STRINGS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function getNoteFromFrequency(frequency: number) {
  const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
  return Math.round(noteNum) + 69;
}

function getFrequencyFromNote(note: number) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

function getNoteName(note: number) {
  return NOTE_STRINGS[note % 12];
}

function getOctave(note: number) {
  return Math.floor(note / 12) - 1;
}

// Autocorrelation algorithm for pitch detection
function autoCorrelate(buf: Float32Array, sampleRate: number) {
  let size = buf.length;
  let rms = 0;

  for (let i = 0; i < size; i++) {
    const val = buf[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return -1; // Not enough signal

  let r1 = 0,
    r2 = size - 1,
    thres = 0.2;
  for (let i = 0; i < size / 2; i++)
    if (Math.abs(buf[i]) < thres) {
      r1 = i;
      break;
    }
  for (let i = 1; i < size / 2; i++)
    if (Math.abs(buf[size - i]) < thres) {
      r2 = size - i;
      break;
    }

  buf = buf.slice(r1, r2);
  size = buf.length;

  const c = new Array(size).fill(0);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size - i; j++) {
      c[i] = c[i] + buf[j] * buf[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1,
    maxpos = -1;
  for (let i = d; i < size; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  let T0 = maxpos;

  const x1 = c[T0 - 1],
    x2 = c[T0],
    x3 = c[T0 + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  return sampleRate / T0;
}

function TunerPage() {
  const [isListening, setIsListening] = useState(false);
  const [pitch, setPitch] = useState<number | null>(null);
  const [note, setNote] = useState<number | null>(null);
  const [cents, setCents] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const reqIdRef = useRef<number | null>(null);

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      setIsListening(true);
      setError(null);
      updatePitch();
    } catch (err) {
      setError("Permissão de microfone negada ou dispositivo não encontrado.");
      console.error(err);
    }
  };

  const stopListening = () => {
    if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close();
    }
    setIsListening(false);
    setPitch(null);
    setNote(null);
    setCents(0);
  };

  const updatePitch = () => {
    if (!analyserRef.current || !audioCtxRef.current) return;

    const buf = new Float32Array(analyserRef.current.fftSize);
    analyserRef.current.getFloatTimeDomainData(buf);

    const ac = autoCorrelate(buf, audioCtxRef.current.sampleRate);

    if (ac !== -1) {
      const detectedPitch = ac;
      setPitch(detectedPitch);

      const detectedNote = getNoteFromFrequency(detectedPitch);
      setNote(detectedNote);

      const expectedFreq = getFrequencyFromNote(detectedNote);
      const detune = Math.floor((1200 * Math.log(detectedPitch / expectedFreq)) / Math.log(2));
      setCents(detune);
    }

    if (isListening) {
      reqIdRef.current = requestAnimationFrame(updatePitch);
    }
  };

  useEffect(() => {
    if (isListening) {
      reqIdRef.current = requestAnimationFrame(updatePitch);
    }
    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
    };
  }, [isListening]);

  useEffect(() => {
    return () => stopListening();
  }, []);

  // UI state derived from pitch
  const noteName = note !== null ? getNoteName(note) : "--";
  const octave = note !== null ? getOctave(note) : "";
  const isTuned = Math.abs(cents) < 5;

  // Calculate pointer position (from -50 to +50 cents -> 0% to 100%)
  const pointerLeft = Math.max(0, Math.min(100, cents + 50));

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background sticky top-0 z-40">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Ferramentas Musicais</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-12">
        <Card
          className={`border-2 shadow-xl transition-colors duration-500 ${
            isListening && pitch && isTuned
              ? "border-green-500/50 shadow-green-500/10"
              : "border-primary/10 shadow-primary/5"
          }`}
        >
          <CardHeader className="text-center pb-2">
            <CardTitle className="font-display text-3xl">Afinador</CardTitle>
            <CardDescription>
              Afinação precisa usando o microfone do seu dispositivo.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            {error ? (
              <div className="text-destructive text-center mb-6 bg-destructive/10 p-4 rounded-lg">
                {error}
              </div>
            ) : null}

            <div className="text-center mb-12 relative">
              <div
                className={`text-8xl font-display font-bold transition-colors ${
                  isListening && pitch
                    ? isTuned
                      ? "text-green-500 drop-shadow-[0_0_15px_rgba(34,197,94,0.5)]"
                      : "text-foreground"
                    : "text-muted-foreground opacity-50"
                }`}
              >
                {noteName}
                <span className="text-4xl align-top text-muted-foreground ml-1">{octave}</span>
              </div>
              <div className="text-muted-foreground mt-2 font-mono text-lg h-6">
                {pitch ? `${pitch.toFixed(1)} Hz` : "-- Hz"}
              </div>
            </div>

            {/* Tuning Gauge */}
            <div className="mb-12 relative px-4">
              <div className="h-1 bg-gradient-to-r from-red-500 via-green-500 to-red-500 rounded-full relative">
                {/* Center marker */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-4 bg-background z-10" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-6 bg-green-500 z-10 shadow-[0_0_8px_rgba(34,197,94,1)]" />

                {/* The Pointer */}
                {isListening && pitch && (
                  <div
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-foreground rounded-full shadow-lg transition-all duration-75 border-2 border-background"
                    style={{ left: `${pointerLeft}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-xs font-semibold text-muted-foreground mt-4 uppercase tracking-wider">
                <span>Bemol (-50)</span>
                <span className={isTuned ? "text-green-500" : ""}>Afinado</span>
                <span>Sustenido (+50)</span>
              </div>
            </div>

            <div className="flex justify-center">
              <Button
                size="lg"
                onClick={isListening ? stopListening : startListening}
                className={`h-16 px-8 rounded-full font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                  isListening ? "bg-red-500 hover:bg-red-600 shadow-red-500/25" : ""
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="mr-2 h-6 w-6" /> Parar Microfone
                  </>
                ) : (
                  <>
                    <Mic className="mr-2 h-6 w-6" /> Ativar Microfone
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
