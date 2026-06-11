import { Music2 } from "lucide-react";
export function Footer() {
  return (
    <footer className="border-t border-border/50 py-12">
      <div className="mx-auto max-w-7xl px-4 flex flex-col md:flex-row justify-between gap-6 items-center">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
            <Music2 className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold">Sonata</span>
          <span className="text-xs text-muted-foreground ml-2">
            © 2026 · Toda a música, em uma plataforma.
          </span>
        </div>
        <div className="flex gap-6 text-sm text-muted-foreground">
          <a href="#" className="hover:text-foreground">
            Termos
          </a>
          <a href="#" className="hover:text-foreground">
            Privacidade
          </a>
          <a href="#" className="hover:text-foreground">
            Contato
          </a>
        </div>
      </div>
    </footer>
  );
}
