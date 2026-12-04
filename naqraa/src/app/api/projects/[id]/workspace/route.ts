import { requireAuth } from "@/server/auth";
import { handle } from "@/server/http";
import { loadWorkspace } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/workspace">;

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  return Response.json(await loadWorkspace(auth, id));
});
