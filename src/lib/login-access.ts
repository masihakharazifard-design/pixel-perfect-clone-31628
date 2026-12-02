// Mirrors the server-side allow rule (public.mag_inloggen); the database remains authoritative for roles.
export function isAllowedLoginEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@maasmond\.nl$/.test(normalized) || normalized === "tyas@msoftware.nl";
}
