// Mirrors the server-side allow rule (public.mag_inloggen); the database remains authoritative for roles.
export function isAllowedLoginEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@maasmond\.nl$/.test(normalized) || normalized === "tyas@msoftware.nl";
}

// Vast testaccount (rol schilder). Dit account logt in met een vaste code in plaats van een code per e-mail.
// De code zelf staat niet in de app: het is het wachtwoord dat de beheerder op dit account heeft gezet.
export const TESTSCHILDER_EMAIL = "schilder@maasmond.nl";
export const heeftVasteCode = (email: string) => email.trim().toLowerCase() === TESTSCHILDER_EMAIL;
