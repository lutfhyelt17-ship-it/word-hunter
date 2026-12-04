import { voiceoverPatchSchema, voiceoverRequestSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { toAssetView } from "@/server/assets/service";
import { notFound } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { attachUploadedVoice, generateSceneVoice, removeVoice } from "@/server/services/media";
import { requireAsset, requireScene } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/scenes/[sceneId]/voiceover">;

/** mode "tts" → generate lewat provider; mode "upload" → pakai file audio yang sudah diunggah. */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  const body = await parseJson(req, voiceoverRequestSchema);
  if (body.mode === "tts") {
    return Response.json(await generateSceneVoice(auth, scene, project, body.voiceId, body.speed, req.signal));
  }
  const asset = await requireAsset(auth, body.assetId, ["audio"]);
  const voiceover = await attachUploadedVoice(auth, scene, project, asset);
  return Response.json({ voiceover, asset: await toAssetView(auth, asset) });
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene } = await requireScene(auth, sceneId);
  const patch = await parseJson(req, voiceoverPatchSchema);
  const [vo] = await auth.db.voiceovers.list({ sceneId: scene.id });
  if (!vo) throw notFound("Voice-over");
  return Response.json({ voiceover: await auth.db.voiceovers.update(vo.id, patch) });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene } = await requireScene(auth, sceneId);
  await removeVoice(auth, scene.id);
  return Response.json({ ok: true });
});
