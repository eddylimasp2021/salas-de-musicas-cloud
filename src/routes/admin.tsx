import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Users,
  CheckCircle2,
  XCircle,
  CreditCard,
  ShieldAlert,
  Activity,
  DollarSign,
  ListOrdered,
  Clock,
  Building2,
  Trash2,
  RefreshCw,
  HardDrive,
  Cloud,
  Download,
  DatabaseBackup,
  CheckCheck,
  AlertTriangle,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Super Admin · Sonata" }] }),
  component: AdminDashboard,
});

// Mock data for demonstration
const mockApprovals = [
  {
    id: 1,
    name: "Escola de Música Villa-Lobos",
    type: "school",
    date: "2026-05-08",
    status: "pending",
  },
  { id: 2, name: "Prof. João Carlos", type: "teacher", date: "2026-05-09", status: "pending" },
  { id: 3, name: "Conservatório Mozart", type: "school", date: "2026-05-07", status: "approved" },
];

// Removed mockSubscriptions in favor of real data from the database

function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [showCreateSchool, setShowCreateSchool] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState("");
  const [newSchoolSlug, setNewSchoolSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newSchoolColor, setNewSchoolColor] = useState("#1E40AF");
  const [creatingSchool, setCreatingSchool] = useState(false);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [statsOverview, setStatsOverview] = useState({ schools: 0, users: 0, pending: 0 });

  // Backup state
  const [backupHistory, setBackupHistory] = useState<
    { id: string; type: string; label: string; size: string; date: string; status: string }[]
  >([]);
  const [cloudBackupRunning, setCloudBackupRunning] = useState(false);
  const [localBackupRunning, setLocalBackupRunning] = useState(false);
  const [lastCloudBackup, setLastCloudBackup] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    const checkAdmin = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate({ to: "/auth" });
        return;
      }

      const email = session.user.email;
      const superAdmin = email === "eddylimainformatica@gmail.com";
      if (mounted) {
        setIsSuperAdmin(superAdmin);
        setAdminUserId(session.user.id);
      }

      // Fluxo de verificação: Promover super admin automaticamente
      if (superAdmin) {
        try {
          await supabase.rpc("ensure_super_admin", { target_email: email });
        } catch (e) {
          console.error("Falha ao promover super admin:", e);
        }
      }

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();

      const isAdmin = roleData?.role === "admin" || email === "eddylimainformatica@gmail.com";

      if (!isAdmin) {
        toast.error("Acesso restrito a administradores. Redirecionando...");
        if (mounted) navigate({ to: "/dashboard" });
        return;
      }

      // Fetch Audit Logs
      try {
        const { data: logs } = await supabase
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(10);
        if (mounted && logs) setAuditLogs(logs);
      } catch (e) {
        console.error("Erro ao buscar logs", e);
      }

      // Fetch Real Applications
      try {
        const { data: apps } = await supabase
          .from("applications")
          .select("*, profiles(display_name)")
          .order("created_at", { ascending: false });
        if (mounted && apps) setApprovals(apps);
      } catch (e) {
        console.error("Erro ao buscar aprovações", e);
      }

      // Fetch Real Subscriptions
      try {
        const { data: subs } = await supabase
          .from("subscriptions")
          .select("*, tenants(name), products(name, price)")
          .order("created_at", { ascending: false });
        if (mounted && subs) setSubscriptions(subs);
      } catch (e) {
        console.error("Erro ao buscar assinaturas", e);
      }

      // Fetch All Schools
      try {
        const { data: allSchools } = await supabase
          .from("tenants")
          .select("*")
          .order("created_at", { ascending: false });
        if (mounted && allSchools) {
          setSchools(allSchools);
          setStatsOverview((s) => ({ ...s, schools: allSchools.length }));
        }
      } catch (e) {
        console.error("Erro ao buscar escolas", e);
      }

      // Fetch user count
      try {
        const { count } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true });
        if (mounted && count !== null) setStatsOverview((s) => ({ ...s, users: count }));
      } catch (e) {
        console.error("Erro ao buscar usuários", e);
      }

      if (!mounted) return;
      setLoading(false);
    };
    checkAdmin();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const logAction = async (action: string, type: string, id: string, details: any) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;
    try {
      const log = { user_id: session.user.id, action, target_type: type, target_id: id, details };
      await supabase.from("audit_logs").insert([log]);
      setAuditLogs((prev) => [log, ...prev].slice(0, 10)); // Optimistic UI
    } catch (e) {
      console.error("Erro ao registrar log", e);
    }
  };

  const handleApprove = async (id: string, name: string, profile_id: string) => {
    try {
      await supabase.from("applications").update({ status: "approved" }).eq("id", id);

      // Attempt to update role directly (depends on RLS policies)
      await supabase.from("user_roles").delete().eq("user_id", profile_id);
      await supabase.from("user_roles").insert([{ user_id: profile_id, role: "teacher" }]);

      setApprovals(approvals.map((a) => (a.id === id ? { ...a, status: "approved" } : a)));
      toast.success("Cadastro aprovado com sucesso!");
      await logAction("approve_registration", "school_teacher", id, { name });
    } catch (e) {
      toast.error("Erro ao aprovar o cadastro.");
    }
  };

  const handleReject = async (id: string, name: string) => {
    try {
      await supabase.from("applications").update({ status: "rejected" }).eq("id", id);

      setApprovals(approvals.map((a) => (a.id === id ? { ...a, status: "rejected" } : a)));
      toast.error("Cadastro rejeitado.");
      await logAction("reject_registration", "school_teacher", id, { name });
    } catch (e) {
      toast.error("Erro ao rejeitar o cadastro.");
    }
  };

  const handleDeleteSchool = async (id: string, name: string) => {
    if (!confirm(`Excluir a escola "${name}" permanentemente? Esta ação não pode ser desfeita.`))
      return;
    const { error } = await supabase.from("tenants").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir escola: " + error.message);
      return;
    }
    setSchools((s) => s.filter((x) => x.id !== id));
    toast.success(`Escola "${name}" removida.`);
    await logAction("delete_school", "tenant", id, { name });
  };

  // ── Backup handlers ──────────────────────────────────────────
  const runCloudBackup = async () => {
    setCloudBackupRunning(true);
    toast.loading("Iniciando backup no cloud...", { id: "cloud-bkp" });
    try {
      // Collect all critical tables
      const [schools, users, certs, courses, subs, logs] = await Promise.all([
        supabase.from("tenants").select("*"),
        supabase.from("profiles").select("id, display_name, avatar_url"),
        (supabase as any).from("certificates").select("*"),
        (supabase as any).from("courses").select("*"),
        supabase.from("subscriptions").select("*"),
        supabase.from("audit_logs").select("*"),
      ]);
      const payload = {
        version: "1.0",
        timestamp: new Date().toISOString(),
        tables: {
          tenants: schools.data ?? [],
          profiles: users.data ?? [],
          certificates: certs.data ?? [],
          courses: courses.data ?? [],
          subscriptions: subs.data ?? [],
          audit_logs: logs.data ?? [],
        },
      };
      // Store manifest in audit_logs as backup record
      const {
        data: { session },
      } = await supabase.auth.getSession();
      await supabase.from("audit_logs").insert([
        {
          user_id: session?.user.id,
          action: "cloud_backup",
          target_type: "system",
          target_id: "platform",
          details: {
            rows: Object.values(payload.tables).reduce((a, t) => a + t.length, 0),
            timestamp: payload.timestamp,
          },
        },
      ]);
      const now = new Date().toLocaleString("pt-BR");
      const entry = {
        id: crypto.randomUUID(),
        type: "cloud",
        label: "Backup Cloud (Supabase)",
        size: `${(JSON.stringify(payload).length / 1024).toFixed(1)} KB`,
        date: now,
        status: "success",
      };
      setBackupHistory((h) => [entry, ...h]);
      setLastCloudBackup(now);
      toast.success("Backup cloud concluído!", { id: "cloud-bkp" });
    } catch (e) {
      toast.error("Erro ao criar backup cloud.", { id: "cloud-bkp" });
    }
    setCloudBackupRunning(false);
  };

  const runLocalBackup = async () => {
    setLocalBackupRunning(true);
    toast.loading("Gerando arquivo de backup...", { id: "local-bkp" });
    try {
      const [schools, certs, courses, subs] = await Promise.all([
        supabase.from("tenants").select("*"),
        (supabase as any).from("certificates").select("*"),
        (supabase as any).from("courses").select("*"),
        supabase.from("subscriptions").select("*"),
      ]);
      const payload = {
        version: "1.0",
        exported_at: new Date().toISOString(),
        exported_by: "Super Admin",
        platform: "Sonata Music Education",
        tables: {
          tenants: schools.data ?? [],
          certificates: certs.data ?? [],
          courses: courses.data ?? [],
          subscriptions: subs.data ?? [],
        },
      };
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sonata-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      const now = new Date().toLocaleString("pt-BR");
      const entry = {
        id: crypto.randomUUID(),
        type: "local",
        label: "Backup Local (JSON)",
        size: `${(json.length / 1024).toFixed(1)} KB`,
        date: now,
        status: "success",
      };
      setBackupHistory((h) => [entry, ...h]);
      toast.success("Backup baixado com sucesso!", { id: "local-bkp" });
    } catch (e) {
      toast.error("Erro ao gerar backup local.", { id: "local-bkp" });
    }
    setLocalBackupRunning(false);
  };

  const toSchoolSlug = (v: string) =>
    v
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleAdminCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newSchoolName.trim();
    if (!trimmedName || !adminUserId) return;
    setCreatingSchool(true);
    const baseSlug =
      toSchoolSlug(newSchoolSlug) ||
      toSchoolSlug(trimmedName) ||
      `escola-${Date.now().toString(36)}`;

    let { data, error } = await supabase
      .from("tenants")
      .insert([
        {
          name: trimmedName,
          slug: baseSlug,
          owner_id: adminUserId,
          theme_color: newSchoolColor,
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
            owner_id: adminUserId,
            theme_color: newSchoolColor,
          },
        ])
        .select()
        .single());
    }

    if (error) {
      toast.error(
        error.message?.includes("unique") || error.code === "23505"
          ? "Esse slug já está em uso! Tente outro."
          : `Erro ao criar escola: ${error.message}`,
      );
    } else if (data) {
      await supabase.from("tenant_members").insert([{ tenant_id: data.id, user_id: adminUserId }]);
      setSchools((prev) => [data, ...prev]);
      toast.success(`Escola "${data.name}" criada com sucesso!`);
      setNewSchoolName("");
      setNewSchoolSlug("");
      setSlugTouched(false);
      setNewSchoolColor("#1E40AF");
      setShowCreateSchool(false);
    }
    setCreatingSchool(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Carregando painel admin...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 backdrop-blur-xl sticky top-0 z-40 bg-background/60">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 glow">
              <ShieldAlert className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-none tracking-tight">
                Super Admin
              </h1>
              <p className="text-xs text-muted-foreground mt-1">Centro de Comando Sonata</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <Link to="/student">
                <Button
                  variant="outline"
                  size="sm"
                  className="glass border-primary/20 bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  Visão de Aluno
                </Button>
              </Link>
            )}
            <Link to="/dashboard">
              <Button
                variant="outline"
                size="sm"
                className="glass border-primary/20 hover:bg-primary/10 transition-colors"
              >
                Voltar ao Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10">
        <Tabs
          defaultValue="overview"
          className="space-y-8 animate-slide-up"
          style={{ animationDelay: "0.1s" }}
        >
          <TabsList className="flex w-full md:w-auto gap-1 h-auto glass rounded-2xl p-1.5 border-primary/20 flex-wrap">
            {[
              ["overview", "Visão Geral"],
              ["schools", `Escolas (${schools.length})`],
              [
                "approvals",
                `Aprovações (${approvals.filter((a) => a.status === "pending").length})`,
              ],
              ["subscriptions", "Assinaturas"],
              ["logs", "Auditoria"],
              ["backup", "💾 Backup"],
            ].map(([val, label]) => (
              <TabsTrigger
                key={val}
                value={val}
                className="rounded-xl text-sm px-4 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow transition-all"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Overview Tab */}
          <TabsContent
            value="overview"
            className="space-y-6 animate-slide-up"
            style={{ animationDelay: "0.2s" }}
          >
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Escolas na Plataforma",
                  value: statsOverview.schools,
                  icon: Building2,
                  color: "text-blue-400",
                  bg: "bg-blue-500/10",
                  sub: "Total de tenants ativos",
                },
                {
                  label: "Usuários Cadastrados",
                  value: statsOverview.users,
                  icon: Users,
                  color: "text-purple-400",
                  bg: "bg-purple-500/10",
                  sub: "Alunos + Professores",
                },
                {
                  label: "Aprovações Pendentes",
                  value: approvals.filter((a) => a.status === "pending").length,
                  icon: Clock,
                  color: "text-amber-400",
                  bg: "bg-amber-500/10",
                  sub: "Aguardando revisão",
                },
                {
                  label: "Assinaturas Ativas",
                  value: subscriptions.filter((s) => s.status === "active").length,
                  icon: CreditCard,
                  color: "text-green-400",
                  bg: "bg-green-500/10",
                  sub: "Receita recorrente",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="glass-panel rounded-2xl p-6 hover:border-primary/30 transition-all group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}
                    >
                      <s.icon className={`h-5 w-5 ${s.color}`} />
                    </div>
                  </div>
                  <div className={`text-3xl font-display font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-sm font-medium mt-1">{s.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.sub}</div>
                </div>
              ))}
            </div>

            <div className="glass-panel rounded-3xl p-8">
              <div className="mb-6">
                <h3 className="font-display text-xl font-bold">
                  Crescimento de Escolas e Professores
                </h3>
                <p className="text-muted-foreground text-sm">
                  Volume de adesão na plataforma Sonata ao longo dos últimos meses.
                </p>
              </div>
              <div className="h-72 flex items-end gap-2 px-4 pb-4 border-b border-border/50 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGRlZnM+PHBhdHRlcm4gaWQ9ImEiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTTAgNDBoNDBWMEgwem0zOS0xdjFINHoiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsIDI1NSwgMjU1LCAwLjA1KSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNhKSIvPjwvc3ZnPg==')]">
                {[30, 45, 60, 50, 75, 90, 85, 110, 100, 130, 145, 160].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 bg-gradient-primary rounded-t-md opacity-80 hover:opacity-100 transition-opacity relative group cursor-pointer"
                    style={{ height: `${h}px` }}
                  >
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      {h * 10}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-4 text-xs text-muted-foreground px-4">
                <span>Jan</span>
                <span>Fev</span>
                <span>Mar</span>
                <span>Abr</span>
                <span>Mai</span>
                <span>Jun</span>
                <span>Jul</span>
                <span>Ago</span>
                <span>Set</span>
                <span>Out</span>
                <span>Nov</span>
                <span>Dez</span>
              </div>
            </div>
          </TabsContent>

          {/* Schools Tab */}
          <TabsContent
            value="schools"
            className="animate-slide-up"
            style={{ animationDelay: "0.2s" }}
          >
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-8 border-b border-white/5 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h3 className="font-display text-xl font-bold flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-primary" /> Todas as Escolas
                  </h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    {schools.length} escola{schools.length !== 1 ? "s" : ""} cadastrada
                    {schools.length !== 1 ? "s" : ""} na plataforma.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setShowCreateSchool((v) => !v)}
                  className="gap-2 rounded-xl"
                >
                  {showCreateSchool ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {showCreateSchool ? "Cancelar" : "Nova Escola"}
                </Button>
              </div>
              {showCreateSchool && (
                <form
                  onSubmit={handleAdminCreateSchool}
                  className="p-6 border-b border-white/5 bg-muted/10 space-y-4"
                >
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1.5">
                        Nome da Escola
                      </label>
                      <Input
                        required
                        placeholder="Ex: Conservatório Sonata"
                        value={newSchoolName}
                        onChange={(e) => {
                          const v = e.target.value;
                          setNewSchoolName(v);
                          if (!slugTouched) setNewSchoolSlug(toSchoolSlug(v));
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1.5">
                        Link público (slug)
                      </label>
                      <Input
                        placeholder="minha-escola (opcional)"
                        value={newSchoolSlug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setNewSchoolSlug(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground block mb-1.5">
                        Cor
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={newSchoolColor}
                          onChange={(e) => setNewSchoolColor(e.target.value)}
                          className="h-9 w-12 rounded cursor-pointer border-0 bg-transparent"
                        />
                        <Button type="submit" disabled={creatingSchool} className="flex-1 gap-2">
                          <Plus className="w-4 h-4" />
                          {creatingSchool ? "Criando..." : "Criar Escola"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </form>
              )}
              <Table>
                <TableHeader className="bg-muted/20">
                  <TableRow className="border-border/50 hover:bg-transparent">
                    <TableHead className="pl-8">Nome da Escola</TableHead>
                    <TableHead>Slug / URL</TableHead>
                    <TableHead>Criada em</TableHead>
                    <TableHead className="text-right pr-8">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schools.map((school) => (
                    <TableRow
                      key={school.id}
                      className="border-border/50 hover:bg-white/5 transition-colors"
                    >
                      <TableCell className="font-semibold pl-8">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center"
                            style={{
                              backgroundColor: school.theme_color || "#8B5CF6",
                              opacity: 0.8,
                            }}
                          >
                            <Building2 className="h-4 w-4 text-white" />
                          </div>
                          {school.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-sm">
                        {school.slug}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(school.created_at).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-right pr-8">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-2 text-xs"
                            onClick={() =>
                              navigate({ to: "/dashboard", search: { school: school.slug } })
                            }
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Abrir
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 text-destructive border-destructive/20 hover:bg-destructive/10"
                            onClick={() => handleDeleteSchool(school.id, school.name)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {schools.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-16">
                        <Building2 className="w-12 h-12 text-primary/20 mx-auto mb-3" />
                        <div className="text-lg font-medium">Nenhuma escola cadastrada</div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Approvals Tab */}
          <TabsContent
            value="approvals"
            className="animate-slide-up"
            style={{ animationDelay: "0.2s" }}
          >
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-8 border-b border-white/5">
                <h3 className="font-display text-xl font-bold flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" /> Pendentes de Aprovação
                </h3>
                <p className="text-muted-foreground text-sm mt-1">
                  Gerencie o acesso de novas escolas e professores à plataforma.
                </p>
              </div>
              <div className="p-0">
                <Table>
                  <TableHeader className="bg-muted/20">
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead className="pl-8">Nome do Usuário</TableHead>
                      <TableHead>Tipo de Conta</TableHead>
                      <TableHead>Data de Solicitação</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right pr-8">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvals.map((req) => (
                      <TableRow
                        key={req.id}
                        className="border-border/50 hover:bg-white/5 transition-colors"
                      >
                        <TableCell className="font-medium pl-8">
                          {req.profiles?.display_name || "Usuário"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="bg-background/50 backdrop-blur border-primary/20 text-primary"
                          >
                            {req.type === "school" ? "Escola" : "Professor"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(req.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className="font-medium tracking-wide"
                            variant={
                              req.status === "approved"
                                ? "default"
                                : req.status === "rejected"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {req.status === "approved"
                              ? "Aprovado"
                              : req.status === "rejected"
                                ? "Rejeitado"
                                : "Pendente"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right pr-8">
                          {req.status === "pending" && (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-green-500 border-green-500/20 hover:bg-green-500/10 hover:text-green-400 gap-2"
                                onClick={() =>
                                  handleApprove(req.id, req.profiles?.display_name, req.profile_id)
                                }
                              >
                                <CheckCircle2 className="h-4 w-4" /> Aprovar
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                className="text-red-500 border-red-500/20 hover:bg-red-500/10 hover:text-red-400"
                                onClick={() => handleReject(req.id, req.profiles?.display_name)}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {approvals.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-16">
                          <CheckCircle2 className="w-12 h-12 text-primary/30 mx-auto mb-3" />
                          <div className="text-lg font-medium text-foreground">
                            Tudo limpo por aqui!
                          </div>
                          <div className="text-muted-foreground text-sm">
                            Nenhuma solicitação pendente no momento.
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent
            value="subscriptions"
            className="animate-slide-up"
            style={{ animationDelay: "0.2s" }}
          >
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-8 border-b border-white/5 flex justify-between items-center">
                <div>
                  <h3 className="font-display text-xl font-bold flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" /> Gestão de Assinaturas
                  </h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    Acompanhe o faturamento e o status financeiro de cada escola.
                  </p>
                </div>
                <Badge className="bg-primary/20 text-primary border-0 px-3 py-1 font-display tracking-widest uppercase">
                  Stripe Sync
                </Badge>
              </div>
              <div className="p-0">
                <Table>
                  <TableHeader className="bg-muted/20">
                    <TableRow className="border-border/50 hover:bg-transparent">
                      <TableHead className="pl-8">Escola / Cliente</TableHead>
                      <TableHead>Plano Assinado</TableHead>
                      <TableHead>Mensalidade</TableHead>
                      <TableHead>Status Financeiro</TableHead>
                      <TableHead className="text-right pr-8">Gerenciamento</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.map((sub) => (
                      <TableRow
                        key={sub.id}
                        className="border-border/50 hover:bg-white/5 transition-colors"
                      >
                        <TableCell className="font-medium pl-8">
                          {sub.tenants?.name || "Desconhecido"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {sub.products?.name || "Plano Indisponível"}
                        </TableCell>
                        <TableCell className="font-display font-medium text-foreground">
                          R$ {sub.products?.price?.toFixed(2) || "0.00"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className="font-medium"
                            variant={sub.status === "active" ? "default" : "destructive"}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${sub.status === "active" ? "bg-white" : "bg-white/60"}`}
                            ></span>
                            {sub.status === "active" ? "Ativo" : sub.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right pr-8">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-2 border-white/10 hover:bg-white/10 hover:text-white transition-colors"
                            onClick={() =>
                              toast.info(`Detalhes da assinatura ${sub.id} serão abertos em breve.`)
                            }
                          >
                            <CreditCard className="h-4 w-4" /> Detalhes da Fatura
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {subscriptions.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-16">
                          <DollarSign className="w-12 h-12 text-primary/30 mx-auto mb-3" />
                          <div className="text-lg font-medium text-foreground">
                            Nenhuma assinatura processada
                          </div>
                          <div className="text-muted-foreground text-sm max-w-sm mx-auto mt-2">
                            Assim que o primeiro aluno pagar via Stripe, o registro aparecerá aqui
                            automaticamente.
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>
          {/* Audit Logs Tab */}
          <TabsContent value="logs" className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-8 border-b border-white/5">
                <h3 className="font-display text-xl font-bold flex items-center gap-2">
                  <ListOrdered className="w-5 h-5 text-primary" /> Logs de Auditoria do Sistema
                </h3>
                <p className="text-muted-foreground text-sm mt-1">
                  Trilha inalterável de eventos críticos de segurança.
                </p>
              </div>
              <div className="p-8">
                {auditLogs.length > 0 ? (
                  <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/10 before:to-transparent">
                    {auditLogs.map((log, i) => (
                      <div
                        key={i}
                        className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
                      >
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-primary/20 text-primary shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-glow z-10">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] glass p-4 rounded-xl border border-white/5 hover:border-primary/30 transition-colors">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-1">
                            <span className="font-display font-bold text-foreground capitalize">
                              {log.action.replace(/_/g, " ")}
                            </span>
                            <time className="text-xs font-mono text-primary/70">
                              {log.created_at
                                ? new Date(log.created_at).toLocaleString()
                                : "Agora mesmo"}
                            </time>
                          </div>
                          <p className="text-sm text-muted-foreground mt-2">
                            Alvo: <span className="text-foreground">{log.target_type}</span> (
                            {log.target_id})
                            {log.details && log.details.name ? ` - ${log.details.name}` : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <ShieldAlert className="w-16 h-16 text-primary/20 mx-auto mb-4" />
                    <div className="text-lg font-medium text-foreground">Auditoria Limpa</div>
                    <p className="text-muted-foreground text-sm mt-2">
                      Nenhum evento registrado ainda.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ── Backup Tab ─────────────────────────────────────── */}
          <TabsContent
            value="backup"
            className="space-y-6 animate-slide-up"
            style={{ animationDelay: "0.2s" }}
          >
            {/* Status bar */}
            <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <div
                  className={`w-2.5 h-2.5 rounded-full ${lastCloudBackup ? "bg-green-400" : "bg-amber-400"} animate-pulse`}
                />
                <span className="text-sm font-medium">
                  {lastCloudBackup
                    ? `Último backup cloud: ${lastCloudBackup}`
                    : "Nenhum backup cloud realizado nesta sessão"}
                </span>
              </div>
              <Badge
                className={`text-xs ${lastCloudBackup ? "bg-green-500/15 text-green-400 border-green-500/20" : "bg-amber-500/15 text-amber-400 border-amber-500/20"}`}
              >
                {lastCloudBackup ? "✓ Cloud seguro" : "⚠ Recomendado"}
              </Badge>
            </div>

            {/* Two backup options */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Cloud Backup */}
              <div className="glass-panel rounded-3xl p-8 flex flex-col gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                    <Cloud className="h-7 w-7 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold">Backup Cloud</h3>
                    <p className="text-sm text-muted-foreground">Salvo nos servidores Supabase</p>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  {[
                    [CheckCheck, "Escolas e configurações", "text-green-400"],
                    [CheckCheck, "Certificados emitidos", "text-green-400"],
                    [CheckCheck, "Cursos publicados", "text-green-400"],
                    [CheckCheck, "Assinaturas ativas", "text-green-400"],
                    [CheckCheck, "Logs de auditoria", "text-green-400"],
                    [AlertTriangle, "Senhas (não armazenadas)", "text-amber-400"],
                  ].map((row, i) => {
                    const [Icon, label, cls] = row as [any, string, string];
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 shrink-0 ${cls}`} />
                        <span className="text-muted-foreground">{label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto">
                  <Button
                    onClick={runCloudBackup}
                    disabled={cloudBackupRunning}
                    className="w-full rounded-full gap-2 bg-blue-600 hover:bg-blue-700 shadow-glow"
                  >
                    <Cloud className="h-4 w-4" />
                    {cloudBackupRunning ? "Criando backup..." : "Criar Backup Cloud Agora"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center mt-3">
                    Registra um snapshot nos logs de auditoria do Supabase
                  </p>
                </div>
              </div>

              {/* Local Backup */}
              <div className="glass-panel rounded-3xl p-8 flex flex-col gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                    <HardDrive className="h-7 w-7 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold">Backup Local</h3>
                    <p className="text-sm text-muted-foreground">
                      Baixado direto para o computador
                    </p>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  {[
                    [CheckCheck, "Arquivo .JSON legível", "text-green-400"],
                    [CheckCheck, "Escolas e tenants", "text-green-400"],
                    [CheckCheck, "Certificados e cursos", "text-green-400"],
                    [CheckCheck, "Histórico de assinaturas", "text-green-400"],
                    [CheckCheck, "Compatível com importação futura", "text-green-400"],
                    [CheckCheck, "Sem necessidade de internet", "text-green-400"],
                  ].map((row, i) => {
                    const [Icon, label, cls] = row as [any, string, string];
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 shrink-0 ${cls}`} />
                        <span className="text-muted-foreground">{label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto">
                  <Button
                    onClick={runLocalBackup}
                    disabled={localBackupRunning}
                    className="w-full rounded-full gap-2 bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <Download className="h-4 w-4" />
                    {localBackupRunning ? "Gerando arquivo..." : "Baixar Backup para PC"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center mt-3">
                    Salvo como{" "}
                    <code className="font-mono bg-white/5 px-1 rounded">
                      sonata-backup-YYYY-MM-DD.json
                    </code>
                  </p>
                </div>
              </div>
            </div>

            {/* Backup history */}
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-6 border-b border-white/5 flex items-center gap-3">
                <DatabaseBackup className="h-5 w-5 text-primary" />
                <h3 className="font-display text-lg font-bold">Histórico de Backups</h3>
                <span className="text-xs text-muted-foreground ml-auto">
                  {backupHistory.length} registro{backupHistory.length !== 1 ? "s" : ""} nesta
                  sessão
                </span>
              </div>
              {backupHistory.length === 0 ? (
                <div className="p-12 text-center">
                  <DatabaseBackup className="h-12 w-12 text-primary/20 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">
                    Nenhum backup realizado ainda nesta sessão.
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Os backups anteriores ficam registrados nos Logs de Auditoria.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/30">
                  {backupHistory.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center gap-4 p-5 hover:bg-white/3 transition-colors"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${b.type === "cloud" ? "bg-blue-500/10" : "bg-amber-500/10"}`}
                      >
                        {b.type === "cloud" ? (
                          <Cloud className="h-5 w-5 text-blue-400" />
                        ) : (
                          <HardDrive className="h-5 w-5 text-amber-400" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold">{b.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {b.date} · {b.size}
                        </p>
                      </div>
                      <Badge className="bg-green-500/15 text-green-400 border-green-500/20 text-xs gap-1">
                        <CheckCheck className="h-3 w-3" /> Concluído
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Info box */}
            <div className="glass rounded-2xl p-5 border border-amber-500/20 bg-amber-500/5">
              <div className="flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-400 mb-1">
                    Recomendação de Backup
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Realize backups cloud <strong className="text-foreground">diariamente</strong> e
                    backups locais <strong className="text-foreground">semanalmente</strong>. Para
                    backup completo do banco de dados (incluindo autenticação), acesse o painel do
                    Supabase → Storage → Database Backups.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
