import { requireAuth } from "@/server/auth";
import { getBackendMode } from "@/server/env";
import { handle } from "@/server/http";

export const GET = handle(async () => {
  const { user } = await requireAuth();
  return Response.json({ user, backend: getBackendMode() });
});
