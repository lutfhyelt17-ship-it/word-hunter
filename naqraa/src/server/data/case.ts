/** Konversi kunci tingkat atas camelCase <-> snake_case. Isi kolom JSON tidak diubah. */
export const toSnake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function rowToSnake(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined).map(([k, v]) => [toSnake(k), v]));
}

export function rowToCamel<T>(row: Record<string, unknown>, numeric: readonly string[] = []): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) out[toCamel(k)] = v;
  // Postgres `numeric` dikirim sebagai string oleh PostgREST.
  for (const f of numeric) if (typeof out[f] === "string") out[f] = Number(out[f]);
  return out as T;
}
