import { requireAuth } from "@/server/auth";
import { notFound } from "@/server/errors";
import { assertUuid, handle } from "@/server/http";
import { renderJobView } from "@/server/render/view";
import { requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/renders/[jobId]">;

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { jobId } = await ctx.params;
  assertUuid(jobId, "Render");
  const auth = await requireAuth();
  const job = await auth.db.renderJobs.get(jobId);
  if (!job) throw notFound("Render");
  const project = await requireProject(auth, job.projectId);
  return Response.json({ job: await renderJobView(auth, job, project.title) });
});
