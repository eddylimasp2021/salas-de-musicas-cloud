import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Music2 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Nav() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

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
      <div className="mx-auto mt-4 max-w-7xl px-4">
        <nav className="glass flex items-center justify-between rounded-2xl px-5 py-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary glow">
              <Music2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">Sonata</span>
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
          <div className="flex items-center gap-2">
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
        </nav>
      </div>
    </header>
  );
}
