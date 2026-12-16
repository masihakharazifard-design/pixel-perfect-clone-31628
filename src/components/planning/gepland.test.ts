import { beforeAll, describe, expect, it } from "vitest";
import { projectIndex, geplandeWerken, isIngeplandWerk, isNogInTePlannen, type Project, type AvailEntry } from "./basis";

const werk = (id: string, werknummer: string) => ({ id, werknummer, projectnaam: "x", statusExcel: "O" }) as unknown as Project;
const rij = (x: Partial<AvailEntry>) => ({ id: Math.random().toString(), employeeId: "e1", date: "2026-12-16", startTime: "07:30", endTime: "16:00", status: "Ingepland", ...x }) as AvailEntry;

describe("al ingepland = niet meer bij nog in te plannen", () => {
  const a = werk("a", "2026-100"), dubbel = werk("b", "2026-100"), c = werk("c", "2026-200"), d = werk("d", "2026-300");
  beforeAll(() => projectIndex.rebuildProjectIndex([a, dubbel, c, d]));
  it("ingepland op het werk zelf", () => {
    expect(isIngeplandWerk(c, geplandeWerken([rij({ projectId: "c" })]))).toBe(true);
    expect(isIngeplandWerk(d, geplandeWerken([rij({ projectId: "c" })]))).toBe(false);
  });
  it("ingepland op een dubbel ingelezen werk met hetzelfde werknummer", () => {
    expect(isIngeplandWerk(dubbel, geplandeWerken([rij({ projectId: "a" })]))).toBe(true);
  });
  it("planning op een verdwenen werk, werknummer in de omschrijving", () => {
    expect(isIngeplandWerk(c, geplandeWerken([rij({ projectId: "weg", note: "2026-200 – Schilderwerk" })]))).toBe(true);
  });
  it("reservering die het werknummer noemt", () => {
    expect(isIngeplandWerk(d, geplandeWerken([rij({ status: "Gereserveerd", note: "Wacht op opdracht 2026-300" })]))).toBe(true);
  });
  it("vakantie telt niet", () => {
    expect(isIngeplandWerk(d, geplandeWerken([rij({ status: "Vakantie", note: "2026-300" })]))).toBe(false);
  });
});

describe("regel nog in te plannen", () => {
  const w = (x: Partial<Project>) => ({ id: "z" + Math.random(), werknummer: "2026-9" + Math.floor(Math.random() * 99), projectnaam: "x", statusExcel: "O", status: "Bevestigd", ...x }) as Project;
  it("alleen O en niet ingepland", () => {
    const o = w({}), nietO = w({ statusExcel: "U" }), gepland = w({});
    projectIndex.rebuildProjectIndex([o, nietO, gepland]);
    const g = geplandeWerken([{ id: "r", employeeId: "e", date: "2026-12-16", startTime: "07:30", endTime: "16:00", status: "Ingepland", projectId: gepland.id } as AvailEntry]);
    expect(isNogInTePlannen(o, g)).toBe(true);
    expect(isNogInTePlannen(nietO, g)).toBe(false);
    expect(isNogInTePlannen(gepland, g)).toBe(false);
    expect(isNogInTePlannen(w({ status: "Afgerond" }), g)).toBe(false);
  });
});

describe("oude deadlines", () => {
  const w = (afloopdatum: string) => ({ id: "d" + afloopdatum, werknummer: "D" + afloopdatum, projectnaam: "x", statusExcel: "O", status: "Bevestigd", startdatum: "", afloopdatum }) as unknown as Project;
  it("deadline in 2024/2025 of vóór 10-12-2026 valt weg, later of zonder deadline blijft", () => {
    const g = new Set<string>();
    expect(isNogInTePlannen(w("2024-05-01T17:00:00"), g)).toBe(false);
    expect(isNogInTePlannen(w("2025-11-30T17:00:00"), g)).toBe(false);
    expect(isNogInTePlannen(w("2026-12-09T17:00:00"), g)).toBe(false);
    expect(isNogInTePlannen(w("2026-12-10T17:00:00"), g)).toBe(true);
    expect(isNogInTePlannen(w("2027-02-01T17:00:00"), g)).toBe(true);
    expect(isNogInTePlannen(w(""), g)).toBe(true);
  });
});

describe("oude werknummers P24/P25", () => {
  const w = (werknummer: string) => ({ id: "w" + werknummer, werknummer, projectnaam: "x", statusExcel: "O", status: "Bevestigd", startdatum: "", afloopdatum: "" }) as unknown as Project;
  it("P24 en P25 vallen weg, P26 en andere blijven", () => {
    const g = new Set<string>();
    expect(isNogInTePlannen(w("P240123"), g)).toBe(false);
    expect(isNogInTePlannen(w("p25-0456"), g)).toBe(false);
    expect(isNogInTePlannen(w("P 25.001"), g)).toBe(false);
    expect(isNogInTePlannen(w("P260012"), g)).toBe(true);
    expect(isNogInTePlannen(w("2025-001"), g)).toBe(true);
  });
});

describe("P-werknummers ingepland", () => {
  const w = (id: string, werknummer: string) => ({ id, werknummer, projectnaam: "x", statusExcel: "O", status: "Bevestigd", startdatum: "", afloopdatum: "" }) as unknown as Project;
  const p1 = w("p1", "P260123"), p1b = w("p1b", "P26-0123"), p2 = w("p2", "P260456"), p3 = w("p3", "P260789");
  beforeAll(() => projectIndex.rebuildProjectIndex([p1, p1b, p2, p3]));
  const r = (x: Partial<AvailEntry>) => ({ id: "r" + Math.random(), employeeId: "e", date: "2026-12-16", startTime: "07:30", endTime: "16:00", status: "Ingepland", ...x }) as AvailEntry;
  it("zelfde werknummer anders geschreven telt als ingepland", () => {
    expect(isIngeplandWerk(p1b, geplandeWerken([r({ projectId: "p1" })]))).toBe(true);
  });
  it("P-werknummer in de omschrijving van een planning op een verdwenen werk", () => {
    expect(isNogInTePlannen(p2, geplandeWerken([r({ projectId: "weg", note: "Schilderen P260456 kozijnen" })]))).toBe(false);
    expect(isNogInTePlannen(p3, geplandeWerken([r({ projectId: "weg", note: "Schilderen P260456 kozijnen" })]))).toBe(true);
  });
});
