import path from "node:path";
import { imageSize } from "image-size";
import { parseBuffer } from "music-metadata";
import type { AssetKind } from "@/lib/types";

export interface SniffedType {
  kind: AssetKind;
  mime: string;
  ext: string;
}

/** Deteksi tipe file dari "magic bytes" — klaim tipe dari browser tidak dipercaya. */
export function sniffType(b: Uint8Array): SniffedType | null {
  const ascii = (start: number, len: number) => String.fromCharCode(...b.subarray(start, start + len));
  if (b.length < 12) return null;
  if (b[0] === 0x89 && ascii(1, 3) === "PNG") return { kind: "image", mime: "image/png", ext: "png" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: "image", mime: "image/jpeg", ext: "jpg" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return { kind: "image", mime: "image/webp", ext: "webp" };
  if (ascii(0, 4) === "GIF8") return { kind: "image", mime: "image/gif", ext: "gif" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WAVE") return { kind: "audio", mime: "audio/wav", ext: "wav" };
  if (ascii(0, 4) === "OggS") return { kind: "audio", mime: "audio/ogg", ext: "ogg" };
  if (ascii(0, 4) === "fLaC") return { kind: "audio", mime: "audio/flac", ext: "flac" };
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return { kind: "audio", mime: "audio/mpeg", ext: "mp3" };
  if (ascii(4, 4) === "ftyp") {
    const brand = ascii(8, 4);
    if (brand.startsWith("M4A")) return { kind: "audio", mime: "audio/mp4", ext: "m4a" };
    return { kind: "video", mime: "video/mp4", ext: "mp4" };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { kind: "audio", mime: "audio/webm", ext: "webm" };
  return null;
}

export const UPLOAD_LIMITS: Partial<Record<AssetKind, number>> = {
  image: 15 * 1024 * 1024,
  audio: 40 * 1024 * 1024,
};

export const MAX_UPLOAD_BYTES = Math.max(...Object.values(UPLOAD_LIMITS));

export async function mediaMetadata(data: Uint8Array, t: SniffedType) {
  try {
    if (t.kind === "image") {
      const size = imageSize(data);
      return { width: size.width ?? null, height: size.height ?? null, durationMs: null };
    }
    if (t.kind === "audio" || t.kind === "video") {
      const meta = await parseBuffer(data, { mimeType: t.mime }, { duration: true });
      const sec = meta.format.duration;
      return { width: null, height: null, durationMs: sec ? Math.round(sec * 1000) : null };
    }
  } catch {
    // metadata bersifat tambahan; file rusak tetap ditolak oleh pemeriksa lain bila perlu
  }
  return { width: null, height: null, durationMs: null };
}

const EXT_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
  ".m4a": "audio/mp4",
  ".webm": "audio/webm",
  ".mp4": "video/mp4",
  ".srt": "application/x-subrip",
};

export function mimeFromExtension(file: string) {
  return EXT_MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
}
