import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Users2,
  ArrowLeft,
  Heart,
  MessageSquare,
  Send,
  Trash2,
  Music,
  Trophy,
  X,
  MoreHorizontal,
  Image as ImageIcon,
} from "lucide-react";

export const Route = createFileRoute("/community")({
  component: CommunityPage,
});

interface Post {
  id: string;
  content: string;
  media_url?: string;
  post_type: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
  author_id: string;
  tenant_id: string;
  profiles?: { display_name: string; avatar_url?: string };
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  author_id: string;
  profiles?: { display_name: string; avatar_url?: string };
}

interface RankingEntry {
  user_id: string;
  display_name: string;
  avatar_url?: string;
  xp: number;
  level: number;
}

function timeAgo(date: string) {
  const secs = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (secs < 60) return "agora mesmo";
  if (secs < 3600) return `${Math.floor(secs / 60)}min atrás`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h atrás`;
  return `${Math.floor(secs / 86400)}d atrás`;
}

function Avatar({
  name,
  url,
  size = "md",
}: {
  name?: string;
  url?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-12 w-12 text-base" };
  const initials =
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "?";
  if (url)
    return (
      <img
        src={url}
        alt={name}
        className={`${sizes[size]} rounded-full object-cover shrink-0 ring-2 ring-primary/20`}
      />
    );
  return (
    <div
      className={`${sizes[size]} rounded-full bg-gradient-primary flex items-center justify-center font-bold text-primary-foreground shrink-0 ring-2 ring-primary/20`}
    >
      {initials}
    </div>
  );
}

function CommunityPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState("student");
  const [userProfile, setUserProfile] = useState<{
    display_name: string;
    avatar_url?: string;
  } | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [commentInput, setCommentInput] = useState<Record<string, string>>({});
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [newPostContent, setNewPostContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [activeTab, setActiveTab] = useState<"feed" | "ranking">("feed");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate({ to: "/auth" });
      return;
    }

    setUserId(session.user.id);

    // Role
    const { data: r } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();
    let currentRole = r?.role || "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setUserRole(currentRole);

    // Profile
    const { data: p } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", session.user.id)
      .maybeSingle();
    if (p)
      setUserProfile({ display_name: p.display_name || "", avatar_url: p.avatar_url || undefined });

    // Tenant
    let tid: string | null = null;
    const { data: mySchools } = await supabase
      .from("tenant_members")
      .select("tenant_id")
      .eq("user_id", session.user.id)
      .limit(1);
    if (mySchools && mySchools.length > 0) {
      tid = mySchools[0].tenant_id;
    } else if (currentRole === "teacher" || currentRole === "admin") {
      const { data: owned } = await supabase
        .from("tenants")
        .select("id")
        .eq("owner_id", session.user.id)
        .limit(1);
      if (owned && owned.length > 0) tid = owned[0].id;
    }
    setTenantId(tid);
    if (tid) {
      await Promise.all([fetchPosts(tid, session.user.id), fetchRanking(tid)]);
    }
    setLoading(false);
  };

  const fetchPosts = async (tid: string, uid: string) => {
    const { data } = await (supabase as any)
      .from("community_posts")
      .select("*, profiles(display_name, avatar_url)")
      .eq("tenant_id", tid)
      .order("created_at", { ascending: false })
      .limit(30);
    if (data) setPosts(data as Post[]);

    const { data: liked } = await (supabase as any)
      .from("community_likes")
      .select("post_id")
      .eq("user_id", uid);
    if (liked) setLikedPosts(new Set(liked.map((l: any) => l.post_id)));
  };

  const fetchRanking = async (tid: string) => {
    const { data: members } = await supabase
      .from("tenant_members")
      .select("user_id")
      .eq("tenant_id", tid);
    if (!members || members.length === 0) return;
    const userIds = members.map((m) => m.user_id);
    const { data: gp } = await (supabase as any)
      .from("gamification_profiles")
      .select("user_id, xp, level")
      .in("user_id", userIds)
      .order("xp", { ascending: false })
      .limit(10);
    if (!gp) return;
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .in("id", userIds);
    const merged: RankingEntry[] = gp.map((g: any) => {
      const p = profiles?.find((pr) => pr.id === g.user_id);
      return {
        user_id: g.user_id,
        display_name: p?.display_name ?? "Usuário",
        avatar_url: p?.avatar_url || undefined,
        xp: g.xp,
        level: g.level,
      };
    });
    setRanking(merged);
  };

  const handlePost = async () => {
    if (!tenantId || !newPostContent.trim() || !userId) return;
    setPosting(true);
    const { data, error } = await (supabase as any)
      .from("community_posts")
      .insert([
        {
          tenant_id: tenantId,
          author_id: userId,
          content: newPostContent.trim(),
          post_type: "text",
        },
      ])
      .select("*, profiles(display_name, avatar_url)")
      .single();
    if (error) {
      toast.error("Erro ao publicar: " + error.message);
    } else {
      setPosts((p) => [data as Post, ...p]);
      setNewPostContent("");
      toast.success("Publicado!");
    }
    setPosting(false);
  };

  const handleLike = async (postId: string) => {
    if (!userId) return;
    const isLiked = likedPosts.has(postId);
    if (isLiked) {
      await (supabase as any)
        .from("community_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", userId);
      setLikedPosts((prev) => {
        const s = new Set(prev);
        s.delete(postId);
        return s;
      });
      setPosts((p) =>
        p.map((post) =>
          post.id === postId ? { ...post, likes_count: Math.max(0, post.likes_count - 1) } : post,
        ),
      );
      await (supabase as any)
        .from("community_posts")
        .update({ likes_count: posts.find((p) => p.id === postId)!.likes_count - 1 })
        .eq("id", postId);
    } else {
      await (supabase as any)
        .from("community_likes")
        .insert([{ post_id: postId, user_id: userId }]);
      setLikedPosts((prev) => new Set(prev).add(postId));
      const newCount = (posts.find((p) => p.id === postId)?.likes_count ?? 0) + 1;
      setPosts((p) =>
        p.map((post) => (post.id === postId ? { ...post, likes_count: newCount } : post)),
      );
      await (supabase as any)
        .from("community_posts")
        .update({ likes_count: newCount })
        .eq("id", postId);
    }
  };

  const handleOpenComments = async (postId: string) => {
    if (openComments === postId) {
      setOpenComments(null);
      return;
    }
    setOpenComments(postId);
    if (comments[postId]) return;
    const { data } = await (supabase as any)
      .from("community_comments")
      .select("*, profiles(display_name, avatar_url)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    setComments((c) => ({ ...c, [postId]: (data as Comment[]) || [] }));
  };

  const handleComment = async (postId: string) => {
    const content = commentInput[postId]?.trim();
    if (!content || !userId) return;
    const { data, error } = await (supabase as any)
      .from("community_comments")
      .insert([
        {
          post_id: postId,
          author_id: userId,
          content,
        },
      ])
      .select("*, profiles(display_name, avatar_url)")
      .single();
    if (error) {
      toast.error("Erro ao comentar");
      return;
    }
    setComments((c) => ({ ...c, [postId]: [...(c[postId] || []), data as Comment] }));
    setCommentInput((ci) => ({ ...ci, [postId]: "" }));
    const newCount = (posts.find((p) => p.id === postId)?.comments_count ?? 0) + 1;
    setPosts((p) =>
      p.map((post) => (post.id === postId ? { ...post, comments_count: newCount } : post)),
    );
    await (supabase as any)
      .from("community_posts")
      .update({ comments_count: newCount })
      .eq("id", postId);
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Excluir esta publicação?")) return;
    await (supabase as any).from("community_posts").delete().eq("id", postId);
    setPosts((p) => p.filter((post) => post.id !== postId));
    toast.success("Publicação removida.");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando comunidade...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 glow">
              <Users2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none tracking-tight">
                Comunidade
              </h1>
              <p className="text-xs text-muted-foreground mt-1">O coração musical da sua escola</p>
            </div>
          </div>
          {/* Tabs */}
          <div className="flex gap-1 glass rounded-full p-1 border border-white/10">
            <button
              onClick={() => setActiveTab("feed")}
              className={`px-4 py-1.5 text-sm font-medium rounded-full transition-all ${activeTab === "feed" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
            >
              Feed
            </button>
            <button
              onClick={() => setActiveTab("ranking")}
              className={`px-4 py-1.5 text-sm font-medium rounded-full transition-all ${activeTab === "ranking" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
            >
              🏆 Ranking
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {activeTab === "feed" ? (
          <div className="space-y-6 animate-slide-up">
            {/* Composer */}
            <div className="glass-panel rounded-3xl p-6">
              <div className="flex gap-3">
                <Avatar name={userProfile?.display_name} url={userProfile?.avatar_url} />
                <div className="flex-1">
                  <textarea
                    ref={textareaRef}
                    className="w-full bg-background/50 border border-border/40 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none placeholder:text-muted-foreground/60"
                    rows={3}
                    placeholder="Compartilhe algo com a turma... 🎵"
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.ctrlKey) handlePost();
                    }}
                  />
                  <div className="flex items-center justify-between mt-3">
                    <p className="text-xs text-muted-foreground">Ctrl+Enter para publicar</p>
                    <Button
                      onClick={handlePost}
                      disabled={posting || !newPostContent.trim()}
                      className="rounded-full gap-2 shadow-glow"
                      size="sm"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {posting ? "Publicando..." : "Publicar"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Posts feed */}
            {posts.length === 0 ? (
              <div className="glass-panel rounded-3xl p-16 text-center">
                <Music className="w-16 h-16 text-primary/20 mx-auto mb-4" />
                <h3 className="font-display text-2xl font-bold mb-2">Feed vazio por enquanto</h3>
                <p className="text-muted-foreground">
                  Seja o primeiro a compartilhar algo com a turma!
                </p>
              </div>
            ) : (
              posts.map((post) => (
                <div key={post.id} className="glass-panel rounded-3xl p-6 group animate-slide-up">
                  {/* Post header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={post.profiles?.display_name} url={post.profiles?.avatar_url} />
                      <div>
                        <p className="font-semibold text-sm">
                          {post.profiles?.display_name ?? "Usuário"}
                        </p>
                        <p className="text-xs text-muted-foreground">{timeAgo(post.created_at)}</p>
                      </div>
                    </div>
                    {(post.author_id === userId || userRole === "admin") && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeletePost(post.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  {/* Post content */}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap mb-5">{post.content}</p>

                  {/* Actions */}
                  <div className="flex items-center gap-4 pt-4 border-t border-border/30">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${likedPosts.has(post.id) ? "text-red-500" : "text-muted-foreground hover:text-red-400"}`}
                    >
                      <Heart
                        className={`h-4 w-4 ${likedPosts.has(post.id) ? "fill-current" : ""}`}
                      />
                      {post.likes_count}
                    </button>
                    <button
                      onClick={() => handleOpenComments(post.id)}
                      className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${openComments === post.id ? "text-primary" : "text-muted-foreground hover:text-primary"}`}
                    >
                      <MessageSquare className="h-4 w-4" />
                      {post.comments_count} comentários
                    </button>
                  </div>

                  {/* Comments section */}
                  {openComments === post.id && (
                    <div className="mt-5 space-y-3 animate-slide-up">
                      {/* Existing comments */}
                      {(comments[post.id] || []).map((c) => (
                        <div key={c.id} className="flex gap-3">
                          <Avatar
                            name={c.profiles?.display_name}
                            url={c.profiles?.avatar_url}
                            size="sm"
                          />
                          <div className="flex-1 bg-background/50 rounded-2xl px-4 py-3">
                            <p className="text-xs font-semibold mb-0.5">
                              {c.profiles?.display_name ?? "Usuário"}
                            </p>
                            <p className="text-sm text-foreground/90">{c.content}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {timeAgo(c.created_at)}
                            </p>
                          </div>
                        </div>
                      ))}

                      {/* Comment input */}
                      <div className="flex gap-3 pt-2">
                        <Avatar
                          name={userProfile?.display_name}
                          url={userProfile?.avatar_url}
                          size="sm"
                        />
                        <div className="flex-1 flex gap-2">
                          <input
                            className="flex-1 bg-background/50 border border-border/40 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                            placeholder="Escrever comentário..."
                            value={commentInput[post.id] || ""}
                            onChange={(e) =>
                              setCommentInput((ci) => ({ ...ci, [post.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleComment(post.id);
                            }}
                          />
                          <Button
                            size="icon"
                            className="rounded-full shrink-0"
                            onClick={() => handleComment(post.id)}
                            disabled={!commentInput[post.id]?.trim()}
                          >
                            <Send className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          /* Ranking Tab */
          <div className="glass-panel rounded-3xl overflow-hidden animate-slide-up">
            <div className="p-8 border-b border-white/5">
              <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                <Trophy className="h-6 w-6 text-amber-400" /> Ranking da Escola
              </h2>
              <p className="text-muted-foreground text-sm mt-1">
                Os alunos mais dedicados desta semana
              </p>
            </div>
            <div className="p-6 space-y-3">
              {ranking.length === 0 ? (
                <div className="text-center py-12">
                  <Trophy className="w-12 h-12 text-primary/20 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    Nenhum dado de ranking ainda. Pratique para aparecer aqui!
                  </p>
                </div>
              ) : (
                ranking.map((entry, i) => (
                  <div
                    key={entry.user_id}
                    className={`flex items-center gap-4 p-4 rounded-2xl border transition-colors
                    ${i === 0 ? "border-amber-400/40 bg-amber-400/5" : i === 1 ? "border-slate-400/40 bg-slate-400/5" : i === 2 ? "border-orange-400/40 bg-orange-400/5" : "border-border/30 hover:bg-white/5"}`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-lg shrink-0
                      ${i === 0 ? "bg-amber-400/20 text-amber-400" : i === 1 ? "bg-slate-400/20 text-slate-400" : i === 2 ? "bg-orange-400/20 text-orange-400" : "bg-muted text-muted-foreground"}`}
                    >
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                    </div>
                    <Avatar name={entry.display_name} url={entry.avatar_url} />
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{entry.display_name}</p>
                      <p className="text-xs text-muted-foreground">Nível {entry.level}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display font-bold text-primary">
                        {entry.xp.toLocaleString("pt-BR")}
                      </p>
                      <p className="text-xs text-muted-foreground">pontos XP</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
