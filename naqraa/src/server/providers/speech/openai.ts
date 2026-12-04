import "server-only";
import { fetchOk, providerError } from "../errors";
import { openaiBase, openaiHeaders } from "../text/openai";
import type { ContentLanguage } from "@/lib/config/options";
import type { GeneratedFile, SpeechRequest, SpeechToTextProvider, TextToSpeechProvider, TranscriptWord, Voice } from "../types";

const VOICES: Voice[] = [
  ["alloy", "Alloy", "Netral, seimbang"],
  ["ash", "Ash", "Tegas, jelas"],
  ["ballad", "Ballad", "Lembut, ekspresif"],
  ["coral", "Coral", "Hangat, ramah"],
  ["echo", "Echo", "Tenang, rendah"],
  ["fable", "Fable", "Bercerita"],
  ["nova", "Nova", "Ceria, energik"],
  ["onyx", "Onyx", "Dalam, berwibawa"],
  ["sage", "Sage", "Bijak, kalem"],
  ["shimmer", "Shimmer", "Cerah, jernih"],
].map(([id, name, description]) => ({ id, name, description, language: "multi" }));

export class OpenAITtsProvider implements TextToSpeechProvider {
  readonly name = "openai";
  private model = process.env.NAQRAA_OPENAI_TTS_MODEL || "gpt-4o-mini-tts";

  async listVoices() {
    return VOICES;
  }

  async synthesize(req: SpeechRequest, signal?: AbortSignal): Promise<GeneratedFile> {
    try {
      const res = await fetchOk(`${openaiBase()}/audio/speech`, {
        method: "POST",
        headers: openaiHeaders(),
        signal,
        body: JSON.stringify({
          model: this.model,
          voice: VOICES.some((v) => v.id === req.voiceId) ? req.voiceId : "alloy",
          input: req.text.slice(0, 4000),
          speed: Math.min(2, Math.max(0.5, req.speed)),
          response_format: "mp3",
        }),
      });
      return { data: new Uint8Array(await res.arrayBuffer()), mimeType: "audio/mpeg" };
    } catch (err) {
      throw providerError("openai", "audio.speech", err);
    }
  }
}

export class OpenAISttProvider implements SpeechToTextProvider {
  readonly name = "openai";

  async transcribe(audio: GeneratedFile, language: ContentLanguage, signal?: AbortSignal) {
    try {
      const form = new FormData();
      const ext = audio.mimeType.includes("wav") ? "wav" : audio.mimeType.includes("ogg") ? "ogg" : audio.mimeType.includes("mp4") ? "m4a" : "mp3";
      form.append("file", new Blob([audio.data as BlobPart], { type: audio.mimeType }), `audio.${ext}`);
      form.append("model", process.env.NAQRAA_OPENAI_STT_MODEL || "whisper-1");
      form.append("response_format", "verbose_json");
      form.append("timestamp_granularities[]", "word");
      form.append("language", language);
      const res = await fetchOk(`${openaiBase()}/audio/transcriptions`, { method: "POST", headers: openaiHeaders(false), body: form, signal });
      const data = (await res.json()) as { text?: string; words?: { word: string; start: number; end: number }[] };
      const words: TranscriptWord[] = (data.words ?? []).map((w) => ({ text: w.word, startMs: Math.round(w.start * 1000), endMs: Math.round(w.end * 1000) }));
      return { text: data.text ?? "", words };
    } catch (err) {
      throw providerError("openai", "audio.transcriptions", err);
    }
  }
}
