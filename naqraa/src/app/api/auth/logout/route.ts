import { logout } from "@/server/auth";
import { handle } from "@/server/http";

export const POST = handle(async () => {
  await logout();
  return Response.json({ ok: true });
});
