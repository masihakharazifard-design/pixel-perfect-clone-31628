// Projectleiders: afkortingen (uit Excel "Projectl.") → volledige naam.
// Vaste standaardlijst; aan te vullen/wijzigen via Instellingen → Projectleiders (settings.projectleiderNamen).
export const DEFAULT_PL_NAMEN: Record<string, string> = { RV: "Ronald Voermans", CB: "Cris Bruin", DDH: "Dennis de Haan", RSC: "Rick Schwickard", RDE: "Rick Deltenre" };

export function normPlAliases(m: Record<string, string>): Record<string, string> {
  const o: Record<string, string> = {};
  Object.entries(m).forEach(([k, v]) => { const kk = k.trim().toUpperCase(); const vv = String(v || "").trim(); if (kk && vv) o[kk] = vv; });
  return o;
}

export interface PlMedewerker { id: string; naam?: string; email?: string }

/** Naam van de projectleider van een werk: medewerker-id, afkorting of al een naam. */
export function projectleiderNaam(raw: unknown, medewerkers: PlMedewerker[], namen?: Record<string, string>): string {
  const r = String(raw ?? "").trim();
  if (!r) return "";
  const e = medewerkers.find((x) => x.id === r);
  if (e?.naam) return e.naam;
  return eenPlNaam(r, normPlAliases({ ...DEFAULT_PL_NAMEN, ...(namen || {}) }));
}

/** E-mailadres van de projectleider van een werk (via Medewerkers), of "" als dat onbekend is. */
export function projectleiderEmail(raw: unknown, medewerkers: PlMedewerker[], namen?: Record<string, string>): string {
  const r = String(raw ?? "").trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r)) return r;
  const id = medewerkers.find((x) => x.id === r);
  if (id?.email) return id.email.trim();
  const naam = projectleiderNaam(r, medewerkers, namen).toLowerCase();
  const m = medewerkers.find((x) => (x.naam || "").trim().toLowerCase() === naam && x.email);
  return m?.email?.trim() || "";
}

// ===== Eén naam per projectleider =====
// Excel schrijft dezelfde persoon op verschillende manieren: "RV", "De heer R.J.A.M. Voermans",
// "Ronald Voermans". Titels (De heer, Mevrouw, Dhr. …) gaan eraf en een naam met dezelfde
// achternaam (en dezelfde eerste letter) als een bekende projectleider wordt die projectleider.
const TITEL = /^(de\s+heer|heer|dhr\.?|mevrouw|mevr\.?|mw\.?|mej\.?|mr\.?|ing\.?|ir\.?|drs\.?|dr\.?)\s+/i;

function zonderTitel(s: string): string {
  let t = s.replace(/\s+/g, " ").trim();
  for (let i = 0; i < 3 && TITEL.test(t); i++) t = t.replace(TITEL, "").trim();
  return t;
}

const achternaam = (s: string) => (s.trim().split(" ").pop() || "").toLowerCase();

/** Eén vaste schrijfwijze voor een projectleider (afkorting, titel en voorletters worden samengevoegd). */
export function eenPlNaam(raw: unknown, aliases: Record<string, string>): string {
  const r = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (!r) return "";
  const alias = aliases[r.toUpperCase()];
  if (alias) return alias;
  const t = zonderTitel(r);
  const bekend = [...new Set(Object.values(aliases))];
  const exact = bekend.find((n) => n.toLowerCase() === t.toLowerCase());
  if (exact) return exact;
  const an = achternaam(t);
  const eerste = t.charAt(0).toLowerCase();
  const kandidaten = bekend.filter((n) => achternaam(n) === an && n.charAt(0).toLowerCase() === eerste);
  if (an && kandidaten.length === 1) return kandidaten[0];
  // Onbekend: zonder titel, voorletters en achternaam blijven staan
  return t || r;
}
