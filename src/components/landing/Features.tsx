import { Brain, Radio, Users, Music, Trophy, CreditCard, Mic2, Sparkles } from "lucide-react";

const features = [
  {
    icon: Radio,
    title: "Streaming Ultra HD",
    desc: "WebRTC com áudio profissional, baixa latência e cancelamento de ruído por IA.",
  },
  {
    icon: Brain,
    title: "IA Musical",
    desc: "Detecção de afinação, ritmo e correção automática da performance do aluno.",
  },
  {
    icon: Mic2,
    title: "Studio integrado",
    desc: "Compartilhe áudio do instrumento, multi-câmera e gravação automática das aulas.",
  },
  {
    icon: Users,
    title: "Comunidade viva",
    desc: "Feed social, grupos privados, fóruns e jam sessions em tempo real.",
  },
  {
    icon: Music,
    title: "Ferramentas musicais",
    desc: "Afinador, metrônomo, piano virtual, partituras e whiteboard colaborativo.",
  },
  {
    icon: Trophy,
    title: "Gamificação",
    desc: "Missões, ranking mundial, badges e certificados automáticos para os alunos.",
  },
  {
    icon: CreditCard,
    title: "Monetização total",
    desc: "Assinaturas, cursos, PIX, afiliados e split de pagamento integrados.",
  },
  {
    icon: Sparkles,
    title: "Multi-tenant",
    desc: "Cada professor tem sua própria escola com branding e domínio personalizados.",
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-32">
      <div className="mx-auto max-w-7xl px-4">
        <div className="max-w-2xl">
          <div className="text-sm font-medium text-primary mb-3">RECURSOS</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold leading-tight">
            Tudo que você precisa para{" "}
            <span className="text-gradient">transformar música em receita</span>
          </h2>
        </div>
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="group relative glass rounded-2xl p-6 hover:border-primary/40 transition-all duration-500 hover:-translate-y-1"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-10 rounded-2xl transition-opacity" />
              <div className="relative">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4 group-hover:bg-primary/20 transition">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
