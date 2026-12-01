// Mirrors the server-side allow rule (any valid email); the database remains authoritative for roles.
export function isAllowedLoginEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
