import { z } from "zod";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { generateSceneImage } from "@/server/services/media";
import { requireScene } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/scenes/[sceneId]/image">;

const bodySchema = z.object({ prompt: z.string().trim().max(1500).optional() });

/** Generate gambar AI untuk scene (memakai prompt visual scene bila prompt tidak dikirim). */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { sceneId } = await ctx.params;
  const auth = await requireAuth();
  const { scene, project } = await requireScene(auth, sceneId);
  const { prompt } = await parseJson(req, bodySchema);
  const finalPrompt = (prompt || scene.visualPrompt || scene.visualDescription).trim();
  if (finalPrompt.length < 3) throw new ApiError(422, "empty_prompt", "Isi prompt visual terlebih dahulu.");
  return Response.json(await generateSceneImage(auth, scene, project, finalPrompt, req.signal));
});
