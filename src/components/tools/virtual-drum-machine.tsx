import React, { useState, useEffect, useRef } from "react";
import { Play, Square, Settings, LayoutGrid, Trash2, ChevronDown } from "lucide-react";
import { SoundfontEngine } from "@/lib/soundfont-engine";
import { useNavigate, useLocation } from "@tanstack/react-router";

interface VirtualDrumMachineProps {
  title?: string;
  description?: React.ReactNode;
}

const MUSICCA_DRUMS = [
  { row: 0, name: "Hi-hat (pedal)", mainId: "hihat-foot", altId: null },
  { row: 1, name: "Timbalão", mainId: "tom1", altId: null },
  { row: 2, name: "Timbalão de chão", mainId: "floor-tom", altId: null },
  { row: 3, name: "Ride", mainId: "ride", altId: null },
  { row: 4, name: "Hi-hat", mainId: "hihat", altId: "hihat-open" },
  { row: 5, name: "Tarola", mainId: "snare-drum", altId: "snare-stick" },
  { row: 6, name: "Bombo", mainId: "bass", altId: null },
];

const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

const DRUM_PRESETS = [
  { name: "Rock Básico", data: "90-n-44-a--5acegikmo6em7ai-" },
  { name: "Disco", data: "120-n-44-a--5acegikmo6cgm7aegi-" },
  { name: "Hip-Hop Clássico", data: "85-y-44-a--5acegikmo6en7a-i-" },
  { name: "Reggae", data: "75-y-44-a--5acegikmo6e-m7c-k-" },
  { name: "Valsa (3/4)", data: "110-n-34-a--5acegik6e-i-7a---" },
  { name: "Take Five (5/4)", data: "160-y-54-a--4ac--g-ik-mo-qs-5----e-i---o--r-7a-----k-----" }
];

function decodeDrumData(dataString: string) {
  const parts = dataString.split("-");
  if (parts.length < 6) return null;
  const bpm = parseInt(parts[0], 10) || 90;
  const swing = parts[1] === "y";
  const timeSignature = parts[2] || "44"; // "34", "44", "54"
  const kit = parts[3] || "a";

  const numSteps = timeSignature === "34" ? 12 : timeSignature === "54" ? 20 : 16;

  const grid: (0 | 1 | 2)[][] = Array(7)
    .fill(null)
    .map(() => Array(numSteps).fill(0));

  const seq = parts[5];
  let currentRow = -1;

  for (let i = 0; i < seq.length; i++) {
    const char = seq[i];
    if (/[1-7]/.test(char)) {
      currentRow = parseInt(char, 10) - 1; // 0-indexed
    } else if (/[a-zA-Z]/.test(char)) {
      if (currentRow >= 0 && currentRow < 7) {
        const isUpper = char === char.toUpperCase();
        const colIndex = ALPHABET.indexOf(char.toLowerCase());
        if (colIndex !== -1 && colIndex < numSteps) {
          grid[currentRow][colIndex] = isUpper ? 2 : 1;
        }
      }
    }
  }

  return { bpm, swing, timeSignature, kit, grid, numSteps };
}

function encodeDrumData(
  bpm: number,
  swing: boolean,
  timeSignature: string,
  kit: string,
  grid: (0 | 1 | 2)[][]
) {
  let seq = "";
  const numSteps = grid[0]?.length || 16;

  for (let r = 0; r < 7; r++) {
    let rowChars = "";
    for (let c = 0; c < numSteps; c++) {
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
  const swingChar = swing ? "y" : "n";
  return `${bpm}-${swingChar}-${timeSignature}-${kit}--${seq}-`;
}

export function VirtualDrumMachine({ title, description }: VirtualDrumMachineProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const searchObj = location.search as any;
  const dataParam = searchObj?.data;

  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [bpm, setBpm] = useState(90);
  const [swing, setSwing] = useState(false);
  const [timeSignature, setTimeSignature] = useState("44");
  const [kit, setKit] = useState("a");
  const [numSteps, setNumSteps] = useState(16);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const [showSettings, setShowSettings] = useState(false);
  const [showBeats, setShowBeats] = useState(false);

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
  const nextAudioTimeRef = useRef(0);
  const currentStepRef = useRef(0);
  const timerIDRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);

  // Initialize from URL data if it changes via navigation
  useEffect(() => {
    if (dataParam) {
      const decoded = decodeDrumData(dataParam);
      if (decoded) {
        setBpm(decoded.bpm);
        setSwing(decoded.swing);
        setTimeSignature(decoded.timeSignature);
        setKit(decoded.kit);
        setNumSteps(decoded.numSteps);
        setGrid(decoded.grid);
      }
    }
  }, [dataParam]);

  // Sync URL when state changes
  useEffect(() => {
    const newDataString = encodeDrumData(bpm, swing, timeSignature, kit, grid);
    const searchObj = location.search as any;
    const currentData = searchObj?.data;

    if (currentData !== newDataString && newDataString !== "90-n-44-a---") {
      navigate({
        to: location.pathname,
        search: (prev: any) => ({ ...prev, data: newDataString }),
        replace: true,
      });
    }
  }, [bpm, swing, timeSignature, kit, grid, navigate, location.pathname, location.search]);

  useEffect(() => {
    const newEngine = new SoundfontEngine("drums");
    setEngine(newEngine);
    return () => {
      stopPlayback();
    };
  }, []);

  const handleTimeSignatureChange = (newSig: string) => {
    setTimeSignature(newSig);
    const newNumSteps = newSig === "34" ? 12 : newSig === "54" ? 20 : 16;
    setNumSteps(newNumSteps);

    setGrid((prevGrid) => {
      return prevGrid.map((row) => {
        const newRow = Array(newNumSteps).fill(0);
        for (let i = 0; i < Math.min(row.length, newNumSteps); i++) {
          newRow[i] = row[i];
        }
        return newRow;
      });
    });
  };

  const loadPreset = (dataStr: string) => {
    const decoded = decodeDrumData(dataStr);
    if (decoded) {
      setBpm(decoded.bpm);
      setSwing(decoded.swing);
      setTimeSignature(decoded.timeSignature);
      setKit(decoded.kit);
      setNumSteps(decoded.numSteps);
      setGrid(decoded.grid);
      setShowBeats(false);
    }
  };

  const toggleMute = (row: number) => {
    const newMuted = [...mutedRows];
    newMuted[row] = !newMuted[row];
    setMutedRows(newMuted);
  };

  const clearGrid = () => {
    setGrid(
      Array(7)
        .fill(null)
        .map(() => Array(numSteps).fill(0))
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
          if (val === 1) engine.playNote(0, piece.mainId, nextAudioTimeRef.current);
          else if (val === 2 && piece.altId) engine.playNote(0, piece.altId, nextAudioTimeRef.current);
        }
      });
    }

    setCurrentStep(currentStepRef.current);

    // Avançar
    const oldStep = currentStepRef.current;
    currentStepRef.current = (currentStepRef.current + 1) % numSteps;

    // Calcular tempo até o próximo step (16th note)
    const msPer16th = 15000 / bpm;
    let stepDuration = msPer16th;

    if (swing) {
      // Se for número par, aumenta o tempo (primeira nota do par é mais longa)
      // Se for número ímpar, diminui (segunda nota é mais curta)
      if (oldStep % 2 === 0) {
        stepDuration = msPer16th * 1.33;
      } else {
        stepDuration = msPer16th * 0.67;
      }
    }

    // Tempo de agendamento em segundos para a API de áudio
    nextAudioTimeRef.current += stepDuration / 1000;
    
    // Tempo da UI em ms para o loop do JS
    nextStepTimeRef.current += stepDuration;

    const now = performance.now();
    let delay = nextStepTimeRef.current - now;
    if (delay < 0) {
      nextStepTimeRef.current = now;
      if (engine?.audioCtx) {
        nextAudioTimeRef.current = engine.audioCtx.currentTime;
      }
      delay = 0;
    }

    // Adianta a chamada para ter certeza que chamaremos antes da nota tocar
    // Se o delay for menor que 20ms, rodamos logo em seguida
    const lookaheadDelay = Math.max(delay - 15, 5);
    timerIDRef.current = window.setTimeout(scheduleStep, lookaheadDelay);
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
      nextAudioTimeRef.current = engine.audioCtx!.currentTime + 0.05;
      currentStepRef.current = 0;
      timerIDRef.current = window.setTimeout(scheduleStep, 20); // starts quickly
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

  // Click outside listener for modals
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.popover-container')) {
        setShowSettings(false);
        setShowBeats(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
            title="Andamento (BPM)"
          />

          <div className="relative popover-container">
            <button
              onClick={() => {
                setShowSettings(!showSettings);
                setShowBeats(false);
              }}
              className="h-10 px-4 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded text-sm transition-colors text-zinc-700 flex items-center gap-2"
            >
              Definições <ChevronDown className="w-3 h-3" />
            </button>
            {showSettings && (
              <div className="absolute top-12 left-0 w-64 bg-white border border-zinc-200 shadow-xl rounded-md p-4 z-50">
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
                    Conjunto de Bateria
                  </label>
                  <select
                    className="w-full h-8 text-sm border-zinc-200 rounded bg-zinc-50"
                    value={kit}
                    onChange={(e) => setKit(e.target.value)}
                  >
                    <option value="a">Acústico</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
                    Fórmula de Compasso
                  </label>
                  <select
                    className="w-full h-8 text-sm border-zinc-200 rounded bg-zinc-50"
                    value={timeSignature}
                    onChange={(e) => handleTimeSignatureChange(e.target.value)}
                  >
                    <option value="34">3/4 (12 passos)</option>
                    <option value="44">4/4 (16 passos)</option>
                    <option value="54">5/4 (20 passos)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1 uppercase tracking-wider">
                    Swing
                  </label>
                  <select
                    className="w-full h-8 text-sm border-zinc-200 rounded bg-zinc-50"
                    value={swing ? "y" : "n"}
                    onChange={(e) => setSwing(e.target.value === "y")}
                  >
                    <option value="n">Não</option>
                    <option value="y">Sim</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="relative popover-container">
            <button
              onClick={() => {
                setShowBeats(!showBeats);
                setShowSettings(false);
              }}
              className="h-10 px-4 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded text-sm transition-colors text-zinc-700 flex items-center gap-2"
            >
              Batidas <ChevronDown className="w-3 h-3" />
            </button>
            {showBeats && (
              <div className="absolute top-12 left-0 w-48 bg-white border border-zinc-200 shadow-xl rounded-md py-2 z-50">
                <div className="px-3 pb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-100 mb-2">
                  Ritmos Comuns
                </div>
                {DRUM_PRESETS.map((preset, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-2 text-sm hover:bg-zinc-100 cursor-pointer"
                    onClick={() => loadPreset(preset.data)}
                  >
                    {preset.name}
                  </div>
                ))}
              </div>
            )}
          </div>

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
                    mutedRows[rowIndex]
                      ? "text-zinc-400 line-through"
                      : "text-zinc-600 hover:text-zinc-900"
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
          Selecciona "Definições" para alterar o conjunto de bateria, a fórmula de compasso, e
          activar o swing. Selecciona "Batidas" para escolher ritmos comuns.
        </p>
        <p className="text-sm leading-relaxed">
          Podes salvar o teu ritmo de bateria copiando o endereço web na janela do teu navegador.
          Isso também te permite partilhar os teus ritmos de bateria com outros.
        </p>
      </div>
    </div>
  );
}
