import { sceneVisualSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { handle, parseJson } from "@/server/http";
import { removeVisual, upsertVisual } from "@/server/services/media";
import { bumpStatus, requireAsset, requireScene } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/scenes/[sceneId]/visual">;

/** Pasang gambar (upload/library) ke scene + atur fit, titik fokus, crop. */
export const PUT = handle(async (req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  const input = await parseJson(req, sceneVisualSchema);
  await requireAsset(auth, input.assetId, ["image"]);
  const visual = await upsertVisual(auth, scene.id, input);
  await bumpStatus(auth, project, "visual");
  return Response.json({ visual });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene } = await requireScene(auth, sceneId);
  await removeVisual(auth, scene.id);
  return Response.json({ ok: true });
});
