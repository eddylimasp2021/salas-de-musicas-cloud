import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ArrowLeft,
  Sparkles,
  Bot,
  Globe2,
  Radio,
  Users2,
  Send,
  Volume2,
  VolumeX,
  Music,
  Mic,
  MicOff,
} from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";

export const Route = createFileRoute("/experimental")({
  component: () => (
    <RequireAuth roles={["teacher","admin"]}>
      <ExperimentalPage />
    </RequireAuth>
  ),
});

type Tab = "ai" | "spatial" | "translation" | "jam";

const AI_RESPONSES: Record<string, string> = {
  default:
    "Olá! Sou o Professor IA da Sonata 🎵 Posso criar planos de aula, sugerir exercícios e tirar dúvidas musicais. Como posso ajudar?",
  piano:
    "Para piano iniciante, recomendo começar pelas escalas de Dó maior (C D E F G A B C). Pratique com metrônomo a 60 BPM por 10 minutos diários. Após 2 semanas, adicione a mão esquerda com o arpejo básico.",
  violao:
    "Para violão, comece pelos acordes abertos: Am, E, G e C. Uma sequência ótima para iniciantes é Am - G - C - E. Troque os acordes no ritmo 1-2-3-4. Mire em 30 minutos de prática diária.",
  ritmo:
    "Para desenvolver ritmo, use o metrônomo da Sonata! Comece em 60 BPM e pratique palmas no tempo. Depois tente subdivisões: colcheia (2 por tempo), semicolcheia (4 por tempo). Aumente 5 BPM por semana.",
  teoria:
    "Teoria musical começa com os 7 intervalos: uníssono, segunda, terça, quarta, quinta, sexta, sétima e oitava. A escala maior tem a fórmula: Tom-Tom-Semitom-Tom-Tom-Tom-Semitom (TTSTTS). Quer que eu crie um plano de aula de teoria?",
  afinacao:
    "Para afinar o ouvido, pratique solfejo diariamente. Cante as notas enquanto toca no instrumento. O app usa a Web Audio API para detectar a frequência em tempo real — acesse o Afinador no menu!",
  exercicio:
    "Aqui está um exercício para hoje:\n\n1. Escale de Dó maior ascendente e descendente (2x)\n2. Arpejo de Am em 3 oitavas (2x)\n3. Improvise 2 minutos sobre a progressão Am-G-C-E\n\nTempo total: 15 minutos. Bora! 🎸",
};

function getAIResponse(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("piano") || m.includes("teclado")) return AI_RESPONSES.piano;
  if (m.includes("violão") || m.includes("violao") || m.includes("guitarra"))
    return AI_RESPONSES.violao;
  if (m.includes("ritmo") || m.includes("tempo") || m.includes("metronomo"))
    return AI_RESPONSES.ritmo;
  if (m.includes("teoria") || m.includes("escala") || m.includes("acorde"))
    return AI_RESPONSES.teoria;
  if (m.includes("afinação") || m.includes("afinacao") || m.includes("ouvido"))
    return AI_RESPONSES.afinacao;
  if (m.includes("exercicio") || m.includes("exercício") || m.includes("prática"))
    return AI_RESPONSES.exercicio;
  return "Ótima pergunta musical! Para uma resposta personalizada, diga-me qual instrumento você toca e qual é seu nível (iniciante, intermediário, avançado). Assim crio um plano ideal para você! 🎵";
}

const LANGUAGES = [
  "🇧🇷 Português",
  "🇺🇸 English",
  "🇪🇸 Español",
  "🇫🇷 Français",
  "🇩🇪 Deutsch",
  "🇯🇵 日本語",
];
const JAM_USERS = [
  { name: "Carlos Silva", instrument: "🎸 Guitarra", online: true },
  { name: "Ana Beatriz", instrument: "🎹 Piano", online: true },
  { name: "Pedro Rocha", instrument: "🥁 Bateria", online: false },
  { name: "Larissa M.", instrument: "🎺 Trompete", online: true },
];

const CHORD_PROGRESSIONS = [
  { name: "Pop clássico", chords: ["C", "G", "Am", "F"] },
  { name: "Blues I-IV-V", chords: ["A7", "D7", "E7", "A7"] },
  { name: "Bossa Nova", chords: ["Cmaj7", "Am7", "Dm7", "G7"] },
  { name: "Rock", chords: ["E", "A", "D", "A"] },
];

export default function ExperimentalPage() {
  const [tab, setTab] = useState<Tab>("ai");

  // AI Chat
  const [messages, setMessages] = useState([{ role: "ai", text: AI_RESPONSES.default }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  // Spatial audio
  const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);
  const [panValue, setPanValue] = useState(0);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);

  // Translation
  const [translationText, setTranslationText] = useState("");
  const [fromLang, setFromLang] = useState(0);
  const [toLang, setToLang] = useState(1);
  const [translated, setTranslated] = useState("");
  const [translating, setTranslating] = useState(false);

  // Jam
  const [activeChord, setActiveChord] = useState<string | null>(null);
  const [jamMuted, setJamMuted] = useState(false);
  const [jamMessages, setJamMessages] = useState([
    { user: "Carlos Silva", text: "Pronto pra jam! 🎸" },
    { user: "Ana Beatriz", text: "Vamos tocar Bossa Nova?" },
  ]);
  const [jamInput, setJamInput] = useState("");

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  const sendAI = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", text: userMsg }]);
    setTyping(true);
    await new Promise((r) => setTimeout(r, 900 + Math.random() * 800));
    setMessages((m) => [...m, { role: "ai", text: getAIResponse(userMsg) }]);
    setTyping(false);
  };

  const toggleSpatialAudio = () => {
    if (playing) {
      oscillatorRef.current?.stop();
      oscillatorRef.current = null;
      setPlaying(false);
      return;
    }
    const ctx = audioCtx ?? new AudioContext();
    if (!audioCtx) setAudioCtx(ctx);
    const osc = ctx.createOscillator();
    const panner = ctx.createStereoPanner();
    const gainNode = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 440;
    gainNode.gain.value = 0.3;
    osc.connect(panner);
    panner.connect(gainNode);
    gainNode.connect(ctx.destination);
    panner.pan.value = panValue;
    osc.start();
    oscillatorRef.current = osc;
    pannerRef.current = panner;
    setPlaying(true);
  };

  const handlePan = (v: number) => {
    setPanValue(v);
    if (pannerRef.current) pannerRef.current.pan.value = v;
  };

  const handleTranslate = async () => {
    if (!translationText.trim()) return;
    setTranslating(true);
    await new Promise((r) => setTimeout(r, 1200));
    // Simulated translation
    const demos: Record<number, string> = {
      1: `[EN] ${translationText} — (Translation powered by AI engine)`,
      2: `[ES] ${translationText} — (Traducción impulsada por IA)`,
      3: `[FR] ${translationText} — (Traduction par IA)`,
      4: `[DE] ${translationText} — (KI-Übersetzung)`,
      5: `[JA] ${translationText} — (AI翻訳)`,
    };
    setTranslated(demos[toLang] ?? translationText);
    setTranslating(false);
    toast.success("Tradução concluída! (Integração OpenAI Whisper em produção)");
  };

  const playChord = (chord: string) => {
    if (!audioCtx && typeof window !== "undefined") {
      const ctx = new AudioContext();
      setAudioCtx(ctx);
    }
    setActiveChord(chord);
    toast.info(`Acorde ${chord} — conecte ao Studio para tocar em tempo real!`);
    setTimeout(() => setActiveChord(null), 1200);
  };

  const TABS: { id: Tab; icon: React.ElementType; label: string; color: string }[] = [
    { id: "ai", icon: Bot, label: "Professor IA", color: "text-purple-400" },
    { id: "spatial", icon: Radio, label: "Áudio Espacial", color: "text-blue-400" },
    { id: "translation", icon: Globe2, label: "Tradução IA", color: "text-green-400" },
    { id: "jam", icon: Users2, label: "Jam Session", color: "text-amber-400" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 glow">
              <Sparkles className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none tracking-tight">
                Laboratório Avançado
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Recursos futuristas de IA musical
              </p>
            </div>
          </div>
          <div className="hidden md:flex gap-1 glass rounded-full p-1 border border-white/10">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-all ${tab === t.id ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {/* Mobile tabs */}
        <div className="md:hidden flex gap-1 px-4 pb-3 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap ${tab === t.id ? "bg-primary text-primary-foreground" : "glass text-muted-foreground"}`}
            >
              <t.icon className="h-3 w-3" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* AI PROFESSOR TAB */}
        {tab === "ai" && (
          <div className="grid md:grid-cols-3 gap-6 animate-slide-up">
            {/* Chat */}
            <div
              className="md:col-span-2 glass-panel rounded-3xl flex flex-col"
              style={{ height: 560 }}
            >
              <div className="p-6 border-b border-white/5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center animate-pulse-glow">
                  <Bot className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="font-bold text-sm">Professor IA — Sonata</p>
                  <p className="text-xs text-green-400">● Online agora</p>
                </div>
              </div>
              <div ref={chatRef} className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm ${m.role === "ai" ? "bg-purple-500/20 text-purple-400" : "bg-primary/20 text-primary"}`}
                    >
                      {m.role === "ai" ? <Bot className="h-4 w-4" /> : "V"}
                    </div>
                    <div
                      className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${m.role === "ai" ? "bg-white/5 border border-white/10 rounded-tl-sm" : "bg-primary/20 border border-primary/20 rounded-tr-sm"}`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {typing && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-purple-400" />
                    </div>
                    <div className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10 flex gap-1 items-center">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="w-2 h-2 rounded-full bg-purple-400 animate-bounce"
                          style={{ animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-white/5 flex gap-2">
                <input
                  className="flex-1 bg-background/50 border border-border/40 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                  placeholder="Pergunte sobre escalas, acordes, técnica..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendAI()}
                />
                <Button
                  onClick={sendAI}
                  disabled={typing || !input.trim()}
                  className="rounded-full bg-purple-600 hover:bg-purple-700 shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {/* Suggestions */}
            <div className="space-y-4">
              <h3 className="font-display font-bold text-lg">Sugestões Rápidas</h3>
              {[
                "Como começar no piano?",
                "Acordes de violão iniciante",
                "Dicas de ritmo e tempo",
                "Teoria musical básica",
                "Detectar minha afinação",
                "Me dê um exercício de hoje",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setInput(s);
                  }}
                  className="w-full text-left glass p-4 rounded-2xl border border-white/5 hover:border-purple-500/30 text-sm transition-colors hover:bg-purple-500/5"
                >
                  {s} →
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SPATIAL AUDIO TAB */}
        {tab === "spatial" && (
          <div className="flex flex-col items-center gap-8 animate-slide-up">
            <div className="text-center max-w-xl">
              <h2 className="font-display text-3xl font-bold mb-3">Áudio Espacial 3D</h2>
              <p className="text-muted-foreground">
                Demonstração de panificação estéreo usando Web Audio API. Use fones de ouvido para a
                experiência completa!
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-10 w-full max-w-lg text-center space-y-8">
              {/* Visual panner */}
              <div className="relative h-32 flex items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full border border-primary/20"
                  style={{ margin: "auto", width: 120, height: 120 }}
                />
                <div
                  className="absolute inset-0 rounded-full border border-primary/10"
                  style={{ margin: "auto", width: 200, height: 200 }}
                />
                <div
                  className="w-14 h-14 rounded-full bg-gradient-primary flex items-center justify-center shadow-glow animate-pulse-glow transition-all"
                  style={{ transform: `translateX(${panValue * 80}px)` }}
                >
                  <Music className="h-6 w-6 text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-3">
                  Posição Estéreo:{" "}
                  <span className="font-mono text-primary">
                    {panValue > 0.1 ? "Direita" : panValue < -0.1 ? "Esquerda" : "Centro"} (
                    {(panValue * 100).toFixed(0)}%)
                  </span>
                </p>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.01}
                  value={panValue}
                  onChange={(e) => handlePan(parseFloat(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>← Esquerda</span>
                  <span>Centro</span>
                  <span>Direita →</span>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4">
                <Button
                  onClick={toggleSpatialAudio}
                  size="lg"
                  className={`rounded-full gap-2 px-8 ${playing ? "bg-red-600 hover:bg-red-700" : "bg-purple-600 hover:bg-purple-700"}`}
                >
                  {playing ? (
                    <>
                      <VolumeX className="h-5 w-5" /> Parar
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-5 w-5" /> Reproduzir Tom (440Hz)
                    </>
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Em produção: Áudio 3D ambisonics para experiência de sala de concerto virtual com
                Dolby Atmos.
              </p>
            </div>
          </div>
        )}

        {/* TRANSLATION TAB */}
        {tab === "translation" && (
          <div className="flex flex-col items-center gap-8 animate-slide-up">
            <div className="text-center max-w-xl">
              <h2 className="font-display text-3xl font-bold mb-3">Tradução IA em Tempo Real</h2>
              <p className="text-muted-foreground">
                Traduza conteúdo musical e aulas para qualquer idioma. Em produção: tradução
                simultânea por voz via Whisper API.
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-8 w-full max-w-2xl space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">
                    De
                  </label>
                  <select
                    className="w-full bg-background/50 border border-border/40 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={fromLang}
                    onChange={(e) => setFromLang(Number(e.target.value))}
                  >
                    {LANGUAGES.map((l, i) => (
                      <option key={i} value={i}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">
                    Para
                  </label>
                  <select
                    className="w-full bg-background/50 border border-border/40 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    value={toLang}
                    onChange={(e) => setToLang(Number(e.target.value))}
                  >
                    {LANGUAGES.map((l, i) => (
                      <option key={i} value={i}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <textarea
                className="w-full bg-background/50 border border-border/40 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                rows={4}
                placeholder="Digite o texto da aula, exercício ou partitura para traduzir..."
                value={translationText}
                onChange={(e) => setTranslationText(e.target.value)}
              />
              <Button
                onClick={handleTranslate}
                disabled={translating || !translationText.trim()}
                className="w-full rounded-full gap-2 bg-green-600 hover:bg-green-700"
              >
                <Globe2 className="h-4 w-4" />{" "}
                {translating ? "Traduzindo com IA..." : "Traduzir Agora"}
              </Button>
              {translated && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-4">
                  <p className="text-xs text-green-400 font-semibold mb-2 uppercase tracking-wider">
                    Resultado
                  </p>
                  <p className="text-sm leading-relaxed">{translated}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* JAM SESSION TAB */}
        {tab === "jam" && (
          <div className="grid md:grid-cols-3 gap-6 animate-slide-up">
            {/* Participants */}
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <h3 className="font-display font-bold text-lg flex items-center gap-2">
                <Users2 className="h-5 w-5 text-amber-400" /> Sala de Jam
              </h3>
              {JAM_USERS.map((u) => (
                <div key={u.name} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center font-bold text-white text-sm shrink-0">
                    {u.name[0]}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.instrument}</p>
                  </div>
                  <div
                    className={`w-2 h-2 rounded-full ${u.online ? "bg-green-400" : "bg-muted"}`}
                  />
                </div>
              ))}
              <Button
                variant="outline"
                className="w-full rounded-full mt-2 gap-2"
                onClick={() => toast.info("Convite copiado! Compartilhe o link da sala.")}
              >
                + Convidar músicos
              </Button>
            </div>
            {/* Stage */}
            <div className="md:col-span-2 space-y-6">
              {/* Chord board */}
              <div className="glass-panel rounded-3xl p-6">
                <h3 className="font-display font-bold mb-4">Progressões de Acordes</h3>
                <div className="space-y-3">
                  {CHORD_PROGRESSIONS.map((prog) => (
                    <div key={prog.name}>
                      <p className="text-xs text-muted-foreground mb-2">{prog.name}</p>
                      <div className="flex gap-2 flex-wrap">
                        {prog.chords.map((chord) => (
                          <button
                            key={chord}
                            onClick={() => playChord(chord)}
                            className={`px-5 py-3 rounded-xl font-display font-bold text-lg border transition-all ${activeChord === chord ? "bg-primary text-primary-foreground border-primary scale-110 shadow-glow" : "glass border-white/10 hover:border-primary/40 hover:bg-primary/10"}`}
                          >
                            {chord}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Jam chat */}
              <div className="glass-panel rounded-3xl p-6 flex flex-col" style={{ height: 240 }}>
                <h3 className="font-display font-bold mb-3 text-sm">Chat da Sala</h3>
                <div className="flex-1 overflow-y-auto space-y-2">
                  {jamMessages.map((m, i) => (
                    <div key={i} className="text-sm">
                      <span className="font-semibold text-primary">{m.user}:</span>{" "}
                      <span className="text-foreground/80">{m.text}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-3">
                  <input
                    className="flex-1 bg-background/50 border border-border/40 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    placeholder="Mensagem para a banda..."
                    value={jamInput}
                    onChange={(e) => setJamInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && jamInput.trim()) {
                        setJamMessages((m) => [...m, { user: "Você", text: jamInput.trim() }]);
                        setJamInput("");
                      }
                    }}
                  />
                  <Button
                    size="icon"
                    className="rounded-full shrink-0"
                    onClick={() => {
                      if (jamInput.trim()) {
                        setJamMessages((m) => [...m, { user: "Você", text: jamInput.trim() }]);
                        setJamInput("");
                      }
                    }}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
