import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Music2, PlayCircle, Star, Users, CheckCircle, ArrowRight, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/escola/$schoolSlug")({
  component: PublicSchoolPage,
});

function PublicSchoolPage() {
  const { schoolSlug } = Route.useParams();
  const [tenant, setTenant] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchSchoolData();
  }, [schoolSlug]);

  const fetchSchoolData = async () => {
    setLoading(true);

    // Fetch tenant details
    const { data: t } = await supabase
      .from("tenants")
      .select("*")
      .eq("slug", schoolSlug)
      .maybeSingle();
    if (t) {
      setTenant(t);

      // Fetch public courses
      const { data: c } = await (supabase as any)
        .from("courses")
        .select("*")
        .eq("tenant_id", t.id)
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (c) setCourses(c);

      // Fetch public products (plans)
      const { data: p } = await supabase
        .from("products")
        .select("*")
        .eq("tenant_id", t.id)
        .eq("active", true)
        .order("price", { ascending: true });
      if (p) setProducts(p);
    }
    setLoading(false);
  };

  const handleSubscribe = async (productId: string) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        toast.error("Por favor, faça login ou crie uma conta para assinar.");
        // We could redirect to /auth here, but we'll let them click Entrar
        return;
      }

      setCheckoutLoading(productId);

      const { data, error } = await supabase.functions.invoke("create-checkout-session", {
        body: {
          productId,
          tenantId: tenant.id,
          returnUrl: window.location.origin + window.location.pathname,
        },
      });

      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url; // Redirect to Stripe
      } else {
        throw new Error("Não foi possível gerar o link de pagamento.");
      }
    } catch (e: any) {
      console.error(e);
      toast.error("Erro ao iniciar pagamento. Verifique se o Stripe está configurado.");
    } finally {
      setCheckoutLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground animate-pulse">Carregando perfil da escola...</div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <Music2 className="w-16 h-16 text-muted-foreground mb-4 opacity-50" />
        <h1 className="text-2xl font-bold font-display">Escola não encontrada</h1>
        <p className="text-muted-foreground mt-2">
          A URL informada não corresponde a nenhuma escola ativa na Sonata.
        </p>
        <Link to="/">
          <Button className="mt-6">Voltar para a Sonata</Button>
        </Link>
      </div>
    );
  }

  const themeColor = tenant.theme_color || "#1E40AF";

  return (
    <div className="min-h-screen bg-background">
      {/* Public Header */}
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: themeColor }}
            >
              <Music2 className="w-6 h-6 text-white" />
            </div>
            <span className="font-display text-xl font-bold">{tenant.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth" search={{ school: tenant.slug }}>
              <Button variant="ghost">Entrar</Button>
            </Link>
            <Link to="/auth" search={{ school: tenant.slug }}>
              <Button style={{ backgroundColor: themeColor, color: "white" }}>Matricular-se</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 overflow-hidden">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            background: `radial-gradient(circle at top right, ${themeColor}, transparent 50%)`,
          }}
        />
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <Badge className="mb-6 px-4 py-1 text-sm bg-primary/10 text-primary hover:bg-primary/20 border-0">
            Escola Parceira Sonata
          </Badge>
          <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Aprenda música com <br />
            <span style={{ color: themeColor }}>{tenant.name}</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Aulas ao vivo em HD, cursos completos, comunidade exclusiva e a melhor plataforma de
            estudo musical do mercado.
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/auth" search={{ school: tenant.slug }}>
              <Button
                size="xl"
                className="gap-2 shadow-lg"
                style={{ backgroundColor: themeColor, color: "white" }}
              >
                Começar a Estudar <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats/Social Proof */}
      <section className="border-y bg-muted/30 py-12">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <div className="text-4xl font-display font-bold text-foreground mb-2">
              +{courses.length * 12}
            </div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">
              Aulas Disponíveis
            </div>
          </div>
          <div>
            <div className="text-4xl font-display font-bold text-foreground mb-2 flex items-center justify-center gap-1">
              4.9 <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
            </div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">
              Avaliação Média
            </div>
          </div>
          <div>
            <div className="text-4xl font-display font-bold text-foreground mb-2">100%</div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">
              Online e HD
            </div>
          </div>
          <div>
            <div className="text-4xl font-display font-bold text-foreground mb-2">
              <Users className="w-8 h-8 mx-auto text-primary" />
            </div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">
              Comunidade Ativa
            </div>
          </div>
        </div>
      </section>

      {/* Courses Showcase */}
      <section className="py-24 max-w-7xl mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            Nosso Acervo de Cursos
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Explore todos os módulos que você terá acesso imediato ao se tornar aluno da escola.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {courses.map((course) => (
            <Card
              key={course.id}
              className="overflow-hidden group border-2 hover:border-primary/50 transition-all duration-300 hover:-translate-y-2"
            >
              <div className="aspect-video bg-muted relative flex items-center justify-center overflow-hidden">
                {course.thumbnail_url ? (
                  <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center text-primary/40">
                    <Music2 className="w-16 h-16" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <PlayCircle className="w-12 h-12 text-white drop-shadow-md" />
                </div>
              </div>
              <CardHeader>
                <CardTitle>{course.title}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {course.description || "Curso completo de música com didática exclusiva."}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
          {courses.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground border-2 border-dashed rounded-xl">
              Nenhum curso publicado no momento.
            </div>
          )}
        </div>
      </section>

      {/* Pricing / Products */}
      <section className="py-24 bg-muted/20 border-t">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Planos e Assinaturas
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Escolha o melhor plano para você e comece a estudar hoje mesmo.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {products.map((product, i) => (
              <Card
                key={product.id}
                className={`relative overflow-hidden ${i === 1 ? "border-primary shadow-xl scale-105 z-10" : "border-border"}`}
              >
                {i === 1 && (
                  <div
                    className="absolute top-0 inset-x-0 h-1 bg-primary"
                    style={{ backgroundColor: themeColor }}
                  />
                )}
                <CardHeader className="text-center pt-8 pb-4">
                  {i === 1 && (
                    <Badge
                      className="absolute top-4 right-4"
                      style={{ backgroundColor: themeColor }}
                    >
                      Popular
                    </Badge>
                  )}
                  <CardTitle className="text-2xl font-display">{product.name}</CardTitle>
                  <CardDescription>{product.description}</CardDescription>
                </CardHeader>
                <CardContent className="text-center pb-8">
                  <div className="mb-6">
                    <span className="text-5xl font-bold font-display text-foreground">
                      R$ {product.price.toFixed(2)}
                    </span>
                    <span className="text-muted-foreground font-medium">/{product.interval}</span>
                  </div>
                  <ul className="space-y-3 text-left max-w-xs mx-auto mb-8">
                    {[
                      "Acesso a todos os cursos gravados",
                      "Studio HD para aulas ao vivo",
                      "Afinador e Metrônomo PRO",
                      "Certificados de Conclusão",
                      "IA de Feedback Musical",
                    ].map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-3 text-sm">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {/* Changed from Link to Button with onClick */}
                  <Button
                    className="w-full h-12 text-lg font-bold transition-all"
                    variant={i === 1 ? "default" : "outline"}
                    style={i === 1 ? { backgroundColor: themeColor, color: "white" } : {}}
                    onClick={() => handleSubscribe(product.id)}
                    disabled={checkoutLoading === product.id}
                  >
                    {checkoutLoading === product.id ? (
                      <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                    ) : (
                      "Assinar Agora"
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
            {products.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                Planos em breve.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-12 text-center text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {tenant.name}. Todos os direitos reservados.
        </p>
        <p className="text-xs mt-2 flex items-center justify-center gap-1">
          Powered by <Music2 className="w-3 h-3 text-primary" /> Sonata
        </p>
      </footer>
    </div>
  );
}
