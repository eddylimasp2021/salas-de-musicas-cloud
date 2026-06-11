import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { CircleOfFifths } from "@/components/tools/circle-of-fifths";

export const Route = createFileRoute("/tools/circle-of-fifths")({
  head: () => ({ meta: [{ title: "Roda das Quintas · Sonata" }] }),
  component: CircleOfFifthsPage,
});

function CircleOfFifthsPage() {
  return (
    <div className="flex-1 w-full bg-slate-50 min-h-[calc(100vh-4rem)]">
      <div className="container max-w-7xl mx-auto px-4 py-8">
        {/* Header/Back button */}
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar ao Painel
          </Link>

          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
              Roda das Quintas
            </h1>
            <p className="text-slate-500 text-lg">
              Explore o ciclo das quintas, armaduras de clave e campo harmônico de todas as
              tonalidades.
            </p>
          </div>
        </div>

        {/* Main Component */}
        <div className="w-full pb-20">
          <CircleOfFifths />
        </div>
      </div>
    </div>
  );
}
