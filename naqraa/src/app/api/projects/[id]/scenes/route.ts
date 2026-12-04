import { defaultMotion } from "@/lib/scene-defaults";
import { createSceneSchema, reorderScenesSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { MAX_SCENES, bumpStatus, listScenes, renumber, requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/scenes">;

/** Tambah scene kosong (atau dengan isi) setelah scene tertentu. */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const body = await parseJson(req, createSceneSchema);
  const scenes = await listScenes(auth, project);
  if (scenes.length >= MAX_SCENES) throw new ApiError(422, "too_many_scenes", `Maksimal ${MAX_SCENES} scene per proyek.`);
  const afterIdx = body.afterSceneId ? scenes.findIndex((s) => s.id === body.afterSceneId) : scenes.length - 1;
  const position = afterIdx + 1;
  const f = body.fields ?? {};
  const scene = await auth.db.scenes.insert({
    projectId: project.id,
    position,
    title: f.title ?? `Scene ${scenes.length + 1}`,
    narration: f.narration ?? "",
    onScreenText: f.onScreenText ?? "",
    visualDescription: f.visualDescription ?? "",
    visualPrompt: f.visualPrompt ?? "",
    durationMs: f.durationMs ?? 4000,
    transitionIn: f.transitionIn ?? "fade",
    transitionOut: f.transitionOut ?? "fade",
    cameraNotes: f.cameraNotes ?? "",
    motion: f.motion ?? defaultMotion(project.settings.visualStyle),
    generatedBy: null,
  });
  const ordered = [...scenes.slice(0, position), scene, ...scenes.slice(position)];
  await renumber(auth, ordered);
  await bumpStatus(auth, project, "scripting");
  return Response.json({ scene: { ...scene, position } }, { status: 201 });
});

/** Ubah urutan scene. `order` harus memuat semua id scene proyek tepat sekali. */
export const PUT = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const { order } = await parseJson(req, reorderScenesSchema);
  const scenes = await listScenes(auth, project);
  const byId = new Map(scenes.map((s) => [s.id, s]));
  if (order.length !== scenes.length || new Set(order).size !== order.length || order.some((x) => !byId.has(x))) {
    throw new ApiError(422, "invalid_order", "Urutan scene tidak sesuai dengan data terbaru. Muat ulang halaman.");
  }
  await renumber(auth, order.map((x) => byId.get(x)!));
  await bumpStatus(auth, project, project.status);
  return Response.json({ ok: true });
});
