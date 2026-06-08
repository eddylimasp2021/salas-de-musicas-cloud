import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Video, Play, Square, Upload, Clock, CheckCircle2, ChevronLeft,
  MessageSquare, UserCircle2, Mic, Camera, ShieldAlert, FileVideo, Plus, Trash2
} from "lucide-react";
import { visibleMenu } from "@/lib/menu-config";

export const Route = createFileRoute("/video-feedback")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  head: () => ({ meta: [{ title: "Video Review · Sonata" }] }),
  component: VideoFeedbackPage,
});

// A dummy layout for Video Feedback
function VideoFeedbackPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [role, setRole] = useState<string>("student");
  const [activeTab, setActiveTab] = useState<"record" | "submissions" | "review">("submissions");

  // MediaRecorder state
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [streamActive, setStreamActive] = useState(false);

  // Submissions state
  const [submissions, setSubmissions] = useState<any[]>([{ id: "1", title: "Exercício de Palhetada Alternada", date: new Date().toISOString(), status: "pending" }]);
  const [loading, setLoading] = useState(false);

  // Review state
  const reviewVideoRef = useRef<HTMLVideoElement>(null);
  const [comments, setComments] = useState<{ id: string, time: number, text: string }[]>([
    { id: "1", time: 12.5, text: "Cuidado com o dedo mindinho levantado." }
  ]);
  const [newComment, setNewComment] = useState("");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    fetchInit();
  }, []);

  const fetchInit = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      // In a real app, check user role in tenants. Using mock role for now based on if they have a school.
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", session.user.id).single();
      if (profile?.role) setRole(profile.role);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setStreamActive(true);
    } catch (err) {
      toast.error("Permissão de câmera/microfone negada.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    setStreamActive(false);
  };

  const handleStartRecording = () => {
    if (!videoRef.current || !videoRef.current.srcObject) return;
    setRecordedChunks([]);
    const stream = videoRef.current.srcObject as MediaStream;
    const mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) setRecordedChunks((prev) => [...prev, e.data]);
    };

    mediaRecorder.onstop = () => {
      // Create blob when stopped (handled in useEffect usually, but we can do it here too)
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopCamera();
    }
  };

  useEffect(() => {
    if (!isRecording && recordedChunks.length > 0) {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
    }
  }, [recordedChunks, isRecording]);

  // Handle Review video time update
  const handleTimeUpdate = () => {
    if (reviewVideoRef.current) {
      setCurrentTime(reviewVideoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (reviewVideoRef.current) {
      setDuration(reviewVideoRef.current.duration);
    }
  };

  const addComment = () => {
    if (!newComment.trim() || !reviewVideoRef.current) return;
    setComments([...comments, { id: Date.now().toString(), time: reviewVideoRef.current.currentTime, text: newComment }]);
    setNewComment("");
    reviewVideoRef.current.play(); // Auto resume after comment
  };

  const jumpToTime = (time: number) => {
    if (reviewVideoRef.current) {
      reviewVideoRef.current.currentTime = time;
      reviewVideoRef.current.play();
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* HEADER */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate({ to: "/dashboard", search: { school: search.school } })} className="text-zinc-400 hover:text-white">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
                <Video className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold">Video Review <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full ml-2 align-middle border border-indigo-500/30">PREMIUM</span></span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        
        {/* TABS */}
        <div className="flex gap-2 mb-8 bg-black/20 p-1.5 rounded-2xl w-fit border border-white/5">
          <button onClick={() => setActiveTab("submissions")} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === "submissions" ? "bg-indigo-600 text-white shadow-lg" : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"}`}>
            Meus Vídeos
          </button>
          <button onClick={() => { setActiveTab("record"); startCamera(); }} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === "record" ? "bg-indigo-600 text-white shadow-lg" : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"}`}>
            Gravar Novo
          </button>
        </div>

        {/* RECORD TAB */}
        {activeTab === "record" && (
          <div className="animate-slide-up space-y-6">
            <div className="bg-[#0b0f26] border border-white/5 rounded-3xl overflow-hidden shadow-2xl relative max-w-3xl mx-auto">
              {/* Video Element */}
              <div className="aspect-video bg-black relative flex items-center justify-center group">
                {!streamActive && !videoUrl && (
                  <div className="text-center text-zinc-500">
                    <Camera className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Câmera desativada</p>
                    <Button onClick={startCamera} variant="outline" className="mt-4 bg-white/5 border-white/10 hover:bg-white/10 text-white">
                      Permitir Câmera
                    </Button>
                  </div>
                )}
                
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted={!videoUrl} // Mute while recording to prevent feedback loop
                  src={videoUrl || undefined}
                  className={`w-full h-full object-cover ${(streamActive || videoUrl) ? "block" : "hidden"} ${streamActive && !videoUrl ? "scale-x-[-1]" : ""}`} // Mirror when recording
                />

                {isRecording && (
                  <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-500/20 border border-red-500/50 px-3 py-1.5 rounded-full text-red-400 text-xs font-bold animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-red-500" /> REC
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="p-6 border-t border-white/5 bg-black/40 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg">Nova Prática</h3>
                  <p className="text-zinc-400 text-sm">Grave sua performance para o professor avaliar.</p>
                </div>
                
                <div className="flex gap-3">
                  {videoUrl ? (
                    <>
                      <Button onClick={() => { setVideoUrl(null); setRecordedChunks([]); startCamera(); }} variant="outline" className="border-white/10 text-zinc-300">
                        Gravar de novo
                      </Button>
                      <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2">
                        <Upload className="w-4 h-4" /> Enviar para Avaliação
                      </Button>
                    </>
                  ) : (
                    <>
                      {!isRecording ? (
                        <Button onClick={handleStartRecording} disabled={!streamActive} className="bg-red-600 hover:bg-red-700 text-white rounded-full px-6 font-bold gap-2">
                          <div className="w-3 h-3 rounded-full bg-white" /> Gravar
                        </Button>
                      ) : (
                        <Button onClick={handleStopRecording} className="bg-zinc-800 hover:bg-zinc-700 text-white rounded-full px-6 font-bold gap-2 border border-zinc-700">
                          <Square className="w-3 h-3 fill-white" /> Parar
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUBMISSIONS TAB */}
        {activeTab === "submissions" && (
          <div className="animate-slide-up">
            {submissions.length === 0 ? (
              <div className="bg-[#0b0f26] border border-white/5 rounded-3xl p-16 text-center">
                <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6 text-indigo-400">
                  <FileVideo className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold mb-2">Nenhum vídeo enviado</h3>
                <p className="text-zinc-400 text-sm mb-6 max-w-md mx-auto">
                  Grave um vídeo da sua prática e receba feedback detalhado do seu professor com marcações de tempo.
                </p>
                <Button onClick={() => { setActiveTab("record"); startCamera(); }} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl px-8 py-6 font-bold text-base gap-2">
                  <Camera className="w-5 h-5" /> Gravar Meu Primeiro Vídeo
                </Button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {submissions.map((sub) => (
                  <div key={sub.id} onClick={() => setActiveTab("review")} className="bg-[#0b0f26] border border-white/5 hover:border-indigo-500/30 transition-all rounded-3xl overflow-hidden group cursor-pointer">
                    <div className="aspect-video bg-zinc-900 relative">
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                        <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                          <Play className="w-5 h-5 fill-white ml-1" />
                        </div>
                      </div>
                      <img src="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?q=80&w=600&auto=format&fit=crop" className="w-full h-full object-cover opacity-60" />
                      
                      <div className="absolute top-3 right-3 bg-yellow-500/90 text-black text-[10px] font-bold px-2 py-1 rounded-md uppercase">
                        {sub.status === "pending" ? "Aguardando Review" : "Avaliado"}
                      </div>
                    </div>
                    <div className="p-5">
                      <h4 className="font-bold text-base">{sub.title}</h4>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-2">
                        <Clock className="w-3.5 h-3.5" /> Enviado hoje
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* REVIEW TAB */}
        {activeTab === "review" && (
          <div className="animate-slide-up">
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Left Column: Video Player */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-[#0b0f26] border border-white/5 rounded-3xl overflow-hidden shadow-2xl relative">
                  <video 
                    ref={reviewVideoRef}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    controls 
                    className="w-full aspect-video bg-black object-cover"
                    src="https://www.w3schools.com/html/mov_bbb.mp4" // mock video
                  />
                  {/* Timeline markers overlay */}
                  <div className="absolute bottom-12 left-0 right-0 h-1 bg-transparent pointer-events-none mx-4">
                    {duration > 0 && comments.map((c) => (
                      <div 
                        key={c.id} 
                        className="absolute top-0 w-2 h-3 bg-indigo-500 rounded-sm -ml-1 shadow-[0_0_8px_rgba(99,102,241,0.8)]"
                        style={{ left: `${(c.time / duration) * 100}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button className="flex-1 bg-gradient-to-r from-indigo-600 to-blue-600 hover:opacity-90 font-bold py-6 rounded-2xl gap-2">
                    <CheckCircle2 className="w-5 h-5" /> Marcar como Corrigido
                  </Button>
                  <Button variant="outline" className="flex-1 border-white/10 hover:bg-white/5 py-6 rounded-2xl gap-2 text-zinc-300">
                    <Camera className="w-5 h-5" /> Gravar Vídeo Resposta
                  </Button>
                </div>
              </div>

              {/* Right Column: Comments/Timestamps */}
              <div className="bg-[#0b0f26] border border-white/5 rounded-3xl flex flex-col h-[600px]">
                <div className="p-5 border-b border-white/5 bg-black/20">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-indigo-400" /> Feedback do Professor
                  </h3>
                </div>

                {/* Comments List */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {comments.length === 0 ? (
                    <div className="text-center text-zinc-500 mt-10">
                      Nenhum comentário adicionado.
                    </div>
                  ) : (
                    comments.sort((a, b) => a.time - b.time).map((c) => {
                      const mins = Math.floor(c.time / 60);
                      const secs = Math.floor(c.time % 60).toString().padStart(2, "0");
                      const isActive = Math.abs(currentTime - c.time) < 2;

                      return (
                        <div 
                          key={c.id} 
                          onClick={() => jumpToTime(c.time)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex gap-3 ${isActive ? "bg-indigo-500/10 border-indigo-500/30" : "bg-black/20 border-white/5 hover:border-white/10"}`}
                        >
                          <div className={`px-2 py-1 rounded-md text-xs font-mono font-bold h-fit ${isActive ? "bg-indigo-500 text-white" : "bg-white/10 text-zinc-400"}`}>
                            {mins}:{secs}
                          </div>
                          <div className="text-sm text-zinc-300 flex-1">{c.text}</div>
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Add Comment Input */}
                <div className="p-4 border-t border-white/5 bg-black/40">
                  <div className="text-xs text-zinc-500 font-mono mb-2">
                    Pausado em: {Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, "0")}
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onFocus={() => { if (reviewVideoRef.current) reviewVideoRef.current.pause(); }}
                      onKeyDown={(e) => { if (e.key === "Enter") addComment(); }}
                      placeholder="Adicione um comentário no tempo atual..."
                      className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500/50"
                    />
                    <Button onClick={addComment} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl px-4">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </main>
    </div>
  );
}
