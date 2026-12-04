import type { SystemStatus } from "@/lib/types";
import { requireAuth } from "@/server/auth";
import { backendDetail, getBackendMode } from "@/server/env";
import { handle } from "@/server/http";
import { getProviderStatuses } from "@/server/providers/status";

export const GET = handle(async () => {
  await requireAuth();
  const backend = getBackendMode();
  const body: SystemStatus = { backend, backendDetail: backendDetail(backend), providers: getProviderStatuses() };
  return Response.json(body);
});
