import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function CTA() {
  return (
    <section className="relative py-32">
      <div className="mx-auto max-w-5xl px-4">
        <div className="relative overflow-hidden glass rounded-[2.5rem] p-12 md:p-20 text-center">
          <div className="absolute inset-0 bg-gradient-primary opacity-20" />
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-64 w-[600px] bg-primary/40 blur-3xl rounded-full animate-pulse-glow" />
          <div className="relative">
            <h2 className="font-display text-4xl md:text-6xl font-bold leading-[1.05]">
              Sua escola de música <span className="text-gradient">começa hoje</span>.
            </h2>
            <p className="mt-5 text-muted-foreground text-lg max-w-xl mx-auto">
              Junte-se a milhares de professores que já transformaram talento em negócio premium.
            </p>
            <Link to="/auth" className="inline-block mt-8">
              <Button variant="hero" size="xl">
                Criar minha conta grátis <ArrowRight className="ml-1 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
