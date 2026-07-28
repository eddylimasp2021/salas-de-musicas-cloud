import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export type AppRole = "admin" | "teacher" | "student";

const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Administrador",
  teacher: "Professor",
  student: "Aluno",
};

export function RequireAuth({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: AppRole[];
}) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ok" | "denied">("loading");
  const [myRoles, setMyRoles] = useState<AppRole[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      if (!data.session) {
        navigate({ to: "/auth", replace: true });
        return;
      }
      if (!roles || roles.length === 0) {
        setStatus("ok");
        return;
      }
      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.session.user.id);
      if (!mounted) return;
      const list = (roleRows ?? []).map((r) => r.role as AppRole);
      setMyRoles(list);
      setStatus(list.some((r) => roles.includes(r)) ? "ok" : "denied");
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, roles?.join(",")]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div
        data-testid="access-denied"
        className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <ShieldAlert className="h-10 w-10 text-destructive" />
        <h1 className="text-2xl font-semibold">Acesso restrito</h1>
        <p className="max-w-md text-muted-foreground">
          Esta área é exclusiva para:{" "}
          {(roles ?? []).map((r) => ROLE_LABEL[r]).join(", ")}.
          {myRoles.length > 0 && (
            <>
              {" "}
              Seu perfil atual: {myRoles.map((r) => ROLE_LABEL[r]).join(", ")}.
            </>
          )}
        </p>
        <Button asChild>
          <Link to="/dashboard">Voltar ao painel</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}