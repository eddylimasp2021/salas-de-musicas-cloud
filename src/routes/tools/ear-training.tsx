import { createFileRoute } from '@tanstack/react-router';
import { EarTraining } from '@/components/tools/ear-training';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/tools/ear-training')({
  component: EarTrainingPage,
});

function EarTrainingPage() {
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
              <h1 className="text-3xl font-bold tracking-tight">Percepção Musical</h1>
            </div>
            <p className="text-muted-foreground ml-14">
              Jogue e desenvolva seu ouvido absoluto e relativo identificando notas e acordes.
            </p>
          </div>
        </div>

        <EarTraining />
      </div>
    </div>
  );
}
