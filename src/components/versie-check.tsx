// Nieuwe versie gepubliceerd? Dan niet met een oude versie blijven werken.
// Elke 5 minuten (en bij terugkomen in het tabblad) wordt gekeken of de gepubliceerde app andere
// bestanden heeft dan de geladen app. Zo ja: ververst de app vanzelf zodra je terugkomt in het
// tabblad, of meteen via de knop in de melding.
import { useEffect } from "react";
import { toast } from "sonner";

const assetsIn = (html: string) => new Set([...html.matchAll(/\/assets\/[\w.-]+\.js/g)].map((m) => m[0]));

function geladenAssets(): Set<string> {
  const s = new Set<string>();
  document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>("script[src],link[rel=modulepreload]").forEach((el) => {
    const u = (el as HTMLScriptElement).src || (el as HTMLLinkElement).href || "";
    const m = u.match(/\/assets\/[\w.-]+\.js/);
    if (m) s.add(m[0]);
  });
  return s;
}

export function VersieCheck() {
  useEffect(() => {
    if (import.meta.env.DEV) return;
    const geladen = geladenAssets();
    if (!geladen.size) return;
    let nieuw = false;
    let getoond = false;
    const check = async () => {
      if (nieuw) return;
      try {
        const html = await (await fetch("/", { cache: "no-store", credentials: "same-origin" })).text();
        const online = assetsIn(html);
        // Nieuwe versie = het startbestand (index-…js) van de gepubliceerde app is niet wat wij geladen hebben
        const start = [...online].filter((a) => /\/index-[\w-]+\.js$/.test(a));
        if (start.length ? !start.some((a) => geladen.has(a)) : online.size > 0 && ![...online].some((a) => geladen.has(a))) nieuw = true;
      } catch { /* offline: later opnieuw */ }
      if (nieuw && !getoond) {
        getoond = true;
        toast.info("Er is een nieuwe versie van de app.", {
          duration: Infinity,
          action: { label: "Nu vernieuwen", onClick: () => location.reload() },
        });
      }
    };
    const zicht = () => {
      if (document.visibilityState !== "visible") return;
      // Terug in het tabblad terwijl er een nieuwe versie klaarstaat: meteen verversen
      if (nieuw) { location.reload(); return; }
      void check();
    };
    const t = setInterval(() => void check(), 5 * 60 * 1000);
    void check();
    document.addEventListener("visibilitychange", zicht);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", zicht); };
  }, []);
  return null;
}
