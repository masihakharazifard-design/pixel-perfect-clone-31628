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

describe("vaste projectleiders (lijst december 2026)", () => {
  const gevallen: [string, string][] = [
    ["CB", "Cris Bruin"], ["D. Groenveld", "Dennis Groeneveld"], ["DGR", "Dennis Groeneveld"], ["DDH", "Dennis de Haan"],
    ["Dhr. R. Schwickard", "Rick Schwickard"], ["ET", "Ewout Teunissen"], ["Deltenre", "Rick Deltenre"],
    ["RSA", "Ryan Santos St' Aubyn"], ["R. Santos", "Ryan Santos St' Aubyn"], ["De heer R. St' Aubyn", "Ryan Santos St' Aubyn"],
    ["TA", "Ties Adank"], ["MC", "Michael Coolen"], ["YBA", "Youri Bakkers"], ["PR", "Peter Roomenburg"],
    ["R. Dubbelman", "Richard Dubbelman"], ["RD", "Richard Dubbelman"], ["RV", "Ronald Voermans"], ["MVL", "Mark van Lingen"], ["ML", "Mark van Lingen"],
    ["M. van Lingen", "Mark van Lingen"], ["HR", "Hendrik Reitsma"], ["AK", "Audrey Kool"],
  ];
  it.each(gevallen)("%s → %s", (in_, uit) => expect(eenPlNaam(in_, a)).toBe(uit));
});
