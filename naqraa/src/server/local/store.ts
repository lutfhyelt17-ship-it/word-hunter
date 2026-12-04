import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { localDataDir } from "@/server/env";

/**
 * Penyimpanan JSON lokal untuk Mode Lokal. Struktur tabel mengikuti skema
 * Supabase (lihat supabase/migrations) agar perpindahan backend mudah.
 * Penulisan bersifat atomik (tulis file sementara lalu rename) dan diserialkan
 * dengan antrean promise sehingga request paralel tidak saling menimpa.
 */

export interface LocalUserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  created_at: string;
}

export interface LocalProjectRow {
  id: string;
  owner_id: string;
  title: string;
  status: string;
  aspect_ratio: string;
  thumbnail_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface LocalProjectSettingsRow {
  ideas?: unknown[];
  selected_idea?: unknown | null;
  brand_kit_id?: string | null;
  fps?: number;
  audio?: Record<string, unknown>;
  project_id: string;
  owner_id: string;
  topic: string;
  goal: string;
  audience: string;
  language: string;
  platform: string;
  target_duration_sec: number;
  tone: string;
  visual_style: string;
  created_at: string;
  updated_at: string;
}

/** Tabel generik (lihat server/data/tables.ts). Baris disimpan dengan nama kolom snake_case seperti di Postgres. */
export const GENERIC_TABLES = ["scenes", "scene_assets", "generated_assets", "voiceovers", "subtitle_tracks", "brand_kits", "render_jobs"] as const;
export type GenericTableName = (typeof GENERIC_TABLES)[number];
export type GenericRow = Record<string, unknown> & { id: string; owner_id: string };

export type LocalDb = {
  version: 1;
  users: LocalUserRow[];
  projects: LocalProjectRow[];
  project_settings: LocalProjectSettingsRow[];
} & Record<GenericTableName, GenericRow[]>;

const emptyDb = (): LocalDb => ({
  version: 1,
  users: [],
  projects: [],
  project_settings: [],
  ...(Object.fromEntries(GENERIC_TABLES.map((t) => [t, []])) as unknown as Record<GenericTableName, GenericRow[]>),
});

type GlobalWithQueue = typeof globalThis & { __naqraaLocalQueue?: Promise<unknown> };
const g = globalThis as GlobalWithQueue;

function dbFile() {
  return path.join(localDataDir(), "db.json");
}

async function readDb(): Promise<LocalDb> {
  try {
    const raw = await fs.readFile(dbFile(), "utf8");
    const parsed = JSON.parse(raw) as LocalDb;
    return { ...emptyDb(), ...parsed };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return emptyDb();
    throw err;
  }
}

async function writeDb(db: LocalDb) {
  await fs.mkdir(localDataDir(), { recursive: true });
  const tmp = `${dbFile()}.${randomBytes(6).toString("hex")}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, dbFile());
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const prev = g.__naqraaLocalQueue ?? Promise.resolve();
  const next = prev.then(task, task);
  g.__naqraaLocalQueue = next.catch(() => undefined);
  return next;
}

/** Baca saja (tetap lewat antrean agar tidak membaca tulisan setengah jadi). */
export function readLocal<T>(fn: (db: LocalDb) => T): Promise<T> {
  return enqueue(async () => fn(await readDb()));
}

/** Baca-ubah-tulis secara atomik. */
export function mutateLocal<T>(fn: (db: LocalDb) => T): Promise<T> {
  return enqueue(async () => {
    const db = await readDb();
    const result = fn(db);
    await writeDb(db);
    return result;
  });
}

/** Secret sesi untuk Mode Lokal: dari env, atau dibuat sekali & disimpan di folder data (dev). */
export async function localSessionSecret(): Promise<string> {
  const fromEnv = process.env.NAQRAA_SESSION_SECRET;
  if (fromEnv) {
    if (fromEnv.length < 32) throw new Error("NAQRAA_SESSION_SECRET minimal 32 karakter");
    return fromEnv;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("NAQRAA_SESSION_SECRET wajib disetel untuk Mode Lokal di production");
  }
  const file = path.join(localDataDir(), "session-secret");
  try {
    return (await fs.readFile(file, "utf8")).trim();
  } catch {
    const secret = randomBytes(48).toString("base64url");
    await fs.mkdir(localDataDir(), { recursive: true });
    await fs.writeFile(file, secret, { mode: 0o600 });
    return secret;
  }
}
