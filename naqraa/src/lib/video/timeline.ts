/**
 * Perhitungan timeline yang dipakai bersama oleh Player (browser), renderer
 * (server), editor subtitle, dan Export Center — satu sumber kebenaran.
 *
 * Model: scene i mulai `transitionFrames` lebih awal dari akhir scene i-1
 * (tumpang tindih), sehingga transisi masuk scene i terlihat di atas scene
 * sebelumnya. Durasi efektif scene = max(durasi naskah, durasi voice + jeda).
 */

export const VOICE_TAIL_MS = 300;

export interface TimelineSceneInput {
  id: string;
  durationMs: number;
  transitionMs: number;
  transitionIn: string;
  voiceDurationMs: number | null;
}

export interface TimelineEntry {
  id: string;
  index: number;
  from: number; // frame mulai
  durationInFrames: number;
  transitionInFrames: number;
  /** Waktu mulai & durasi efektif dalam ms (untuk subtitle). */
  startMs: number;
  durationMs: number;
  extendedByVoice: boolean;
}

export interface Timeline {
  fps: number;
  entries: TimelineEntry[];
  durationInFrames: number;
  durationMs: number;
}

export function effectiveDurationMs(s: Pick<TimelineSceneInput, "durationMs" | "voiceDurationMs">) {
  const voice = s.voiceDurationMs ? s.voiceDurationMs + VOICE_TAIL_MS : 0;
  return Math.max(s.durationMs, voice, 500);
}

export function computeTimeline(scenes: TimelineSceneInput[], fps: number): Timeline {
  const entries: TimelineEntry[] = [];
  let cursor = 0;
  scenes.forEach((s, index) => {
    const durMs = effectiveDurationMs(s);
    const durationInFrames = Math.max(1, Math.round((durMs / 1000) * fps));
    const wanted = index === 0 || s.transitionIn === "cut" ? 0 : Math.round((s.transitionMs / 1000) * fps);
    const prev = entries[index - 1];
    // Transisi tidak boleh lebih panjang dari separuh scene mana pun yang terlibat.
    const transitionInFrames = prev ? Math.min(wanted, Math.floor(prev.durationInFrames / 2), Math.floor(durationInFrames / 2)) : 0;
    const from = Math.max(0, cursor - transitionInFrames);
    entries.push({
      id: s.id,
      index,
      from,
      durationInFrames,
      transitionInFrames,
      startMs: Math.round((from / fps) * 1000),
      durationMs: Math.round((durationInFrames / fps) * 1000),
      extendedByVoice: durMs > s.durationMs,
    });
    cursor = from + durationInFrames;
  });
  const durationInFrames = Math.max(1, cursor);
  return { fps, entries, durationInFrames, durationMs: Math.round((durationInFrames / fps) * 1000) };
}
