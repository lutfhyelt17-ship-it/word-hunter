import { randomUUID } from "node:crypto";
import { generateIdeasSchema, type Idea } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { handle, parseJson } from "@/server/http";
import { getTextProvider } from "@/server/providers/registry";
import { bumpStatus, requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/ideas">;

/** Buat ide baru. Ide yang disimpan (saved) dipertahankan; ide lama yang belum disimpan diganti. */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const { count } = await parseJson(req, generateIdeasSchema);
  const provider = getTextProvider();
  const s = project.settings;
  const kept = project.extras.ideas.filter((i) => i.saved || i.id === project.extras.selectedIdea?.id);
  const drafts = await provider.generateIdeas(
    {
      topic: s.topic,
      goal: s.goal,
      audience: s.audience,
      language: s.language,
      platform: s.platform,
      tone: s.tone,
      targetDurationSec: s.targetDurationSec,
      count,
      avoidTitles: project.extras.ideas.map((i) => i.title),
    },
    req.signal,
  );
  const fresh: Idea[] = drafts.map((d) => ({ ...d, id: randomUUID(), saved: false, provider: provider.name, isDemo: provider.isDemo }));
  const ideas = [...kept, ...fresh].slice(-60);
  await bumpStatus(auth, project, "ideation");
  const updated = await auth.projects.update(project.id, { extras: { ideas } });
  return Response.json({ project: updated, generated: fresh.length, meta: { provider: provider.name, isDemo: provider.isDemo } });
});
