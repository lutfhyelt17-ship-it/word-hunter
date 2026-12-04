import "server-only";
import type { z } from "zod";
import type { ApiErrorBody } from "@/lib/types";
import { ApiError, validationError } from "@/server/errors";

/** Bungkus Route Handler: ubah ApiError jadi JSON, sembunyikan detail error tak terduga. */
export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        const body: ApiErrorBody = { error: { code: err.code, message: err.message, fields: err.fields } };
        return Response.json(body, { status: err.status });
      }
      // Tidak mencetak objek request/headers agar cookie & secret tidak ikut ter-log.
      console.error("[api] error tak terduga:", err instanceof Error ? `${err.name}: ${err.message}` : String(err));
      const body: ApiErrorBody = { error: { code: "internal_error", message: "Terjadi kesalahan di server. Coba lagi." } };
      return Response.json(body, { status: 500 });
    }
  };
}

export async function parseJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Format data tidak valid.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export function parseQuery<S extends z.ZodType>(url: string, schema: S): z.infer<S> {
  const params = Object.fromEntries(
    [...new URL(url).searchParams.entries()].filter(([, v]) => v !== ""),
  );
  const result = schema.safeParse(params);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function assertUuid(id: string, what = "Proyek") {
  if (!UUID_RE.test(id)) throw new ApiError(404, "not_found", `${what} tidak ditemukan.`);
}
