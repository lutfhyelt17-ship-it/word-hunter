import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { OwnedRow } from "@/lib/types";
import { ApiError } from "@/server/errors";
import { rowToCamel, rowToSnake, toSnake } from "./case";
import { TABLE_DEFS, type ListOptions, type NewRow, type RowPatch, type Table, type TableDef, type Tables } from "./tables";

function fail(op: string, error: { message: string; code?: string }): never {
  console.error(`[supabase] ${op} gagal`, { code: error.code, message: error.message });
  throw new ApiError(502, "database_error", "Gagal mengakses database. Coba lagi beberapa saat.");
}

class SupabaseTable<T extends OwnedRow> implements Table<T> {
  constructor(
    private readonly client: SupabaseClient,
    private readonly def: TableDef,
    private readonly ownerId: string,
  ) {}

  private conv = (r: Record<string, unknown>) => rowToCamel<T>(r, this.def.numeric);
  private q() {
    return this.client.from(this.def.name);
  }

  async list(where: Partial<T> = {}, opts: ListOptions<T> = {}) {
    let req = this.q().select("*").eq("owner_id", this.ownerId);
    for (const [k, v] of Object.entries(where)) req = v === null ? req.is(toSnake(k), null) : req.eq(toSnake(k), v as string);
    if (opts.orderBy) req = req.order(toSnake(opts.orderBy), { ascending: opts.ascending !== false });
    const { data, error } = await req;
    if (error) fail(`list ${this.def.name}`, error);
    return (data ?? []).map(this.conv);
  }

  async listIn(column: keyof T & string, values: string[]) {
    if (values.length === 0) return [];
    const { data, error } = await this.q().select("*").eq("owner_id", this.ownerId).in(toSnake(column), values);
    if (error) fail(`listIn ${this.def.name}`, error);
    return (data ?? []).map(this.conv);
  }

  async get(id: string) {
    const { data, error } = await this.q().select("*").eq("id", id).eq("owner_id", this.ownerId).maybeSingle();
    if (error) fail(`get ${this.def.name}`, error);
    return data ? this.conv(data) : null;
  }

  async insert(values: NewRow<T>) {
    const { data, error } = await this.q()
      .insert({ ...rowToSnake(values as Record<string, unknown>), owner_id: this.ownerId })
      .select("*")
      .single();
    if (error) fail(`insert ${this.def.name}`, error);
    return this.conv(data);
  }

  async update(id: string, patch: RowPatch<T>) {
    const { data, error } = await this.q()
      .update(rowToSnake(patch as Record<string, unknown>))
      .eq("id", id)
      .eq("owner_id", this.ownerId)
      .select("*")
      .maybeSingle();
    if (error) fail(`update ${this.def.name}`, error);
    return data ? this.conv(data) : null;
  }

  async remove(id: string) {
    const { data, error } = await this.q().delete().eq("id", id).eq("owner_id", this.ownerId).select("id");
    if (error) fail(`delete ${this.def.name}`, error);
    return (data?.length ?? 0) > 0;
  }

  async removeWhere(where: Partial<T>) {
    let req = this.q().delete().eq("owner_id", this.ownerId);
    for (const [k, v] of Object.entries(where)) req = v === null ? req.is(toSnake(k), null) : req.eq(toSnake(k), v as string);
    const { data, error } = await req.select("id");
    if (error) fail(`deleteWhere ${this.def.name}`, error);
    return data?.length ?? 0;
  }
}

export function createSupabaseTables(client: SupabaseClient, ownerId: string): Tables {
  return {
    scenes: new SupabaseTable(client, TABLE_DEFS.scenes, ownerId),
    visuals: new SupabaseTable(client, TABLE_DEFS.visuals, ownerId),
    assets: new SupabaseTable(client, TABLE_DEFS.assets, ownerId),
    voiceovers: new SupabaseTable(client, TABLE_DEFS.voiceovers, ownerId),
    subtitles: new SupabaseTable(client, TABLE_DEFS.subtitles, ownerId),
    brandKits: new SupabaseTable(client, TABLE_DEFS.brandKits, ownerId),
    renderJobs: new SupabaseTable(client, TABLE_DEFS.renderJobs, ownerId),
  };
}
