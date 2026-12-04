import { z } from "zod";
import { subtitleStyleSchema, subtitleTrackInputSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { handle, parseJson } from "@/server/http";
import { normalizeTrack, requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/subtitles">;

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const [track] = await auth.db.subtitles.list({ projectId: project.id });
  return Response.json({ track: normalizeTrack(track ?? null) });
});

const putSchema = subtitleTrackInputSchema.extend({
  timingSource: z.enum(["estimated", "transcribed", "manual"]),
});

/** Simpan cue & gaya. Klien mengirim timingSource "manual" bila pengguna mengubah waktu. */
export const PUT = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const body = await parseJson(req, putSchema);
  const cues = [...body.cues].sort((a, b) => a.startMs - b.startMs);
  const [existing] = await auth.db.subtitles.list({ projectId: project.id });
  const values = { cues, style: subtitleStyleSchema.parse(body.style), timingSource: body.timingSource, language: project.settings.language };
  const track = existing
    ? await auth.db.subtitles.update(existing.id, values)
    : await auth.db.subtitles.insert({ projectId: project.id, ...values });
  return Response.json({ track: normalizeTrack(track) });
});
