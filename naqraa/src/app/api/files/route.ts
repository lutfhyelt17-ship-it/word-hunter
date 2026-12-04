import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { connection } from "next/server";
import { getBackendMode } from "@/server/env";
import { localSessionSecret } from "@/server/local/store";
import { fileUrlPayload, localStorageRoot, verifySignature } from "@/server/storage";
import { mimeFromExtension } from "@/server/assets/files";

/**
 * Penyaji file Mode Lokal lewat URL bertanda tangan (HMAC + kedaluwarsa),
 * setara signed URL Supabase. Mendukung Range agar audio/video bisa di-seek.
 */
export async function GET(req: Request) {
  await connection(); // selalu dinamis — jangan pernah diprerender saat build
  if (getBackendMode() !== "local") return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const p = url.searchParams.get("p") ?? "";
  const e = Number(url.searchParams.get("e"));
  const s = url.searchParams.get("s") ?? "";
  const d = url.searchParams.get("d") ?? "";
  if (!p || !s || !Number.isFinite(e) || e < Date.now() / 1000) return new Response("Tautan kedaluwarsa atau tidak valid", { status: 403 });
  if (!verifySignature(fileUrlPayload(p, e, d), s, await localSessionSecret())) return new Response("Tanda tangan tidak valid", { status: 403 });

  const root = localStorageRoot();
  const full = path.resolve(root, p);
  if (!full.startsWith(root + path.sep)) return new Response("Path tidak valid", { status: 400 });
  let size: number;
  try {
    size = (await fs.stat(full)).size;
  } catch {
    return new Response("File tidak ditemukan", { status: 404 });
  }

  const headers = new Headers({
    "Content-Type": mimeFromExtension(full),
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "Access-Control-Allow-Origin": "*",
  });
  if (d) headers.set("Content-Disposition", `attachment; filename="${d.replace(/[^\w.\- ]/g, "_")}"`);

  const range = req.headers.get("range");
  const m = range ? /bytes=(\d*)-(\d*)/.exec(range) : null;
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : size - Number(m[2]);
    let end = m[1] && m[2] ? Number(m[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(size - 1, end);
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    const stream = Readable.toWeb(createReadStream(full, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers });
  }
  headers.set("Content-Length", String(size));
  return new Response(Readable.toWeb(createReadStream(full)) as ReadableStream, { status: 200, headers });
}
