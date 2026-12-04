import { updateProjectSchema } from "@/lib/schemas/project";
import { requireAuth } from "@/server/auth";
import { notFound } from "@/server/errors";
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

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  assertUuid(id);
  const { projects } = await requireAuth();
  if (!(await projects.remove(id))) throw notFound("Proyek");
  return Response.json({ ok: true });
});
