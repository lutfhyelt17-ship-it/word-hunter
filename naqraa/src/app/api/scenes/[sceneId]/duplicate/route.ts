import { randomUUID } from "node:crypto";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle } from "@/server/http";
import { MAX_SCENES, listScenes, renumber, requireScene } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/scenes/[sceneId]/duplicate">;

export const POST = handle(async (_req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  const scenes = await listScenes(auth, project);
  if (scenes.length >= MAX_SCENES) throw new ApiError(422, "too_many_scenes", `Maksimal ${MAX_SCENES} scene per proyek.`);
  const { id: _id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest } = scene;
  void _id; void _o; void _c; void _u;
  const motion = { ...rest.motion, layers: rest.motion.layers.map((l) => ({ ...l, id: randomUUID() })) };
  const copy = await auth.db.scenes.insert({ ...rest, motion, title: `${scene.title} (salinan)`.slice(0, 120), position: scene.position + 1 });
  const [visual] = await auth.db.visuals.list({ sceneId: scene.id });
  if (visual) {
    await auth.db.visuals.insert({ sceneId: copy.id, assetId: visual.assetId, role: visual.role, fit: visual.fit, focalX: visual.focalX, focalY: visual.focalY, crop: visual.crop });
  }
  const [vo] = await auth.db.voiceovers.list({ sceneId: scene.id });
  if (vo) {
    const { id: _vid, ownerId: _vo, createdAt: _vc, updatedAt: _vu, ...voRest } = vo;
    void _vid; void _vo; void _vc; void _vu;
    await auth.db.voiceovers.insert({ ...voRest, sceneId: copy.id });
  }
  const idx = scenes.findIndex((s) => s.id === scene.id);
  await renumber(auth, [...scenes.slice(0, idx + 1), copy, ...scenes.slice(idx + 1)]);
  return Response.json({ scene: copy }, { status: 201 });
});
