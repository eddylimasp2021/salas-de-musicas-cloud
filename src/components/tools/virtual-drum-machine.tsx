import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, Square, Settings, LayoutGrid, Trash2 } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";
import { useNavigate, useLocation } from "@tanstack/react-router";

interface VirtualDrumMachineProps {
  title?: string;
  description?: React.ReactNode;
  initialDataStr?: string;
}

const MUSICCA_DRUMS = [
  { row: 0, name: "Hi-hat (pedal)", mainId: "hihat-foot", altId: null },
  { row: 1, name: "Timbalão", mainId: "tom1", altId: null },
  { row: 2, name: "Timbalão de chão", mainId: "floor-tom", altId: null },
  { row: 3, name: "Ride", mainId: "ride", altId: null },
  { row: 4, name: "Hi-hat", mainId: "hihat-closed", altId: "hihat-open" },
  { row: 5, name: "Tarola", mainId: "snare-drum", altId: "snare-stick" },
  { row: 6, name: "Bombo", mainId: "bass", altId: null },
];

const NUM_STEPS = 16;
const ALPHABET = "abcdefghijklmnop";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DRUM_PRESETS = [
  { name: "Rock Básico", data: "90-n-44-a--5acegikmo6em7ai-" },
  { name: "Disco", data: "120-n-44-a--5acegikmo6cgm7aegi-" },
  { name: "Hip-Hop Clássico", data: "85-n-44-a--5acegikmo6en7a-i-" },
  { name: "Reggae", data: "75-n-44-a--5acegikmo6e-m7c-k-" },
];

function decodeDrumData(dataString: string) {
  const parts = dataString.split("-");
  if (parts.length < 6) return null;
  const bpm = parseInt(parts[0], 10) || 90;

  const grid: (0 | 1 | 2)[][] = Array(7)
    .fill(null)
    .map(() => Array(16).fill(0));

  const seq = parts[5];
  let currentRow = -1;

  for (let i = 0; i < seq.length; i++) {
    const char = seq[i];
    if (/[1-7]/.test(char)) {
      currentRow = parseInt(char, 10) - 1; // 0-indexed
    } else if (/[a-pA-P]/.test(char)) {
      if (currentRow >= 0 && currentRow < 7) {
        const isUpper = char === char.toUpperCase();
        const colIndex = ALPHABET.indexOf(char.toLowerCase());
        if (colIndex !== -1) {
          grid[currentRow][colIndex] = isUpper ? 2 : 1;
        }
      }
    }
  }

  return { bpm, grid };
}

function encodeDrumData(bpm: number, grid: (0 | 1 | 2)[][]) {
  let seq = "";
  for (let r = 0; r < 7; r++) {
    let rowChars = "";
    for (let c = 0; c < 16; c++) {
      const val = grid[r][c];
      if (val === 1) {
        rowChars += ALPHABET[c];
      } else if (val === 2) {
        rowChars += ALPHABET[c].toUpperCase();
      }
    }
    if (rowChars.length > 0) {
      seq += (r + 1).toString() + rowChars;
    }
  }
  return `${bpm}-n-44-a--${seq}-`;
}

export function VirtualDrumMachine({ title, description, initialDataStr }: VirtualDrumMachineProps) {
  const navigate = useNavigate();
  const location = useLocation();
  // In TanStack Router, location.search is an object
  const searchObj = location.search as any;
  const dataParam = searchObj?.data;

  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [bpm, setBpm] = useState(90);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  // Muted state for rows
  const [mutedRows, setMutedRows] = useState<boolean[]>(Array(7).fill(false));

  const [grid, setGrid] = useState<(0 | 1 | 2)[][]>(() => {
    if (dataParam) {
      const decoded = decodeDrumData(dataParam);
      if (decoded) return decoded.grid;
    }
    return Array(7)
      .fill(null)
      .map(() => Array(16).fill(0));
  });

  const nextStepTimeRef = useRef(0);
  const currentStepRef = useRef(0);
  const timerIDRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);

  // When dataParam changes from back/forward navigation
  useEffect(() => {
    if (dataParam) {
      const decoded = decodeDrumData(dataParam);
      if (decoded) {
        setBpm(decoded.bpm);
        setGrid(decoded.grid);
      }
    }
  }, [dataParam]);

  // Sync URL when grid or bpm changes
  useEffect(() => {
    // Only update URL if it actually differs from what we currently have
    const newDataString = encodeDrumData(bpm, grid);
    const searchObj = location.search as any;
    const currentData = searchObj?.data;

    if (currentData !== newDataString && newDataString !== "90-n-44-a---") {
      // Avoid spamming history if it's completely empty grid maybe?
      navigate({
        to: location.pathname,
        search: (prev: any) => ({ ...prev, data: newDataString }),
        replace: true, // Use replace to not spam history
      });
    }
  }, [bpm, grid, navigate, location.pathname, location.search]);

  useEffect(() => {
    const newEngine = new SoundfontEngine("drums");
    setEngine(newEngine);
    return () => {
      stopPlayback();
    };
  }, []);

  const toggleMute = (row: number) => {
    const newMuted = [...mutedRows];
    newMuted[row] = !newMuted[row];
    setMutedRows(newMuted);
  };

  const clearGrid = () => {
    setGrid(
      Array(7)
        .fill(null)
        .map(() => Array(16).fill(0))
    );
  };

  const handleCellClick = (row: number, col: number) => {
    if (!engine) return;
    engine.init();

    const newGrid = grid.map((r) => [...r]);
    const piece = MUSICCA_DRUMS[row];
    let val = newGrid[row][col];

    if (val === 0) val = 1;
    else if (val === 1 && piece.altId) val = 2; // ciclo para o som secundário
    else val = 0; // zera

    newGrid[row][col] = val;
    setGrid(newGrid);

    // Tocar o som se ativou
    if (!mutedRows[row]) {
      if (val === 1) engine.playNote(0, piece.mainId);
      if (val === 2 && piece.altId) engine.playNote(0, piece.altId);
    }
  };

  const handleCellDoubleClick = (row: number, col: number) => {
    const piece = MUSICCA_DRUMS[row];
    if (!piece.altId) return;

    const newGrid = grid.map((r) => [...r]);
    // Force set to alternate sound
    newGrid[row][col] = 2;
    setGrid(newGrid);

    if (engine && !mutedRows[row]) {
      engine.playNote(0, piece.altId);
    }
  };

  const scheduleStep = () => {
    if (!isPlayingRef.current) return;

    // Tocar sons do step atual
    if (engine) {
      MUSICCA_DRUMS.forEach((piece, rowIndex) => {
        if (!mutedRows[rowIndex]) {
          const val = grid[rowIndex][currentStepRef.current];
          if (val === 1) engine.playNote(0, piece.mainId);
          else if (val === 2 && piece.altId) engine.playNote(0, piece.altId);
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

  const togglePlayback = () => {
    if (!engine) return;
    engine.init(); // Initialize audio context

    if (isPlaying) {
      stopPlayback();
    } else {
      setIsPlaying(true);
      isPlayingRef.current = true;
      nextStepTimeRef.current = performance.now() + 50;
      currentStepRef.current = 0;
      timerIDRef.current = window.setTimeout(scheduleStep, 50);
    }
  };

  const stopPlayback = () => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    if (timerIDRef.current !== null) {
      clearTimeout(timerIDRef.current);
    }
    setCurrentStep(0);
  };

  return (
    <div className="w-full bg-white text-zinc-900 rounded-lg shadow-sm border border-zinc-200">
      <div className="p-8">
        <h1 className="text-3xl font-light mb-8">Caixa de ritmos online</h1>

        {/* CONTROLS BAR */}
        <div className="flex flex-wrap items-center gap-3 mb-10">
          <button
            onClick={togglePlayback}
            className="w-12 h-10 flex items-center justify-center bg-zinc-100 hover:bg-zinc-200 rounded border border-zinc-300 transition-colors"
          >
            {isPlaying ? (
              <Square className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-1" />
            )}
          </button>

          <input
            type="number"
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value) || 90)}
            className="w-16 h-10 text-center border border-zinc-300 rounded focus:outline-none focus:border-zinc-400"
            min="40"
            max="240"
          />

          <button
            onClick={() => toast("As definições completas (compasso, swing) estarão disponíveis em breve!")}
            className="h-10 px-4 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded text-sm transition-colors text-zinc-700"
          >
            Definições
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-10 px-4 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded text-sm transition-colors text-zinc-700">
                Batidas
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-white">
              {DRUM_PRESETS.map((preset, idx) => (
                <DropdownMenuItem
                  key={idx}
                  className="cursor-pointer"
                  onClick={() => {
                    const decoded = decodeDrumData(preset.data);
                    if (decoded) {
                      setBpm(decoded.bpm);
                      setGrid(decoded.grid);
                      toast(`Batida carregada: ${preset.name}`);
                    }
                  }}
                >
                  {preset.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            onClick={clearGrid}
            className="h-10 px-4 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded text-sm transition-colors text-zinc-700"
          >
            Limpar
          </button>
        </div>

        {/* SEQUENCER GRID */}
        <div className="overflow-x-auto pb-4">
          <div className="min-w-max flex flex-col gap-[2px]">
            {MUSICCA_DRUMS.map((piece, rowIndex) => (
              <div key={rowIndex} className="flex items-center h-10 group">
                <div
                  className={`w-36 text-right pr-4 text-sm font-semibold transition-colors cursor-pointer select-none ${
                    mutedRows[rowIndex] ? "text-zinc-400 line-through" : "text-zinc-600 hover:text-zinc-900"
                  }`}
                  onClick={() => toggleMute(rowIndex)}
                  title="Clique para silenciar"
                >
                  {piece.name}
                </div>

                <div className="flex flex-1 items-center gap-[2px]">
                  {grid[rowIndex].map((val, colIndex) => {
                    const isBeatStart = colIndex % 4 === 0;
                    return (
                      <div
                        key={colIndex}
                        className={`relative w-[28px] h-[34px] border border-zinc-200 rounded-[2px] cursor-pointer transition-all duration-75 select-none
                          ${
                            val === 1
                              ? "bg-[#6a9e3e] border-[#6a9e3e]"
                              : val === 2
                              ? "bg-[#2c5220] border-[#2c5220]"
                              : "bg-white hover:bg-zinc-50"
                          }
                          ${isBeatStart && val === 0 ? "bg-zinc-50" : ""}
                        `}
                        onClick={(e) => {
                          // Allow native double click handling via detail count if needed
                          if (e.detail === 2 && piece.altId) {
                            handleCellDoubleClick(rowIndex, colIndex);
                          } else {
                            handleCellClick(rowIndex, colIndex);
                          }
                        }}
                      >
                        {/* Indicador de número da batida */}
                        {rowIndex === 0 && val === 0 && isBeatStart && (
                          <div className="absolute inset-0 flex items-center justify-center text-[11px] text-zinc-400 pointer-events-none">
                            {colIndex / 4 + 1}
                          </div>
                        )}
                        {/* Playhead Indicator */}
                        {currentStep === colIndex && isPlaying && (
                          <div className="absolute inset-0 bg-black/10 pointer-events-none rounded-[2px]" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DESCRIPTION SECTION */}
      <div className="p-8 border-t border-zinc-100 bg-white text-zinc-700">
        <h2 className="text-xl font-bold mb-4">Usar a caixa de ritmos</h2>
        <p className="text-sm leading-relaxed mb-4">
          Clica nos quadrados para criares o teu próprio ritmo de bateria. Clica duas vezes nos
          quadrados para alternares entre prato de choque e prato de choque aberto, tarola e a
          técnica do cross stick. Clica nos nomes dos instrumentos à esquerda para silenciar o som.
        </p>
        <p className="text-sm leading-relaxed mb-4">
          Selecciona "Definições" para alterar o conjunto de bateria, a fórmula de compasso, e activar o swing.
          Selecciona "Batidas" para escolher ritmos comuns.
        </p>
        <p className="text-sm leading-relaxed">
          Podes salvar o teu ritmo de bateria copiando o endereço web na janela do teu navegador. Isso
          também te permite partilhar os teus ritmos de bateria com outros.
        </p>
      </div>
    </div>
  );
}
