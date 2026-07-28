import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AccessDenied } from "@/components/AccessDenied";
import { reportAccessDenied } from "@/lib/access.functions";

export type AppRole = "admin" | "teacher" | "student";

const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Administrador",
  teacher: "Professor",
  student: "Aluno",
};

export function RequireAuth({ children, roles }: { children: ReactNode; roles?: AppRole[] }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [status, setStatus] = useState<"loading" | "ok" | "denied" | "anon">("loading");
  const [myRoles, setMyRoles] = useState<AppRole[]>([]);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      if (!data.session) {
        setStatus("anon");
        // Show the explanation briefly, then send the user to the login page.
        timer = setTimeout(() => navigate({ to: "/auth", replace: true }), 1200);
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
      const allowed = list.some((r) => roles.includes(r));
      setStatus(allowed ? "ok" : "denied");
      if (!allowed) {
        // Audit trail: who tried to open what, with which role.
        reportAccessDenied({
          data: {
            route: pathname,
            reason: `Perfil sem permissão. Necessário: ${roles.join(", ")}`,
            role: list.join(",") || "sem papel",
          },
        }).catch(() => {});
      }
    })();
    return () => {
      mounted = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, pathname, roles?.join(",")]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (status === "anon") {
    return (
      <AccessDenied
        variant="unauthenticated"
        route={pathname}
        reason="Esta área é exclusiva para usuários logados. Redirecionando para o login..."
        requiredRoles={(roles ?? []).map((r) => ROLE_LABEL[r])}
      />
    );
  }

  if (status === "denied") {
    return (
      <AccessDenied
        variant="role"
        route={pathname}
        reason="Seu perfil atual não permite abrir esta área. Você pode solicitar acesso ao administrador da sua escola."
        requiredRoles={(roles ?? []).map((r) => ROLE_LABEL[r])}
        currentRoles={myRoles.map((r) => ROLE_LABEL[r])}
      />
    );
  }

  return <>{children}</>;
}
