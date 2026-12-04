import { brandKitInputSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { handle, parseJson } from "@/server/http";
import { brandKitView, requireAsset } from "@/server/services/workspace";

export const MAX_BRAND_KITS = 20;

export const GET = handle(async () => {
  const auth = await requireAuth();
  const kits = await auth.db.brandKits.list({}, { orderBy: "createdAt" });
  return Response.json({ kits: await Promise.all(kits.map((k) => brandKitView(auth, k))) });
});

export const POST = handle(async (req: Request) => {
  const auth = await requireAuth();
  const input = await parseJson(req, brandKitInputSchema);
  if (input.logoAssetId) await requireAsset(auth, input.logoAssetId, ["image"]);
  if (input.watermarkAssetId) await requireAsset(auth, input.watermarkAssetId, ["image"]);
  if ((await auth.db.brandKits.list()).length >= MAX_BRAND_KITS) throw new ApiError(422, "too_many", `Maksimal ${MAX_BRAND_KITS} brand kit.`);
  const kit = await auth.db.brandKits.insert(input);
  return Response.json({ kit: await brandKitView(auth, kit) }, { status: 201 });
});
