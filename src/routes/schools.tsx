import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { toast } from "sonner";
import { Music2, Plus, ArrowRight, Building2, School } from "lucide-react";

export const Route = createFileRoute("/schools")({
  head: () => ({ meta: [{ title: "Minhas Escolas · Sonata" }] }),
  component: SchoolsPage,
});

function SchoolsPage() {
  const navigate = useNavigate();
  const [schools, setSchools] = useState<any[]>([]);
  const [role, setRole] = useState<string>("student");
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState("");
  const [newSchoolSlug, setNewSchoolSlug] = useState("");

  useEffect(() => {
    fetchSchools();
  }, [navigate]);

  const fetchSchools = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { navigate({ to: "/auth" }); return; }

    const { data: rolesData } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
    let currentRole = rolesData?.some((r) => r.role === "admin")
      ? "admin"
      : rolesData?.some((r) => r.role === "teacher")
        ? "teacher"
        : "student";
    if (session.user.email === "eddylimainformatica@gmail.com") currentRole = "admin";
    setRole(currentRole);

    if (currentRole === "admin") {
      const { data: allSchools, error } = await supabase
        .from("tenants")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("fetch admin schools error", error);
        toast.error(`Erro ao carregar escolas: ${error.message}`);
      } else {
        setSchools(allSchools || []);
      }
      setLoading(false);
      return;
    }

    // Get schools where user is a member or owner
    const { data: mySchools } = await supabase
      .from("tenants")
      .select(`
        *,
        tenant_members!inner(user_id)
      `)
      .eq("tenant_members.user_id", session.user.id);
      
    // Get schools owned by user (just in case they aren't explicitly in tenant_members)
    const { data: ownedSchools } = await supabase
      .from("tenants")
      .select("*")
      .eq("owner_id", session.user.id);

    // Merge and deduplicate
    const allSchools = [...(mySchools || []), ...(ownedSchools || [])];
    const uniqueSchools = Array.from(new Map(allSchools.map(s => [s.id, s])).values());
    
    setSchools(uniqueSchools);
    setLoading(false);
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName || !newSchoolSlug) return;
    
    setIsCreating(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    // Convert slug to lowercase and remove spaces/special chars
    const safeSlug = newSchoolSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    const { data, error } = await supabase.from("tenants").insert([{
      name: newSchoolName,
      slug: safeSlug,
      owner_id: session.user.id,
      theme_color: "#1E40AF"
    }]).select().single();

    if (error) {
      console.error("create tenant error", error);
      toast.error(
        error.message?.includes("unique") || error.code === "23505"
          ? "Esse slug já está em uso!"
          : `Erro ao criar escola: ${error.message}`
      );
      setIsCreating(false);
      return;
    }

    if (data) {
      // Add owner as a member
      const { error: memberError } = await supabase.from("tenant_members").insert([{
        tenant_id: data.id,
        user_id: session.user.id
      }]);

      if (memberError) {
        console.warn("owner membership insert skipped", memberError);
      }
      
      toast.success("Escola criada com sucesso!");
      setNewSchoolName("");
      setNewSchoolSlug("");
      fetchSchools();
    }
    setIsCreating(false);
  };

  const handleApplyTeacher = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    
    toast.loading("Enviando solicitação...", { id: "apply" });
    const { error } = await supabase.from("applications").insert([{
      name: session.user.user_metadata?.full_name || session.user.email || "Professor",
      profile_id: session.user.id,
      type: "teacher",
      status: "pending"
    }]);

    if (error) {
      toast.error("Erro ao solicitar acesso. Você já pode ter uma solicitação pendente.", { id: "apply" });
    } else {
      toast.success("Solicitação enviada! Aguarde a aprovação do administrador.", { id: "apply" });
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-muted-foreground">Carregando escolas...</div></div>;
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">Sonata</span>
          </Link>
          <div className="flex items-center gap-3">
            {role === "admin" && (
              <Link to="/admin">
                <Button variant="outline" size="sm" className="text-red-400 border-red-500/20 hover:bg-red-500/10">
                  Painel Admin
                </Button>
              </Link>
            )}
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">Dashboard</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="mb-10 text-center">
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">Minhas Escolas</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Acesse suas escolas de música, ou crie a sua própria se você for um professor cadastrado.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {schools.map((school) => (
            <Card key={school.id} className="hover:border-primary/50 transition-colors group">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 rounded-lg mb-4 flex items-center justify-center bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                  style={{ backgroundColor: school.theme_color ? `${school.theme_color}1a` : undefined }}
                >
                  <School className="w-6 h-6" />
                </div>
                <CardTitle>{school.name}</CardTitle>
                <CardDescription>/{school.slug}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Link to="/dashboard" search={{ school: school.slug }} className="w-full">
                  <Button className="w-full gap-2 group-hover:bg-primary" variant="outline">
                    Acessar Plataforma <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}

          {schools.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Você ainda não está matriculado em nenhuma escola.</p>
            </div>
          )}
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Criar Nova Escola
            </CardTitle>
            <CardDescription>
              Configure sua escola online e comece a convidar alunos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSchool} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nome da Escola</label>
                <Input 
                  placeholder="Ex: Conservatório Mozart" 
                  value={newSchoolName}
                  onChange={e => setNewSchoolName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Link (Slug)</label>
                <div className="flex items-center">
                  <span className="bg-muted px-3 py-2 border border-r-0 rounded-l-md text-sm text-muted-foreground">sonata.app/</span>
                  <Input 
                    className="rounded-l-none"
                    placeholder="minha-escola" 
                    value={newSchoolSlug}
                    onChange={e => setNewSchoolSlug(e.target.value)}
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground">Isso definirá o link público da sua escola.</p>
              </div>
              <Button type="submit" disabled={isCreating} className="w-full">
                {isCreating ? "Criando..." : "Criar Minha Escola"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {role === "student" && (
          <div className="max-w-2xl mx-auto text-center mt-12 p-8 border-2 border-dashed border-primary/20 bg-primary/5 rounded-3xl">
            <h3 className="font-display text-xl font-bold mb-2">É um professor de música?</h3>
            <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
              Se você é professor, solicite um upgrade na sua conta para criar a sua própria escola, receber alunos, transmitir aulas em HD e vender assinaturas.
            </p>
            <Button onClick={handleApplyTeacher} className="gap-2 px-8">
              <Plus className="w-4 h-4" /> Solicitar Conta de Professor
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              Dica: Administradores podem aprovar sua solicitação no Painel Super Admin (/admin).
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
