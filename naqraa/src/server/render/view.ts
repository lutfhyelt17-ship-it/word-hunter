import "server-only";
import type { RenderJob, RenderJobView } from "@/lib/types";
import type { AuthContext } from "@/server/auth";
import { SIGNED_URL_TTL_SEC } from "@/server/storage";
import { reconcileJob } from "./runner";

/** Tautan unduh hanya dibuat bila job sukses DAN file benar-benar ada di storage. */
export async function renderJobView(ctx: AuthContext, raw: RenderJob, title: string): Promise<RenderJobView> {
  const job = await reconcileJob(ctx, raw);
  if (job.status !== "succeeded" || !job.outputAssetId) return { ...job, downloadUrl: null, outputSizeBytes: null };
  const asset = await ctx.db.assets.get(job.outputAssetId);
  if (!asset) return { ...job, downloadUrl: null, outputSizeBytes: null, error: "File hasil render sudah tidak tersedia." };
  const name = `${title.replace(/[^\p{L}\p{N}\- ]+/gu, "").trim().replace(/\s+/g, "-").slice(0, 60) || "naqraa-video"}.mp4`;
  return {
    ...job,
    downloadUrl: await ctx.storage.signedUrl(asset.storagePath, SIGNED_URL_TTL_SEC, name),
    outputSizeBytes: asset.sizeBytes,
  };
}
