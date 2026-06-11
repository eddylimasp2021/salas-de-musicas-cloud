import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Play } from "lucide-react";
import heroImg from "@/assets/hero.jpg";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-40 pb-24 grid-bg">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background pointer-events-none" />
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs text-muted-foreground mb-6">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            IA Musical · Streaming HD · Comunidade
          </div>
          <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05] tracking-tight">
            A escola de música <span className="text-gradient">do futuro</span>, em um só
            ecossistema.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            Aulas ao vivo, cursos gravados, IA que escuta seu instrumento, comunidade e monetização
            — tudo numa plataforma premium feita para professores e alunos de música.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link to="/auth">
              <Button variant="hero" size="xl">
                Criar minha escola <ArrowRight className="ml-1 h-5 w-5" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="glass" size="xl">
                <Play className="h-4 w-4" /> Ver demonstração
              </Button>
            </a>
          </div>
          <div className="mt-6 text-xs text-muted-foreground">
            Sem cartão de crédito · 14 dias grátis · Cancele quando quiser
          </div>
        </div>

        <div className="relative mt-20 mx-auto max-w-6xl">
          <div className="absolute -inset-4 bg-gradient-primary opacity-30 blur-3xl rounded-[3rem]" />
          <div className="relative glass rounded-3xl overflow-hidden shadow-elevated">
            <img
              src={heroImg}
              alt="Painel da plataforma de aulas de música Sonata"
              width={1536}
              height={1024}
              className="w-full h-auto"
            />
          </div>
          <div className="absolute -bottom-6 -left-6 glass rounded-2xl p-4 hidden md:block animate-float">
            <div className="text-xs text-muted-foreground">Alunos online</div>
            <div className="font-display text-2xl font-bold text-gradient">12,847</div>
          </div>
          <div
            className="absolute -top-6 -right-6 glass rounded-2xl p-4 hidden md:block animate-float"
            style={{ animationDelay: "1.5s" }}
          >
            <div className="text-xs text-muted-foreground">Latência stream</div>
            <div className="font-display text-2xl font-bold text-gradient">42ms</div>
          </div>
        </div>
      </div>
    </section>
  );
}
