import { CONTENT_LANGUAGES, valuesOf } from "@/lib/config/options";
import { z } from "zod";
import { requireAuth } from "@/server/auth";
import { handle, parseQuery } from "@/server/http";
import { getTtsProvider } from "@/server/providers/registry";

const query = z.object({ language: z.enum(valuesOf(CONTENT_LANGUAGES)).optional() });

/** Daftar suara dari provider TTS yang terhubung. Tanpa provider → daftar kosong + connected:false. */
export const GET = handle(async (req: Request) => {
  await requireAuth();
  const { language } = parseQuery(req.url, query);
  const provider = getTtsProvider();
  if (!provider) return Response.json({ connected: false, provider: null, voices: [] });
  return Response.json({ connected: true, provider: provider.name, voices: await provider.listVoices(language) });
});
