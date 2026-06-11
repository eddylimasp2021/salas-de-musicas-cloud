import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Building2,
  Settings,
  Wallet,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Users,
  BarChart3,
  DollarSign,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/$schoolSlug")({
  component: SchoolAdminPage,
});

function SchoolAdminPage() {
  const { schoolSlug } = Route.useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    loadSchoolData();
  }, [schoolSlug]);

  const loadSchoolData = async () => {
    setLoading(true);
    try {
      // Buscar dados da escola
      const { data: schoolData } = await supabase
        .from("tenants")
        .select("*")
        .eq("slug", schoolSlug)
        .single();

      if (!schoolData) {
        toast.error("Escola não encontrada");
        navigate({ to: "/admin" });
        return;
      }

      setSchool(schoolData);

      // Buscar pagamentos da escola
      const { data: paymentsData } = await supabase
        .from("payments")
        .select("*, profiles:user_id(display_name), products:product_id(name)")
        .eq("tenant_id", schoolData.id)
        .order("created_at", { ascending: false })
        .limit(50);

      setPayments(paymentsData || []);

      // Buscar assinaturas da escola
      const { data: subscriptionsData } = await supabase
        .from("subscriptions")
        .select("*, profiles:user_id(display_name), products:product_id(name, price)")
        .eq("tenant_id", schoolData.id)
        .order("created_at", { ascending: false });

      setSubscriptions(subscriptionsData || []);

      // Buscar usuários da escola
      const { data: usersData } = await supabase
        .from("tenant_members")
        .select("*, profiles:user_id(display_name, email)")
        .eq("tenant_id", schoolData.id);

      setUsers(usersData || []);
    } catch (error) {
      console.error("Erro ao carregar dados da escola:", error);
      toast.error("Erro ao carregar dados da escola");
    } finally {
      setLoading(false);
    }
  };

  const checkPaymentStatus = async () => {
    if (!school) return;
    toast.loading("Verificando status do Stripe...", { id: "check-status" });
    try {
      const { data, error } = await supabase.functions.invoke("stripe-connect-status", {
        body: { tenantId: school.id },
      });

      if (error) throw error;
      toast.success("Status atualizado com sucesso!", { id: "check-status" });
      loadSchoolData(); // Recarregar dados
    } catch (error: any) {
      toast.error(error.message || "Erro ao verificar status", { id: "check-status" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Carregando dados da escola...</div>
      </div>
    );
  }

  if (!school) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Building2 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Escola não encontrada</h1>
          <p className="text-muted-foreground mb-4">
            A escola solicitada não existe ou você não tem permissão para acessá-la.
          </p>
          <Link to="/admin">
            <Button>Voltar para Admin</Button>
          </Link>
        </div>
      </div>
    );
  }

  const totalRevenue = payments
    .filter((p) => p.status === "succeeded")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const activeSubscriptions = subscriptions.filter((s) => s.status === "active").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center gap-3">
          <Link to="/admin">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: school.theme_color || "#8B5CF6", opacity: 0.8 }}
          >
            <Building2 className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">{school.name}</h1>
            <p className="text-xs text-muted-foreground">Painel Administrativo</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={
                school.stripe_secret_key
                  ? school.stripe_charges_enabled
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                  : "bg-slate-500/15 text-slate-400 border-slate-500/30"
              }
            >
              {school.stripe_secret_key
                ? school.stripe_charges_enabled
                  ? "✅ Pagamentos Ativos"
                  : "⚠️ Configurado"
                : "❌ Não Configurado"}
            </Badge>
            <Button size="sm" variant="outline" onClick={checkPaymentStatus}>
              <RefreshCw className="h-4 w-4 mr-1" /> Verificar Status
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {/* Stats Overview */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Receita Total</CardDescription>
              <CardTitle className="text-2xl text-emerald-400">
                R$ {totalRevenue.toFixed(2)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Assinaturas Ativas</CardDescription>
              <CardTitle className="text-2xl text-blue-400">{activeSubscriptions}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total de Usuários</CardDescription>
              <CardTitle className="text-2xl text-purple-400">{users.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Transações</CardDescription>
              <CardTitle className="text-2xl text-orange-400">{payments.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-8">
          <TabsList className="flex w-full md:w-auto gap-1 h-auto glass rounded-2xl p-1.5 border-primary/20 flex-wrap">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="payments">Pagamentos</TabsTrigger>
            <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
            <TabsTrigger value="users">Usuários</TabsTrigger>
            <TabsTrigger value="settings">Configurações</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" /> Status de Pagamento
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${school.stripe_charges_enabled ? "bg-green-400" : "bg-red-400"}`}
                      />
                      <span>Cobranças:</span>
                      <span
                        className={
                          school.stripe_charges_enabled ? "text-green-400" : "text-red-400"
                        }
                      >
                        {school.stripe_charges_enabled ? "Ativas" : "Inativas"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${school.stripe_payouts_enabled ? "bg-green-400" : "bg-red-400"}`}
                      />
                      <span>Repasses:</span>
                      <span
                        className={
                          school.stripe_payouts_enabled ? "text-green-400" : "text-red-400"
                        }
                      >
                        {school.stripe_payouts_enabled ? "Ativos" : "Inativos"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${school.pix_enabled ? "bg-green-400" : "bg-red-400"}`}
                      />
                      <span>PIX:</span>
                      <span className={school.pix_enabled ? "text-green-400" : "text-red-400"}>
                        {school.pix_enabled ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${school.card_enabled ? "bg-green-400" : "bg-red-400"}`}
                      />
                      <span>Cartão:</span>
                      <span className={school.card_enabled ? "text-green-400" : "text-red-400"}>
                        {school.card_enabled ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => window.open(`/payments-setup?school=${school.slug}`, "_blank")}
                    >
                      <Settings className="h-4 w-4 mr-1" /> Configurar Pagamentos
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(`/payments?school=${school.slug}`, "_blank")}
                    >
                      <Wallet className="h-4 w-4 mr-1" /> Ver Todos Pagamentos
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" /> Atividade Recente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Pagamentos hoje</span>
                      <span className="font-medium">
                        {
                          payments.filter((p) => {
                            const today = new Date().toDateString();
                            return new Date(p.created_at).toDateString() === today;
                          }).length
                        }
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Novos usuários esta semana
                      </span>
                      <span className="font-medium">
                        {
                          users.filter((u) => {
                            const weekAgo = new Date();
                            weekAgo.setDate(weekAgo.getDate() - 7);
                            return new Date(u.created_at) > weekAgo;
                          }).length
                        }
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Taxa de conversão</span>
                      <span className="font-medium">Calculando...</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Histórico de Pagamentos</CardTitle>
                <CardDescription>Todas as transações desta escola</CardDescription>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <div className="text-center py-12">
                    <Wallet className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <div className="text-lg font-medium">Nenhum pagamento registrado</div>
                    <div className="text-muted-foreground text-sm mt-2">
                      Os pagamentos aparecerão aqui quando os alunos começarem a assinar.
                    </div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Aluno</TableHead>
                        <TableHead>Plano</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>{payment.profiles?.display_name || "Anônimo"}</TableCell>
                          <TableCell>{payment.products?.name || "-"}</TableCell>
                          <TableCell>R$ {Number(payment.amount).toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge
                              variant={payment.status === "succeeded" ? "default" : "secondary"}
                            >
                              {payment.status === "succeeded" ? "Aprovado" : payment.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(payment.created_at).toLocaleDateString("pt-BR")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Assinaturas Ativas</CardTitle>
                <CardDescription>Gerencie as assinaturas dos alunos</CardDescription>
              </CardHeader>
              <CardContent>
                {subscriptions.length === 0 ? (
                  <div className="text-center py-12">
                    <DollarSign className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <div className="text-lg font-medium">Nenhuma assinatura ativa</div>
                    <div className="text-muted-foreground text-sm mt-2">
                      As assinaturas aparecerão aqui quando os alunos assinarem os planos.
                    </div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Aluno</TableHead>
                        <TableHead>Plano</TableHead>
                        <TableHead>Valor Mensal</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Início</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subscriptions.map((subscription) => (
                        <TableRow key={subscription.id}>
                          <TableCell>{subscription.profiles?.display_name || "Anônimo"}</TableCell>
                          <TableCell>{subscription.products?.name || "-"}</TableCell>
                          <TableCell>
                            R$ {Number(subscription.products?.price || 0).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={subscription.status === "active" ? "default" : "secondary"}
                            >
                              {subscription.status === "active" ? "Ativa" : subscription.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(subscription.created_at).toLocaleDateString("pt-BR")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Usuários da Escola</CardTitle>
                <CardDescription>Todos os alunos e professores cadastrados</CardDescription>
              </CardHeader>
              <CardContent>
                {users.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <div className="text-lg font-medium">Nenhum usuário cadastrado</div>
                    <div className="text-muted-foreground text-sm mt-2">
                      Os usuários aparecerão aqui quando se cadastrarem na escola.
                    </div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Função</TableHead>
                        <TableHead>Data de Entrada</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>{user.profiles?.display_name || "Sem nome"}</TableCell>
                          <TableCell>{user.profiles?.email || "Sem email"}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{user.role || "Membro"}</Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(user.created_at).toLocaleDateString("pt-BR")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-primary" /> Configurações da Escola
                </CardTitle>
                <CardDescription>Gerencie as configurações e integrações</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-4">Configurações de Pagamento</h4>
                  <div className="space-y-3">
                    <Button
                      onClick={() => window.open(`/payments-setup?school=${school.slug}`, "_blank")}
                      className="w-full justify-start"
                    >
                      <CreditCard className="h-4 w-4 mr-2" />
                      Configurar Stripe
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => window.open(`/payments?school=${school.slug}`, "_blank")}
                      className="w-full justify-start"
                    >
                      <Wallet className="h-4 w-4 mr-2" />
                      Gerenciar Pagamentos
                    </Button>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-4">Ações Rápidas</h4>
                  <div className="space-y-3">
                    <Button
                      variant="outline"
                      onClick={checkPaymentStatus}
                      className="w-full justify-start"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Verificar Status do Stripe
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => window.open(`/dashboard?school=${school.slug}`, "_blank")}
                      className="w-full justify-start"
                    >
                      <Building2 className="h-4 w-4 mr-2" />
                      Abrir Dashboard da Escola
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
