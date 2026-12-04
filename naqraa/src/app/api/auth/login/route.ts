import { loginSchema } from "@/lib/schemas/auth";
import { login } from "@/server/auth";
import { handle, parseJson } from "@/server/http";

export const POST = handle(async (req: Request) => {
  const user = await login(await parseJson(req, loginSchema));
  return Response.json({ user });
});
