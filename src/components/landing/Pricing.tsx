import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "R$ 0",
    desc: "Para começar a ensinar agora.",
    cta: "Começar grátis",
    features: ["Até 10 alunos", "Aulas ao vivo HD", "Comunidade básica", "Pagamentos por PIX"],
  },
  {
    name: "Pro",
    price: "R$ 97",
    featured: true,
    desc: "Para professores que vivem de música.",
    cta: "Iniciar trial",
    features: [
      "Alunos ilimitados",
      "IA Musical completa",
      "Cursos gravados + certificados",
      "Studio multi-câmera",
      "Split & afiliados",
      "Analytics avançado",
    ],
  },
  {
    name: "Escola",
    price: "R$ 397",
    desc: "Para escolas e marcas.",
    cta: "Falar com vendas",
    features: [
      "Multi-tenant + branding",
      "Domínio personalizado",
      "Equipe ilimitada",
      "API & webhooks",
      "SSO / SAML",
      "Suporte dedicado",
    ],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="relative py-32">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center max-w-2xl mx-auto">
          <div className="text-sm font-medium text-primary mb-3">PLANOS</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold leading-tight">
            Escolha o ritmo do seu <span className="text-gradient">crescimento</span>
          </h2>
        </div>
        <div className="mt-16 grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative glass rounded-3xl p-8 flex flex-col ${p.featured ? "border-primary/60 shadow-elevated scale-[1.02]" : ""}`}
            >
              {p.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-primary px-3 py-1 text-xs font-semibold text-primary-foreground glow">
                  Mais escolhido
                </div>
              )}
              <div className="font-display text-xl font-semibold">{p.name}</div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-5xl font-bold text-gradient">{p.price}</span>
                <span className="text-muted-foreground text-sm">/mês</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
              <ul className="mt-6 space-y-3 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link to="/auth" className="mt-8">
                <Button variant={p.featured ? "hero" : "glass"} size="lg" className="w-full">
                  {p.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
