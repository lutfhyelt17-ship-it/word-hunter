import "server-only";
import { ApiError } from "@/server/errors";
import { demoEnabled, resolveCandidate } from "./status";
import type { ImageGenerationProvider, SpeechToTextProvider, TextGenerationProvider, TextToSpeechProvider } from "./types";
import { AnthropicTextProvider } from "./text/anthropic";
import { OpenAITextProvider } from "./text/openai";
import { DemoTextProvider } from "./text/demo";
import { OpenAIImageProvider } from "./image/openai";
import { OpenAISttProvider, OpenAITtsProvider } from "./speech/openai";
import { ElevenLabsTtsProvider } from "./speech/elevenlabs";

/** Pilih adapter berdasarkan env server. Tidak ada provider → error jelas (bukan hasil palsu). */

export function getTextProvider(): TextGenerationProvider {
  const c = resolveCandidate("text");
  if (c?.provider === "anthropic") return new AnthropicTextProvider();
  if (c?.provider === "openai") return new OpenAITextProvider();
  if (demoEnabled()) return new DemoTextProvider();
  throw notConnected("teks (ide & naskah)");
}

export function getImageProvider(): ImageGenerationProvider {
  const c = resolveCandidate("image");
  if (c?.provider === "openai") return new OpenAIImageProvider();
  throw notConnected("gambar");
}

export function getTtsProvider(): TextToSpeechProvider | null {
  const c = resolveCandidate("tts");
  if (c?.provider === "elevenlabs") return new ElevenLabsTtsProvider();
  if (c?.provider === "openai") return new OpenAITtsProvider();
  return null;
}

export function requireTtsProvider(): TextToSpeechProvider {
  const p = getTtsProvider();
  if (!p) throw notConnected("voice-over (TTS)");
  return p;
}

export function getSttProvider(): SpeechToTextProvider | null {
  const c = resolveCandidate("stt");
  if (c?.provider === "openai") return new OpenAISttProvider();
  return null;
}

function notConnected(what: string) {
  return new ApiError(503, "provider_not_connected", `Provider ${what} belum terhubung. Admin perlu menyetel API key di server (lihat Pengaturan → Integrasi).`);
}
