import { z } from "zod";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { getTextProvider } from "@/server/providers/registry";
import { bumpStatus, listScenes, loadWorkspace, requireProject, sceneFromDraft } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/script">;

const bodySchema = z.object({
  /** Wajib true bila proyek sudah punya scene: naskah lama akan diganti. */
  replace: z.boolean().default(false),
});

export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const { replace } = await parseJson(req, bodySchema);
  const idea = project.extras.selectedIdea;
  if (!idea) throw new ApiError(422, "no_idea", "Pilih satu ide terlebih dahulu di langkah Ide.");
  const existing = await listScenes(auth, project);
  if (existing.length && !replace) {
    throw new ApiError(409, "script_exists", "Proyek sudah memiliki naskah. Konfirmasi untuk menggantinya.");
  }
  const provider = getTextProvider();
  const s = project.settings;
  // Hasilkan dulu; data lama baru dihapus setelah naskah baru berhasil dibuat.
  const drafts = await provider.generateScript(
    {
      topic: s.topic,
      goal: s.goal,
      audience: s.audience,
      language: s.language,
      platform: s.platform,
      tone: s.tone,
      targetDurationSec: s.targetDurationSec,
      visualStyle: s.visualStyle,
      idea,
    },
    req.signal,
  );
  for (const sc of existing) {
    await auth.db.visuals.removeWhere({ sceneId: sc.id });
    await auth.db.voiceovers.removeWhere({ sceneId: sc.id });
    await auth.db.scenes.remove(sc.id);
  }
  for (const [i, d] of drafts.entries()) {
    await auth.db.scenes.insert(sceneFromDraft(d, i, project, provider.name));
  }
  await bumpStatus(auth, project, "scripting");
  return Response.json({ workspace: await loadWorkspace(auth, project.id), meta: { provider: provider.name, isDemo: provider.isDemo } });
});
