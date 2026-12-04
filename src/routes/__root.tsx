import type { ErrorComponentProps } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  ClientOnly,
  createRootRouteWithContext,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { AuthGate } from "@/components/auth-gate";
import { Toaster } from "@/components/ui/sonner";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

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

// Na een nieuwe publicatie bestaan de oude programmabestanden niet meer; een scherm dat nog
// de oude versie had, kan ze dan niet laden. Eén keer verversen haalt de nieuwe versie op.
const isUpdateFout = (e: unknown) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically|Loading chunk|ChunkLoadError|Unable to preload CSS/i.test(
    e instanceof Error ? `${e.name} ${e.message}` : String(e),
  );
const HERLAAD_KEY = "maasmond-herladen-na-fout";

function ErrorComponent({ error }: ErrorComponentProps) {
  console.error(error);
  const updateFout = isUpdateFout(error);
  useEffect(() => {
    if (updateFout) {
      let alGedaan = false;
      try { alGedaan = sessionStorage.getItem(HERLAAD_KEY) === "1"; sessionStorage.setItem(HERLAAD_KEY, "1"); } catch { /* */ }
      if (!alGedaan) { window.location.reload(); return; }
    }
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error, updateFout]);
  // Lukt het daarna weer, dan mag een volgende update opnieuw automatisch verversen
  useEffect(() => {
    const t = setTimeout(() => { try { sessionStorage.removeItem(HERLAAD_KEY); } catch { /* */ } }, 15000);
    return () => clearTimeout(t);
  }, []);

  const melding = error instanceof Error ? error.message : String(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {updateFout ? "Er is een nieuwe versie van de app" : "Deze pagina kon niet worden geladen"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {updateFout
            ? "Ververs de pagina om de nieuwe versie te laden."
            : "Ververs de pagina. Blijft dit gebeuren, stuur dan een schermafbeelding van dit bericht naar de planning."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Pagina verversen
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Naar het begin
          </a>
        </div>
        {/* Testfase: de technische melding klein tonen, zodat een schermafbeelding de oorzaak laat zien */}
        <p className="mt-6 text-[11px] text-muted-foreground break-words">Foutmelding: {melding.slice(0, 300)}</p>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Projectplanning" },
      { name: "description", content: "Planning voor projecten, personeel en agenda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // Op het beginscherm van de telefoon als app
      { name: "theme-color", content: "#1E3A7B" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Maasmond" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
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

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // The OAuth consent route owns its own sign-in flow and must not be wrapped
  // by the app's AuthGate.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isOAuthConsent = pathname.startsWith("/.lovable/oauth/consent");

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <ClientOnly fallback={<div className="min-h-screen bg-[#F0F3F8]" />}>
        {isOAuthConsent ? (
          <Outlet />
        ) : (
          <AuthGate>
            <Outlet />
          </AuthGate>
        )}
      </ClientOnly>
      <Toaster />

    </QueryClientProvider>
  );
}
