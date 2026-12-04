import { createProjectSchema, listProjectsQuerySchema } from "@/lib/schemas/project";
import { requireAuth } from "@/server/auth";
import { handle, parseJson, parseQuery } from "@/server/http";

export const GET = handle(async (req: Request) => {
  const { projects } = await requireAuth();
  const query = parseQuery(req.url, listProjectsQuerySchema);
  return Response.json({ projects: await projects.list(query) });
});

export const POST = handle(async (req: Request) => {
  const { projects } = await requireAuth();
  const input = await parseJson(req, createProjectSchema);
  return Response.json({ project: await projects.create(input) }, { status: 201 });
});
