import { requireAuth } from "@/server/auth";
import { notFound } from "@/server/errors";
import { assertUuid, handle } from "@/server/http";
import { cancelRender } from "@/server/render/runner";

type Ctx = RouteContext<"/api/renders/[jobId]/cancel">;

export const POST = handle(async (_req: Request, ctx: Ctx) => {
  const { jobId } = await ctx.params;
  assertUuid(jobId, "Render");
  const auth = await requireAuth();
  const job = await auth.db.renderJobs.get(jobId);
  if (!job) throw notFound("Render");
  await cancelRender(auth, job);
  return Response.json({ ok: true });
});
