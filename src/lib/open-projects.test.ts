import { describe, expect, it } from "vitest";
import { createProjectIndex } from "./project-index";
import { createIndexOpenProjectsProvider } from "./open-projects";

type P = { id: string; werknummer: string; projectnaam: string; statusExcel: string; vestiging: string };

describe("Openstaande werken", () => {
  const index = createProjectIndex<P>();
  const werken: P[] = Array.from({ length: 450 }, (_, i) => ({
    id: `p${i}`, werknummer: String(1000 + i), projectnaam: `Werk ${i}`,
    statusExcel: i % 3 === 0 ? "A" : "O", vestiging: i % 2 ? "Vestiging West" : "Vestiging Zuid",
  }));
  index.rebuildProjectIndex(werken);
  const provider = createIndexOpenProjectsProvider<P>({
    index, isHidden: (p) => p.statusExcel !== "O", getAfdelingen: () => [], getVestiging: (p) => p.vestiging,
  });

  it("toont alle werken met status O, zonder afkappen", async () => {
    const res = await provider({});
    expect(res.items.length).toBe(werken.filter((w) => w.statusExcel === "O").length);
    expect(res.total).toBe(res.items.length);
  });

  it("filtert op vestiging", async () => {
    const res = await provider({ vestiging: "Vestiging West" });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items.every((p) => p.vestiging === "Vestiging West" && p.statusExcel === "O")).toBe(true);
  });
});
