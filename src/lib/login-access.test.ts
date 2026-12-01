import { describe, expect, it } from "vitest";
import { isAllowedLoginEmail } from "./login-access";

describe("login access", () => {
  it("allows any valid email address", () => {
    expect(isAllowedLoginEmail("planner@maasmond.nl")).toBe(true);
    expect(isAllowedLoginEmail(" iemand@gmail.com ")).toBe(true);
  });
  it("rejects invalid input", () => {
    expect(isAllowedLoginEmail("geen-email")).toBe(false);
  });
});
