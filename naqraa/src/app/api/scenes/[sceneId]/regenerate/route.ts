import { toExit, toTransition } from "@/lib/scene-defaults";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle } from "@/server/http";
import { getTextProvider } from "@/server/providers/registry";
import { listScenes, requireScene, sceneToDraft } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/scenes/[sceneId]/regenerate">;

/** Tulis ulang teks satu scene dengan AI. Motion, visual, dan voice dipertahankan. */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  const idea = project.extras.selectedIdea;
  if (!idea) throw new ApiError(422, "no_idea", "Pilih satu ide terlebih dahulu di langkah Ide.");
  const scenes = await listScenes(auth, project);
  const index = scenes.findIndex((s) => s.id === scene.id);
  const provider = getTextProvider();
  const s = project.settings;
  const d = await provider.regenerateScene(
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
      scenes: scenes.map(sceneToDraft),
      index,
    },
    req.signal,
  );
  const updated = await auth.db.scenes.update(scene.id, {
    title: d.title,
    narration: d.narration,
    onScreenText: d.onScreenText,
    visualDescription: d.visualDescription,
    visualPrompt: d.visualPrompt,
    durationMs: Math.round(Math.min(120, Math.max(0.5, d.durationSec)) * 1000),
    transitionIn: index === 0 ? scene.transitionIn : toTransition(d.transitionIn),
    transitionOut: toExit(d.transitionOut),
    cameraNotes: d.cameraNotes,
    generatedBy: provider.name,
  });
  return Response.json({ scene: updated, meta: { provider: provider.name, isDemo: provider.isDemo } });
});
