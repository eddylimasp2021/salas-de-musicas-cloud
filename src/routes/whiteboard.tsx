import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ArrowLeft,
  PenTool,
  Eraser,
  Square,
  Circle,
  Minus,
  Type,
  Download,
  Trash2,
  RotateCcw,
  RotateCw,
  Music,
  Grid,
  ChevronDown,
  Palette,
} from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";

export const Route = createFileRoute("/whiteboard")({
  component: () => (
    <RequireAuth roles={["student","teacher","admin"]}>
      <WhiteboardPage />
    </RequireAuth>
  ),
});

type Tool = "pen" | "eraser" | "line" | "rect" | "circle" | "text";
type Mode = "draw" | "piano" | "guitar";

const COLORS = [
  "#FFFFFF",
  "#E2E8F0",
  "#F87171",
  "#FB923C",
  "#FACC15",
  "#4ADE80",
  "#38BDF8",
  "#818CF8",
  "#C084FC",
  "#F472B6",
  "#000000",
  "#1E293B",
];

const BRUSH_SIZES = [2, 4, 8, 14, 22];

const GUITAR_STRINGS = ["E", "B", "G", "D", "A", "E"];
const FRETS = 12;
const PIANO_NOTES = ["C", "D", "E", "F", "G", "A", "B"];
const BLACK_KEY_POSITIONS = [1, 2, 4, 5, 6]; // indices after which there's a black key (0=C→C#, 1=D→D#, etc.)

interface StrokePoint {
  x: number;
  y: number;
}
interface HistoryEntry {
  imageData: ImageData;
}

function WhiteboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [mode, setMode] = useState<Mode>("draw");
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(4);
  const [drawing, setDrawing] = useState(false);
  const [startPos, setStartPos] = useState<StrokePoint | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [textInput, setTextInput] = useState("");
  const [textPos, setTextPos] = useState<StrokePoint | null>(null);
  const [guitarTabs, setGuitarTabs] = useState<string[][]>(
    Array(GUITAR_STRINGS.length)
      .fill(null)
      .map(() => Array(FRETS).fill("")),
  );
  const [pianoActive, setPianoActive] = useState<Set<string>>(new Set());
  const [showColorPicker, setShowColorPicker] = useState(false);
  const snapshotRef = useRef<ImageData | null>(null);

  // --- Canvas Setup ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const ctx = canvas.getContext("2d")!;
      const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      canvas.width = rect.width;
      canvas.height = rect.height;
      ctx.fillStyle = "#0F0A19";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.putImageData(snapshot, 0, 0);
    };
    resize();
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0F0A19";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveHistory();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const getCtx = () => canvasRef.current?.getContext("2d") ?? null;

  const saveHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((h) => {
      const newHistory = h.slice(0, historyIndex + 1);
      newHistory.push({ imageData });
      return newHistory.slice(-30); // max 30 steps
    });
    setHistoryIndex((i) => Math.min(i + 1, 29));
  }, [historyIndex]);

  const undo = () => {
    if (historyIndex <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const entry = history[historyIndex - 1];
    ctx.putImageData(entry.imageData, 0, 0);
    setHistoryIndex((i) => i - 1);
  };

  const redo = () => {
    if (historyIndex >= history.length - 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const entry = history[historyIndex + 1];
    ctx.putImageData(entry.imageData, 0, 0);
    setHistoryIndex((i) => i + 1);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0F0A19";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveHistory();
  };

  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "lousa-sonata.png";
    link.href = canvas.toDataURL();
    link.click();
    toast.success("Lousa salva como imagem!");
  };

  const getPos = (e: React.MouseEvent | React.TouchEvent): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: (e as React.MouseEvent).clientX - rect.left,
      y: (e as React.MouseEvent).clientY - rect.top,
    };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (mode !== "draw") return;
    const pos = getPos(e);
    const ctx = getCtx();
    if (!ctx) return;
    setDrawing(true);
    setStartPos(pos);
    snapshotRef.current = ctx.getImageData(
      0,
      0,
      canvasRef.current!.width,
      canvasRef.current!.height,
    );

    if (tool === "pen" || tool === "eraser") {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }
    if (tool === "text" && textInput) {
      ctx.font = `${brushSize * 4 + 12}px 'Inter', sans-serif`;
      ctx.fillStyle = color;
      ctx.fillText(textInput, pos.x, pos.y);
      saveHistory();
      setDrawing(false);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing || mode !== "draw") return;
    const pos = getPos(e);
    const ctx = getCtx();
    if (!ctx || !canvasRef.current) return;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (tool === "pen") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else if (tool === "eraser") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#0F0A19";
      ctx.lineWidth = brushSize * 3;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else if (snapshotRef.current && startPos) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.globalCompositeOperation = "source-over";
      ctx.beginPath();
      if (tool === "line") {
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      } else if (tool === "rect") {
        ctx.strokeRect(startPos.x, startPos.y, pos.x - startPos.x, pos.y - startPos.y);
      } else if (tool === "circle") {
        const rx = Math.abs(pos.x - startPos.x) / 2;
        const ry = Math.abs(pos.y - startPos.y) / 2;
        const cx = startPos.x + (pos.x - startPos.x) / 2;
        const cy = startPos.y + (pos.y - startPos.y) / 2;
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  };

  const endDraw = () => {
    if (!drawing) return;
    setDrawing(false);
    snapshotRef.current = null;
    const ctx = getCtx();
    ctx?.beginPath();
    saveHistory();
  };

  // --- Guitar Tab ---
  const updateTab = (str: number, fret: number, val: string) => {
    setGuitarTabs((prev) => {
      const next = prev.map((s) => [...s]);
      next[str][fret] = val.replace(/[^0-9]/g, "").slice(0, 2);
      return next;
    });
  };

  // --- Piano ---
  const togglePianoKey = (note: string) => {
    setPianoActive((prev) => {
      const next = new Set(prev);
      if (next.has(note)) next.delete(note);
      else next.add(note);
      return next;
    });
  };

  const TOOLS: { id: Tool; icon: React.ElementType; label: string }[] = [
    { id: "pen", icon: PenTool, label: "Caneta" },
    { id: "eraser", icon: Eraser, label: "Borracha" },
    { id: "line", icon: Minus, label: "Linha" },
    { id: "rect", icon: Square, label: "Retângulo" },
    { id: "circle", icon: Circle, label: "Círculo" },
    { id: "text", icon: Type, label: "Texto" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl z-40 bg-background/60 shrink-0">
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 glow">
              <PenTool className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold leading-none">Lousa Virtual</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Editor musical interativo</p>
            </div>
          </div>

          {/* Mode switcher */}
          <div className="flex gap-1 glass rounded-full p-1 border border-white/10">
            {(
              [
                ["draw", PenTool, "Lousa"],
                ["piano", Music, "Piano"],
                ["guitar", Grid, "Tablatura"],
              ] as const
            ).map(([m, Icon, label]) => (
              <button
                key={m}
                onClick={() => setMode(m as Mode)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-all ${mode === m ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Canvas actions */}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={undo}
              title="Desfazer"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={redo}
              title="Refazer"
            >
              <RotateCw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10"
              onClick={clearCanvas}
              title="Limpar"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={downloadCanvas}
              title="Salvar imagem"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Toolbar (only in draw mode) */}
        {mode === "draw" && (
          <div className="w-16 glass border-r border-border/40 flex flex-col items-center py-4 gap-2 shrink-0">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                title={t.label}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${tool === t.id ? "bg-primary text-primary-foreground shadow-glow" : "text-muted-foreground hover:bg-white/10"}`}
              >
                <t.icon className="h-4 w-4" />
              </button>
            ))}

            <div className="w-8 border-t border-border/40 my-1" />

            {/* Color picker */}
            <div className="relative">
              <button
                onClick={() => setShowColorPicker((s) => !s)}
                className="w-10 h-10 rounded-xl border-2 border-white/20 flex items-center justify-center transition-all hover:scale-105"
                style={{ backgroundColor: color }}
              />
              {showColorPicker && (
                <div className="absolute left-12 top-0 z-50 glass rounded-2xl p-3 border border-white/10 grid grid-cols-4 gap-1.5 w-36">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        setColor(c);
                        setShowColorPicker(false);
                      }}
                      className={`w-6 h-6 rounded-lg border-2 transition-transform hover:scale-110 ${color === c ? "border-white scale-110" : "border-transparent"}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="w-8 border-t border-border/40 my-1" />

            {/* Brush sizes */}
            {BRUSH_SIZES.map((s) => (
              <button
                key={s}
                onClick={() => setBrushSize(s)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${brushSize === s ? "bg-white/10 ring-2 ring-primary" : "hover:bg-white/5"}`}
              >
                <div
                  className="rounded-full bg-current"
                  style={{ width: Math.min(s * 1.5, 22), height: Math.min(s * 1.5, 22) }}
                />
              </button>
            ))}

            {/* Text input if text tool */}
            {tool === "text" && (
              <div className="mt-2 px-1 w-full">
                <input
                  className="w-full bg-background/50 border border-border/50 rounded-lg px-2 py-1 text-xs text-center focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder="Texto..."
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                />
                <p className="text-[9px] text-muted-foreground text-center mt-1">clique na lousa</p>
              </div>
            )}
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 overflow-auto relative" ref={containerRef}>
          {/* Draw canvas */}
          {mode === "draw" && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{
                cursor: tool === "eraser" ? "cell" : tool === "text" ? "text" : "crosshair",
              }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={endDraw}
            />
          )}

          {/* Piano mode */}
          {mode === "piano" && (
            <div className="flex flex-col items-center justify-center min-h-full p-8 gap-8 animate-slide-up">
              <div>
                <h2 className="font-display text-3xl font-bold text-center mb-2">Piano Virtual</h2>
                <p className="text-muted-foreground text-sm text-center">
                  Clique nas teclas para destacar notas. Use na aula ao vivo!
                </p>
              </div>
              {/* 2 octaves */}
              {[4, 5].map((octave) => (
                <div key={octave} className="flex flex-col items-center gap-2">
                  <p className="text-xs text-muted-foreground font-mono">Oitava {octave}</p>
                  <div className="relative flex">
                    {PIANO_NOTES.map((note, i) => {
                      const key = `${note}${octave}`;
                      const isActive = pianoActive.has(key);
                      return (
                        <div key={note} className="relative">
                          {/* White key */}
                          <button
                            onClick={() => togglePianoKey(key)}
                            className={`w-14 h-44 rounded-b-xl border border-white/20 transition-all flex items-end justify-center pb-3 text-xs font-bold
                              ${isActive ? "bg-primary/80 text-primary-foreground shadow-glow" : "bg-white/90 hover:bg-white text-gray-600"}`}
                          >
                            {note}
                            {octave}
                          </button>
                          {/* Black key */}
                          {BLACK_KEY_POSITIONS.includes(i) && i < PIANO_NOTES.length - 1 && (
                            <button
                              onClick={() => togglePianoKey(`${note}#${octave}`)}
                              className={`absolute -right-5 top-0 z-10 w-9 h-28 rounded-b-lg border border-white/10 transition-all
                                ${pianoActive.has(`${note}#${octave}`) ? "bg-primary/90 shadow-glow" : "bg-gray-900 hover:bg-gray-800"}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="glass-panel rounded-2xl p-4 max-w-md text-center">
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">Notas ativas:</strong>{" "}
                  {pianoActive.size === 0 ? "Nenhuma" : Array.from(pianoActive).join(", ")}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 rounded-full"
                  onClick={() => setPianoActive(new Set())}
                >
                  Limpar seleção
                </Button>
              </div>
            </div>
          )}

          {/* Guitar tab mode */}
          {mode === "guitar" && (
            <div className="flex flex-col items-center justify-center min-h-full p-8 gap-8 animate-slide-up">
              <div>
                <h2 className="font-display text-3xl font-bold text-center mb-2">
                  Tablatura de Guitarra
                </h2>
                <p className="text-muted-foreground text-sm text-center">
                  Clique nas células e escreva os números das casas. Compartilhe durante a aula!
                </p>
              </div>
              <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
                <div className="min-w-max">
                  {/* Fret numbers */}
                  <div className="flex mb-1">
                    <div className="w-8 shrink-0" />
                    {Array.from({ length: FRETS }).map((_, f) => (
                      <div
                        key={f}
                        className="w-12 text-center text-xs text-muted-foreground font-mono"
                      >
                        {f + 1}
                      </div>
                    ))}
                  </div>
                  {/* Strings */}
                  {GUITAR_STRINGS.map((str, si) => (
                    <div key={si} className="flex items-center">
                      <div className="w-8 text-xs font-bold text-primary font-mono text-center shrink-0">
                        {str}
                      </div>
                      {Array.from({ length: FRETS }).map((_, fi) => (
                        <div key={fi} className="w-12 relative flex items-center">
                          {/* String line */}
                          <div className="absolute inset-x-0 top-1/2 h-px bg-border/60" />
                          {/* Fret separator */}
                          <div className="absolute right-0 top-0 bottom-0 w-px bg-border/40" />
                          <input
                            className={`relative z-10 w-10 h-10 text-center text-sm font-mono font-bold focus:outline-none transition-all rounded-lg mx-1
                              ${guitarTabs[si][fi] ? "bg-primary/20 text-primary ring-1 ring-primary/40" : "bg-transparent text-foreground hover:bg-white/5 focus:bg-white/10"}`}
                            value={guitarTabs[si][fi]}
                            onChange={(e) => updateTab(si, fi, e.target.value)}
                            maxLength={2}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() =>
                    setGuitarTabs(
                      Array(GUITAR_STRINGS.length)
                        .fill(null)
                        .map(() => Array(FRETS).fill("")),
                    )
                  }
                >
                  Limpar Tab
                </Button>
                <Button
                  className="rounded-full shadow-glow"
                  onClick={() => {
                    const tabText = GUITAR_STRINGS.map(
                      (s, si) =>
                        `${s}|${guitarTabs[si].map((v) => (v || "-").padStart(2)).join("|")}|`,
                    ).join("\n");
                    navigator.clipboard.writeText(tabText);
                    toast.success("Tablatura copiada para o clipboard!");
                  }}
                >
                  Copiar Tab
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
