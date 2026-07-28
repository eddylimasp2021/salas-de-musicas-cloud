import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Mic2,
  ArrowLeft,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Settings2,
  Share,
  Music,
  PlaySquare,
  Send,
  X,
  Pencil,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth } from "@/components/RequireAuth";
import { useServerFn } from "@tanstack/react-start";
import {
  authorizeStudioRoom,
  sendStudioMessage,
  getStudioBlockState,
  reportStreamDenied,
} from "@/lib/studio.functions";

export const Route = createFileRoute("/studio")({
  validateSearch: (s: Record<string, unknown>): { school?: string } => ({
    school: s.school as string,
  }),
  component: () => (
    <RequireAuth roles={["teacher","admin"]}>
      <StudioPage />
    </RequireAuth>
  ),
});

const SUBJECT_OPTIONS = [
  "Piano",
  "Violão",
  "Guitarra",
  "Baixo",
  "Bateria",
  "Canto",
  "Violino",
  "Flauta",
  "Saxofone",
  "Teclado",
  "Teoria Musical",
  "Outro",
];

function StudioPage() {
  // 90 -> "1m 30s"
  const formatWait = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
  };
  const search = Route.useSearch();
  const authorizeRoom = useServerFn(authorizeStudioRoom);
  const sendMessage = useServerFn(sendStudioMessage);
  const fetchBlockState = useServerFn(getStudioBlockState);
  const reportStream = useServerFn(reportStreamDenied);
  // Remaining seconds of the progressive block, shown as a live countdown.
  const [blockSeconds, setBlockSeconds] = useState(0);
  // ── Setup / room config ───────────────────────────
  const [showSetup, setShowSetup] = useState(true);
  const [roomName, setRoomName] = useState("Sala Principal");
  const [roomSubject, setRoomSubject] = useState("Piano");
  const [roomCode, setRoomCode] = useState("room-1");
  const [editingTitle, setEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState("");

  // ── Media state ───────────────────────────────
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [musicMode, setMusicMode] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ user: string; text: string; time: string }[]>(
    [],
  );
  const [currentMessage, setCurrentMessage] = useState("");
  const [userName, setUserName] = useState("Usuário");

  const videoRef = useRef<HTMLVideoElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<any>(null);
  const roomAuthRef = useRef<{ tenantId: string; roomCode: string } | null>(null);
  const streamRef = useRef<MediaStream | null>(null); // always tracks current stream to avoid stale closure

  const refreshBlockState = async () => {
    try {
      const s: any = await fetchBlockState({ data: undefined as any });
      setBlockSeconds(Math.max(0, Number(s?.retry_after_seconds ?? 0)));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    refreshBlockState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (blockSeconds <= 0) return;
    const id = setInterval(() => setBlockSeconds((s) => (s > 1 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [blockSeconds > 0]);

  const initStream = async (enableMusicMode: boolean) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t: MediaStreamTrack) => t.stop());
      }

      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: enableMusicMode
          ? {
              // Music Mode: Disable all browser processing for high-fidelity instrument capture
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false,
              channelCount: 2, // Stereo if possible
            }
          : {
              // Voice Mode (Default): Good for speaking, prevents echo
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
      });

      streamRef.current = newStream; // keep ref in sync

      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }

      // Keep track states synced
      newStream.getVideoTracks().forEach((t) => (t.enabled = videoEnabled));
      newStream.getAudioTracks().forEach((t) => (t.enabled = audioEnabled));
    } catch (err) {
      console.error("Error accessing media devices", err);
      toast.error("Não foi possível acessar a câmera ou microfone.");
    }
  };

  const enterRoom = async () => {
    if (!roomName.trim()) {
      toast.error("Informe o nome da sala.");
      return;
    }
    if (blockSeconds > 0) {
      toast.error(`Acesso temporariamente bloqueado. Aguarde ${formatWait(blockSeconds)}.`);
      return;
    }
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Faça login para iniciar uma sala.");
      return;
    }

    // Resolve the active school (owned first, then membership).
    let tenantId: string | null = null;
    if (search.school) {
      const { data: bySlug } = await supabase
        .from("tenants")
        .select("id")
        .eq("slug", search.school)
        .maybeSingle();
      tenantId = bySlug?.id ?? null;
    }
    if (!tenantId) {
      const { data: owned } = await supabase
        .from("tenants")
        .select("id")
        .eq("owner_id", session.user.id)
        .limit(1)
        .maybeSingle();
      tenantId = owned?.id ?? null;
    }
    if (!tenantId) {
      const { data: membership } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1)
        .maybeSingle();
      tenantId = membership?.tenant_id ?? null;
    }
    if (!tenantId) {
      toast.error("Selecione uma escola ativa antes de iniciar a transmissão.");
      return;
    }

    // Server-side permission check before opening any realtime connection.
    let auth: { topic: string; canHost: boolean; role: string };
    try {
      auth = await authorizeRoom({ data: { tenantId, roomCode } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Acesso negado à sala ao vivo.");
      await refreshBlockState();
      return;
    }

    setShowSetup(false);
    roomAuthRef.current = { tenantId, roomCode };
    await initStream(musicMode);
    {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", session.user.id)
        .maybeSingle();
      if (profile?.display_name) setUserName(profile.display_name);
    }
    const channel = supabase.channel(auth.topic, {
      config: { broadcast: { self: true }, private: true },
    });
    channel
      .on("broadcast", { event: "chat" }, (payload) => {
        setChatMessages((prev) => [...prev, payload.payload]);
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          toast.error("Conexão de transmissão negada pelas permissões da escola.");
          // The refused realtime handshake also feeds the progressive throttle.
          reportStream({
            data: { tenantId, roomCode, reason: "Handshake de transmissão recusado" },
          })
            .then((s: any) => setBlockSeconds(Math.max(0, Number(s?.retry_after_seconds ?? 0))))
            .catch(() => {});
        }
      });
    channelRef.current = channel;
    toast.success(`🎵 Sala "${roomName}" iniciada!`);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current)
        streamRef.current.getTracks().forEach((t: MediaStreamTrack) => t.stop());
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [chatMessages]);

  const sendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = currentMessage.trim();
    if (!text || !channelRef.current || !roomAuthRef.current) return;

    try {
      // Server-side permission + validation before publishing to the room.
      const res = await sendMessage({ data: { ...roomAuthRef.current, text } });
      channelRef.current.send({ type: "broadcast", event: "chat", payload: res.payload });
      setCurrentMessage("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Mensagem bloqueada pelas permissões.");
      await refreshBlockState();
    }
  };

  const toggleMusicMode = async () => {
    const newMode = !musicMode;
    setMusicMode(newMode);
    toast.success(newMode ? "Modo Música Ativado" : "Modo Voz Ativado");
    await initStream(newMode);
  };

  const toggleVideo = () => {
    if (streamRef.current) {
      const vTracks = streamRef.current.getVideoTracks();
      if (vTracks.length > 0) {
        const e = !vTracks[0].enabled;
        vTracks.forEach((t) => (t.enabled = e));
        setVideoEnabled(e);
      }
    }
  };

  const toggleAudio = () => {
    if (streamRef.current) {
      const aTracks = streamRef.current.getAudioTracks();
      if (aTracks.length > 0) {
        const e = !aTracks[0].enabled;
        aTracks.forEach((t) => (t.enabled = e));
        setAudioEnabled(e);
      }
    }
  };

  const copyInviteLink = () => {
    const url = `${window.location.origin}/studio?school=${search.school}&room=${roomCode}`;
    navigator.clipboard.writeText(url);
    toast.success("Link da sala copiado!");
  };

  const endClass = () => {
    // Use streamRef.current to avoid stale closure — stream state may be null in async callbacks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    setChatMessages([]);
    setShowSetup(true);
    toast.success("Aula encerrada.");
  };

  const fullTitle = `${roomName}${roomSubject ? ` — Turma de ${roomSubject}` : ""}`;

  // ── SETUP MODAL ────────────────────────────────────
  if (showSetup)
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="glass-panel rounded-3xl p-8 w-full max-w-md animate-slide-up">
          <div className="text-center mb-8">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 mb-4">
              <Mic2 className="h-8 w-8 text-red-400" />
            </div>
            <h1 className="font-display text-2xl font-bold">Configurar Sala ao Vivo</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Defina o nome antes de iniciar a transmissão
            </p>
          </div>

          <div className="space-y-5">
            {blockSeconds > 0 && (
              <div
                data-testid="studio-block-banner"
                className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm"
              >
                <p className="font-semibold text-destructive">Acesso temporariamente bloqueado</p>
                <p className="text-muted-foreground">
                  Muitas tentativas de acesso negado. Tente novamente em{" "}
                  <span className="font-mono text-foreground">{formatWait(blockSeconds)}</span>.
                </p>
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                Nome da Sala *
              </label>
              <Input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Ex: Sala Principal, Sala B, Sala VIP..."
                className="rounded-xl border-border/50 bg-background/50 text-base"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                Instrumento / Turma
              </label>
              <div className="grid grid-cols-3 gap-2">
                {SUBJECT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRoomSubject(opt === roomSubject ? "" : opt)}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                      roomSubject === opt
                        ? "bg-primary text-primary-foreground border-primary shadow-glow"
                        : "glass border-border/40 text-muted-foreground hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                Código da Sala
              </label>
              <Input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                placeholder="Ex: piano-turma-1"
                className="rounded-xl border-border/50 bg-background/50 font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Alunos na mesma sala verão o chat em tempo real.
              </p>
            </div>

            <div className="glass rounded-2xl p-4 bg-blue-500/5 border border-blue-500/15">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-blue-400">Prévia do título: </span>
                <span className="text-foreground">
                  {roomName || "Sala Principal"}
                  {roomSubject ? ` — Turma de ${roomSubject}` : ""}
                </span>
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Link to="/dashboard" search={{ school: search.school }} className="flex-1">
                <Button variant="outline" className="w-full rounded-full">
                  Cancelar
                </Button>
              </Link>
              <Button
                onClick={enterRoom}
                disabled={!roomName.trim()}
                className="flex-1 rounded-full shadow-glow gap-2 bg-red-600 hover:bg-red-700"
              >
                <Mic className="h-4 w-4" /> Iniciar Aula ao Vivo
              </Button>
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b bg-muted/30 p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" search={{ school: search.school }}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="animate-pulse">
              Ao Vivo
            </Badge>
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <Input
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  className="h-8 text-sm font-semibold w-64"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setRoomName(tempTitle);
                      setEditingTitle(false);
                    }
                  }}
                  autoFocus
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => {
                    setRoomName(tempTitle);
                    setEditingTitle(false);
                  }}
                >
                  <Check className="h-4 w-4 text-green-400" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => setEditingTitle(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 group">
                <h1 className="font-display font-semibold text-lg">{fullTitle}</h1>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => {
                    setTempTitle(roomName);
                    setEditingTitle(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={copyInviteLink}>
            <Share className="w-4 h-4" /> Convidar
          </Button>
          <Button variant="destructive" size="sm" onClick={endClass}>
            Encerrar Aula
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row gap-4 p-4">
        {/* Video Area */}
        <div className="flex-1 flex flex-col relative rounded-2xl overflow-hidden bg-black/90 shadow-2xl border border-white/5">
          {videoEnabled ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted // Always mute local video to prevent feedback
              className="w-full h-full object-cover"
              style={{ transform: "scaleX(-1)" }} // Mirror effect
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/50">
              <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mb-4">
                <VideoOff className="w-10 h-10" />
              </div>
              <p>Câmera desativada</p>
            </div>
          )}

          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg text-white text-sm font-medium flex items-center gap-2 border border-white/10">
            Você (Professor)
            {!audioEnabled && <MicOff className="w-3 h-3 text-red-500" />}
          </div>

          <div className="absolute top-4 right-4">
            {musicMode && (
              <Badge className="bg-blue-500 text-white gap-1 shadow-lg shadow-blue-500/20 border-0">
                <Music className="w-3 h-3" /> Alta Fidelidade
              </Badge>
            )}
          </div>

          {/* Controls Bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/60 backdrop-blur-xl p-2 rounded-2xl border border-white/10 shadow-2xl">
            <Button
              variant={audioEnabled ? "secondary" : "destructive"}
              size="icon"
              className="w-12 h-12 rounded-xl"
              onClick={toggleAudio}
            >
              {audioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </Button>

            <Button
              variant={videoEnabled ? "secondary" : "destructive"}
              size="icon"
              className="w-12 h-12 rounded-xl"
              onClick={toggleVideo}
            >
              {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </Button>

            <div className="w-px h-8 bg-white/20 mx-2" />

            <Button
              variant={musicMode ? "default" : "secondary"}
              className={`h-12 px-4 rounded-xl gap-2 ${musicMode ? "bg-blue-600 hover:bg-blue-700" : ""}`}
              onClick={toggleMusicMode}
            >
              {musicMode ? <Music className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span className="hidden sm:inline">{musicMode ? "Modo Música" : "Modo Voz"}</span>
            </Button>

            <Button
              variant="secondary"
              size="icon"
              className="w-12 h-12 rounded-xl"
              title="Compartilhar Tela"
            >
              <PlaySquare className="w-5 h-5" />
            </Button>
            <Button variant="secondary" size="icon" className="w-12 h-12 rounded-xl">
              <Settings2 className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full md:w-80 flex flex-col gap-4">
          <Card className="flex-1 bg-muted/20 border-muted flex flex-col">
            <CardContent className="p-4 flex flex-col h-full">
              <h3 className="font-semibold mb-4 flex items-center justify-between">
                Participantes (1)
              </h3>
              <div className="mb-4">
                <div className="flex items-center gap-3 p-2 rounded-lg bg-background border">
                  <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs uppercase">
                    {userName.substring(0, 2)}
                  </div>
                  <div className="flex-1 text-sm font-medium">{userName} (Você)</div>
                  <Mic className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>

              {/* Chat Area */}
              <div className="flex-1 flex flex-col border-t pt-4 min-h-[300px]">
                <h3 className="font-semibold mb-3 text-sm">Chat da Turma</h3>

                <div
                  ref={chatScrollRef}
                  className="flex-1 overflow-y-auto space-y-3 pr-2 mb-3 max-h-[300px]"
                >
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center mt-10">
                      Nenhuma mensagem ainda. Dê um oi!
                    </p>
                  ) : (
                    chatMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`flex flex-col ${msg.user === userName ? "items-end" : "items-start"}`}
                      >
                        <div className="text-[10px] text-muted-foreground mb-1 px-1">
                          {msg.user} • {msg.time}
                        </div>
                        <div
                          className={`text-sm px-3 py-2 rounded-2xl max-w-[90%] ${
                            msg.user === userName
                              ? "bg-primary text-primary-foreground rounded-tr-sm"
                              : "bg-muted rounded-tl-sm"
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={sendChatMessage} className="flex items-center gap-2 mt-auto">
                  <Input
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    placeholder="Digite uma mensagem..."
                    className="h-9 text-sm"
                  />
                  <Button type="submit" size="sm" className="h-9 w-9 p-0 shrink-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
