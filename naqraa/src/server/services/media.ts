import "server-only";
import { getVisualStyle } from "@/lib/config/visual-styles";
import type { SceneVisualInput } from "@/lib/schemas/media";
import type { Asset, Project, Scene, SceneVisual, Voiceover } from "@/lib/types";
import type { AuthContext } from "@/server/auth";
import { deleteAssets, storeAsset, toAssetView } from "@/server/assets/service";
import { ApiError } from "@/server/errors";
import { getImageProvider, requireTtsProvider } from "@/server/providers/registry";
import { bumpStatus } from "./workspace";

export async function upsertVisual(ctx: AuthContext, sceneId: string, input: SceneVisualInput): Promise<SceneVisual> {
  const [existing] = await ctx.db.visuals.list({ sceneId });
  const values = { assetId: input.assetId, fit: input.fit, focalX: input.focalX, focalY: input.focalY, crop: input.crop };
  if (existing) return (await ctx.db.visuals.update(existing.id, values))!;
  return ctx.db.visuals.insert({ sceneId, role: "background", ...values });
}

/** Hapus aset buatan AI yang tidak lagi direferensikan di mana pun. */
async function dropIfOrphanAi(ctx: AuthContext, assetId: string | null | undefined) {
  if (!assetId) return;
  const asset = await ctx.db.assets.get(assetId);
  if (!asset || asset.source !== "ai") return;
  const [v, vo] = await Promise.all([ctx.db.visuals.list({ assetId }), ctx.db.voiceovers.list({ assetId })]);
  if (v.length || vo.length) return;
  await deleteAssets(ctx, [asset]);
}

export async function generateSceneImage(ctx: AuthContext, scene: Scene, project: Project, prompt: string, signal?: AbortSignal) {
  const provider = getImageProvider();
  const style = getVisualStyle(project.settings.visualStyle);
  const file = await provider.generate({ prompt, aspectRatio: project.aspectRatio, styleSuffix: style.imagePromptSuffix }, signal);
  const asset = await storeAsset(ctx, {
    projectId: project.id,
    data: file.data,
    name: `AI · ${scene.title}`.slice(0, 120) + ".png",
    source: "ai",
    provider: provider.name,
    prompt,
    accept: ["image"],
    trusted: true,
  });
  const [old] = await ctx.db.visuals.list({ sceneId: scene.id });
  const visual = await upsertVisual(ctx, scene.id, { assetId: asset.id, fit: "cover", focalX: 0.5, focalY: 0.5, crop: null });
  if (old && old.assetId !== asset.id) await dropIfOrphanAi(ctx, old.assetId);
  if (prompt !== scene.visualPrompt) await ctx.db.scenes.update(scene.id, { visualPrompt: prompt });
  await bumpStatus(ctx, project, "visual");
  return { visual, asset: await toAssetView(ctx, asset) };
}

async function upsertVoiceRow(ctx: AuthContext, sceneId: string, values: Partial<Omit<Voiceover, "id" | "ownerId" | "createdAt" | "updatedAt" | "sceneId">>) {
  const [existing] = await ctx.db.voiceovers.list({ sceneId });
  if (existing) return { row: (await ctx.db.voiceovers.update(existing.id, values))!, previousAssetId: existing.assetId };
  const row = await ctx.db.voiceovers.insert({
    sceneId,
    assetId: null,
    source: "tts",
    provider: null,
    voiceId: null,
    speed: 1,
    volume: 1,
    status: "pending",
    error: null,
    ...values,
  });
  return { row, previousAssetId: null };
}

export async function generateSceneVoice(ctx: AuthContext, scene: Scene, project: Project, voiceId: string, speed: number, signal?: AbortSignal) {
  const text = scene.narration.trim();
  if (!text) throw new ApiError(422, "empty_narration", `Narasi "${scene.title}" masih kosong.`);
  const provider = requireTtsProvider();
  let file;
  try {
    file = await provider.synthesize({ text, voiceId, speed, language: project.settings.language }, signal);
  } catch (err) {
    const message = err instanceof ApiError ? err.message : "Gagal membuat suara.";
    await upsertVoiceRow(ctx, scene.id, { status: "failed", error: message, provider: provider.name, voiceId, speed, source: "tts" });
    throw err;
  }
  const asset = await storeAsset(ctx, {
    projectId: project.id,
    data: file.data,
    name: `Voice · ${scene.title}`.slice(0, 120) + ".mp3",
    source: "ai",
    provider: provider.name,
    prompt: text.slice(0, 1000),
    accept: ["audio"],
    trusted: true,
  });
  const { row, previousAssetId } = await upsertVoiceRow(ctx, scene.id, {
    assetId: asset.id,
    source: "tts",
    provider: provider.name,
    voiceId,
    speed,
    status: "ready",
    error: null,
  });
  if (previousAssetId && previousAssetId !== asset.id) await dropIfOrphanAi(ctx, previousAssetId);
  await bumpStatus(ctx, project, "audio");
  return { voiceover: row, asset: await toAssetView(ctx, asset) };
}

export async function attachUploadedVoice(ctx: AuthContext, scene: Scene, project: Project, asset: Asset) {
  if (asset.kind !== "audio") throw new ApiError(422, "wrong_asset_kind", "Pilih file audio.");
  const { row, previousAssetId } = await upsertVoiceRow(ctx, scene.id, {
    assetId: asset.id,
    source: "upload",
    provider: null,
    voiceId: null,
    status: "ready",
    error: null,
  });
  if (previousAssetId && previousAssetId !== asset.id) await dropIfOrphanAi(ctx, previousAssetId);
  await bumpStatus(ctx, project, "audio");
  return row;
}

export async function removeVoice(ctx: AuthContext, sceneId: string) {
  const [existing] = await ctx.db.voiceovers.list({ sceneId });
  if (!existing) return;
  await ctx.db.voiceovers.remove(existing.id);
  await dropIfOrphanAi(ctx, existing.assetId);
}

export async function removeVisual(ctx: AuthContext, sceneId: string) {
  const [existing] = await ctx.db.visuals.list({ sceneId });
  if (!existing) return;
  await ctx.db.visuals.remove(existing.id);
  await dropIfOrphanAi(ctx, existing.assetId);
}

/** Hapus aset beserta semua referensinya (setara FK cascade / set null). */
export async function deleteAssetEverywhere(ctx: AuthContext, asset: Asset) {
  await ctx.db.visuals.removeWhere({ assetId: asset.id });
  for (const vo of await ctx.db.voiceovers.list({ assetId: asset.id })) {
    await ctx.db.voiceovers.update(vo.id, { assetId: null, status: "failed", error: "File audio telah dihapus." });
  }
  for (const kit of await ctx.db.brandKits.list()) {
    const patch: { logoAssetId?: null; watermarkAssetId?: null } = {};
    if (kit.logoAssetId === asset.id) patch.logoAssetId = null;
    if (kit.watermarkAssetId === asset.id) patch.watermarkAssetId = null;
    if (Object.keys(patch).length) await ctx.db.brandKits.update(kit.id, patch);
  }
  await deleteAssets(ctx, [asset]);
}
