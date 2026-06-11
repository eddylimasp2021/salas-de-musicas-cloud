import { createFileRoute } from "@tanstack/react-router";
import { ScaleDictionary } from "@/components/tools/scale-dictionary";
import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/tools/scale-dictionary")({
  component: ScaleDictionaryPage,
});

function ScaleDictionaryPage() {
  const search = Route.useSearch() as { school?: string };
  const tenantSlug = search.school;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <Button variant="ghost" size="icon" asChild>
                <Link to="/student" search={{ school: tenantSlug }}>
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
              <h1 className="text-3xl font-bold tracking-tight">Dicionário de Escalas</h1>
            </div>
            <p className="text-muted-foreground ml-14">
              Explore padronagens e digitações de escalas por todo o braço do violão ou no teclado.
            </p>
          </div>
        </div>

        <ScaleDictionary />
      </div>
    </div>
  );
}
