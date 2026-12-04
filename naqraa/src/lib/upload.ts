import { ApiClientError } from "@/lib/api-client";
import type { AssetView, ApiErrorBody } from "@/lib/types";

export const ACCEPT = {
  image: "image/png,image/jpeg,image/webp,image/gif",
  audio: "audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/ogg,audio/flac",
} as const;

/** Unggah file ke /api/assets. Validasi jenis & ukuran tetap dilakukan server. */
export async function uploadAsset(file: File, opts: { projectId?: string | null; kind?: "image" | "audio" } = {}): Promise<AssetView> {
  const limit = opts.kind === "audio" ? 40 : 15;
  if (file.size > limit * 1024 * 1024) throw new ApiClientError(413, "too_large", `Ukuran file maksimal ${limit} MB.`);
  const form = new FormData();
  form.append("file", file);
  if (opts.projectId) form.append("projectId", opts.projectId);
  if (opts.kind) form.append("kind", opts.kind);
  let res: Response;
  try {
    res = await fetch("/api/assets", { method: "POST", body: form, credentials: "same-origin" });
  } catch {
    throw new ApiClientError(0, "network_error", "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }
  const body = (await res.json().catch(() => null)) as ({ asset: AssetView } & Partial<ApiErrorBody>) | null;
  if (!res.ok || !body?.asset) {
    throw new ApiClientError(res.status, body?.error?.code ?? "upload_failed", body?.error?.message ?? "Unggahan gagal.");
  }
  return body.asset;
}
