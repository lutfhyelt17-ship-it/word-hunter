import "server-only";
import type { ProviderKind, ProviderStatus } from "@/lib/types";

/**
 * Status provider untuk halaman Integrations & pemilihan adapter.
 * Hanya melaporkan APAKAH env var disetel — tidak pernah nilainya.
 */

export interface Candidate {
  provider: string;
  envVars: string[];
}

interface Slot {
  kind: ProviderKind;
  label: string;
  selectorEnv: string;
  candidates: Candidate[];
  /** Adapter DEMO (template, bukan AI). Bisa dimatikan dengan NAQRAA_DEMO_MODE=off. */
  demo?: string;
  connectedDetail?: (c: Candidate) => string;
}

export const SLOTS: Slot[] = [
  {
    kind: "text",
    label: "Teks — ide & naskah",
    selectorEnv: "NAQRAA_TEXT_PROVIDER",
    candidates: [
      { provider: "anthropic", envVars: ["ANTHROPIC_API_KEY"] },
      { provider: "openai", envVars: ["OPENAI_API_KEY"] },
    ],
    demo: "Mode DEMO: ide & naskah disusun dari template tetap (bukan AI) dan diberi label DEMO.",
    connectedDetail: (c) =>
      c.provider === "anthropic"
        ? "Terhubung ke Claude (Anthropic) dengan fallback model otomatis di sisi server."
        : "Terhubung ke OpenAI-compatible API.",
  },
  {
    kind: "image",
    label: "Gambar scene",
    selectorEnv: "NAQRAA_IMAGE_PROVIDER",
    candidates: [{ provider: "openai", envVars: ["OPENAI_API_KEY"] }],
  },
  {
    kind: "tts",
    label: "Voice-over (text-to-speech)",
    selectorEnv: "NAQRAA_TTS_PROVIDER",
    candidates: [
      { provider: "elevenlabs", envVars: ["ELEVENLABS_API_KEY"] },
      { provider: "openai", envVars: ["OPENAI_API_KEY"] },
    ],
  },
  {
    kind: "stt",
    label: "Transkripsi (speech-to-text)",
    selectorEnv: "NAQRAA_STT_PROVIDER",
    candidates: [{ provider: "openai", envVars: ["OPENAI_API_KEY"] }],
  },
  {
    kind: "render",
    label: "Render video MP4",
    selectorEnv: "NAQRAA_RENDER_PROVIDER",
    candidates: [{ provider: "remotion-local", envVars: [] }],
    connectedDetail: () => "Render di server ini memakai Remotion + Chromium headless.",
  },
];

const hasEnv = (names: string[]) => names.every((n) => Boolean(process.env[n]));

export function demoEnabled() {
  return process.env.NAQRAA_DEMO_MODE !== "off";
}

export function resolveCandidate(kind: ProviderKind): Candidate | null {
  const slot = SLOTS.find((s) => s.kind === kind);
  if (!slot) return null;
  const selected = process.env[slot.selectorEnv];
  if (selected) return slot.candidates.find((c) => c.provider === selected && hasEnv(c.envVars)) ?? null;
  return slot.candidates.find((c) => hasEnv(c.envVars)) ?? null;
}

export function getProviderStatuses(): ProviderStatus[] {
  return SLOTS.map((slot) => {
    const envVars = [slot.selectorEnv, ...new Set(slot.candidates.flatMap((c) => c.envVars))];
    const candidate = resolveCandidate(slot.kind);
    if (candidate) {
      const detail = slot.connectedDetail?.(candidate) ?? `Terhubung ke ${candidate.provider}.`;
      return { kind: slot.kind, label: slot.label, state: "connected", provider: candidate.provider, detail, envVars };
    }
    if (slot.demo && demoEnabled()) {
      return { kind: slot.kind, label: slot.label, state: "demo", provider: "demo", detail: slot.demo, envVars };
    }
    const selected = process.env[slot.selectorEnv];
    const detail = selected
      ? `${slot.selectorEnv}=${selected} dipilih, tetapi kredensialnya belum disetel atau provider tidak dikenal.`
      : `Belum terhubung. Setel ${slot.candidates.flatMap((c) => c.envVars).join(" atau ")} di server.`;
    return { kind: slot.kind, label: slot.label, state: "disconnected", provider: null, detail, envVars };
  });
}
