import { createFileRoute } from '@tanstack/react-router';
import { ChordDictionary } from '@/components/tools/chord-dictionary';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/tools/chord-dictionary')({
  component: ChordDictionaryPage,
});

function ChordDictionaryPage() {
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
              <h1 className="text-3xl font-bold tracking-tight">Dicionário de Acordes</h1>
            </div>
            <p className="text-muted-foreground ml-14">
              Explore acordes no violão e no teclado, veja as digitações e ouça o som.
            </p>
          </div>
        </div>

        <ChordDictionary />
      </div>
    </div>
  );
}
