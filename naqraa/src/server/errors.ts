import type { z } from "zod";

/** Error yang aman ditampilkan ke pengguna. Pesan tidak boleh berisi secret. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const unauthorized = () => new ApiError(401, "unauthorized", "Sesi berakhir. Silakan masuk kembali.");
export const notFound = (what = "Data") => new ApiError(404, "not_found", `${what} tidak ditemukan.`);

export function validationError(error: z.ZodError): ApiError {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (fields[key] ??= []).push(issue.message);
  }
  const first = error.issues[0]?.message ?? "Data tidak valid.";
  return new ApiError(422, "validation_error", first, fields);
}
