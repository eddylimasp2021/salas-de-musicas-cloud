import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Music2, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Nav() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const checkUser = async (session: any) => {
      setIsLoggedIn(!!session);
      if (session) {
        const email = session.user?.email;
        if (email === "eddylimainformatica@gmail.com") {
          setIsAdmin(true);
        } else {
          const { data: roleData } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", session.user.id)
            .maybeSingle();
          setIsAdmin(roleData?.role === "admin");
        }
      } else {
        setIsAdmin(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => checkUser(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      checkUser(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="mx-auto mt-4 max-w-7xl px-3 sm:px-4">
        <nav className="glass flex items-center justify-between rounded-2xl px-3 sm:px-5 py-3 gap-2">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary glow">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight truncate">Sonata</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            {isLoggedIn ? (
              <>
                <Link to="/schools" className="hover:text-foreground transition">
                  Escolas
                </Link>
                <Link to="/dashboard" className="hover:text-foreground transition">
                  Dashboard
                </Link>
                <Link to="/admin" className="hover:text-foreground transition">
                  Admin
                </Link>
              </>
            ) : (
              <>
                <a href="#features" className="hover:text-foreground transition">
                  Recursos
                </a>
                <a href="#stack" className="hover:text-foreground transition">
                  Plataforma
                </a>
                <a href="#pricing" className="hover:text-foreground transition">
                  Planos
                </a>
              </>
            )}
          </div>
          <div className="hidden md:flex items-center gap-2">
            {isLoggedIn ? (
              <>
                {isAdmin && (
                  <Link to="/admin">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                    >
                      Painel Admin
                    </Button>
                  </Link>
                )}
                <Link to="/schools">
                  <Button variant="ghost" size="sm">
                    Minhas escolas
                  </Button>
                </Link>
                <Link to="/dashboard">
                  <Button variant="hero" size="sm">
                    Abrir painel
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost" size="sm">
                    Entrar
                  </Button>
                </Link>
                <Link to="/auth">
                  <Button variant="hero" size="sm">
                    Começar grátis
                  </Button>
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            aria-label="Abrir menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/40 text-foreground"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
        {menuOpen && (
          <div className="md:hidden mt-2 glass rounded-2xl p-4 flex flex-col gap-3 text-sm">
            {isLoggedIn ? (
              <>
                <Link to="/schools" onClick={() => setMenuOpen(false)} className="py-2">Escolas</Link>
                <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="py-2">Dashboard</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMenuOpen(false)} className="py-2 text-red-400">Painel Admin</Link>
                )}
                <Link to="/dashboard" onClick={() => setMenuOpen(false)}>
                  <Button variant="hero" size="sm" className="w-full">Abrir painel</Button>
                </Link>
              </>
            ) : (
              <>
                <a href="#features" onClick={() => setMenuOpen(false)} className="py-2">Recursos</a>
                <a href="#stack" onClick={() => setMenuOpen(false)} className="py-2">Plataforma</a>
                <a href="#pricing" onClick={() => setMenuOpen(false)} className="py-2">Planos</a>
                <Link to="/auth" onClick={() => setMenuOpen(false)}>
                  <Button variant="ghost" size="sm" className="w-full">Entrar</Button>
                </Link>
                <Link to="/auth" onClick={() => setMenuOpen(false)}>
                  <Button variant="hero" size="sm" className="w-full">Começar grátis</Button>
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
