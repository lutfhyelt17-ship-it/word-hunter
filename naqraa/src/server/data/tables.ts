import type { Asset, BrandKit, OwnedRow, RenderJob, Scene, SceneVisual, SubtitleTrack, Voiceover } from "@/lib/types";
import type { GenericTableName } from "@/server/local/store";

/** Baris baru: id/owner/timestamp diisi otomatis. */
export type NewRow<T extends OwnedRow> = Omit<T, "id" | "ownerId" | "createdAt" | "updatedAt"> & { id?: string };
export type RowPatch<T extends OwnedRow> = Partial<Omit<T, "id" | "ownerId" | "createdAt" | "updatedAt">>;

export interface ListOptions<T> {
  orderBy?: keyof T & string;
  ascending?: boolean;
}

/**
 * Akses tabel yang sudah terikat ke satu pemilik. Semua operasi hanya
 * menyentuh baris milik pemilik itu (ditambah RLS pada Supabase).
 */
export interface Table<T extends OwnedRow> {
  list(where?: Partial<T>, opts?: ListOptions<T>): Promise<T[]>;
  listIn(column: keyof T & string, values: string[]): Promise<T[]>;
  get(id: string): Promise<T | null>;
  insert(values: NewRow<T>): Promise<T>;
  update(id: string, patch: RowPatch<T>): Promise<T | null>;
  remove(id: string): Promise<boolean>;
  removeWhere(where: Partial<T>): Promise<number>;
}

export interface TableDef {
  name: GenericTableName;
  updatedAt: boolean;
  numeric: readonly string[];
}

export const TABLE_DEFS = {
  scenes: { name: "scenes", updatedAt: true, numeric: [] },
  visuals: { name: "scene_assets", updatedAt: false, numeric: ["focalX", "focalY"] },
  assets: { name: "generated_assets", updatedAt: false, numeric: ["sizeBytes"] },
  voiceovers: { name: "voiceovers", updatedAt: true, numeric: ["speed", "volume"] },
  subtitles: { name: "subtitle_tracks", updatedAt: true, numeric: [] },
  brandKits: { name: "brand_kits", updatedAt: true, numeric: ["watermarkOpacity"] },
  renderJobs: { name: "render_jobs", updatedAt: true, numeric: ["progress"] },
} as const satisfies Record<string, TableDef>;

export interface Tables {
  scenes: Table<Scene>;
  visuals: Table<SceneVisual>;
  assets: Table<Asset>;
  voiceovers: Table<Voiceover>;
  subtitles: Table<SubtitleTrack>;
  brandKits: Table<BrandKit>;
  renderJobs: Table<RenderJob>;
}
