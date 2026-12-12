import { RequireAuth } from "@/components/RequireAuth";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Music2,
  Plus,
  ArrowRight,
  Building2,
  School,
  Search,
  Users,
  BookOpen,
  CreditCard,
  Settings2,
  Check,
  X,
  Palette,
  Shield,
  LogOut,
  ChevronDown,
  Star,
  Globe,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/schools")({
  head: () => ({ meta: [{ title: "Minhas Escolas · Sonata" }] }),
  component: () => (
    <RequireAuth>
      <SchoolsPage />
    </RequireAuth>
  ),
});

// ── Theme color presets ──────────────────────────────────────────────────────
const THEME_COLORS = [
  { label: "Azul", value: "#1E40AF" },
  { label: "Violeta", value: "#7C3AED" },
  { label: "Rosa", value: "#DB2777" },
  { label: "Verde", value: "#059669" },
  { label: "Laranja", value: "#EA580C" },
  { label: "Ciano", value: "#0891B2" },
  { label: "Âmbar", value: "#D97706" },
  { label: "Índigo", value: "#4F46E5" },
];

type SchoolStats = { members: number; courses: number; subscriptions: number };

function SchoolsPage() {
  const navigate = useNavigate();
  const [schools, setSchools] = useState<any[]>([]);
  const [role, setRole] = useState<string>("student");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Create form
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newColor, setNewColor] = useState("#1E40AF");
  const [showCreate, setShowCreate] = useState(false);

  // Edit school
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Delete dialog
  const [deleteDialog, setDeleteDialog] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Stats per school
  const [statsMap, setStatsMap] = useState<Record<string, SchoolStats>>({});

  // ── Fetch schools ──────────────────────────────────────────────────────────
  const fetchSchools = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }
    setUserId(session.user.id);

    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id);
    let currentRole = rolesData?.some((r) => r.role === "admin")
      ? "admin"
      : rolesData?.some((r) => r.role === "teacher")
        ? "teacher"
        : "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    let allSchools: any[] = [];

    if (currentRole === "admin") {
      const { data } = await supabase
        .from("tenants")
        .select("*")
        .order("created_at", { ascending: false });
      allSchools = data || [];
    } else {
      const [{ data: mySchools }, { data: owned }] = await Promise.all([
        supabase
          .from("tenants")
          .select("*, tenant_members!inner(user_id)")
          .eq("tenant_members.user_id", session.user.id),
        supabase.from("tenants").select("*").eq("owner_id", session.user.id),
      ]);
      const merged = [...(mySchools || []), ...(owned || [])];
      allSchools = Array.from(new Map(merged.map((s) => [s.id, s])).values());
    }

    setSchools(allSchools);
    setLoading(false);

    // Load stats for each school in parallel
    const statsEntries = await Promise.all(
      allSchools.map(async (s) => {
        const [{ count: members }, { count: courses }, { count: subs }] = await Promise.all([
          supabase
            .from("tenant_members")
            .select("*", { count: "exact", head: true })
            .eq("tenant_id", s.id),
          (supabase as any)
            .from("courses")
            .select("*", { count: "exact", head: true })
            .eq("tenant_id", s.id),
          supabase
            .from("subscriptions")
            .select("*", { count: "exact", head: true })
            .eq("tenant_id", s.id)
            .eq("status", "active"),
        ]);
        return [
          s.id,
          { members: members || 0, courses: courses || 0, subscriptions: subs || 0 },
        ] as [string, SchoolStats];
      }),
    );
    setStatsMap(Object.fromEntries(statsEntries));
  }, [navigate]);

  useEffect(() => {
    fetchSchools();
  }, [fetchSchools]);

  // ── Auto-generate slug from name ──────────────────────────────────────────
  const toSlug = (v: string) =>
    v
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleNameChange = (v: string) => {
    setNewName(v);
    if (!slugTouched) {
      setNewSlug(toSlug(v));
    }
  };

  // ── Create school ──────────────────────────────────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName || !userId) return;
    setIsCreating(true);
    const baseSlug =
      toSlug(newSlug) || toSlug(trimmedName) || `escola-${Date.now().toString(36)}`;

    let { data, error } = await supabase
      .from("tenants")
      .insert([
        {
          name: trimmedName,
          slug: baseSlug,
          owner_id: userId,
          theme_color: newColor,
        },
      ])
      .select()
      .single();

    if (error && (error.message?.includes("unique") || error.code === "23505") && !slugTouched) {
      const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
      ({ data, error } = await supabase
        .from("tenants")
        .insert([
          {
            name: trimmedName,
            slug: uniqueSlug,
            owner_id: userId,
            theme_color: newColor,
          },
        ])
        .select()
        .single());
    }

    if (error) {
      toast.error(
        error.message?.includes("unique") || error.code === "23505"
          ? "Esse slug já está em uso! Tente outro."
          : `Erro: ${error.message}`,
      );
    } else if (data) {
      await supabase.from("tenant_members").insert([{ tenant_id: data.id, user_id: userId }]);
      toast.success("Escola criada com sucesso!");
      setNewName("");
      setNewSlug("");
      setSlugTouched(false);
      setNewColor("#1E40AF");
      setShowCreate(false);
      fetchSchools();
    }
    setIsCreating(false);
  };

  // ── Update school (name + color) ───────────────────────────────────────────
  const handleSave = async (school: any) => {
    setSavingId(school.id);
    const { error } = await supabase
      .from("tenants")
      .update({ name: editName, theme_color: editColor })
      .eq("id", school.id);
    if (error) {
      toast.error("Erro ao salvar.");
    } else {
      setSchools((prev) =>
        prev.map((s) =>
          s.id === school.id ? { ...s, name: editName, theme_color: editColor } : s,
        ),
      );
      toast.success("Escola atualizada!");
      setEditingId(null);
    }
    setSavingId(null);
  };

  // ── Delete school ──────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    const { error } = await supabase.from("tenants").delete().eq("id", deleteDialog.id);
    if (error) {
      toast.error("Erro ao excluir escola.");
    } else {
      toast.success("Escola excluída.");
      setSchools((prev) => prev.filter((s) => s.id !== deleteDialog.id));
      setDeleteDialog(null);
    }
    setDeleting(false);
  };

  // ── Apply as teacher ───────────────────────────────────────────────────────
  const handleApply = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;
    toast.loading("Enviando solicitação...", { id: "apply" });
    const { error } = await supabase.from("applications").insert([
      {
        name: session.user.user_metadata?.full_name || session.user.email || "Professor",
        profile_id: session.user.id,
        type: "teacher",
        status: "pending",
      },
    ]);
    if (error) toast.error("Você já pode ter uma solicitação pendente.", { id: "apply" });
    else toast.success("Solicitação enviada! Aguarde aprovação.", { id: "apply" });
  };

  const filtered = schools.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.slug.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="text-muted-foreground text-sm">Carregando escolas...</div>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-background">
      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Sonata</span>
          </Link>
          <div className="flex items-center gap-3">
            {role === "admin" && (
              <Link to="/admin">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-400 border-red-500/20 hover:bg-red-500/10 gap-2"
                >
                  <Shield className="h-3.5 w-3.5" /> Admin
                </Button>
              </Link>
            )}
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">
                Dashboard
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/auth" });
              }}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        {/* ── PAGE HERO ───────────────────────────────────────────────────── */}
        <div className="mb-10 text-center animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-primary/20 text-sm text-primary mb-4">
            <Globe className="h-4 w-4" /> Escolas Multi-Tenant
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">Minhas Escolas</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Gerencie suas escolas de música. Cada escola é um ambiente isolado com alunos, cursos e
            pagamentos próprios.
          </p>
        </div>

        {/* ── SEARCH + CREATE ──────────────────────────────────────────────── */}
        <div
          className="flex flex-col sm:flex-row items-center gap-4 mb-8 animate-slide-up"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar escola por nome ou slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 rounded-xl border-border/50 bg-background/50"
            />
          </div>
          {(role === "teacher" || role === "admin") && (
            <Button
              onClick={() => setShowCreate((v) => !v)}
              className="rounded-xl gap-2 shadow-glow shrink-0"
            >
              {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showCreate ? "Cancelar" : "Nova Escola"}
            </Button>
          )}
        </div>

        {/* ── CREATE FORM ─────────────────────────────────────────────────── */}
        {showCreate && (
          <div className="glass-panel rounded-3xl p-8 mb-8 border border-primary/20 animate-slide-up">
            <h2 className="font-display text-xl font-bold mb-6 flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" /> Criar Nova Escola
            </h2>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Nome da Escola
                  </label>
                  <Input
                    required
                    placeholder="Ex: Conservatório Mozart"
                    value={newName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="rounded-xl border-border/50"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                    Link público (slug)
                  </label>
                  <div className="flex items-center">
                    <span className="bg-muted/60 px-3 py-2 border border-r-0 border-border/50 rounded-l-xl text-sm text-muted-foreground whitespace-nowrap">
                      sonata.app/
                    </span>
                    <Input
                      className="rounded-l-none rounded-r-xl border-border/50"
                      placeholder="minha-escola (opcional)"
                      value={newSlug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setNewSlug(e.target.value);
                      }}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-2">
                  <Palette className="inline w-3.5 h-3.5 mr-1" /> Cor da Escola
                </label>
                <div className="flex flex-wrap gap-2">
                  {THEME_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.label}
                      onClick={() => setNewColor(c.value)}
                      className={`w-8 h-8 rounded-xl transition-all ${newColor === c.value ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-background" : "hover:scale-105"}`}
                      style={{ backgroundColor: c.value }}
                    >
                      {newColor === c.value && <Check className="w-4 h-4 text-white mx-auto" />}
                    </button>
                  ))}
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="w-8 h-8 rounded-xl cursor-pointer border-0 bg-transparent"
                    title="Cor personalizada"
                  />
                </div>
              </div>
              <Button type="submit" disabled={isCreating} className="rounded-xl shadow-glow gap-2">
                {isCreating ? (
                  "Criando..."
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> Criar Escola
                  </>
                )}
              </Button>
            </form>
          </div>
        )}

        {/* ── SCHOOLS GRID ────────────────────────────────────────────────── */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filtered.map((school, i) => {
            const stats = statsMap[school.id];
            const color = school.theme_color || "#1E40AF";
            const isOwner = school.owner_id === userId;
            const isEditing = editingId === school.id;

            return (
              <div
                key={school.id}
                className="glass-panel rounded-3xl overflow-hidden hover:border-primary/30 transition-all hover:-translate-y-1 duration-300 group"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                {/* Color bar */}
                <div
                  className="h-2"
                  style={{ background: `linear-gradient(to right, ${color}, ${color}80)` }}
                />

                <div className="p-6">
                  {/* Icon + badges */}
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg shrink-0"
                      style={{ backgroundColor: color }}
                    >
                      <School className="w-6 h-6" />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {isOwner && (
                        <span
                          className="text-[9px] font-bold border px-1.5 py-0.5 rounded-full flex items-center gap-1"
                          style={{ color, borderColor: color + "40", background: color + "10" }}
                        >
                          <Star className="w-2.5 h-2.5" /> Dono
                        </span>
                      )}
                      {role === "admin" && !isOwner && (
                        <span className="text-[9px] font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                          <Shield className="w-2.5 h-2.5" /> Admin
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Name + slug (with inline edit) */}
                  {isEditing ? (
                    <div className="space-y-2 mb-4">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="rounded-xl border-border/50 text-sm h-8"
                        autoFocus
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {THEME_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setEditColor(c.value)}
                            className={`w-6 h-6 rounded-lg transition-all ${editColor === c.value ? "scale-110 ring-2 ring-white ring-offset-1 ring-offset-background" : ""}`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="h-7 text-xs rounded-lg gap-1 flex-1"
                          disabled={!!savingId}
                          onClick={() => handleSave(school)}
                        >
                          {savingId === school.id ? (
                            "..."
                          ) : (
                            <>
                              <Check className="w-3 h-3" /> Salvar
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs rounded-lg"
                          onClick={() => setEditingId(null)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h3 className="font-display font-bold text-base leading-tight">
                        {school.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Globe className="w-3 h-3" /> sonata.app/{school.slug}
                      </p>
                    </>
                  )}

                  {/* Stats */}
                  {stats && !isEditing && (
                    <div className="grid grid-cols-3 gap-2 my-4">
                      {[
                        { icon: Users, value: stats.members, label: "Membros" },
                        { icon: BookOpen, value: stats.courses, label: "Cursos" },
                        { icon: CreditCard, value: stats.subscriptions, label: "Assinat." },
                      ].map((s) => (
                        <div key={s.label} className="text-center bg-muted/20 rounded-xl py-2">
                          <div className="font-bold text-sm" style={{ color }}>
                            {s.value}
                          </div>
                          <div className="text-[10px] text-muted-foreground">{s.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  {!isEditing && (
                    <div className="flex gap-2 mt-4">
                      <Link to="/dashboard" search={{ school: school.slug }} className="flex-1">
                        <Button
                          className="w-full gap-1.5 rounded-xl text-xs h-9"
                          size="sm"
                          style={{ background: color, borderColor: color }}
                        >
                          Acessar <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      {(isOwner || role === "admin") && (
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-9 w-9 rounded-xl p-0"
                            onClick={() => {
                              setEditingId(school.id);
                              setEditName(school.name);
                              setEditColor(school.theme_color || "#1E40AF");
                            }}
                            title="Editar escola"
                          >
                            <Settings2 className="w-3.5 h-3.5" />
                          </Button>
                          {role === "admin" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-9 w-9 rounded-xl p-0 text-red-400 border-red-500/20 hover:bg-red-500/10"
                              onClick={() => setDeleteDialog(school)}
                              title="Excluir escola"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Empty state */}
          {filtered.length === 0 && (
            <div className="col-span-full py-16 text-center">
              <Building2 className="w-16 h-16 mx-auto mb-4 text-muted-foreground/20" />
              <h3 className="font-display text-xl font-semibold mb-2">
                {search ? "Nenhuma escola encontrada" : "Você não está em nenhuma escola"}
              </h3>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                {search
                  ? "Tente outro termo de busca."
                  : "Use um convite de escola para entrar ou crie a sua própria."}
              </p>
            </div>
          )}
        </div>

        {/* ── TEACHER APPLY BANNER ────────────────────────────────────────── */}
        {role === "student" && (
          <div className="max-w-2xl mx-auto text-center p-8 border-2 border-dashed border-primary/20 bg-primary/5 rounded-3xl animate-slide-up">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Music2 className="w-7 h-7 text-primary" />
            </div>
            <h3 className="font-display text-xl font-bold mb-2">É professor de música?</h3>
            <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
              Solicite uma conta de professor para criar sua própria escola, receber alunos,
              transmitir aulas em HD e gerenciar assinaturas.
            </p>
            <Button onClick={handleApply} className="gap-2 px-8 rounded-full shadow-glow">
              <Plus className="w-4 h-4" /> Solicitar Conta de Professor
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              Aprovação feita pelo administrador da plataforma.
            </p>
          </div>
        )}
      </main>

      {/* ── DELETE CONFIRM DIALOG ────────────────────────────────────────── */}
      <Dialog open={!!deleteDialog} onOpenChange={(o) => !o && setDeleteDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <Trash2 className="w-5 h-5" /> Excluir Escola
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir permanentemente a escola{" "}
              <strong>{deleteDialog?.name}</strong>? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-xs text-red-300">
              ⚠️ Todos os membros, cursos e dados associados serão removidos permanentemente.
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={() => setDeleteDialog(null)}
                disabled={deleting}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 gap-2"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  "Excluindo..."
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" /> Excluir
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
