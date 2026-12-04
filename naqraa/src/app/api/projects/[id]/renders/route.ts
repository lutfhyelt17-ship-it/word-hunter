import { renderSettingsSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { handle, parseJson } from "@/server/http";
import { startRender } from "@/server/render/runner";
import { renderJobView } from "@/server/render/view";
import { requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/renders">;

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const jobs = (await auth.db.renderJobs.list({ projectId: project.id }, { orderBy: "createdAt", ascending: false })).slice(0, 20);
  return Response.json({ jobs: await Promise.all(jobs.map((j) => renderJobView(auth, j, project.title))) });
});

export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const settings = await parseJson(req, renderSettingsSchema);
  const job = await startRender(auth, project.id, settings, new URL(req.url).origin);
  return Response.json({ job: await renderJobView(auth, job, project.title) }, { status: 202 });
});
