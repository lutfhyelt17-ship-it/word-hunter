/**
 * Kontrak provider. Aplikasi hanya bergantung pada interface ini; vendor
 * (Anthropic, OpenAI, ElevenLabs, Remotion Lambda, …) adalah adapter yang
 * dapat diganti. Semua adapter berjalan di server — API key tidak pernah
 * dikirim ke browser.
 *
 * Setiap hasil membawa `provider` dan `isDemo` agar UI dapat memberi label
 * DEMO dan tidak pernah menyamarkan hasil template sebagai hasil AI.
 */

import type { AspectRatio, ContentLanguage, Platform, Tone, VideoGoal } from "@/lib/config/options";

export interface ProviderMeta {
  provider: string;
  isDemo: boolean;
}

// ---- Teks: ide & naskah ---------------------------------------------------
export interface IdeaRequest {
  topic: string;
  goal: VideoGoal;
  audience: string;
  language: ContentLanguage;
  platform: Platform;
  tone: Tone;
  targetDurationSec: number;
  count: number;
  avoidTitles?: string[];
}

export interface VideoIdea {
  title: string;
  hook: string;
  summary: string;
  audience: string;
  estimatedDurationSec: number;
  platformFit: string;
}

export interface ScriptRequest extends Omit<IdeaRequest, "count" | "avoidTitles"> {
  idea: VideoIdea;
  visualStyle: string;
}

export interface SceneDraft {
  title: string;
  narration: string;
  onScreenText: string;
  visualDescription: string;
  visualPrompt: string;
  durationSec: number;
  transitionIn: string;
  transitionOut: string;
  cameraNotes: string;
}

export interface TextGenerationProvider {
  readonly name: string;
  readonly isDemo: boolean;
  generateIdeas(req: IdeaRequest, signal?: AbortSignal): Promise<VideoIdea[]>;
  generateScript(req: ScriptRequest, signal?: AbortSignal): Promise<SceneDraft[]>;
  regenerateScene(req: ScriptRequest & { scenes: SceneDraft[]; index: number }, signal?: AbortSignal): Promise<SceneDraft>;
}

// ---- Gambar ---------------------------------------------------------------
export interface ImageRequest {
  prompt: string;
  aspectRatio: AspectRatio;
  styleSuffix: string;
}

export interface GeneratedFile {
  data: Uint8Array;
  mimeType: string;
  width?: number;
  height?: number;
  durationMs?: number;
}

export interface ImageGenerationProvider {
  readonly name: string;
  generate(req: ImageRequest, signal?: AbortSignal): Promise<GeneratedFile>;
}

// ---- Suara ----------------------------------------------------------------
export interface Voice {
  id: string;
  name: string;
  language: string;
  description?: string;
  previewUrl?: string;
}

export interface SpeechRequest {
  text: string;
  voiceId: string;
  speed: number; // 0.5..2
  language: ContentLanguage;
}

export interface TextToSpeechProvider {
  readonly name: string;
  listVoices(language?: ContentLanguage): Promise<Voice[]>;
  synthesize(req: SpeechRequest, signal?: AbortSignal): Promise<GeneratedFile>;
}

export interface TranscriptWord {
  text: string;
  startMs: number;
  endMs: number;
}

export interface SpeechToTextProvider {
  readonly name: string;
  transcribe(audio: GeneratedFile, language: ContentLanguage, signal?: AbortSignal): Promise<{ text: string; words: TranscriptWord[] }>;
}

// ---- Render ---------------------------------------------------------------
export interface RenderRequest {
  jobId: string;
  /** Props komposisi Remotion (data scene yang sudah tersimpan). */
  inputProps: Record<string, unknown>;
  width: number;
  height: number;
  fps: number;
  crf: number;
}

export interface VideoRenderProvider {
  readonly name: string;
  render(req: RenderRequest, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<GeneratedFile>;
}
