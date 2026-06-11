import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Square, Pause } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";

interface VirtualDrumMachineProps {
  title: string;
  description: React.ReactNode;
}

const DRUM_PIECES = [
  { id: "crash", name: "Prato", color: "bg-yellow-500" },
  { id: "hihat", name: "Chimbal", color: "bg-green-500" },
  { id: "hihat-open", name: "Chim. Aberto", color: "bg-emerald-400" },
  { id: "tom1", name: "Tom", color: "bg-blue-500" },
  { id: "snare-drum", name: "Caixa", color: "bg-red-500" },
  { id: "bass", name: "Bumbo", color: "bg-orange-600" },
];

const NUM_STEPS = 16;

export function VirtualDrumMachine({ title, description }: VirtualDrumMachineProps) {
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [bpm, setBpm] = useState(120);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Grid state: [instrumentIndex][stepIndex]
  const [grid, setGrid] = useState<boolean[][]>(() => {
    // Inicializa com um ritmo básico de rock
    const init = Array(DRUM_PIECES.length)
      .fill(null)
      .map(() => Array(NUM_STEPS).fill(false));
    const bassIdx = 5;
    const snareIdx = 4;
    const hihatIdx = 1;

    // Bumbo no 1 e 9
    init[bassIdx][0] = true;
    init[bassIdx][8] = true;
    // Caixa no 5 e 13
    init[snareIdx][4] = true;
    init[snareIdx][12] = true;
    // Chimbal em todos os tempos fortes
    for (let i = 0; i < NUM_STEPS; i += 2) {
      init[hihatIdx][i] = true;
    }
    return init;
  });

  const nextStepTimeRef = useRef(0);
  const currentStepRef = useRef(0);
  const timerIDRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    const newEngine = new SoundfontEngine("drums");
    setEngine(newEngine);
    return () => {
      stopPlayback();
    };
  }, []);

  const toggleCell = (row: number, col: number) => {
    const newGrid = [...grid];
    newGrid[row] = [...newGrid[row]];
    newGrid[row][col] = !newGrid[row][col];
    setGrid(newGrid);

    // Tocar o som se ativou
    if (newGrid[row][col] && engine) {
      engine.playNote(0, DRUM_PIECES[row].id);
    }
  };

  const scheduleStep = () => {
    if (!isPlayingRef.current) return;

    // Tocar sons do step atual
    if (engine) {
      DRUM_PIECES.forEach((piece, rowIndex) => {
        if (grid[rowIndex][currentStepRef.current]) {
          engine.playNote(0, piece.id);
        }
      });
    }

    setCurrentStep(currentStepRef.current);

    // Avançar
    currentStepRef.current = (currentStepRef.current + 1) % NUM_STEPS;

    // Calcular tempo até o próximo step (16th note)
    const msPer16th = 15000 / bpm;
    nextStepTimeRef.current += msPer16th;

    const now = performance.now();
    let delay = nextStepTimeRef.current - now;
    if (delay < 0) {
      nextStepTimeRef.current = now;
      delay = 0;
    }

    timerIDRef.current = window.setTimeout(scheduleStep, delay);
  };

  const startPlayback = () => {
    if (isPlaying) return;
    setIsPlaying(true);
    isPlayingRef.current = true;

    // Inicializar o relógio
    nextStepTimeRef.current = performance.now() + 50;
    currentStepRef.current = 0;

    timerIDRef.current = window.setTimeout(scheduleStep, 50);
  };

  const stopPlayback = () => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    if (timerIDRef.current !== null) {
      clearTimeout(timerIDRef.current);
    }
    setCurrentStep(0);
  };

  // Se o BPM mudar enquanto toca, atualiza o próximo tempo base
  useEffect(() => {
    if (isPlayingRef.current) {
      // Pequeno hack: apenas deixamos o próximo agendamento capturar o novo BPM
    }
  }, [bpm]);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      <div className="w-full bg-[#222] p-8 md:p-10 rounded-xl shadow-2xl border-4 border-[#333] mb-12">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 bg-[#111] p-4 rounded-lg border border-[#444]">
          <div className="flex items-center gap-4">
            {!isPlaying ? (
              <Button onClick={startPlayback} className="bg-emerald-600 hover:bg-emerald-500 w-24">
                <Play className="w-4 h-4 mr-2" /> Play
              </Button>
            ) : (
              <Button onClick={stopPlayback} className="bg-red-600 hover:bg-red-500 w-24">
                <Square className="w-4 h-4 mr-2" /> Stop
              </Button>
            )}

            <div className="flex flex-col ml-4">
              <label className="text-xs text-zinc-400 mb-1 font-mono uppercase tracking-wider">
                BPM / Velocidade
              </label>
              <div className="flex items-center gap-3">
                <Slider
                  value={[bpm]}
                  onValueChange={(val) => setBpm(val[0])}
                  max={240}
                  min={60}
                  step={1}
                  className="w-32 md:w-48"
                />
                <span className="text-white font-mono bg-[#333] px-3 py-1 rounded-md text-sm min-w-14 text-center">
                  {bpm}
                </span>
              </div>
            </div>
          </div>
          <div className="text-zinc-500 font-mono text-xs uppercase tracking-widest flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
            Sequenciador 16-Passos
          </div>
        </div>

        {/* Sequencer Grid */}
        <div className="overflow-x-auto pb-4">
          <div className="min-w-max flex flex-col gap-2">
            {/* Step Indicators */}
            <div className="flex mb-2 pl-24">
              {Array.from({ length: NUM_STEPS }).map((_, i) => (
                <div key={i} className="flex-1 text-center w-10 md:w-12 mx-0.5">
                  <div
                    className={`h-2 rounded-full transition-colors ${currentStep === i ? "bg-white" : "bg-transparent"}`}
                  ></div>
                  <span
                    className={`text-[10px] font-mono ${i % 4 === 0 ? "text-zinc-300 font-bold" : "text-zinc-600"}`}
                  >
                    {i + 1}
                  </span>
                </div>
              ))}
            </div>

            {/* Instrument Rows */}
            {DRUM_PIECES.map((piece, rowIndex) => (
              <div key={piece.id} className="flex items-center group">
                <div
                  className="w-24 text-right pr-4 text-sm font-semibold text-zinc-400 group-hover:text-zinc-200 transition-colors cursor-pointer"
                  onClick={() => engine?.playNote(0, piece.id)}
                >
                  {piece.name}
                </div>

                <div className="flex flex-1">
                  {grid[rowIndex].map((isActive, colIndex) => {
                    const isBeat = colIndex % 4 === 0;
                    return (
                      <div key={colIndex} className="w-10 md:w-12 mx-0.5">
                        <button
                          className={`w-full h-10 rounded-sm transition-all border-b-2
                            ${
                              isActive
                                ? `${piece.color} border-black/30 brightness-110 shadow-[0_0_10px_rgba(255,255,255,0.2)]`
                                : `bg-[#333] border-[#222] hover:bg-[#444]`
                            }
                            ${currentStep === colIndex && isActive ? "brightness-150 scale-95" : ""}
                            ${currentStep === colIndex && !isActive ? "bg-[#3a3a3a]" : ""}
                          `}
                          style={{
                            opacity: isBeat && !isActive ? 0.8 : 1,
                          }}
                          onClick={() => toggleCell(rowIndex, colIndex)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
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
