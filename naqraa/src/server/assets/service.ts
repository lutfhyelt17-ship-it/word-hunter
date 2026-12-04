import "server-only";
import { randomUUID } from "node:crypto";
import type { Asset, AssetView } from "@/lib/types";
import type { AuthContext } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { SIGNED_URL_TTL_SEC } from "@/server/storage";
import { UPLOAD_LIMITS, mediaMetadata, sniffType } from "./files";

export interface StoreAssetInput {
  projectId: string | null;
  data: Uint8Array;
  name: string;
  source: Asset["source"];
  provider?: string | null;
  prompt?: string | null;
  /** Batasi jenis yang diterima, mis. ["image"]. */
  accept?: Asset["kind"][];
  /** Lewati batas ukuran upload (untuk hasil render/AI). */
  trusted?: boolean;
}

export async function storeAsset(ctx: AuthContext, input: StoreAssetInput): Promise<Asset> {
  const type = sniffType(input.data);
  if (!type) throw new ApiError(415, "unsupported_type", "Jenis file tidak didukung. Gunakan PNG, JPG, WEBP, GIF, MP3, WAV, M4A, OGG, atau MP4.");
  if (input.accept && !input.accept.includes(type.kind)) {
    throw new ApiError(415, "unsupported_type", `File harus berupa ${input.accept.map((k) => (k === "image" ? "gambar" : k === "audio" ? "audio" : k)).join(" atau ")}.`);
  }
  const limit = UPLOAD_LIMITS[type.kind];
  if (!input.trusted) {
    if (!limit) throw new ApiError(415, "unsupported_type", "Jenis file ini tidak dapat diunggah.");
    if (input.data.byteLength > limit) throw new ApiError(413, "too_large", `Ukuran file maksimal ${Math.round(limit / 1024 / 1024)} MB.`);
  }
  const meta = await mediaMetadata(input.data, type);
  const id = randomUUID();
  const storagePath = `${ctx.user.id}/${input.projectId ?? "library"}/${id}.${type.ext}`;
  await ctx.storage.put(storagePath, input.data, type.mime);
  try {
    return await ctx.db.assets.insert({
      id,
      projectId: input.projectId,
      kind: type.kind,
      source: input.source,
      provider: input.provider ?? null,
      prompt: input.prompt ?? null,
      name: input.name.slice(0, 200) || `${id}.${type.ext}`,
      storagePath,
      mimeType: type.mime,
      sizeBytes: input.data.byteLength,
      width: meta.width,
      height: meta.height,
      durationMs: meta.durationMs,
    });
  } catch (err) {
    await ctx.storage.remove([storagePath]); // jangan tinggalkan file yatim
    throw err;
  }
}

export async function toAssetView(ctx: AuthContext, asset: Asset): Promise<AssetView> {
  const { storagePath, ownerId: _owner, ...rest } = asset;
  void _owner;
  return { ...rest, url: await ctx.storage.signedUrl(storagePath, SIGNED_URL_TTL_SEC) };
}

export async function deleteAssets(ctx: AuthContext, assets: Asset[]) {
  await ctx.storage.remove(assets.map((a) => a.storagePath));
  for (const a of assets) await ctx.db.assets.remove(a.id);
}
