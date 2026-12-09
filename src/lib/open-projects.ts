// Querylaag voor "Openstaande werken".
// Dezelfde interface kan later een IndexedDB-cursor of Supabase-pagination gebruiken;
// de UI gaat er niet van uit dat alle projecten als één array in geheugen staan.
import type { ProjectIndex, ProjectRecord } from "./project-index";

export interface OpenProjectsQuery {
  search?: string;
  afdelingen?: string[];
  /** Alleen werken van deze vestiging (leeg = alle vestigingen). */
  vestiging?: string;
  /** Alleen werken van deze afdeling (leeg = alle). */
  afdeling?: string;
  /** Alleen werken van deze projectleider (sleutel, leeg = alle). */
  projectleider?: string;
  offset?: number;
  limit?: number;
}

export interface OpenProjectsResult<P> {
  items: P[];
  total?: number;
  hasMore: boolean;
}

export type OpenProjectsProvider<P> = (query: OpenProjectsQuery) => Promise<OpenProjectsResult<P>>;

/** Standaard: de volledige lijst, zonder afkappen. */
export const OPEN_PROJECTS_LIMIT = Number.POSITIVE_INFINITY;

export interface OpenProjectsOptions<P extends ProjectRecord> {
  index: ProjectIndex<P>;
  /** Goedkope zichtbaarheidscontrole (bijv. status "Afgerond" verbergt een werk). */
  isHidden: (p: P) => boolean;
  getAfdelingen: (p: P) => string[];
  getVestiging?: (p: P) => string;
  getProjectleider?: (p: P) => string;
}

/** In-memory implementatie bovenop de centrale projectindex: loopt altijd de hele index door. */
export function createIndexOpenProjectsProvider<P extends ProjectRecord>(
  opts: OpenProjectsOptions<P>,
): OpenProjectsProvider<P> {
  return async ({ search = "", afdelingen = [], vestiging = "", afdeling = "", projectleider = "", offset = 0, limit = OPEN_PROJECTS_LIMIT }) => {
    const q = search.trim().toLowerCase();
    const items: P[] = [];
    let matches = 0;

    for (const id of opts.index.getOrder()) {
      const p = opts.index.getProjectById(id);
      if (!p) continue;
      if (opts.isHidden(p)) continue;
      if (afdelingen.length) {
        // Een werk zonder (herkende) afdeling wordt nooit automatisch verborgen:
        // alleen een werk dat aantoonbaar bij een ándere afdeling hoort valt weg.
        const afds = opts.getAfdelingen(p).map((a) => String(a || "").trim()).filter(Boolean);
        if (afds.length && !afds.some((a) => afdelingen.includes(a))) continue;
      }
      if (vestiging && (opts.getVestiging?.(p) ?? "") !== vestiging) continue;
      if (afdeling && !opts.getAfdelingen(p).map((a) => String(a || "").trim()).includes(afdeling)) continue;
      if (projectleider && (opts.getProjectleider?.(p) ?? "") !== projectleider) continue;
      if (q && !opts.index.getProjectSearchText(p.id).includes(q)) continue;
      matches++;
      if (matches <= offset) continue;
      if (items.length < limit) items.push(p);
    }

    return { items, total: matches, hasMore: matches > offset + items.length };
  };
}
