import { z } from "zod";
import { brandKitInputSchema } from "@/lib/schemas/media";
import { requireAuth } from "@/server/auth";
import { notFound, validationError } from "@/server/errors";
import { assertUuid, handle, parseJson } from "@/server/http";
import { brandKitView, requireAsset } from "@/server/services/workspace";

type Ctx = RouteContext<"/api/brand-kits/[kitId]">;

const patchSchema = brandKitInputSchema.partial();

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const { kitId } = await ctx.params;
  assertUuid(kitId, "Brand kit");
  const auth = await requireAuth();
  const raw = await parseJson(req, z.record(z.string(), z.unknown()));
  const result = patchSchema.safeParse(raw);
  if (!result.success) throw validationError(result.error);
  // partial() masih mengisi nilai default; simpan hanya field yang benar-benar dikirim.
  const patch = Object.fromEntries(Object.entries(result.data).filter(([k]) => k in raw));
  if (patch.logoAssetId) await requireAsset(auth, patch.logoAssetId as string, ["image"]);
  if (patch.watermarkAssetId) await requireAsset(auth, patch.watermarkAssetId as string, ["image"]);
  const kit = await auth.db.brandKits.update(kitId, patch);
  if (!kit) throw notFound("Brand kit");
  return Response.json({ kit: await brandKitView(auth, kit) });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { kitId } = await ctx.params;
  assertUuid(kitId, "Brand kit");
  const auth = await requireAuth();
  if (!(await auth.db.brandKits.remove(kitId))) throw notFound("Brand kit");
  return Response.json({ ok: true });
});
