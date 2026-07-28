import { RequireAuth } from "@/components/RequireAuth";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  ArrowLeft,
  Plus,
  PlayCircle,
  Lock,
  X,
  Copy,
  Trash2,
  Youtube,
  Upload,
  ExternalLink,
  CheckCircle2,
  FileText,
  GraduationCap,
  ClipboardList,
  Image as ImageIcon,
  Link2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/courses")({
  validateSearch: (search: Record<string, unknown>): { school?: string } => {
    return { school: search.school as string | undefined };
  },
  component: () => (
    <RequireAuth>
      <CoursesPage />
    </RequireAuth>
  ),
});

// ── YouTube helpers ───────────────────────────────────────────────
function extractYouTubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  );
  return m ? m[1] : null;
}
function isValidYouTubeUrl(url: string) {
  return !!extractYouTubeId(url);
}
function getYouTubeEmbed(url: string) {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null;
}
function getYouTubeThumbnail(url: string) {
  const id = extractYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}
// ─────────────────────────────────────────────────────────────────

interface Course {
  id: string;
  title: string;
  description?: string;
  thumbnail_url?: string;
  video_url?: string;
  is_published: boolean;
  tenant_id: string;
  created_at: string;
}

interface Material {
  id: string;
  course_id: string;
  tenant_id: string;
  type: "apostila" | "aula" | "licao";
  title: string;
  description?: string;
  file_url?: string;
  external_url?: string;
  position: number;
  created_at: string;
}

const MATERIAL_TYPES = [
  {
    key: "aula",
    label: "Aulas",
    icon: GraduationCap,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    key: "apostila",
    label: "Apostilas",
    icon: FileText,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  {
    key: "licao",
    label: "Lição de casa",
    icon: ClipboardList,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
] as const;

function CoursesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [tenant, setTenant] = useState<any>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [loading, setLoading] = useState(true);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newCourse, setNewCourse] = useState({
    title: "",
    description: "",
    video_url: "",
    thumbnail_url: "",
  });
  const [videoUrlError, setVideoUrlError] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  // Player modal
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [editVideoUrl, setEditVideoUrl] = useState("");
  const [editVideoError, setEditVideoError] = useState("");
  const [savingVideo, setSavingVideo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Materials
  const [materials, setMaterials] = useState<Material[]>([]);
  const [activeTab, setActiveTab] = useState<"aula" | "apostila" | "licao">("aula");
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [newMaterial, setNewMaterial] = useState({ title: "", description: "", external_url: "" });
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const materialFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchData();
  }, [search.school]);

  const fetchData = async () => {
    setLoading(true);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }

    const { data: r } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();
    let currentRole = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    let currentTenant = null;
    if (search.school) {
      const { data: t } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", search.school)
        .maybeSingle();
      currentTenant = t;
    } else {
      const { data: mySchools } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (mySchools && mySchools.length > 0) {
        const { data: t } = await supabase
          .from("tenants")
          .select("*")
          .eq("id", mySchools[0].tenant_id)
          .maybeSingle();
        currentTenant = t;
      } else if (currentRole === "teacher" || currentRole === "admin") {
        const { data: owned } = await supabase
          .from("tenants")
          .select("*")
          .eq("owner_id", session.user.id)
          .limit(1);
        if (owned && owned.length > 0) currentTenant = owned[0];
      }
    }

    if (currentTenant) {
      setTenant(currentTenant);
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("id")
        .eq("user_id", session.user.id)
        .eq("tenant_id", currentTenant.id)
        .eq("status", "active")
        .maybeSingle();
      setHasSubscription(!!sub || currentRole === "teacher" || currentRole === "admin");
      const { data: c } = await (supabase as any)
        .from("courses")
        .select("*")
        .eq("tenant_id", currentTenant.id)
        .order("created_at", { ascending: false });
      if (c) setCourses(c);
    }
    setLoading(false);
  };

  const uploadToBucket = async (file: File, prefix: string): Promise<string | null> => {
    const ext = file.name.split(".").pop();
    const path = `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage
      .from("course-files")
      .upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) {
      toast.error("Erro no upload: " + error.message);
      return null;
    }
    const { data } = supabase.storage.from("course-files").getPublicUrl(path);
    return data.publicUrl;
  };

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploadingThumb(true);
    const url = await uploadToBucket(f, "thumbnails");
    if (url) {
      setNewCourse((c) => ({ ...c, thumbnail_url: url }));
      toast.success("Imagem enviada!");
    }
    setUploadingThumb(false);
  };

  const handleVideoUrlChange = (
    url: string,
    setter: (v: string) => void,
    errSetter: (e: string) => void,
  ) => {
    setter(url);
    if (!url) {
      errSetter("");
      return;
    }
    errSetter(
      isValidYouTubeUrl(url)
        ? ""
        : "URL inválida. Use: youtube.com/watch?v=... ou youtu.be/... ou /shorts/...",
    );
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !newCourse.title) return;
    if (newCourse.video_url && !isValidYouTubeUrl(newCourse.video_url)) {
      setVideoUrlError("Link inválido.");
      return;
    }
    setIsCreating(true);
    const thumb =
      newCourse.thumbnail_url ||
      (newCourse.video_url ? getYouTubeThumbnail(newCourse.video_url) : null);
    const { data, error } = await (supabase as any)
      .from("courses")
      .insert([
        {
          tenant_id: tenant.id,
          title: newCourse.title,
          description: newCourse.description,
          video_url: newCourse.video_url || null,
          thumbnail_url: thumb,
          is_published: true,
        },
      ])
      .select()
      .single();
    if (error) {
      toast.error("Erro ao criar curso: " + error.message);
    } else {
      toast.success("Curso criado! 🎓");
      setCourses((c) => [data, ...c]);
      setNewCourse({ title: "", description: "", video_url: "", thumbnail_url: "" });
      setVideoUrlError("");
      setShowCreateModal(false);
    }
    setIsCreating(false);
  };

  const openCourse = async (course: Course) => {
    if (!hasSubscription) {
      toast.error("Assine um plano para acessar os cursos.");
      return;
    }
    setSelectedCourse(course);
    setEditVideoUrl(course.video_url || "");
    setEditVideoError("");
    setActiveTab("aula");
    setShowMaterialForm(false);
    setNewMaterial({ title: "", description: "", external_url: "" });
    const { data } = await (supabase as any)
      .from("course_materials")
      .select("*")
      .eq("course_id", course.id)
      .order("position")
      .order("created_at");
    setMaterials(data || []);
  };

  const addMaterial = async () => {
    if (!selectedCourse || !tenant || !newMaterial.title) {
      toast.error("Informe um título.");
      return;
    }
    setUploadingMaterial(true);
    let file_url: string | null = null;
    const f = materialFileRef.current?.files?.[0];
    if (f) file_url = await uploadToBucket(f, `materials/${selectedCourse.id}`);
    const { data, error } = await (supabase as any)
      .from("course_materials")
      .insert([
        {
          course_id: selectedCourse.id,
          tenant_id: tenant.id,
          type: activeTab,
          title: newMaterial.title,
          description: newMaterial.description || null,
          file_url,
          external_url: newMaterial.external_url || null,
          position: materials.filter((m) => m.type === activeTab).length,
        },
      ])
      .select()
      .single();
    setUploadingMaterial(false);
    if (error) {
      toast.error("Erro: " + error.message);
      return;
    }
    setMaterials((m) => [...m, data]);
    setNewMaterial({ title: "", description: "", external_url: "" });
    if (materialFileRef.current) materialFileRef.current.value = "";
    setShowMaterialForm(false);
    toast.success("Material adicionado!");
  };

  const deleteMaterial = async (id: string) => {
    if (!confirm("Excluir este material?")) return;
    await (supabase as any).from("course_materials").delete().eq("id", id);
    setMaterials((m) => m.filter((x) => x.id !== id));
    toast.success("Removido.");
  };

  const handleSaveVideoUrl = async () => {
    if (!selectedCourse) return;
    if (editVideoUrl && !isValidYouTubeUrl(editVideoUrl)) {
      setEditVideoError("URL inválida.");
      return;
    }
    setSavingVideo(true);
    const { error } = await (supabase as any)
      .from("courses")
      .update({
        video_url: editVideoUrl || null,
        thumbnail_url: editVideoUrl ? getYouTubeThumbnail(editVideoUrl) : null,
      })
      .eq("id", selectedCourse.id);
    if (error) {
      toast.error("Erro ao salvar.");
    } else {
      const updated = {
        ...selectedCourse,
        video_url: editVideoUrl || undefined,
        thumbnail_url: editVideoUrl ? (getYouTubeThumbnail(editVideoUrl) ?? undefined) : undefined,
      };
      setSelectedCourse(updated);
      setCourses((c) => c.map((x) => (x.id === selectedCourse.id ? updated : x)));
      toast.success("Vídeo atualizado!");
    }
    setSavingVideo(false);
  };

  const handleRemoveVideo = async () => {
    if (!selectedCourse || !confirm("Remover vídeo deste curso?")) return;
    await (supabase as any)
      .from("courses")
      .update({ video_url: null, thumbnail_url: null })
      .eq("id", selectedCourse.id);
    const updated = { ...selectedCourse, video_url: undefined, thumbnail_url: undefined };
    setSelectedCourse(updated);
    setCourses((c) => c.map((x) => (x.id === selectedCourse.id ? updated : x)));
    setEditVideoUrl("");
    toast.success("Vídeo removido.");
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm("Excluir este curso permanentemente?")) return;
    await (supabase as any).from("courses").delete().eq("id", id);
    setCourses((c) => c.filter((x) => x.id !== id));
    if (selectedCourse?.id === id) setSelectedCourse(null);
    toast.success("Curso excluído.");
  };

  const canManage = role === "teacher" || role === "admin";

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando cursos...</div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" search={{ school: tenant?.slug }}>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 glow">
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none">Cursos Gravados</h1>
              <p className="text-xs text-muted-foreground mt-1">{tenant?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!hasSubscription && role === "student" && (
              <Link to="/billing" search={{ school: tenant?.slug }}>
                <Button
                  size="sm"
                  className="rounded-full gap-2 bg-amber-500 hover:bg-amber-600 text-white"
                >
                  <Lock className="h-3.5 w-3.5" /> Desbloquear Premium
                </Button>
              </Link>
            )}
            {canManage && (
              <Button
                onClick={() => setShowCreateModal(true)}
                className="rounded-full shadow-glow gap-2"
              >
                <Plus className="h-4 w-4" /> Novo Curso
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10">
        {courses.length === 0 ? (
          <div className="glass-panel rounded-3xl p-16 text-center animate-slide-up">
            <BookOpen className="w-16 h-16 text-primary/20 mx-auto mb-4" />
            <h3 className="font-display text-2xl font-bold mb-2">Nenhum curso ainda</h3>
            <p className="text-muted-foreground">
              {canManage
                ? "Crie o primeiro curso para seus alunos!"
                : "Aguarde o professor publicar cursos."}
            </p>
            {canManage && (
              <Button className="mt-6 rounded-full gap-2" onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4" /> Criar Primeiro Curso
              </Button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 animate-slide-up">
            {courses.map((course) => {
              const thumb =
                course.thumbnail_url ||
                (course.video_url ? getYouTubeThumbnail(course.video_url) : null);
              return (
                <div
                  key={course.id}
                  className="group glass-panel rounded-3xl overflow-hidden hover:border-primary/40 transition-colors flex flex-col"
                >
                  <div className="relative aspect-video bg-muted/40 flex items-center justify-center overflow-hidden">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <PlayCircle className="w-12 h-12 opacity-30" />
                        <span className="text-xs">Sem vídeo</span>
                      </div>
                    )}
                    {!hasSubscription && (
                      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center">
                        <div className="text-center">
                          <Lock className="w-8 h-8 mx-auto mb-2 text-amber-400" />
                          <Badge className="bg-amber-500/20 text-amber-400 border-0">Premium</Badge>
                        </div>
                      </div>
                    )}
                    {hasSubscription && (
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center shadow-glow">
                          <PlayCircle className="h-7 w-7 text-white" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="font-display font-bold text-lg leading-tight mb-1">
                      {course.title}
                    </h3>
                    {course.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                        {course.description}
                      </p>
                    )}
                    <div className="mt-auto flex gap-2">
                      <Button
                        className="flex-1 rounded-full gap-2"
                        variant={hasSubscription ? "default" : "outline"}
                        onClick={() => openCourse(course)}
                        disabled={!hasSubscription}
                      >
                        <PlayCircle className="h-4 w-4" />
                        {hasSubscription ? "Assistir" : "Bloqueado"}
                      </Button>
                      {canManage && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="rounded-full text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleDeleteCourse(course.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ── Create Modal ─────────────────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="glass-panel rounded-3xl p-8 w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold">Novo Curso</h2>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setShowCreateModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Título *
                </label>
                <Input
                  required
                  placeholder="Ex: Harmonia Funcional Avançada"
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Descrição
                </label>
                <Input
                  placeholder="O que os alunos vão aprender?"
                  value={newCourse.description}
                  onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                  className="rounded-xl border-border/50 bg-background/50"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Link do YouTube (opcional)
                </label>
                <div className="relative">
                  <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-red-500" />
                  <Input
                    placeholder="https://youtube.com/watch?v=... ou /shorts/..."
                    value={newCourse.video_url}
                    onChange={(e) =>
                      handleVideoUrlChange(
                        e.target.value,
                        (v) => setNewCourse({ ...newCourse, video_url: v }),
                        setVideoUrlError,
                      )
                    }
                    className={`pl-10 rounded-xl border-border/50 bg-background/50 ${videoUrlError ? "border-red-500" : newCourse.video_url && !videoUrlError ? "border-green-500" : ""}`}
                  />
                  {newCourse.video_url && !videoUrlError && (
                    <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
                  )}
                </div>
                {videoUrlError && <p className="text-xs text-red-500 mt-1">{videoUrlError}</p>}
                {newCourse.video_url && !videoUrlError && (
                  <p className="text-xs text-green-500 mt-1">
                    ✓ Link válido — thumbnail gerada automaticamente
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  Imagem de capa (opcional)
                </label>
                <div className="flex gap-2 items-start">
                  <div className="flex-1">
                    <Input
                      placeholder="Cole uma URL de imagem ou faça upload"
                      value={newCourse.thumbnail_url}
                      onChange={(e) =>
                        setNewCourse({ ...newCourse, thumbnail_url: e.target.value })
                      }
                      className="rounded-xl border-border/50 bg-background/50"
                    />
                  </div>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleThumbUpload}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl gap-1.5"
                    onClick={() => thumbInputRef.current?.click()}
                    disabled={uploadingThumb}
                  >
                    <ImageIcon className="h-4 w-4" /> {uploadingThumb ? "Enviando..." : "Upload"}
                  </Button>
                </div>
                {newCourse.thumbnail_url && (
                  <img
                    src={newCourse.thumbnail_url}
                    alt="prévia"
                    className="mt-2 h-24 w-full object-cover rounded-lg border border-border/50"
                  />
                )}
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 rounded-full"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating || !!videoUrlError}
                  className="flex-1 rounded-full shadow-glow"
                >
                  {isCreating ? "Criando..." : "Criar Curso"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Player Modal ─────────────────────────────────────────── */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="glass-panel rounded-3xl w-full max-w-4xl animate-slide-up overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div>
                <h2 className="font-display text-xl font-bold">{selectedCourse.title}</h2>
                {selectedCourse.description && (
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {selectedCourse.description}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setSelectedCourse(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* YouTube embed player */}
            <div className="bg-black relative" style={{ aspectRatio: "16/9" }}>
              {selectedCourse.video_url && getYouTubeEmbed(selectedCourse.video_url) ? (
                <iframe
                  src={getYouTubeEmbed(selectedCourse.video_url)!}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={selectedCourse.title}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-muted-foreground">
                  <PlayCircle className="h-16 w-16 opacity-20" />
                  <p className="text-sm">Nenhum vídeo adicionado ainda</p>
                  {canManage && (
                    <p className="text-xs opacity-70">Adicione um link do YouTube abaixo</p>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 space-y-4">
              {/* Teacher: edit video URL */}
              {canManage && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Gerenciar Vídeo
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-red-500" />
                      <Input
                        placeholder="https://youtube.com/watch?v=... ou /shorts/..."
                        value={editVideoUrl}
                        onChange={(e) =>
                          handleVideoUrlChange(e.target.value, setEditVideoUrl, setEditVideoError)
                        }
                        className={`pl-10 rounded-xl text-sm ${editVideoError ? "border-red-500" : editVideoUrl && !editVideoError ? "border-green-500" : "border-border/50"} bg-background/50`}
                      />
                    </div>
                    <Button
                      onClick={handleSaveVideoUrl}
                      disabled={savingVideo || !!editVideoError}
                      className="rounded-xl shrink-0"
                    >
                      {savingVideo ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                  {editVideoError && <p className="text-xs text-red-500">{editVideoError}</p>}
                  {editVideoUrl && !editVideoError && (
                    <p className="text-xs text-green-500">✓ URL válida de YouTube</p>
                  )}

                  {/* Local file upload hint */}
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          toast.info(
                            `"${f.name}" selecionado. Hospede no YouTube e cole o link acima.`,
                          );
                      }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full gap-1.5 text-xs"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-3 w-3" /> Selecionar arquivo local
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      → faça upload no YouTube e cole o link
                    </span>
                  </div>
                </div>
              )}

              {/* Actions for everyone */}
              {selectedCourse.video_url && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full gap-2"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedCourse.video_url!);
                      toast.success("Link copiado!");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" /> Copiar link do YouTube
                  </Button>
                  <a href={selectedCourse.video_url} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="rounded-full gap-2">
                      <ExternalLink className="h-3.5 w-3.5" /> Abrir no YouTube
                    </Button>
                  </a>
                  {canManage && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full gap-2 text-destructive border-destructive/20 hover:bg-destructive/10"
                      onClick={handleRemoveVideo}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remover vídeo
                    </Button>
                  )}
                </div>
              )}

              {/* ── Materials: Aulas / Apostilas / Lição de casa ─── */}
              <div className="pt-4 border-t border-white/5 space-y-3">
                <div className="flex items-center gap-1.5 p-1 bg-background/40 rounded-full w-fit">
                  {MATERIAL_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.key;
                    const count = materials.filter((m) => m.type === t.key).length;
                    return (
                      <button
                        key={t.key}
                        onClick={() => {
                          setActiveTab(t.key as any);
                          setShowMaterialForm(false);
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${active ? `${t.bg} ${t.color}` : "text-muted-foreground hover:text-foreground"}`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {t.label}
                        {count > 0 && <span className="ml-0.5 opacity-70">({count})</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  {materials.filter((m) => m.type === activeTab).length === 0 &&
                    !showMaterialForm && (
                      <div className="text-center py-6 text-sm text-muted-foreground bg-background/30 rounded-xl">
                        Nenhum material ainda nesta seção.
                      </div>
                    )}
                  {materials
                    .filter((m) => m.type === activeTab)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 p-3 rounded-xl bg-background/40 border border-border/30 group"
                      >
                        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{m.title}</p>
                          {m.description && (
                            <p className="text-xs text-muted-foreground truncate">
                              {m.description}
                            </p>
                          )}
                        </div>
                        {m.file_url && (
                          <a href={m.file_url} target="_blank" rel="noopener noreferrer">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="rounded-full gap-1.5 text-xs"
                            >
                              <Download className="h-3.5 w-3.5" /> Baixar
                            </Button>
                          </a>
                        )}
                        {m.external_url && (
                          <a href={m.external_url} target="_blank" rel="noopener noreferrer">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="rounded-full gap-1.5 text-xs"
                            >
                              <Link2 className="h-3.5 w-3.5" /> Abrir
                            </Button>
                          </a>
                        )}
                        {canManage && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-destructive opacity-0 group-hover:opacity-100"
                            onClick={() => deleteMaterial(m.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                </div>

                {canManage && !showMaterialForm && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full gap-2 w-full"
                    onClick={() => setShowMaterialForm(true)}
                  >
                    <Plus className="h-3.5 w-3.5" /> Adicionar{" "}
                    {MATERIAL_TYPES.find((t) => t.key === activeTab)?.label.toLowerCase()}
                  </Button>
                )}

                {canManage && showMaterialForm && (
                  <div className="p-4 rounded-xl bg-background/40 border border-border/30 space-y-2">
                    <Input
                      placeholder="Título do material *"
                      value={newMaterial.title}
                      onChange={(e) => setNewMaterial({ ...newMaterial, title: e.target.value })}
                      className="rounded-lg"
                    />
                    <Input
                      placeholder="Descrição (opcional)"
                      value={newMaterial.description}
                      onChange={(e) =>
                        setNewMaterial({ ...newMaterial, description: e.target.value })
                      }
                      className="rounded-lg"
                    />
                    <Input
                      placeholder="Link externo (opcional)"
                      value={newMaterial.external_url}
                      onChange={(e) =>
                        setNewMaterial({ ...newMaterial, external_url: e.target.value })
                      }
                      className="rounded-lg"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        ref={materialFileRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                        className="text-xs flex-1 file:mr-2 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-primary/10 file:text-primary"
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 rounded-full"
                        onClick={() => setShowMaterialForm(false)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 rounded-full"
                        onClick={addMaterial}
                        disabled={uploadingMaterial}
                      >
                        {uploadingMaterial ? "Enviando..." : "Salvar"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
