import { z } from "zod";
import { CONTENT_LANGUAGES, valuesOf } from "@/lib/config/options";
import { requireAuth } from "@/server/auth";
import { handle, parseJson } from "@/server/http";
import { requireTtsProvider } from "@/server/providers/registry";

const bodySchema = z.object({
  voiceId: z.string().min(1).max(100),
  speed: z.number().min(0.5).max(2).default(1),
  language: z.enum(valuesOf(CONTENT_LANGUAGES)).default("id"),
  text: z.string().trim().min(1).max(200).optional(),
});

const SAMPLE = { id: "Halo! Ini contoh suara untuk video kamu.", en: "Hi! This is a sample of the voice for your video." };

/** Contoh suara singkat (tidak disimpan). */
export const POST = handle(async (req: Request) => {
  await requireAuth();
  const body = await parseJson(req, bodySchema);
  const provider = requireTtsProvider();
  const file = await provider.synthesize({ text: body.text ?? SAMPLE[body.language], voiceId: body.voiceId, speed: body.speed, language: body.language }, req.signal);
  return new Response(Buffer.from(file.data), { headers: { "Content-Type": file.mimeType, "Cache-Control": "no-store" } });
});
