import { describe, expect, it } from "vitest";
import { matchProjectHeaders } from "./excel-parse";

describe("Excel-kolom S", () => {
  it("leest kolom S, ook als er een kolom Status vóór staat", () => {
    expect(matchProjectHeaders(["Status", "S", "Werknr."]).index.status).toBe(1);
  });
  it("valt terug op Status als er geen kolom S is", () => {
    expect(matchProjectHeaders(["Status", "Werknr."]).index.status).toBe(0);
  });
});
