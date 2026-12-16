import { VersieCheck } from "@/components/versie-check";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Camera, CheckCircle2, Flag, ChevronLeft, ChevronRight, CloudRain, Download, FileText, HelpCircle, Loader2, LogOut, MapPin, MessageSquarePlus, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-gate";
import { gereedFotoUrl, isDubbeleMelding, loadAll, loadGereed, loadWerkGereed, meldGereed, type GereedMelding, type GereedSoort } from "@/lib/store";
import { verkleinFoto } from "@/lib/foto";
import { datumLang } from "@/lib/werkbon";
import { downloadBlob, logoDataUrl, maakWerkplanPdf, werkplanBestandsnaam } from "@/lib/werkplan-pdf";
import { regentOp } from "@/components/weer-advies";
import { DEMO_MODE, DEMO_SCHILDER_EMAIL } from "@/lib/demo-mode";
import { isOefenModus } from "@/lib/oefen-modus";
const isVoorbeeld = () => DEMO_MODE || isOefenModus();
import { mailGereedAanProjectleider } from "@/lib/werkbon.functions";
import { leesWachtrij, verwerkWachtrij, zetInWachtrij, MAX_POGINGEN, type WachtendeMelding } from "@/lib/gereed-wachtrij";
import UrenView from "@/components/uren-view";
import FeedbackBalk from "@/components/feedback-balk";
import { FeedbackVenster } from "@/components/feedback-venster";
import { DagfotoHerinnering, InstallatieTip, Rondleiding, useRondleiding } from "@/components/schilder-hulp";
import { werkbonVoorWerk } from "@/lib/werkplan-gegevens";
import { werkplanMetAanpassingen } from "@/components/werkplan-venster";
import maasmondLogo from "@/assets/maasmond-logo.jpg";

// Eigen omgeving voor schilders, stoffeerders en onderaannemers: de eigen planning (lijst en agenda)
// met werkplannen, elke werkdag een dagfoto, één keer "werk gereed" als het hele werk klaar is, en de eigen uren. De database geeft hen ook alleen die gegevens.

type Rec = Record<string, unknown> & { id: string };
interface Regel { id: string; employeeId: string; date: string; startTime: string; endTime: string; status: string; projectId?: string }

const pad = (n: number) => String(n).padStart(2, "0");
const ds = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plus = (s: string, n: number) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return ds(d); };
const str = (x: unknown) => (x == null ? "" : String(x));

export default function SchilderApp({ employeeId, onTerug }: { employeeId?: string; onTerug?: () => void }) {
  const { user, signOut } = useAuth();
  const [laden, setLaden] = useState(true);
  const [traag, setTraag] = useState(false);
  const rondleiding = useRondleiding(!onTerug); // kantoor-voorbeeld: niet vanzelf openen
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackVersie, setFeedbackVersie] = useState(0);
  useEffect(() => {
    if (!laden) { setTraag(false); return; }
    const t = setTimeout(() => setTraag(true), 20000);
    return () => clearTimeout(t);
  }, [laden]);
  const [fout, setFout] = useState("");
  const [werken, setWerken] = useState<Map<string, Rec>>(new Map());
  const [mensen, setMensen] = useState<Map<string, string>>(new Map());
  const [mij, setMij] = useState<Rec | null>(null);
  const [planning, setPlanning] = useState<Regel[]>([]);
  const [eigenAgenda, setEigenAgenda] = useState<Regel[]>([]);
  const [instellingen, setInstellingen] = useState<Record<string, unknown>>({});
  const [gereed, setGereed] = useState<GereedMelding[]>([]); // dagfoto's
  const [werkGereed, setWerkGereed] = useState<GereedMelding[]>([]); // hele werk klaar
  const [tab, setTab] = useState<"planning" | "agenda" | "uren">("planning");
  const vandaag = ds(new Date());
  const van = plus(vandaag, -7), tot = plus(vandaag, 28);

  useEffect(() => {
    let weg = false;
    (async () => {
      try {
        // Oefenomgeving: zorg dat de voorbeeldschilder iets ingepland heeft
        if (isVoorbeeld() && (user?.email || "").toLowerCase() === DEMO_SCHILDER_EMAIL) {
          try { await (await import("@/lib/demo-planning-store")).zorgVoorDemoSchilderPlanning(); } catch { /* alleen voorbeelddata */ }
        }
        const d = await loadAll<Rec, Rec, Rec, Record<string, unknown>>();
        const email = (user?.email || "").toLowerCase();
        let ik = employeeId ? d.employees.find((e) => e.id === employeeId) : d.employees.find((e) => str(e.email).toLowerCase() === email && email);
        // Demo: het vaste schilder-account bekijkt de app als de eerste schilder uit de demogegevens
        if (!ik && isVoorbeeld() && email === DEMO_SCHILDER_EMAIL) ik = d.employees.find((e) => str(e.functie).toLowerCase() === "schilder");
        if (weg) return;
        if (!ik) { setFout("Je e-mailadres is nog niet gekoppeld aan een medewerker. Vraag de planning om je e-mailadres bij Medewerkers in te vullen."); return; }
        setMij(ik);
        setWerken(new Map(d.projects.map((p) => [p.id, p])));
        setMensen(new Map(d.employees.map((e) => [e.id, str(e.naam)])));
        setInstellingen(d.settings || {});
        const mijnRegels = (d.availability as unknown as Regel[]).filter((a) => a.employeeId === ik.id);
        setEigenAgenda(mijnRegels);
        setPlanning(mijnRegels.filter((a) => a.status === "Ingepland" && a.projectId));
        const [dag, klaar] = await Promise.all([loadGereed(van, tot), loadWerkGereed()]);
        setGereed(dag.filter((g) => g.soort === "dag" && g.employeeId === ik.id));
        setWerkGereed(klaar.filter((g) => g.employeeId === ik.id));
      } catch (e) {
        if (!weg) setFout(`Je planning kon niet worden geladen: ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        if (!weg) setLaden(false);
      }
    })();
    return () => { weg = true; };
  }, [employeeId, user?.email, van, tot]);

  // Projectleider: naam van de medewerker, anders de volledige naam bij de afkorting (Instellingen)
  const plNaam = useCallback((code: string) => {
    if (mensen.has(code)) return mensen.get(code)!;
    const namen = (instellingen.projectleiderNamen || {}) as Record<string, string>;
    const naam = namen[code] || namen[code.toUpperCase()];
    if (naam) return naam;
    return /^[A-Za-z.]{2,5}$/.test(code) || /s/.test(code) ? code : "";
  }, [instellingen, mensen]);
  const werkLabel = useCallback((id?: string | null) => {
    const p = id ? werken.get(id) : undefined;
    return p ? [str(p.werknummer), str(p.projectnaam)].filter(Boolean).join(" – ") : "";
  }, [werken]);
  const adresVan = (p?: Rec) => (p ? [str(p.straatObject) || str(p.adres), str(p.plaatsObject) || str(p.plaats)].filter(Boolean).join(", ") : "");

  // Per dag de ingeplande werken (afgelopen week alleen als er nog iets gereed gemeld moet worden)
  const dagen = useMemo(() => {
    const m = new Map<string, Regel[]>();
    planning.filter((a) => a.date >= van && a.date <= tot).sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
      .forEach((a) => { const k = `${a.date}|${a.projectId}`; if (![...(m.get(a.date) || [])].some((x) => `${x.date}|${x.projectId}` === k)) m.set(a.date, [...(m.get(a.date) || []), a]); });
    return [...m.entries()].filter(([d, l]) => d >= vandaag || l.some((a) => !gereed.some((g) => g.projectId === a.projectId && g.datum === d)));
  }, [planning, gereed, van, tot, vandaag]);

  // Regen op de plaats van het werk (per ingeplande dag)
  const [nat, setNat] = useState<Set<string>>(new Set());
  useEffect(() => {
    let weg = false;
    (async () => {
      const s = new Set<string>();
      for (const [d, l] of dagen) for (const a of l) {
        const p = werken.get(a.projectId!);
        const plaats = p ? (str(p.plaatsObject) || str(p.plaats)).trim() : "";
        if (plaats && d >= vandaag && (await regentOp(plaats, d))) s.add(`${a.projectId}|${d}`);
      }
      if (!weg) setNat(s);
    })();
    return () => { weg = true; };
  }, [dagen, werken, vandaag]);

  const [melden, setMelden] = useState<{ soort: GereedSoort; regel: Regel; foto: Blob | null; voorbeeld: string } | null>(null);
  const [opmerking, setOpmerking] = useState("");
  const [bezig, setBezig] = useState(false);
  const fotoInput = useRef<HTMLInputElement>(null);
  const [kiesVoor, setKiesVoor] = useState<Regel | null>(null);
  const kiesFoto = (r: Regel) => { setKiesVoor(r); fotoInput.current?.click(); };
  const fotoGekozen = async (f?: File | null) => {
    if (!f || !kiesVoor) return;
    const klein = await verkleinFoto(f);
    setOpmerking("");
    setMelden({ soort: "dag", regel: kiesVoor, foto: klein, voorbeeld: URL.createObjectURL(klein) });
    if (fotoInput.current) fotoInput.current.value = "";
  };
  const meldGereedWerk = (r: Regel) => { setOpmerking(""); setMelden({ soort: "gereed", regel: r, foto: null, voorbeeld: "" }); };
  // Dagfoto opslaan, of het hele werk gereed melden (dan krijgt de projectleider een e-mail)
  const meldEnMail = async (soort: GereedSoort, employeeId: string, projectId: string, datum: string, foto: Blob | null, opm: string) => {
    const g = await meldGereed(employeeId, projectId, datum, foto, opm, soort);
    if (soort === "dag") setGereed((cur) => [g, ...cur.filter((x) => !(x.projectId === g.projectId && x.datum === g.datum))]);
    else {
      setWerkGereed((cur) => [g, ...cur.filter((x) => x.projectId !== g.projectId)]);
      if (!isVoorbeeld()) void mailGereedAanProjectleider({ data: { gereedId: g.id } }).catch(() => { /* mail is een extraatje */ });
    }
    return g;
  };

  // Wachtrij: meldingen die door slecht bereik niet verstuurd konden worden, later automatisch opnieuw
  const [wachtend, setWachtend] = useState<WachtendeMelding[]>(() => leesWachtrij());
  const bezigMetWachtrij = useRef(false);
  const verwerk = useCallback(async () => {
    if (bezigMetWachtrij.current || !leesWachtrij().length || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    bezigMetWachtrij.current = true;
    try {
      let dubbel = false;
      const { over } = await verwerkWachtrij(async (m, foto) => {
        try { return await meldEnMail(m.soort || "dag", m.employeeId, m.projectId, m.datum, foto, m.opmerking); }
        catch (e) { if (await isDubbeleMelding(e)) { dubbel = true; return null; } throw e; }
      });
      setWachtend(over);
      // Was hij eerder al aangekomen? Dan de lijsten opnieuw ophalen
      if (dubbel && mij) {
        const [dag, klaar] = await Promise.all([loadGereed(van, tot), loadWerkGereed()]);
        setGereed(dag.filter((g) => g.soort === "dag" && g.employeeId === mij.id));
        setWerkGereed(klaar.filter((g) => g.employeeId === mij.id));
      }
    } finally { bezigMetWachtrij.current = false; }
  }, [mij, van, tot]);
  useEffect(() => {
    void verwerk();
    const opnieuw = () => void verwerk();
    window.addEventListener("online", opnieuw);
    const t = setInterval(opnieuw, 60000);
    return () => { window.removeEventListener("online", opnieuw); clearInterval(t); };
  }, [verwerk]);

  const bevestig = async () => {
    if (!melden || !mij) return;
    setBezig(true);
    const { soort, regel, foto, voorbeeld } = melden;
    const datum = soort === "gereed" ? vandaag : regel.date; // gereed = vandaag gemeld
    const sluit = () => { if (voorbeeld) URL.revokeObjectURL(voorbeeld); setMelden(null); };
    try {
      await meldEnMail(soort, mij.id, regel.projectId!, datum, foto, opmerking.trim());
      sluit();
    } catch (e) {
      if (await isDubbeleMelding(e)) { sluit(); toast(soort === "dag" ? "Er staat voor deze dag al een dagfoto." : "Dit werk was al gereed gemeld."); return; }
      // Geen bereik of een storing: foto bewaren en later automatisch versturen
      try {
        await zetInWachtrij({ soort, employeeId: mij.id, projectId: regel.projectId!, datum, opmerking: opmerking.trim(), foto });
        setWachtend(leesWachtrij());
        sluit();
      } catch (e2) {
        toast.error(e2 instanceof Error ? e2.message : String(e2));
      }
    } finally { setBezig(false); }
  };
  const toonFoto = async (g: GereedMelding) => {
    try { window.open(await gereedFotoUrl(g.fotoPad), "_blank", "noopener"); } catch { toast.error("Foto kon niet worden geopend."); }
  };

  // Werkbon schilder (pdf) voor elk werk van de komende twee weken
  const werkplanPdf = async (alleenWerk?: string) => {
    if (!mij) return;
    const t = plus(vandaag, 13);
    const eerste = new Map<string, string>();
    planning.filter((a) => (alleenWerk ? a.projectId === alleenWerk : a.date >= vandaag && a.date <= t)).sort((a, b) => a.date.localeCompare(b.date))
      .forEach((a) => { if (!eerste.has(a.projectId!)) eerste.set(a.projectId!, a.date); });
    const datum = (x: unknown) => (/^\d{4}-\d{2}-\d{2}/.test(str(x)) ? str(x).slice(0, 10) : "");
    const lijst = [...eerste.keys()].map((pid) => werkplanMetAanpassingen(werkbonVoorWerk(pid, planning, (id) => (id === mij.id ? str(mij.naam) : ""), () => {
      const p = werken.get(pid);
      return { werk: str(p?.projectnaam), werknummer: str(p?.werknummer), opdrachtgever: str(p?.opdrachtgever), adres: adresVan(p),
        projectleider: p ? plNaam(str(p.projectleider)) : "", opmerking: str(p?.opmerkingen), startdatum: datum(p?.startdatum), opleverdatum: datum(p?.afloopdatum), omschrijving: str(p?.projectnaam) };
    }, str(mij.naam)), werken.get(pid)?.werkplan as Record<string, unknown> | undefined));
    if (!lijst.length) { toast("Je bent de komende twee weken nog nergens ingepland."); return; }
    const bestand = alleenWerk ? `Werkplan ${str(werken.get(alleenWerk)?.werknummer) || "werk"}.pdf` : werkplanBestandsnaam(str(mij.naam), vandaag, t);
    downloadBlob(maakWerkplanPdf(lijst, await logoDataUrl(maasmondLogo)), bestand);
  };

  // Omschrijving: uit het werkplan als die daar is aangepast, anders de naam van het werk
  const omschrijvingVan = (p?: Rec) => (p ? str((p.werkplan as Record<string, unknown> | undefined)?.omschrijving) || str(p.projectnaam) : "");
  const plaatsVan = (p?: Rec) => (p ? str(p.plaatsObject) || str(p.plaats) : "");

  // Agenda: maandoverzicht van alle dagen waarop je ingepland staat
  const [maand, setMaand] = useState(() => vandaag.slice(0, 7));
  const [gekozenDag, setGekozenDag] = useState(vandaag);
  const perDag = useMemo(() => {
    const m = new Map<string, Regel[]>();
    [...planning].sort((a, b) => a.startTime.localeCompare(b.startTime)).forEach((a) => {
      const l = m.get(a.date) || [];
      if (!l.some((x) => x.projectId === a.projectId)) m.set(a.date, [...l, a]);
    });
    return m;
  }, [planning]);
  const maandDagen = useMemo(() => {
    const eerste = new Date(maand + "-01T12:00:00");
    const start = new Date(eerste); start.setDate(1 - ((eerste.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return ds(d); });
  }, [maand]);
  const schuifMaand = (n: number) => { const d = new Date(maand + "-01T12:00:00"); d.setMonth(d.getMonth() + n); setMaand(ds(d).slice(0, 7)); };

  // Eén werk op één dag: werknummer, datum, omschrijving, adres, werkplan en gereed melden
  // Werken van vandaag waar nog geen dagfoto van is (en die nog niet helemaal klaar zijn)
  const zonderDagfoto = (dagen.find(([d]) => d === vandaag)?.[1] || []).filter((a) =>
    !gereed.some((x) => x.projectId === a.projectId && x.datum === vandaag)
    && !wachtend.some((x) => (x.soort || "dag") === "dag" && x.projectId === a.projectId && x.datum === vandaag)
    && !werkGereed.some((x) => x.projectId === a.projectId));

  const kaart = (a: Regel, datum: string) => {
    const p = werken.get(a.projectId!);
    const adres = adresVan(p);
    const g = gereed.find((x) => x.projectId === a.projectId && x.datum === datum);
    const w = !g && wachtend.find((x) => (x.soort || "dag") === "dag" && x.projectId === a.projectId && x.datum === datum);
    const klaar = werkGereed.find((x) => x.projectId === a.projectId);
    const klaarWacht = !klaar && wachtend.find((x) => x.soort === "gereed" && x.projectId === a.projectId);
    const regen = nat.has(`${a.projectId}|${datum}`);
    return <article key={a.id} className="bg-white rounded-lg border border-[rgba(15,23,42,0.06)] p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-[#23272F]">{p ? str(p.projectnaam) || "Werk" : "Werk"}</h3>
        <span className="text-sm tabular-nums text-[#5F6673] whitespace-nowrap">{a.startTime}–{a.endTime}</span>
      </div>
      <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        {p && str(p.werknummer) && <><dt className="text-[#5F6673]">Werknummer</dt><dd className="text-[#23272F] font-semibold tabular-nums">{str(p.werknummer)}</dd></>}
        <dt className="text-[#5F6673]">Datum</dt><dd className="text-[#23272F]">{datumLang(datum)}</dd>
        {p && omschrijvingVan(p) && <><dt className="text-[#5F6673]">Omschrijving</dt><dd className="text-[#23272F]">{omschrijvingVan(p)}</dd></>}
        {p && str(p.opdrachtgever) && <><dt className="text-[#5F6673]">Opdrachtgever</dt><dd className="text-[#23272F]">{str(p.opdrachtgever)}</dd></>}
        {p && plNaam(str(p.projectleider)) && <><dt className="text-[#5F6673]">Projectleider</dt><dd className="text-[#23272F]">{plNaam(str(p.projectleider))}</dd></>}
      </dl>
      {adres && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adres)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-[#1E3A7B]"><MapPin className="w-4 h-4 shrink-0" />{adres}</a>}
      {p && str(p.opmerkingen) && <p className="text-sm text-[#23272F] whitespace-pre-wrap bg-[#F4F6F9] rounded-[10px] px-3 py-2">{str(p.opmerkingen)}</p>}
      {regen && <p className="text-sm text-[#7A4A00] bg-[#FEF3DC] rounded-[10px] px-3 py-2 flex items-center gap-1.5"><CloudRain className="w-4 h-4" aria-hidden="true" />Let op: het regent deze dag.</p>}
      <button onClick={() => void werkplanPdf(a.projectId)} className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#1E3A7B] border border-[#1E3A7B]/30 bg-white hover:bg-[#F4F6F9] rounded-[10px] px-3 py-2.5">
        <FileText className="w-4 h-4" />Werkplan (pdf)
      </button>
      {w ? <div className={`w-full text-sm rounded-[10px] px-3 py-2.5 ${w.pogingen >= MAX_POGINGEN ? "text-[#A42A1E] bg-[#FCE1DC]" : "text-[#7A4A00] bg-[#FEF3DC]"}`}>
          {w.pogingen >= MAX_POGINGEN
            ? <>Gereedmelding kon niet worden verstuurd ({w.laatsteFout || "onbekende fout"}). <button onClick={() => kiesFoto(a)} className="font-semibold underline">Opnieuw melden</button></>
            : <>Dagfoto bewaard op je telefoon. Hij wordt automatisch verstuurd zodra er weer verbinding is.</>}
        </div>
        : g ? <button onClick={() => void toonFoto(g)} className="w-full flex items-center gap-2 text-sm text-[#16774A] bg-[#D9F4E5] rounded-[10px] px-3 py-2.5 text-left">
          <CheckCircle2 className="w-5 h-5 shrink-0" />Dagfoto gemaakt om {new Date(g.tijd).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })} · bekijken
        </button>
        : datum <= vandaag && !onTerug && <button onClick={() => kiesFoto(a)} className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#E0402F] hover:bg-[#C73526] rounded-[10px] px-3 py-3">
          <Camera className="w-5 h-5" />Dagfoto maken (einde van de dag)
        </button>}
      {klaar ? <p className="w-full flex items-center gap-2 text-sm text-[#16774A] bg-[#D9F4E5] rounded-[10px] px-3 py-2.5">
          <Flag className="w-5 h-5 shrink-0" />Werk gereed gemeld op {new Date(klaar.tijd).toLocaleDateString("nl-NL", { day: "numeric", month: "long" })}
        </p>
        : klaarWacht ? (klaarWacht.pogingen >= MAX_POGINGEN
          ? <div className="w-full text-sm text-[#A42A1E] bg-[#FCE1DC] rounded-[10px] px-3 py-2.5">Gereedmelding kon niet worden verstuurd ({klaarWacht.laatsteFout || "onbekende fout"}). {!onTerug && <button onClick={() => meldGereedWerk(a)} className="font-semibold underline">Opnieuw melden</button>}</div>
          : <p className="w-full text-sm text-[#7A4A00] bg-[#FEF3DC] rounded-[10px] px-3 py-2.5">Gereedmelding bewaard op je telefoon. Hij wordt automatisch verstuurd zodra er weer verbinding is.</p>)
        : datum <= vandaag && !onTerug && <button onClick={() => meldGereedWerk(a)} className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#16774A] border border-[#16774A]/40 bg-white hover:bg-[#F2FBF6] rounded-[10px] px-3 py-2.5">
          <Flag className="w-4 h-4" />Werk is helemaal klaar: gereed melden
        </button>}
      {onTerug && datum <= vandaag && !g && !klaar && <p className="text-xs text-[#5F6673]">Voorbeeld: hier ziet de medewerker de knoppen "Dagfoto maken" en "Werk is helemaal klaar: gereed melden".</p>}
    </article>;
  };

  const paginaNaam = tab === "planning" ? "Mijn planning" : tab === "agenda" ? "Agenda" : "Uren";
  return <div className="min-h-screen bg-[#EEF1F5]" style={{ fontFamily: "var(--font-ui)" }}>
    {!onTerug&&<VersieCheck />}
    {rondleiding.open && !laden && <Rondleiding onSluit={rondleiding.sluiten} />}
    {feedbackOpen && <FeedbackVenster pagina={paginaNaam} onSluit={() => setFeedbackOpen(false)} onVerstuurd={() => setFeedbackVersie((v) => v + 1)} />}
    <header className="bg-white border-b border-[rgba(15,23,42,0.06)] sticky top-0 z-10">
      <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
        {onTerug && <button onClick={onTerug} className="p-1.5 rounded-[10px] text-[#5F6673] hover:bg-[#F2F4F7]" aria-label="Terug naar de planning"><ArrowLeft className="w-5 h-5" /></button>}
        <img src={maasmondLogo} alt="Maasmond" className="h-7 w-auto" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[#23272F] truncate">{mij ? str(mij.naam) : "Mijn planning"}</p>
          {onTerug && <p className="text-xs text-[#5F6673]">Zo ziet deze schilder de app</p>}
        </div>
        <button onClick={() => setFeedbackOpen(true)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sm font-medium text-[#1E3A7B] bg-[#E8EDF7] hover:bg-[#DCE4F3]"><MessageSquarePlus className="w-4 h-4" />Feedback</button>
        <button onClick={rondleiding.openen} className="flex items-center gap-1.5 text-sm text-[#5F6673] hover:text-[#23272F]" aria-label="Uitleg"><HelpCircle className="w-4 h-4" /><span className="hidden sm:inline">Uitleg</span></button>
        {!onTerug && <button onClick={() => void signOut()} className="flex items-center gap-1.5 text-sm text-[#5F6673] hover:text-[#23272F]"><LogOut className="w-4 h-4" />Uitloggen</button>}
      </div>
      <div className="max-w-2xl mx-auto px-4 pb-2 flex gap-1">
        {(["planning", "agenda", "uren"] as const).map((t) => <button key={t} onClick={() => setTab(t)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium ${tab === t ? "bg-[#1E3A7B] text-white" : "text-[#5F6673] hover:bg-[#F2F4F7]"}`}>{t === "planning" ? "Mijn planning" : t === "agenda" ? "Agenda" : "Uren"}</button>)}
      </div>
    </header>
    {isOefenModus() && <div className="max-w-2xl mx-auto px-4 pt-3"><p className="text-sm text-[#7A4A00] bg-[#FEF3DC] rounded-[10px] px-3 py-2.5">Oefenomgeving: dit zijn voorbeeldwerken. Probeer gerust een dagfoto of gereedmelding; er gaat niets naar de echte planning en er worden geen e-mails verstuurd.</p></div>}
    <div className="max-w-2xl mx-auto"><FeedbackBalk key={feedbackVersie} pagina={paginaNaam} kantoor={false} /></div>

    <main className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      {laden && <p className="py-10 flex items-center justify-center gap-2 text-sm text-[#5F6673]"><Loader2 className="w-4 h-4 animate-spin" />Planning laden…</p>}
      {laden && traag && <p className="bg-white rounded-lg p-4 text-sm text-[#A42A1E]">Het laden duurt erg lang. Controleer je internetverbinding en ververs de pagina. Blijft dit gebeuren, stuur dan een schermafbeelding van dit bericht naar de planning. (Stap: planning ophalen)</p>}
      {!laden && fout && <p className="bg-white rounded-lg p-4 text-sm text-[#A42A1E]">{fout}</p>}

      {!laden && !fout && tab === "planning" && <>
        {!onTerug && <InstallatieTip />}
        {!onTerug && <DagfotoHerinnering ontbreekt={zonderDagfoto.length} werkNaam={werkLabel(zonderDagfoto[0]?.projectId)} onMaakFoto={() => zonderDagfoto[0] && kiesFoto(zonderDagfoto[0])} />}
        <div className="flex justify-end">
          <button onClick={() => void werkplanPdf()} className="px-3 py-2 text-sm rounded-[10px] border border-[rgba(15,23,42,0.12)] bg-white text-[#23272F] flex items-center gap-1.5"><Download className="w-4 h-4" />Alle werkplannen (2 weken)</button>
        </div>
        {dagen.length === 0 && <p className="bg-white rounded-lg p-6 text-center text-sm text-[#5F6673]">Je bent de komende weken nog nergens ingepland.</p>}
        {dagen.map(([datum, regels]) => <section key={datum} className="space-y-2">
          <h2 className={`text-sm font-semibold ${datum === vandaag ? "text-[#E0402F]" : "text-[#23272F]"}`}>{datum === vandaag ? "Vandaag – " : ""}{datumLang(datum)}</h2>
          {regels.map((a) => kaart(a, datum))}
        </section>)}
      </>}

      {!laden && !fout && tab === "agenda" && <>
        <div className="bg-white rounded-lg border border-[rgba(15,23,42,0.06)] p-3">
          <div className="flex items-center justify-between mb-2">
            <button onClick={() => schuifMaand(-1)} className="p-2 rounded-[10px] text-[#5F6673] hover:bg-[#F2F4F7]" aria-label="Vorige maand"><ChevronLeft className="w-5 h-5" /></button>
            <h2 className="text-base font-semibold text-[#23272F] capitalize">{new Date(maand + "-01T12:00:00").toLocaleDateString("nl-NL", { month: "long", year: "numeric" })}</h2>
            <button onClick={() => schuifMaand(1)} className="p-2 rounded-[10px] text-[#5F6673] hover:bg-[#F2F4F7]" aria-label="Volgende maand"><ChevronRight className="w-5 h-5" /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#5F6673] mb-1">
            {["ma", "di", "wo", "do", "vr", "za", "zo"].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {maandDagen.map((d) => {
              const l = perDag.get(d) || [];
              const andereMaand = d.slice(0, 7) !== maand;
              return <button key={d} onClick={() => setGekozenDag(d)} aria-label={`${datumLang(d)}${l.length ? `, ${l.length} werk` : ""}`}
                className={`min-h-[64px] min-w-0 rounded-[10px] p-1 text-left flex flex-col gap-0.5 border ${d === gekozenDag ? "border-[#1E3A7B] ring-1 ring-[#1E3A7B]" : "border-transparent"} ${l.length ? "bg-[#E5ECF8]" : "bg-[#F7F8FA]"} ${andereMaand ? "opacity-40" : ""}`}>
                <span className={`text-xs tabular-nums ${d === vandaag ? "font-bold text-[#E0402F]" : "text-[#23272F]"}`}>{Number(d.slice(8))}</span>
                {l.slice(0, 2).map((a) => { const p = werken.get(a.projectId!); return <span key={a.id} className="text-[10px] leading-tight text-[#1E3A7B] font-semibold truncate w-full">{plaatsVan(p) || "Werk"}<span className="block font-normal text-[#5F6673] truncate tabular-nums">{str(p?.werknummer)}</span></span>; })}
                {l.length > 2 && <span className="text-[10px] text-[#5F6673]">+{l.length - 2}</span>}
              </button>;
            })}
          </div>
        </div>
        <section className="space-y-2">
          <h2 className={`text-sm font-semibold ${gekozenDag === vandaag ? "text-[#E0402F]" : "text-[#23272F]"}`}>{gekozenDag === vandaag ? "Vandaag – " : ""}{datumLang(gekozenDag)}</h2>
          {(perDag.get(gekozenDag) || []).length === 0
            ? <p className="bg-white rounded-lg p-4 text-sm text-[#5F6673]">Op deze dag sta je nergens ingepland.</p>
            : (perDag.get(gekozenDag) || []).map((a) => kaart(a, gekozenDag))}
        </section>
      </>}

      {!laden && !fout && tab === "uren" && mij && <div>
        <UrenView eigen employees={[{ id: mij.id, naam: str(mij.naam), afdeling: str(mij.afdeling), contractUren: Number(mij.contractUren) || undefined }]} availability={eigenAgenda} werkNaam={werkLabel}
          zoekWerken={(q) => [...werken.values()].filter((p) => `${str(p.werknummer)} ${str(p.projectnaam)}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8).map((p) => ({ id: p.id, label: werkLabel(p.id) }))} />
      </div>}
    </main>

    <input ref={fotoInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void fotoGekozen(e.target.files?.[0])} />

    {melden && <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center" onClick={() => !bezig && setMelden(null)}>
      <div role="dialog" aria-label={melden.soort === "dag" ? "Dagfoto" : "Werk gereed melden"} onClick={(e) => e.stopPropagation()} className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-lg p-4 space-y-3 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#23272F]">{melden.soort === "dag" ? "Dagfoto" : "Werk gereed melden"}</h2>
          <button onClick={() => setMelden(null)} disabled={bezig} className="p-1 text-[#5F6673]" aria-label="Sluiten"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-sm text-[#5F6673]">{werkLabel(melden.regel.projectId)}{melden.soort === "dag" ? ` · ${datumLang(melden.regel.date)}` : ""}</p>
        {melden.soort === "dag" ? <>
          <img src={melden.voorbeeld} alt="Foto van het werk" className="w-full max-h-[50vh] object-contain rounded-[10px] bg-[#F4F6F9]" />
          <button onClick={() => kiesFoto(melden.regel)} disabled={bezig} className="text-sm text-[#1E3A7B] font-semibold">Andere foto kiezen</button>
        </> : <p className="text-sm text-[#23272F] bg-[#F4F6F9] rounded-[10px] px-3 py-2.5">Is het hele werk klaar? De projectleider krijgt dan een e-mail. Meld alleen gereed als er niets meer gedaan hoeft te worden.</p>}
        <label className="block text-sm text-[#5F6673]">Opmerking (niet verplicht)
          <input value={opmerking} onChange={(e) => setOpmerking(e.target.value)} placeholder={melden.soort === "dag" ? "Bijv. tweede laag morgen" : "Bijv. nog één deur bijwerken"} className="w-full mt-1 px-3 py-2 text-sm border border-[rgba(15,23,42,0.15)] rounded-[10px] text-[#23272F] outline-none focus:border-[#1E3A7B]" />
        </label>
        <button onClick={() => void bevestig()} disabled={bezig} className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1E3A7B] hover:bg-[#172E63] rounded-[10px] px-3 py-3 disabled:opacity-60">
          {bezig ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}{melden.soort === "dag" ? "Dagfoto opslaan" : "Werk gereed melden"}
        </button>
      </div>
    </div>}
  </div>;
}
