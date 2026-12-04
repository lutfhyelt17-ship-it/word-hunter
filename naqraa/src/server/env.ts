import "server-only";
import type { BackendMode } from "@/lib/types";

/**
 * Menentukan backend data & auth.
 *  - supabase     : bila URL & anon key Supabase disetel.
 *  - local        : penyimpanan file JSON lokal. Otomatis di development;
 *                   di production hanya bila NAQRAA_ALLOW_LOCAL_MODE=true.
 *  - unconfigured : production tanpa Supabase — API menolak dengan pesan jelas.
 */
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && anonKey ? { url, anonKey } : null;
}

export function getBackendMode(): BackendMode {
  if (supabaseConfig()) return "supabase";
  if (process.env.NODE_ENV !== "production" || process.env.NAQRAA_ALLOW_LOCAL_MODE === "true") return "local";
  return "unconfigured";
}

export function backendDetail(mode: BackendMode): string {
  switch (mode) {
    case "supabase":
      return "Supabase Auth, PostgreSQL (RLS) dan Storage aktif.";
    case "local":
      return "Mode Lokal: akun & proyek disimpan di file JSON pada server ini. Hanya untuk pengembangan/uji coba — hubungkan Supabase untuk produksi.";
    default:
      return "Backend belum dikonfigurasi. Setel NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.";
  }
}

export function localDataDir(): string {
  return process.env.NAQRAA_LOCAL_DATA_DIR ?? `${process.cwd()}/.naqraa-data`;
}
