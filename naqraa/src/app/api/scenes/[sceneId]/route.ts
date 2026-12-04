import { updateSceneSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { handle, parseJson } from "@/server/http";
import { listScenes, renumber, requireScene } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/scenes/[sceneId]">;

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  const patch = await parseJson(req, updateSceneSchema);
  const updated = await auth.db.scenes.update(scene.id, patch);
  await auth.projects.update(project.id, { title: project.title }); // sentuh updated_at proyek
  return Response.json({ scene: updated });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  await auth.db.visuals.removeWhere({ sceneId: scene.id });
  await auth.db.voiceovers.removeWhere({ sceneId: scene.id });
  await auth.db.scenes.remove(scene.id);
  await renumber(auth, await listScenes(auth, project));
  return Response.json({ ok: true });
});
