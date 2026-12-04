/** Nama cookie sesi. Dipakai bersama oleh server auth dan proxy.ts. */
export const LOCAL_SESSION_COOKIE = "naqraa_session";
export const LOCAL_SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 hari

/** Cookie auth Supabase (@supabase/ssr) bernama `sb-<ref>-auth-token` (bisa dipecah .0, .1, …). */
export function isSupabaseAuthCookie(name: string): boolean {
  return /^sb-.+-auth-token(\.\d+)?$/.test(name);
}
