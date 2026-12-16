// Openstaande werken: zelfstandige, gememoiseerde querycomponent.
// Voert zelf de query uit (search, debounce, afdelingen, offset/limit) zodat een
// wijziging in het planning-grid (hover, drag, celklik, tijd) hier niets herberekent.
import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import type { OpenProjectsProvider } from "@/lib/open-projects";
import { OPEN_PROJECTS_LIMIT } from "@/lib/open-projects";
import type { ProjectRecord } from "@/lib/project-index";

export interface OpenProjectRowData {
  title: string;
  subtitle: string;
  color: string;
  badgeStyle: React.CSSProperties;
  statusLabel: string;
  countLabel: string;
}

export interface OpenProjectsPanelProps<P extends ProjectRecord> {
  openProjectsProvider: OpenProjectsProvider<P>;
  /** Stabiele sleutel van de actieve afdelingsfilters (leeg = geen filter). */
  afdelingenKey: string;
  /** Versie van de centrale projectindex; wijzigt alleen bij echte projectwijzigingen. */
  projectVersion: number;
  /** Versie van de planningregels; wijzigt alleen bij een opgeslagen planningwijziging. */
  planningVersion: number;
  /** Regio's waarop gefilterd kan worden (Noord, Midden, Zuid, West). */
  vestigingOpties?: string[];
  /** Afdelingen waarop gefilterd kan worden. */
  afdelingOpties?: { value: string; label: string }[];
  /** Projectleiders waarop gefilterd kan worden (value = sleutel). */
  plOpties?: { value: string; label: string }[];
  /** Zware renderdata: wordt uitsluitend voor de zichtbare resultaten opgebouwd. */
  getRowData: (project: P) => OpenProjectRowData;
  onOpen: (project: P) => void;
  onPlan: (project: P) => void;
  onDragStartProject: (id: string) => void;
  onDragEndProject: () => void;
}

const DEBOUNCE_MS = 200;

function OpenProjectsPanelInner<P extends ProjectRecord>({
  openProjectsProvider, afdelingenKey, projectVersion, planningVersion,
  getRowData, onOpen, onPlan, onDragStartProject, onDragEndProject, vestigingOpties = [], afdelingOpties = [], plOpties = [],
}: OpenProjectsPanelProps<P>) {
  const [zoek, setZoek] = useState("");
  const [query, setQuery] = useState("");
  const [vestiging, setVestiging] = useState("");
  const [afdeling, setAfdeling] = useState("");
  const [projectleider, setProjectleider] = useState("");
  // Sorteren op werknummer: oud → nieuw of nieuw → oud (leeg = standaardvolgorde)
  const [wnSort, setWnSort] = useState<"" | "asc" | "desc">("");
  const [items, setItems] = useState<P[]>([]);
  const [total, setTotal] = useState<number | undefined>(undefined);
  const [dragId, setDragId] = useState<string | null>(null);
  const reqRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setQuery(zoek), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [zoek]);

  const afdelingen = useMemo(() => (afdelingenKey ? afdelingenKey.split("|") : []), [afdelingenKey]);

  useEffect(() => {
    const id = ++reqRef.current;
    let cancelled = false;
    void (async () => {
      const res = await openProjectsProvider({ search: query, afdelingen, vestiging, afdeling, projectleider, offset: 0, limit: OPEN_PROJECTS_LIMIT });
      if (cancelled || id !== reqRef.current) return;
      setItems(res.items);
      setTotal(res.total);
    })();
    return () => { cancelled = true; };
  }, [openProjectsProvider, query, afdelingen, vestiging, afdeling, projectleider, projectVersion, planningVersion]);

  const zichtbaar = useMemo(() => {
    if (!wnSort) return items;
    const nr = (p: P) => String((p as { werknummer?: string }).werknummer || "").trim();
    return [...items].sort((a, b) => {
      const x = nr(a), y = nr(b);
      if (!x || !y) return x ? -1 : y ? 1 : 0;
      const r = x.localeCompare(y, "nl", { numeric: true });
      return wnSort === "asc" ? r : -r;
    });
  }, [items, wnSort]);

  const countLabel = total !== undefined
    ? `${total} werk${total !== 1 ? "en" : ""}${afdelingen.length ? ` (alleen ${afdelingen.join(", ")}: zet de afdelingsknoppen bovenaan aan voor alles)` : ""} · sleep naar een cel`
    : "sleep naar een cel";

  return <div className="bg-white rounded-lg border border-[rgba(15,23,42,0.06)] overflow-hidden">
    <div className="px-4 py-3 border-b border-[rgba(15,23,42,0.06)] flex items-center justify-between gap-3 flex-wrap">
      <h2 className="font-bold text-[#23272F] text-sm">Nog in te plannen <span className="font-normal text-[#5F6673]">(status O)</span></h2>
      <div className="flex items-center gap-3 flex-wrap">
        <select value={vestiging} onChange={e => setVestiging(e.target.value)} aria-label="Filter op regio" title="Filter op regio"
          className={`py-1.5 px-2 text-xs rounded-[10px] border focus:outline-none focus:ring-1 focus:ring-[#1E3A7B]/50 ${vestiging ? "border-[#1E3A7B] text-[#23272F] font-semibold bg-[#EEF1F5]" : "border-[rgba(15,23,42,0.12)] text-[#5F6673] bg-white"}`}>
          <option value="">Alle regio's</option>
          {vestigingOpties.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <select value={afdeling} onChange={e => setAfdeling(e.target.value)} aria-label="Filter op afdeling" title="Filter op afdeling"
          className={`py-1.5 px-2 text-xs rounded-[10px] border focus:outline-none focus:ring-1 focus:ring-[#1E3A7B]/50 max-w-[11rem] ${afdeling ? "border-[#1E3A7B] text-[#23272F] font-semibold bg-[#EEF1F5]" : "border-[rgba(15,23,42,0.12)] text-[#5F6673] bg-white"}`}>
          <option value="">Alle afdelingen</option>
          {afdelingOpties.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={projectleider} onChange={e => setProjectleider(e.target.value)} aria-label="Filter op projectleider" title="Filter op projectleider"
          className={`py-1.5 px-2 text-xs rounded-[10px] border focus:outline-none focus:ring-1 focus:ring-[#1E3A7B]/50 max-w-[11rem] ${projectleider ? "border-[#1E3A7B] text-[#23272F] font-semibold bg-[#EEF1F5]" : "border-[rgba(15,23,42,0.12)] text-[#5F6673] bg-white"}`}>
          <option value="">Alle projectleiders</option>
          {plOpties.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={wnSort} onChange={e => setWnSort(e.target.value as "" | "asc" | "desc")} aria-label="Sorteer op werknummer" title="Sorteer op werknummer"
          className={`py-1.5 px-2 text-xs rounded-[10px] border focus:outline-none focus:ring-1 focus:ring-[#1E3A7B]/50 ${wnSort ? "border-[#1E3A7B] text-[#23272F] font-semibold bg-[#EEF1F5]" : "border-[rgba(15,23,42,0.12)] text-[#5F6673] bg-white"}`}>
          <option value="">Standaardvolgorde</option>
          <option value="asc">Werknr. oud → nieuw</option>
          <option value="desc">Werknr. nieuw → oud</option>
        </select>
        <input value={zoek} onChange={e => setZoek(e.target.value)} placeholder="Zoek werk…"
          className="py-1.5 px-2.5 text-xs border border-[rgba(15,23,42,0.12)] rounded-[10px] text-[#23272F] bg-white focus:outline-none focus:ring-1 focus:ring-[#1E3A7B]/50"/>
        <span className="text-xs text-[#5F6673]">{countLabel}</span>
      </div>
    </div>
    {items.length === 0
      ? <p className="px-4 py-3 text-xs text-[#9AA1AD]">Geen werken met status O die nog ingepland moeten worden.</p>
      : <div className="divide-y divide-[rgba(15,23,42,0.05)] max-h-80 overflow-y-auto">
        {zichtbaar.map(p => {
          const row = getRowData(p);
          return <div key={p.id} draggable
            onDragStart={() => { setDragId(p.id); onDragStartProject(p.id); }}
            onDragEnd={() => { setDragId(null); onDragEndProject(); }}
            className={`flex items-center gap-3 px-4 py-2.5 cursor-grab active:cursor-grabbing hover:bg-[#F8F9FB] ${dragId === p.id ? "opacity-50" : ""}`}>
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: row.color }}/>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#23272F] truncate">{row.title}</p>
              <p className="text-xs text-[#5F6673] truncate">{row.subtitle}</p>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0" style={row.badgeStyle}>{row.statusLabel}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0" style={row.badgeStyle}>{row.countLabel}</span>
            <button onClick={() => onOpen(p)} className="text-xs text-[#1E3A7B] font-semibold flex-shrink-0">Openen</button>
            <button onClick={() => onPlan(p)} className="text-xs text-[#5F6673] font-semibold flex-shrink-0">Inplannen</button>
          </div>;
        })}
      </div>}
  </div>;
}

export const OpenProjectsPanel = memo(OpenProjectsPanelInner) as typeof OpenProjectsPanelInner;
