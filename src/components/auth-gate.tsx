import { Suspense, lazy, type ReactNode } from "react";
import { DEMO_MODE } from "@/lib/demo-mode";
import DemoAuthGate from "@/components/demo-auth-gate";

export { useAuth, ROLE_LABELS, type AppRole } from "@/components/auth-context";

// Na een nieuwe publicatie bestaan de oude programmabestanden niet meer. Een scherm dat nog
// openstond kan ze dan niet laden: één keer de pagina verversen haalt de nieuwe versie op.
const HERLAAD_KEY = "maasmond-herladen-na-update";
function laadOpnieuwBijUpdate<T>(laad: () => Promise<T>): () => Promise<T> {
  return () =>
    laad().then(
      (m) => { try { sessionStorage.removeItem(HERLAAD_KEY); } catch { /* */ } return m; },
      (e) => {
        let alGedaan = false;
        try { alGedaan = sessionStorage.getItem(HERLAAD_KEY) === "1"; sessionStorage.setItem(HERLAAD_KEY, "1"); } catch { /* */ }
        if (!alGedaan && typeof window !== "undefined") { window.location.reload(); return new Promise<T>(() => {}); }
        throw e;
      },
    );
}

// Wordt alleen geladen wanneer DEMO MODE uit staat; zo blijft de Supabase-client
// in de demo-omgeving volledig ongeladen.
const SupabaseAuthGate = lazy(laadOpnieuwBijUpdate(() => import("@/components/supabase-auth-gate")));

export function AuthGate({ children }: { children: ReactNode }) {
  if (DEMO_MODE) return <DemoAuthGate>{children}</DemoAuthGate>;
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F2F4F7]" />}>
      <SupabaseAuthGate>{children}</SupabaseAuthGate>
    </Suspense>
  );
}
