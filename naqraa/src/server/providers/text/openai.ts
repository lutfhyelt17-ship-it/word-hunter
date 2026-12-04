import "server-only";
import type { z } from "zod";
import { ApiError } from "@/server/errors";
import { fetchOk, providerError } from "../errors";
import {
  SYSTEM_PROMPT,
  ideaOutputSchema,
  ideasPrompt,
  regeneratePrompt,
  sanitizeIdeas,
  sanitizeScenes,
  scriptOutputSchema,
  scriptPrompt,
} from "../prompts";
import type { TextGenerationProvider } from "../types";

/**
 * Adapter OpenAI-compatible (Chat Completions + JSON mode). Base URL bisa
 * diarahkan ke layanan kompatibel lain lewat OPENAI_BASE_URL.
 */
export function openaiBase() {
  return (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
}
export function openaiHeaders(json = true): Record<string, string> {
  return { Authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}`, ...(json ? { "Content-Type": "application/json" } : {}) };
}

const SHAPES = {
  ideas: '{"ideas":[{"title":"","hook":"","summary":"","audience":"","estimatedDurationSec":30,"platformFit":""}]}',
  script:
    '{"scenes":[{"title":"","narration":"","onScreenText":"","visualDescription":"","visualPrompt":"","durationSec":5,"transitionIn":"fade","transitionOut":"fade","cameraNotes":""}]}',
};

export class OpenAITextProvider implements TextGenerationProvider {
  readonly name = "openai";
  readonly isDemo = false;
  private model = process.env.NAQRAA_OPENAI_TEXT_MODEL || "gpt-4.1-mini";

  private async ask<T extends z.ZodType>(schema: T, prompt: string, shape: string, signal?: AbortSignal): Promise<z.infer<T>> {
    let content: string;
    try {
      const res = await fetchOk(`${openaiBase()}/chat/completions`, {
        method: "POST",
        headers: openaiHeaders(),
        signal,
        body: JSON.stringify({
          model: this.model,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: `${SYSTEM_PROMPT}\nRespond with JSON only, exactly in this shape: ${shape}` },
            { role: "user", content: prompt },
          ],
        }),
      });
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      content = data.choices?.[0]?.message?.content ?? "";
    } catch (err) {
      throw providerError("openai", "chat.completions", err);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new ApiError(502, "provider_invalid", "Jawaban AI bukan JSON yang valid. Coba lagi.");
    }
    const result = schema.safeParse(parsed);
    if (!result.success) throw new ApiError(502, "provider_invalid", "Format jawaban AI tidak sesuai. Coba lagi.");
    return result.data;
  }

  async generateIdeas(req: Parameters<TextGenerationProvider["generateIdeas"]>[0], signal?: AbortSignal) {
    return sanitizeIdeas(await this.ask(ideaOutputSchema, ideasPrompt(req), SHAPES.ideas, signal), req);
  }
  async generateScript(req: Parameters<TextGenerationProvider["generateScript"]>[0], signal?: AbortSignal) {
    const scenes = sanitizeScenes(await this.ask(scriptOutputSchema, scriptPrompt(req), SHAPES.script, signal));
    if (!scenes.length) throw new ApiError(502, "provider_empty", "AI tidak menghasilkan scene. Coba lagi.");
    return scenes;
  }
  async regenerateScene(req: Parameters<TextGenerationProvider["regenerateScene"]>[0], signal?: AbortSignal) {
    const [scene] = sanitizeScenes(await this.ask(scriptOutputSchema, regeneratePrompt(req), SHAPES.script, signal));
    if (!scene) throw new ApiError(502, "provider_empty", "AI tidak menghasilkan scene. Coba lagi.");
    return scene;
  }
}
