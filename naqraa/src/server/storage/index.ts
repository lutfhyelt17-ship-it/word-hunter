import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { localDataDir } from "@/server/env";
import { ApiError } from "@/server/errors";
import { localSessionSecret } from "@/server/local/store";

/**
 * Penyimpanan objek. Database hanya menyimpan path; file ada di sini.
 * Path selalu diawali "<ownerId>/" sehingga kepemilikan ikut terkunci.
 */
export interface FileStorage {
  put(objectPath: string, data: Uint8Array, contentType: string): Promise<void>;
  read(objectPath: string): Promise<Buffer>;
  remove(objectPaths: string[]): Promise<void>;
  /** URL sementara. `download` = nama file untuk Content-Disposition attachment. */
  signedUrl(objectPath: string, expiresSec: number, download?: string): Promise<string>;
}

export const SIGNED_URL_TTL_SEC = 60 * 60 * 12;

// ---------------------------------------------------------------- lokal ----

export function localStorageRoot() {
  return path.join(localDataDir(), "storage");
}

function safeJoin(objectPath: string) {
  const root = localStorageRoot();
  const full = path.resolve(root, objectPath);
  if (!full.startsWith(root + path.sep)) throw new ApiError(400, "bad_path", "Path file tidak valid.");
  return full;
}

export function signPayload(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function verifySignature(payload: string, sig: string, secret: string) {
  const a = Buffer.from(signPayload(payload, secret));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function fileUrlPayload(objectPath: string, exp: number, download: string) {
  return `${objectPath}|${exp}|${download}`;
}

class LocalFileStorage implements FileStorage {
  async put(objectPath: string, data: Uint8Array) {
    const full = safeJoin(objectPath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }
  read(objectPath: string) {
    return fs.readFile(safeJoin(objectPath));
  }
  async remove(objectPaths: string[]) {
    await Promise.all(objectPaths.map((p) => fs.rm(safeJoin(p), { force: true })));
  }
  async signedUrl(objectPath: string, expiresSec: number, download = "") {
    const exp = Math.floor(Date.now() / 1000) + expiresSec;
    const sig = signPayload(fileUrlPayload(objectPath, exp, download), await localSessionSecret());
    const q = new URLSearchParams({ p: objectPath, e: String(exp), s: sig });
    if (download) q.set("d", download);
    return `/api/files?${q}`;
  }
}

// ------------------------------------------------------------- supabase ----

export const SUPABASE_BUCKET = "naqraa-assets";

class SupabaseFileStorage implements FileStorage {
  constructor(private readonly client: SupabaseClient) {}

  async put(objectPath: string, data: Uint8Array, contentType: string) {
    const { error } = await this.client.storage.from(SUPABASE_BUCKET).upload(objectPath, data, { contentType, upsert: true });
    if (error) {
      console.error("[storage] upload gagal", error.message);
      throw new ApiError(502, "storage_error", "Gagal menyimpan file ke storage.");
    }
  }
  async read(objectPath: string) {
    const { data, error } = await this.client.storage.from(SUPABASE_BUCKET).download(objectPath);
    if (error || !data) throw new ApiError(404, "not_found", "File tidak ditemukan di storage.");
    return Buffer.from(await data.arrayBuffer());
  }
  async remove(objectPaths: string[]) {
    if (objectPaths.length === 0) return;
    const { error } = await this.client.storage.from(SUPABASE_BUCKET).remove(objectPaths);
    if (error) console.error("[storage] hapus gagal", error.message);
  }
  async signedUrl(objectPath: string, expiresSec: number, download?: string) {
    const { data, error } = await this.client.storage
      .from(SUPABASE_BUCKET)
      .createSignedUrl(objectPath, expiresSec, download ? { download } : undefined);
    if (error || !data) throw new ApiError(502, "storage_error", "Gagal membuat tautan file.");
    return data.signedUrl;
  }
}

export function createFileStorage(client: SupabaseClient | null): FileStorage {
  return client ? new SupabaseFileStorage(client) : new LocalFileStorage();
}

export function absoluteUrl(url: string, origin: string) {
  return url.startsWith("/") ? `${origin}${url}` : url;
}
