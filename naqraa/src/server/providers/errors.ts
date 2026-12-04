import "server-only";
import { ApiError } from "@/server/errors";

/**
 * Ubah error vendor menjadi ApiError yang aman ditampilkan. Detail teknis
 * dicatat di log server tanpa API key (vendor tidak mengembalikannya, dan
 * kita hanya mencatat status + pesan singkat).
 */
export function providerError(provider: string, op: string, err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof Error && err.name === "AbortError") {
    return new ApiError(499, "aborted", "Permintaan dibatalkan.");
  }
  const status = (err as { status?: number })?.status;
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[provider:${provider}] ${op} gagal`, { status, message: message.slice(0, 300) });
  if (status === 401 || status === 403) {
    return new ApiError(502, "provider_auth", `Kredensial ${provider} ditolak. Periksa API key di konfigurasi server.`);
  }
  if (status === 429) {
    return new ApiError(429, "provider_rate_limited", `${provider} sedang membatasi permintaan. Coba lagi sebentar lagi.`);
  }
  if (status === 400 || status === 422) {
    return new ApiError(502, "provider_rejected", `${provider} menolak permintaan ini. Ubah isi lalu coba lagi.`);
  }
  return new ApiError(502, "provider_failed", `${provider} gagal memproses permintaan. Coba lagi.`);
}

/** fetch dengan error HTTP yang membawa status, untuk adapter berbasis REST. */
export async function fetchOk(url: string, init: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = "";
    try {
      detail = (await res.text()).slice(0, 300);
    } catch {}
    const e = new Error(`HTTP ${res.status}: ${detail}`) as Error & { status: number };
    e.status = res.status;
    throw e;
  }
  return res;
}
