import { Link } from "@tanstack/react-router";
import { ShieldAlert, LogIn, Building2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export type AccessDeniedVariant = "unauthenticated" | "role" | "school";

const TITLES: Record<AccessDeniedVariant, string> = {
  unauthenticated: "Acesso restrito · faça login",
  role: "Acesso restrito ao seu perfil",
  school: "Acesso restrito · escola necessária",
};

export function AccessDenied({
  variant,
  route,
  reason,
  requiredRoles,
  currentRoles,
}: {
  variant: AccessDeniedVariant;
  route: string;
  reason?: string;
  requiredRoles?: string[];
  currentRoles?: string[];
}) {
  return (
    <div
      data-testid="access-denied"
      data-variant={variant}
      className="mx-auto flex min-h-screen w-full max-w-lg flex-col items-center justify-center gap-5 px-6 py-12 text-center"
    >
      <div className="rounded-2xl bg-destructive/10 p-4">
        <ShieldAlert className="h-9 w-9 text-destructive" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{TITLES[variant]}</h1>
      <p className="text-sm text-muted-foreground sm:text-base">
        {reason ??
          (variant === "unauthenticated"
            ? "Você precisa entrar na sua conta para abrir esta página."
            : variant === "school"
              ? "Selecione ou crie uma escola para continuar."
              : "Seu perfil atual não tem permissão para esta área.")}
      </p>

      {(requiredRoles?.length || currentRoles?.length) && (
        <div className="w-full rounded-xl border border-border bg-card p-4 text-left text-sm">
          <p className="text-muted-foreground">
            Página: <span className="font-mono text-foreground">{route}</span>
          </p>
          {requiredRoles?.length ? (
            <p className="text-muted-foreground">
              Perfis permitidos: <span className="text-foreground">{requiredRoles.join(", ")}</span>
            </p>
          ) : null}
          {currentRoles?.length ? (
            <p className="text-muted-foreground">
              Seu perfil: <span className="text-foreground">{currentRoles.join(", ")}</span>
            </p>
          ) : null}
        </div>
      )}

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        {variant === "unauthenticated" ? (
          <Button asChild className="w-full sm:w-auto">
            <Link to="/auth">
              <LogIn className="mr-2 h-4 w-4" /> Entrar ou criar conta
            </Link>
          </Button>
        ) : (
          <Button asChild className="w-full sm:w-auto">
            <Link to="/schools">
              <Building2 className="mr-2 h-4 w-4" /> Solicitar acesso / trocar escola
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <Link to={variant === "unauthenticated" ? "/" : "/dashboard"}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            {variant === "unauthenticated" ? "Voltar ao início" : "Voltar ao painel"}
          </Link>
        </Button>
      </div>
    </div>
  );
}
