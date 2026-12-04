import { z } from "zod";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { requireTtsProvider } from "@/server/providers/registry";
import { generateSceneVoice } from "@/server/services/media";
import { listScenes, requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/voiceovers">;

const bodySchema = z.object({
  voiceId: z.string().min(1).max(100),
  speed: z.number().min(0.5).max(2).default(1),
  /** true = lewati scene yang sudah punya voice siap pakai. */
  onlyMissing: z.boolean().default(true),
});

/** Generate voice-over untuk semua scene secara berurutan. Melaporkan hasil per scene apa adanya. */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const body = await parseJson(req, bodySchema);
  requireTtsProvider();
  const scenes = await listScenes(auth, project);
  const existing = await auth.db.voiceovers.listIn("sceneId", scenes.map((s) => s.id));
  const results: { sceneId: string; status: "ready" | "skipped" | "failed"; message?: string }[] = [];
  for (const scene of scenes) {
    if (req.signal.aborted) break;
    const ready = existing.some((v) => v.sceneId === scene.id && v.status === "ready" && v.assetId);
    if (!scene.narration.trim() || (body.onlyMissing && ready)) {
      results.push({ sceneId: scene.id, status: "skipped", message: scene.narration.trim() ? "Sudah ada voice" : "Narasi kosong" });
      continue;
    }
    try {
      await generateSceneVoice(auth, scene, project, body.voiceId, body.speed, req.signal);
      results.push({ sceneId: scene.id, status: "ready" });
    } catch (err) {
      results.push({ sceneId: scene.id, status: "failed", message: err instanceof ApiError ? err.message : "Gagal membuat suara." });
      if (err instanceof ApiError && (err.code === "provider_auth" || err.code === "provider_not_connected")) break;
    }
  }
  return Response.json({ results });
});
