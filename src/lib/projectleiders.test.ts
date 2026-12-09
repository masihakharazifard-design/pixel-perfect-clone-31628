import { describe, expect, it } from "vitest";
import { DEFAULT_PL_NAMEN, eenPlNaam, normPlAliases } from "./projectleiders";

const a = normPlAliases(DEFAULT_PL_NAMEN);
describe("eén naam per projectleider", () => {
  it("afkorting en voluit met titel worden dezelfde naam", () => {
    expect(eenPlNaam("RV", a)).toBe("Ronald Voermans");
    expect(eenPlNaam("De heer R.J.A.M. Voermans", a)).toBe("Ronald Voermans");
    expect(eenPlNaam("De heer C. Bruin", a)).toBe("Cris Bruin");
    expect(eenPlNaam("ronald voermans", a)).toBe("Ronald Voermans");
  });
  it("twee Ricks blijven uit elkaar", () => {
    expect(eenPlNaam("Dhr. R. Deltenre", a)).toBe("Rick Deltenre");
    expect(eenPlNaam("Dhr. R. Schwickard", a)).toBe("Rick Schwickard");
  });
  it("onbekende naam: alleen de titel eraf", () => {
    expect(eenPlNaam("Mevrouw W.M. Huisman", a)).toBe("W.M. Huisman");
    expect(eenPlNaam("", a)).toBe("");
  });
});
