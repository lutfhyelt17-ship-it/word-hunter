import "server-only";
import { fetchOk, providerError } from "../errors";
import type { GeneratedFile, SpeechRequest, TextToSpeechProvider, Voice } from "../types";

const BASE = "https://api.elevenlabs.io/v1";
const headers = (json = true): Record<string, string> => ({
  "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "",
  ...(json ? { "Content-Type": "application/json" } : {}),
});

type Cache = { at: number; voices: Voice[] };
const g = globalThis as typeof globalThis & { __naqraaElevenVoices?: Cache };

export class ElevenLabsTtsProvider implements TextToSpeechProvider {
  readonly name = "elevenlabs";
  private model = process.env.NAQRAA_ELEVENLABS_MODEL || "eleven_multilingual_v2";

  async listVoices(): Promise<Voice[]> {
    const cached = g.__naqraaElevenVoices;
    if (cached && Date.now() - cached.at < 10 * 60_000) return cached.voices;
    try {
      const res = await fetchOk(`${BASE}/voices`, { headers: headers(false) });
      const data = (await res.json()) as { voices?: { voice_id: string; name: string; preview_url?: string; labels?: Record<string, string> }[] };
      const voices = (data.voices ?? []).map((v) => ({
        id: v.voice_id,
        name: v.name,
        language: "multi",
        description: Object.values(v.labels ?? {}).slice(0, 3).join(", "),
        previewUrl: v.preview_url,
      }));
      g.__naqraaElevenVoices = { at: Date.now(), voices };
      return voices;
    } catch (err) {
      throw providerError("elevenlabs", "voices", err);
    }
  }

  async synthesize(req: SpeechRequest, signal?: AbortSignal): Promise<GeneratedFile> {
    if (!/^[A-Za-z0-9]{8,40}$/.test(req.voiceId)) {
      throw providerError("elevenlabs", "tts", Object.assign(new Error("invalid voice"), { status: 400 }));
    }
    try {
      const res = await fetchOk(`${BASE}/text-to-speech/${req.voiceId}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { ...headers(), Accept: "audio/mpeg" },
        signal,
        body: JSON.stringify({
          text: req.text.slice(0, 5000),
          model_id: this.model,
          language_code: req.language,
          voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: Math.min(1.2, Math.max(0.7, req.speed)) },
        }),
      });
      return { data: new Uint8Array(await res.arrayBuffer()), mimeType: "audio/mpeg" };
    } catch (err) {
      throw providerError("elevenlabs", "text-to-speech", err);
    }
  }
}
