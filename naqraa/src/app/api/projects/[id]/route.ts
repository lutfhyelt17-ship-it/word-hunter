import { updateProjectSchema } from "@/lib/schemas/project";
import { requireAuth } from "@/server/auth";
import { ApiError, notFound } from "@/server/errors";
import { cascadeDeleteLocalProject } from "@/server/data/local-table";
import { isRenderActive } from "@/server/render/runner";
import { assertUuid, handle, parseJson } from "@/server/http";

type Ctx = RouteContext<"/api/projects/[id]">;

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  assertUuid(id);
  const { projects } = await requireAuth();
  const project = await projects.get(id);
  if (!project) throw notFound("Proyek");
  return Response.json({ project });
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  assertUuid(id);
  const { projects } = await requireAuth();
  const project = await projects.update(id, await parseJson(req, updateProjectSchema));
  if (!project) throw notFound("Proyek");
  return Response.json({ project });
});

/** Hapus proyek beserta scene, voice, subtitle, render, dan file aset proyek di storage. */
export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  assertUuid(id);
  const auth = await requireAuth();
  const project = await auth.projects.get(id);
  if (!project) throw notFound("Proyek");
  if (await isRenderActive(id)) throw new ApiError(409, "render_running", "Proyek sedang dirender. Batalkan render terlebih dahulu.");
  const assets = await auth.db.assets.list({ projectId: id });
  if (!(await auth.projects.remove(id))) throw notFound("Proyek");
  if (auth.mode === "local") await cascadeDeleteLocalProject(auth.user.id, id);
  // File storage tidak ikut terhapus oleh FK database — hapus eksplisit (best effort).
  try {
    await auth.storage.remove(assets.map((a) => a.storagePath));
  } catch (err) {
    console.error("[projects] gagal menghapus file storage", err instanceof Error ? err.message : String(err));
  }
  return Response.json({ ok: true });
});
