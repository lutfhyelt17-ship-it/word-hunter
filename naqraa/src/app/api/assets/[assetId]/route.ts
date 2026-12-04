import { requireAuth } from "@/server/auth";
import { handle } from "@/server/http";
import { deleteAssetEverywhere } from "@/server/services/media";
import { requireAsset } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/assets/[assetId]">;

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { assetId } = await ctx.params;
  const auth = await requireAuth();
  await deleteAssetEverywhere(auth, await requireAsset(auth, assetId));
  return Response.json({ ok: true });
});
