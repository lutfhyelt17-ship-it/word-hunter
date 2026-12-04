import "server-only";
import type { ProviderKind, ProviderStatus } from "@/lib/types";

/**
 * Status provider untuk halaman Integrations. Hanya melaporkan APAKAH env var
 * disetel — tidak pernah nilainya.
 *
 * `implemented` menandai adapter yang sudah ada di kode. Selama adapter belum
 * dibangun, status tetap "disconnected" meskipun key tersedia, agar UI tidak
 * menjanjikan fitur yang belum berjalan.
 */

interface Candidate {
  provider: string;
  envVars: string[];
  implemented: boolean;
}

interface Slot {
  kind: ProviderKind;
  label: string;
  selectorEnv: string;
  candidates: Candidate[];
  demo?: { implemented: boolean; detail: string };
  pendingStage: string;
}

const SLOTS: Slot[] = [
  {
    kind: "text",
    label: "Teks — ide & naskah",
    selectorEnv: "NAQRAA_TEXT_PROVIDER",
    candidates: [
      { provider: "anthropic", envVars: ["ANTHROPIC_API_KEY"], implemented: false },
      { provider: "openai", envVars: ["OPENAI_API_KEY"], implemented: false },
    ],
    demo: { implemented: false, detail: "Adapter DEMO berbasis template (berlabel DEMO di UI)." },
    pendingStage: "Tahap 2",
  },
  {
    kind: "image",
    label: "Gambar scene",
    selectorEnv: "NAQRAA_IMAGE_PROVIDER",
    candidates: [{ provider: "openai", envVars: ["OPENAI_API_KEY"], implemented: false }],
    pendingStage: "Tahap 3",
  },
  {
    kind: "tts",
    label: "Voice-over (text-to-speech)",
    selectorEnv: "NAQRAA_TTS_PROVIDER",
    candidates: [
      { provider: "elevenlabs", envVars: ["ELEVENLABS_API_KEY"], implemented: false },
      { provider: "openai", envVars: ["OPENAI_API_KEY"], implemented: false },
    ],
    pendingStage: "Tahap 3",
  },
  {
    kind: "stt",
    label: "Transkripsi (speech-to-text)",
    selectorEnv: "NAQRAA_STT_PROVIDER",
    candidates: [{ provider: "openai", envVars: ["OPENAI_API_KEY"], implemented: false }],
    pendingStage: "Tahap 3",
  },
  {
    kind: "render",
    label: "Render video MP4",
    selectorEnv: "NAQRAA_RENDER_PROVIDER",
    candidates: [{ provider: "remotion-local", envVars: [], implemented: false }],
    pendingStage: "Tahap 5",
  },
];

const hasEnv = (names: string[]) => names.every((n) => Boolean(process.env[n]));

export function resolveCandidate(slot: Slot): Candidate | null {
  const selected = process.env[slot.selectorEnv];
  if (selected) return slot.candidates.find((c) => c.provider === selected && hasEnv(c.envVars)) ?? null;
  return slot.candidates.find((c) => hasEnv(c.envVars)) ?? null;
}

export function getProviderStatuses(): ProviderStatus[] {
  return SLOTS.map((slot) => {
    const envVars = [slot.selectorEnv, ...new Set(slot.candidates.flatMap((c) => c.envVars))];
    const candidate = resolveCandidate(slot);
    if (candidate?.implemented) {
      return { kind: slot.kind, label: slot.label, state: "connected", provider: candidate.provider, detail: `Terhubung ke ${candidate.provider}.`, envVars };
    }
    if (slot.demo?.implemented) {
      return { kind: slot.kind, label: slot.label, state: "demo", provider: "demo", detail: slot.demo.detail, envVars };
    }
    const detail = candidate
      ? `Kredensial ${candidate.provider} terdeteksi, tetapi adapter-nya baru dibangun pada ${slot.pendingStage}.`
      : `Belum terhubung. Adapter dijadwalkan pada ${slot.pendingStage}.`;
    return { kind: slot.kind, label: slot.label, state: "disconnected", provider: candidate?.provider ?? null, detail, envVars };
  });
}
