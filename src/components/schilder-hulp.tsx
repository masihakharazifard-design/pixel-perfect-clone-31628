import { useEffect, useState } from "react";
import { Bell, BellOff, Camera, CalendarDays, Flag, Smartphone, X } from "lucide-react";

// Hulp voor schilders: rondleiding, "op je beginscherm zetten" en de herinnering voor de dagfoto.

const lees = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const schrijf = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* geen opslag */ } };

// ===== Rondleiding bij de eerste keer =====
const UITLEG_KEY = "maasmond-schilder-uitleg-gezien";
const STAPPEN = [
  { icoon: CalendarDays, titel: "Je planning", tekst: "Onder Mijn planning staat per dag waar je werkt: werknummer, omschrijving, adres en projectleider. Tik op het adres voor de route en op Werkplan voor de pdf. Onder Agenda zie je de hele maand." },
  { icoon: Camera, titel: "Elke werkdag een dagfoto", tekst: "Maak aan het eind van elke werkdag een foto van het werk met de rode knop Dagfoto maken. Je projectleider ziet zo hoe het werk vordert." },
  { icoon: Flag, titel: "Gereed melden als het werk klaar is", tekst: "Is het hele werk af? Tik dan één keer op Werk is helemaal klaar: gereed melden. Je projectleider krijgt daar direct bericht van." },
];

export function useRondleiding(vanzelf = true) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (vanzelf && !lees(UITLEG_KEY)) setOpen(true); }, [vanzelf]);
  return { open, openen: () => setOpen(true), sluiten: () => { schrijf(UITLEG_KEY, "1"); setOpen(false); } };
}

export function Rondleiding({ onSluit }: { onSluit: () => void }) {
  const [stap, setStap] = useState(0);
  const s = STAPPEN[stap];
  const Icoon = s.icoon;
  const laatste = stap === STAPPEN.length - 1;
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="uitleg-titel">
      <div className="w-full max-w-sm bg-white rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <span className="w-10 h-10 rounded-full bg-[#E8EDF7] text-[#1E3A7B] flex items-center justify-center shrink-0"><Icoon className="w-5 h-5" /></span>
          <button onClick={onSluit} className="p-1.5 rounded-lg text-[#5F6673] hover:bg-[#F2F4F7]" aria-label="Uitleg sluiten"><X className="w-5 h-5" /></button>
        </div>
        <div>
          <p className="text-xs text-[#5F6673]">Stap {stap + 1} van {STAPPEN.length}</p>
          <h2 id="uitleg-titel" className="text-base font-semibold text-[#23272F] mt-0.5">{s.titel}</h2>
          <p className="text-sm text-[#3B4250] mt-2 leading-relaxed">{s.tekst}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 flex-1" aria-hidden="true">
            {STAPPEN.map((_, i) => <span key={i} className={`h-1.5 rounded-full ${i === stap ? "w-5 bg-[#1E3A7B]" : "w-1.5 bg-[#CBD2DE]"}`} />)}
          </div>
          {stap > 0 && <button onClick={() => setStap(stap - 1)} className="px-3 py-2 text-sm rounded-[10px] text-[#5F6673] hover:bg-[#F2F4F7]">Vorige</button>}
          <button onClick={() => (laatste ? onSluit() : setStap(stap + 1))} className="px-4 py-2 text-sm font-semibold rounded-[10px] bg-[#1E3A7B] text-white">{laatste ? "Aan de slag" : "Volgende"}</button>
        </div>
      </div>
    </div>
  );
}

// ===== Op het beginscherm zetten =====
const INSTALL_KEY = "maasmond-installatietip-weg";
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const isAlsApp = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
const isIphone = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

export function InstallatieTip() {
  const [weg, setWeg] = useState(true);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  useEffect(() => {
    setWeg(isAlsApp() || !!lees(INSTALL_KEY));
    const vang = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPrompt); };
    window.addEventListener("beforeinstallprompt", vang);
    return () => window.removeEventListener("beforeinstallprompt", vang);
  }, []);
  if (weg) return null;
  const sluit = () => { schrijf(INSTALL_KEY, "1"); setWeg(true); };
  return (
    <div className="bg-white rounded-lg p-4 flex gap-3 items-start">
      <Smartphone className="w-5 h-5 text-[#1E3A7B] shrink-0 mt-0.5" />
      <div className="flex-1 text-sm text-[#23272F] space-y-2">
        <p className="font-semibold">Zet de app op je beginscherm</p>
        {prompt
          ? <button onClick={async () => { await prompt.prompt(); const r = await prompt.userChoice; if (r.outcome === "accepted") sluit(); setPrompt(null); }}
              className="px-3 py-2 rounded-[10px] bg-[#1E3A7B] text-white font-semibold">Op beginscherm zetten</button>
          : isIphone()
            ? <p className="text-[#5F6673]">Tik onderaan in Safari op de knop Delen (vierkantje met pijl omhoog) en kies Zet op beginscherm.</p>
            : <p className="text-[#5F6673]">Open het menu van je browser (drie puntjes) en kies App installeren of Toevoegen aan startscherm.</p>}
      </div>
      <button onClick={sluit} className="p-1 rounded-lg text-[#5F6673] hover:bg-[#F2F4F7]" aria-label="Tip sluiten"><X className="w-4 h-4" /></button>
    </div>
  );
}

// ===== Herinnering dagfoto =====
const HERINNER_KEY = "maasmond-dagfoto-herinnering";
export const HERINNER_UUR = 16; // 16:00

const kanMelden = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;

async function toonMelding(titel: string, tekst: string) {
  try {
    const reg = (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js"));
    await reg.showNotification(titel, { body: tekst, icon: "/icon-192.png", badge: "/icon-192.png", tag: "dagfoto" });
  } catch { /* melding lukt niet: de balk in de app blijft staan */ }
}

/**
 * Balk "vergeet je dagfoto niet" vanaf 15:30 zolang er vandaag nog een dagfoto ontbreekt,
 * plus (als de schilder dat aanzet) een melding op de telefoon om 16:00 zolang de app open staat.
 */
export function DagfotoHerinnering({ ontbreekt, werkNaam, onMaakFoto }: { ontbreekt: number; werkNaam: string; onMaakFoto: () => void }) {
  const [nu, setNu] = useState(() => new Date());
  const [aan, setAan] = useState(false);
  useEffect(() => { setAan(lees(HERINNER_KEY) === "aan" && kanMelden() && Notification.permission === "granted"); }, []);
  useEffect(() => { const t = setInterval(() => setNu(new Date()), 60000); return () => clearInterval(t); }, []);

  // Melding om 16:00 (alleen als de app open staat of op de achtergrond draait)
  useEffect(() => {
    if (!aan || ontbreekt === 0) return;
    const doel = new Date(); doel.setHours(HERINNER_UUR, 0, 0, 0);
    const wacht = doel.getTime() - Date.now();
    const vandaag = doel.toISOString().slice(0, 10);
    if (lees(HERINNER_KEY + "-gemeld") === vandaag) return;
    const stuur = () => { schrijf(HERINNER_KEY + "-gemeld", vandaag); void toonMelding("Vergeet je dagfoto niet", `Maak voor je weggaat een foto van ${werkNaam || "het werk"}.`); };
    if (wacht <= 0) { if (new Date().getHours() < 20) stuur(); return; }
    const t = setTimeout(stuur, wacht);
    return () => clearTimeout(t);
  }, [aan, ontbreekt, werkNaam]);

  const zetAan = async () => {
    if (!kanMelden()) return;
    const p = await Notification.requestPermission();
    if (p === "granted") { schrijf(HERINNER_KEY, "aan"); setAan(true); try { await navigator.serviceWorker.register("/sw.js"); } catch { /* */ } }
  };
  const zetUit = () => { schrijf(HERINNER_KEY, null); setAan(false); };

  const laat = nu.getHours() * 60 + nu.getMinutes() >= 15 * 60 + 30;
  return (
    <div className="space-y-2">
      {ontbreekt > 0 && laat && (
        <div className="bg-[#FCE1DC] text-[#A42A1E] rounded-lg p-3 flex items-center gap-3 text-sm">
          <Camera className="w-5 h-5 shrink-0" />
          <p className="flex-1">Vergeet je dagfoto niet{ontbreekt > 1 ? ` (${ontbreekt} werken)` : ""}.</p>
          <button onClick={onMaakFoto} className="px-3 py-1.5 rounded-[10px] bg-[#E0402F] text-white font-semibold">Foto maken</button>
        </div>
      )}
      {kanMelden() && (aan
        ? <button onClick={zetUit} className="text-xs text-[#5F6673] flex items-center gap-1.5 hover:text-[#23272F]"><BellOff className="w-3.5 h-3.5" />Herinnering om {HERINNER_UUR}:00 uitzetten</button>
        : <button onClick={() => void zetAan()} className="text-xs text-[#1E3A7B] font-semibold flex items-center gap-1.5 hover:underline"><Bell className="w-3.5 h-3.5" />Herinner mij om {HERINNER_UUR}:00 aan de dagfoto</button>)}
    </div>
  );
}
