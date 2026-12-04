import { requireAuth } from "@/server/auth";
import { notFound } from "@/server/errors";
import { assertUuid, handle } from "@/server/http";

export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/projects/[id]/duplicate">) => {
  const { id } = await ctx.params;
  assertUuid(id);
  const { projects } = await requireAuth();
  const project = await projects.duplicate(id);
  if (!project) throw notFound("Proyek");
  return Response.json({ project }, { status: 201 });
});
