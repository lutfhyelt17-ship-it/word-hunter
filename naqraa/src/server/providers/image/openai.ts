import "server-only";
import { ApiError } from "@/server/errors";
import { fetchOk, providerError } from "../errors";
import { openaiBase, openaiHeaders } from "../text/openai";
import type { ImageGenerationProvider, ImageRequest, GeneratedFile } from "../types";

const SIZES: Record<string, string> = { "9:16": "1024x1536", "4:5": "1024x1536", "16:9": "1536x1024", "1:1": "1024x1024" };

export class OpenAIImageProvider implements ImageGenerationProvider {
  readonly name = "openai";
  private model = process.env.NAQRAA_OPENAI_IMAGE_MODEL || "gpt-image-1";

  async generate(req: ImageRequest, signal?: AbortSignal): Promise<GeneratedFile> {
    try {
      const res = await fetchOk(`${openaiBase()}/images/generations`, {
        method: "POST",
        headers: openaiHeaders(),
        signal,
        body: JSON.stringify({
          model: this.model,
          prompt: `${req.prompt}. Style: ${req.styleSuffix}. No text, no letters, no watermark.`.slice(0, 3800),
          size: SIZES[req.aspectRatio] ?? "1024x1024",
          n: 1,
        }),
      });
      const data = (await res.json()) as { data?: { b64_json?: string; url?: string }[] };
      const item = data.data?.[0];
      if (item?.b64_json) return { data: new Uint8Array(Buffer.from(item.b64_json, "base64")), mimeType: "image/png" };
      if (item?.url) {
        const img = await fetchOk(item.url, { signal });
        return { data: new Uint8Array(await img.arrayBuffer()), mimeType: img.headers.get("content-type") ?? "image/png" };
      }
      throw new ApiError(502, "provider_empty", "Provider gambar tidak mengembalikan gambar.");
    } catch (err) {
      throw providerError("openai", "images.generations", err);
    }
  }
}
