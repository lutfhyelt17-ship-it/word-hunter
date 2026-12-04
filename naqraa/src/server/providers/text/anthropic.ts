import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { ApiError } from "@/server/errors";
import { providerError } from "../errors";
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
 * Adapter Claude (Anthropic) memakai SDK resmi + structured outputs.
 * Server-side fallbacks diaktifkan: jika model utama tidak tersedia/menolak,
 * API otomatis mencoba model cadangan default.
 */
export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";

export class AnthropicTextProvider implements TextGenerationProvider {
  readonly name = "anthropic";
  readonly isDemo = false;
  private client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 5 * 60_000 });
  private model = process.env.NAQRAA_ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL;

  private async ask<T extends z.ZodType>(schema: T, prompt: string, signal?: AbortSignal): Promise<z.infer<T>> {
    try {
      const msg = await this.client.beta.messages.parse(
        {
          model: this.model,
          max_tokens: 16000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { format: betaZodOutputFormat(schema), effort: "medium" },
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: prompt }],
        },
        { signal },
      );
      if (msg.stop_reason === "refusal") {
        throw new ApiError(422, "provider_refused", "Model menolak permintaan ini. Ubah topik atau kata-katanya lalu coba lagi.");
      }
      if (msg.stop_reason === "max_tokens" || msg.parsed_output == null) {
        throw new ApiError(502, "provider_incomplete", "Jawaban AI terpotong atau tidak lengkap. Coba lagi dengan durasi lebih pendek.");
      }
      return msg.parsed_output as z.infer<T>;
    } catch (err) {
      throw providerError("anthropic", "messages.parse", err);
    }
  }

  async generateIdeas(req: Parameters<TextGenerationProvider["generateIdeas"]>[0], signal?: AbortSignal) {
    return sanitizeIdeas(await this.ask(ideaOutputSchema, ideasPrompt(req), signal), req);
  }

  async generateScript(req: Parameters<TextGenerationProvider["generateScript"]>[0], signal?: AbortSignal) {
    const scenes = sanitizeScenes(await this.ask(scriptOutputSchema, scriptPrompt(req), signal));
    if (scenes.length === 0) throw new ApiError(502, "provider_empty", "AI tidak menghasilkan scene. Coba lagi.");
    return scenes;
  }

  async regenerateScene(req: Parameters<TextGenerationProvider["regenerateScene"]>[0], signal?: AbortSignal) {
    const [scene] = sanitizeScenes(await this.ask(scriptOutputSchema, regeneratePrompt(req), signal));
    if (!scene) throw new ApiError(502, "provider_empty", "AI tidak menghasilkan scene. Coba lagi.");
    return scene;
  }
}
