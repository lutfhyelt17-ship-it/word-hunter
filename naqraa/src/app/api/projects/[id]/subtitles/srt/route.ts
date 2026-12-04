import { toSrt } from "@/lib/subtitles";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle } from "@/server/http";
import { normalizeTrack, requireProject } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/projects/[id]/subtitles/srt">;

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const auth = await requireAuth();
  const project = await requireProject(auth, id);
  const [raw] = await auth.db.subtitles.list({ projectId: project.id });
  const track = normalizeTrack(raw ?? null);
  if (!track?.cues.length) throw new ApiError(404, "no_subtitles", "Belum ada subtitle untuk diekspor.");
  const safe = project.title.replace(/[^\p{L}\p{N}\- ]+/gu, "").trim().replace(/\s+/g, "-").slice(0, 60) || "subtitle";
  return new Response(toSrt(track.cues), {
    headers: {
      "Content-Type": "application/x-subrip; charset=utf-8",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(safe)}.srt"`,
      "Cache-Control": "no-store",
    },
  });
});
