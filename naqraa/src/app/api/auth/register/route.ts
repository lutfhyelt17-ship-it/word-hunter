import { registerSchema } from "@/lib/schemas/auth";
import { register } from "@/server/auth";
import { handle, parseJson } from "@/server/http";

export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, registerSchema);
  const result = await register(input);
  return Response.json(result, { status: 201 });
});
