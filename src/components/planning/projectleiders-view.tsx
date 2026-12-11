// Overzicht per projectleider: alles wat één projectleider nodig heeft op één scherm.
// Nog in te plannen, loopt achter, lopende werken en te factureren — zonder langs drie schermen te gaan.
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth-gate";
import { Project, Employee, AvailEntry, TODAY_STR, fmtDate, plName, projectleiderKey, getAllAfds, geplandPct, regioVan } from "./basis";

type Rij = { p: Project; extra?: string; toon?: "rood" | "oranje" | "grijs" };

const STIJL: Record<NonNullable<Rij["toon"]>, string> = {
  rood: "bg-[#FCE1DC] text-[#A42A1E]",
  oranje: "bg-[#FDEFD3] text-[#8A5300]",
  grijs: "bg-[#ECEFF4] text-[#475569]",
};

export function ProjectleidersView({ projects, employees, availability, laatsteImport = "", onOpenProject, onPlan }: {
  projects: Project[]; employees: Employee[]; availability: AvailEntry[]; laatsteImport?: string;
  onOpenProject: (p: Project) => void; onPlan?: (p: Project) => void;
}) {
  const { user } = useAuth();
  // Eén naam per projectleider, met het aantal lopende werken
  const opties = useMemo(() => {
    const m = new Map<string, { naam: string; n: number }>();
    projects.forEach((p) => {
      const k = projectleiderKey(p, employees); if (!k) return;
      const cur = m.get(k) || { naam: plName(p, employees), n: 0 };
      if (p.status !== "Gefactureerd") cur.n++;
      m.set(k, cur);
    });
    return [...m].map(([value, v]) => ({ value, label: v.naam, n: v.n })).sort((a, b) => a.label.localeCompare(b.label, "nl"));
  }, [projects, employees]);
  // Standaard: de ingelogde gebruiker zelf (als die projectleider is), anders de eerste
  const eigen = useMemo(() => {
    const mail = (user?.email || "").toLowerCase();
    const e = employees.find((x) => (x.email || "").toLowerCase() === mail);
    if (!e) return "";
    return opties.find((o) => o.label.toLowerCase() === e.naam.toLowerCase())?.value || "";
  }, [user?.email, employees, opties]);
  const [keuze, setKeuze] = useState("");
  const pl = keuze || eigen || opties[0]?.value || "";

  const data = useMemo(() => {
    const mijn = projects.filter((p) => projectleiderKey(p, employees) === pl);
    const gepland = new Set(availability.filter((a) => a.projectId && a.status === "Ingepland").map((a) => a.projectId!));
    const nog: Rij[] = mijn
      .filter((p) => String(p.statusExcel || "").trim().toUpperCase() === "O" && (!laatsteImport || p.laatsteImport === laatsteImport) && !gepland.has(p.id))
      .map((p) => ({ p, extra: p.afloopdatum ? `deadline ${fmtDate(p.afloopdatum)}` : "", toon: "grijs" as const }));
    const achter: Rij[] = []; const lopend: Rij[] = [];
    mijn.forEach((p) => {
      if (p.status === "Afgerond" || p.status === "Gefactureerd") return;
      const gp = geplandPct(p, availability, TODAY_STR);
      const verschil = gp === null ? null : (p.gereedPct ?? 0) - gp;
      if (verschil !== null && verschil < -5 && gp! > 0) achter.push({ p, extra: `${p.gereedPct ?? 0}% gereed, planning ${gp}%`, toon: verschil < -20 ? "rood" : "oranje" });
      else if (gepland.has(p.id) || p.status === "In uitvoering") lopend.push({ p, extra: gp === null ? p.status : `${p.gereedPct ?? 0}% gereed`, toon: "grijs" });
    });
    const fact: Rij[] = mijn.filter((p) => p.status === "Afgerond").map((p) => ({ p, extra: p.aanneemsom ? p.aanneemsom.toLocaleString("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }) : "afgerond", toon: "grijs" as const }));
    return { nog, achter, lopend, fact };
  }, [projects, employees, availability, pl, laatsteImport]);

  const Blok = ({ titel, rijen, leeg, plannen }: { titel: string; rijen: Rij[]; leeg: string; plannen?: boolean }) =>
    <section className="bg-white rounded-lg border border-[rgba(15,23,42,0.06)] overflow-hidden">
      <h2 className="px-4 py-3 border-b border-[rgba(15,23,42,0.06)] text-sm font-semibold text-[#23272F]">{titel} <span className="font-normal text-[#5F6673]">({rijen.length})</span></h2>
      <div className="divide-y divide-[rgba(15,23,42,0.05)] max-h-80 overflow-y-auto">
        {rijen.length === 0 && <p className="px-4 py-4 text-sm text-[#5F6673]">{leeg}</p>}
        {rijen.slice(0, 100).map(({ p, extra, toon }) => <div key={p.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-[#F8F9FB]">
          <button onClick={() => onOpenProject(p)} className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-[#23272F] truncate">{p.werknummer ? `${p.werknummer} – ` : ""}{p.projectnaam}</p>
            <p className="text-xs text-[#5F6673] truncate">{[getAllAfds(p).join(", "), regioVan(p), p.plaatsObject || p.plaats].filter(Boolean).join(" · ")}</p>
          </button>
          {extra && <span className={`px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${STIJL[toon || "grijs"]}`}>{extra}</span>}
          {plannen && onPlan && <button onClick={() => onPlan(p)} className="px-2.5 py-1 rounded-md bg-[#1E3A7B] text-white text-xs font-semibold flex-shrink-0 hover:bg-[#172E63]">Inplannen</button>}
        </div>)}
        {rijen.length > 100 && <p className="px-4 py-2 text-xs text-[#5F6673]">En nog {rijen.length - 100} werken.</p>}
      </div>
    </section>;

  return <div className="p-4 md:p-6 space-y-4 md:space-y-5">
    <div className="flex items-end justify-between gap-3 flex-wrap">
      <div>
        <h1 className="text-[26px] md:text-[30px] leading-[32px] md:leading-[38px] font-semibold text-[#23272F]">Projectleiders</h1>
        <p className="text-[#5F6673] text-xs md:text-sm">Alles van één projectleider op één scherm</p>
      </div>
      <select value={pl} onChange={(e) => setKeuze(e.target.value)} aria-label="Kies projectleider"
        className="py-2 px-3 text-sm rounded-[10px] border border-[#1E3A7B] bg-[#EEF1F5] font-semibold text-[#23272F] min-w-56">
        {opties.map((o) => <option key={o.value} value={o.value}>{o.label} ({o.n})</option>)}
      </select>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {([["Nog in te plannen", data.nog.length, "#1E3A7B"], ["Loopt achter", data.achter.length, "#E0402F"], ["Lopend", data.lopend.length, "#26A69A"], ["Te factureren", data.fact.length, "#E08A12"]] as const).map(([l, n, c]) =>
        <div key={l} className="mm-kaart p-4"><p className="text-[28px] leading-8 font-semibold" style={{ color: c }}>{n}</p><p className="text-xs text-[#5F6673]">{l}</p></div>)}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Blok titel="Nog in te plannen (status O)" rijen={data.nog} leeg="Alles met status O is ingepland." plannen />
      <Blok titel="Loopt achter op de planning" rijen={data.achter} leeg="Niets loopt achter. Vul bij een werk onder Planning in hoeveel % klaar is." />
      <Blok titel="Lopende werken" rijen={data.lopend} leeg="Geen lopende werken." />
      <Blok titel="Te factureren (afgerond)" rijen={data.fact} leeg="Niets te factureren." />
    </div>
  </div>;
}
