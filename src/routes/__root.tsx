import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { NotificationCenter } from "@/components/NotificationCenter";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover",
      },
      { name: "theme-color", content: "#0F0A19" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Sonata" },
      { name: "application-name", content: "Sonata" },
      { title: "Sonata · Plataforma de Ensino Musical" },
      {
        name: "description",
        content:
          "Sonata — Plataforma SaaS de Ensino Musical. Aulas ao vivo, cursos gravados, comunidade e mais.",
      },
      { name: "author", content: "Eddylima Informática" },
      { property: "og:title", content: "Sonata · Ensino Musical" },
      { property: "og:description", content: "Plataforma completa para escolas de música." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@EddylimaInfo" },
      { name: "twitter:title", content: "Sonata · Ensino Musical" },
      { name: "twitter:description", content: "Plataforma completa para escolas de música." },
      {
        property: "og:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/scQ2xeWsP0PJCWircNXNYzES0Ue2/social-images/social-1778343337661-Logo_salas_de_aulas.webp",
      },
      {
        name: "twitter:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/scQ2xeWsP0PJCWircNXNYzES0Ue2/social-images/social-1778343337661-Logo_salas_de_aulas.webp",
      },
    ],
    links: [
      {
        rel: "manifest",
        href: "/manifest.json",
      },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icon-192.png" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/icon-512.png" },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function SonataFooter() {
  return (
    <footer className="border-t border-border/30 bg-background/80 backdrop-blur-xl mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-violet-600 shadow-sm">
              <span className="text-xs font-bold text-white">🎵</span>
            </div>
            <div>
              <p className="text-sm font-display font-bold leading-none">Eddylima Informática</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Soluções em T.I</p>
            </div>
          </div>

          {/* Center info */}
          <div className="text-center">
            <p className="text-xs text-muted-foreground">
              <a
                href="mailto:eddylimainformatica@gmail.com"
                className="hover:text-primary transition-colors underline-offset-2 hover:underline"
              >
                eddylimainformatica@gmail.com
              </a>
            </p>
          </div>

          {/* Copyright */}
          <div className="text-center md:text-right">
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              &copy; 2026 — Eddylima Informática Brasil
            </p>
            <p className="text-[11px] text-muted-foreground">Todos os direitos reservados</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex flex-col min-h-screen">
        <Outlet />
        <SonataFooter />
      </div>
      {/* Global floating notification bell — top-right corner */}
      <div className="fixed top-4 right-4 z-[9999]">
        <NotificationCenter />
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}
