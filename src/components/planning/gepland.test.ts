import { describe, expect, it } from "vitest";
import { projectIndex, geplandeWerken, isIngeplandWerk, type Project, type AvailEntry } from "./basis";

const werk = (id: string, werknummer: string) => ({ id, werknummer, projectnaam: "x", statusExcel: "O" }) as unknown as Project;
const rij = (x: Partial<AvailEntry>) => ({ id: Math.random().toString(), employeeId: "e1", date: "2026-12-16", startTime: "07:30", endTime: "16:00", status: "Ingepland", ...x }) as AvailEntry;

describe("al ingepland = niet meer bij nog in te plannen", () => {
  const a = werk("a", "2026-100"), dubbel = werk("b", "2026-100"), c = werk("c", "2026-200"), d = werk("d", "2026-300");
  projectIndex.rebuildProjectIndex([a, dubbel, c, d]);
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
