import { describe, expect, it } from "vitest";
import { isAllowedLoginEmail } from "./login-access";

describe("login access", () => {
  it("allows Maasmond addresses", () => {
    expect(isAllowedLoginEmail("planner@maasmond.nl")).toBe(true);
    expect(isAllowedLoginEmail(" Schilder@Maasmond.nl ")).toBe(true);
    expect(isAllowedLoginEmail("tyas@msoftware.nl")).toBe(true);
  });
  it("rejects other addresses", () => {
    expect(isAllowedLoginEmail("iemand@gmail.com")).toBe(false);
    expect(isAllowedLoginEmail("iemand@nepmaasmond.nl")).toBe(false);
    expect(isAllowedLoginEmail("@maasmond.nl")).toBe(false);
    expect(isAllowedLoginEmail("geen-email")).toBe(false);
  });
});
