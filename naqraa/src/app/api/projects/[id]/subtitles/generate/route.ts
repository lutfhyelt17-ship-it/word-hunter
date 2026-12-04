import { z } from "zod";
import { cuesFromWords, estimateCues } from "@/lib/subtitles";
import { subtitleStyleSchema, type SubtitleCue } from "@/lib/schemas/media";
import { workspaceTimeline } from "@/lib/video/props";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { getSttProvider } from "@/server/providers/registry";
import { loadWorkspace, normalizeTrack } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/subtitles/generate">;

const bodySchema = z.object({ source: z.enum(["script", "transcript"]) });

/**
 * script     → waktu DIPERKIRAKAN dari panjang teks per scene (timingSource "estimated").
 * transcript → audio voice-over tiap scene ditranskripsi provider STT (timestamp per kata).
 */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const ws = await loadWorkspace(auth, id);
  const { source } = await parseJson(req, bodySchema);
  if (!ws.scenes.length) throw new ApiError(422, "no_scenes", "Buat naskah terlebih dahulu.");
  const timeline = workspaceTimeline(ws, ws.project.extras.fps);
  let cues: SubtitleCue[] = [];
  let timingSource: "estimated" | "transcribed" = "estimated";
  let skipped = 0;

  if (source === "script") {
    cues = estimateCues(ws.scenes, timeline);
  } else {
    const stt = getSttProvider();
    if (!stt) throw new ApiError(503, "provider_not_connected", "Provider transkripsi (STT) belum terhubung. Gunakan subtitle dari naskah (waktu perkiraan).");
    timingSource = "transcribed";
    for (const [i, scene] of ws.scenes.entries()) {
      const vo = ws.voiceovers.find((v) => v.sceneId === scene.id && v.status === "ready" && v.assetId);
      const asset = vo?.assetId ? await auth.db.assets.get(vo.assetId) : null;
      if (!asset) {
        skipped++;
        continue;
      }
      const data = await auth.storage.read(asset.storagePath);
      const { words } = await stt.transcribe({ data: new Uint8Array(data), mimeType: asset.mimeType }, ws.project.settings.language, req.signal);
      const entry = timeline.entries[i];
      const offset = entry.startMs + Math.round((entry.transitionInFrames / timeline.fps) * 1000);
      cues.push(...cuesFromWords(words, offset));
    }
    if (!cues.length) throw new ApiError(422, "no_voice", "Belum ada voice-over yang bisa ditranskripsi. Buat voice-over terlebih dahulu.");
  }

  const [existing] = await auth.db.subtitles.list({ projectId: ws.project.id });
  const style = existing ? subtitleStyleSchema.parse(existing.style ?? {}) : subtitleStyleSchema.parse({});
  const values = { cues, style, timingSource, language: ws.project.settings.language };
  const track = existing ? await auth.db.subtitles.update(existing.id, values) : await auth.db.subtitles.insert({ projectId: ws.project.id, ...values });
  return Response.json({ track: normalizeTrack(track), skippedScenes: skipped });
});
