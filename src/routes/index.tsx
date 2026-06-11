import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Features } from "@/components/landing/Features";
import { Stack } from "@/components/landing/Stack";
import { Pricing } from "@/components/landing/Pricing";
import { CTA } from "@/components/landing/CTA";
import { Footer } from "@/components/landing/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sonata — Plataforma SaaS de aulas de música online" },
      {
        name: "description",
        content:
          "Crie sua escola de música online com streaming HD, IA musical, comunidade e monetização integradas.",
      },
      { property: "og:title", content: "Sonata — Plataforma SaaS de aulas de música" },
      {
        property: "og:description",
        content: "Aulas ao vivo, cursos, IA musical e comunidade num só ecossistema premium.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen">
      <Nav />
      <Hero />
      <Features />
      <Stack />
      <Pricing />
      <CTA />
      <Footer />
    </main>
  );
}
