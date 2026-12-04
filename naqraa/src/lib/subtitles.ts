import { randomId } from "@/lib/id";
import type { SubtitleCue } from "@/lib/schemas/media";
import type { Timeline } from "@/lib/video/timeline";

/**
 * Pembuatan & ekspor subtitle.
 *  - `estimateCues`: dari naskah; waktu DIPERKIRAKAN proporsional jumlah karakter
 *    dalam rentang tiap scene (UI wajib menyebutnya "perkiraan").
 *  - `cuesFromWords`: dari transkripsi (timestamp per kata dari STT).
 */

const MAX_WORDS = 7;
const MAX_CHARS = 42;

/** Pecah teks menjadi potongan pendek, utamakan batas kalimat/koma. */
export function chunkText(text: string): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const chunks: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    const next = [...cur, w].join(" ");
    if (cur.length && (cur.length >= MAX_WORDS || next.length > MAX_CHARS)) {
      chunks.push(cur.join(" "));
      cur = [];
    }
    cur.push(w);
    if (/[.!?;:]$/.test(w) || (/,$/.test(w) && cur.length >= 3)) {
      chunks.push(cur.join(" "));
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur.join(" "));
  return chunks;
}

export function estimateCues(scenes: { id: string; narration: string }[], timeline: Timeline): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  scenes.forEach((scene, i) => {
    const entry = timeline.entries[i];
    if (!entry) return;
    const chunks = chunkText(scene.narration);
    if (!chunks.length) return;
    // Mulai setelah transisi masuk selesai; sisakan sedikit jeda di akhir.
    const transMs = Math.round((entry.transitionInFrames / timeline.fps) * 1000);
    const start = entry.startMs + transMs;
    const span = Math.max(300 * chunks.length, entry.durationMs - transMs - 150);
    const total = chunks.reduce((a, c) => a + c.length, 0) || 1;
    let t = start;
    for (const c of chunks) {
      const d = Math.max(300, Math.round((c.length / total) * span));
      cues.push({ id: randomId(), startMs: t, endMs: t + d, text: c, highlights: [] });
      t += d;
    }
  });
  return cues;
}

export interface TimedWord {
  text: string;
  startMs: number;
  endMs: number;
}

export function cuesFromWords(words: TimedWord[], offsetMs: number): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  let cur: TimedWord[] = [];
  const flush = () => {
    if (!cur.length) return;
    cues.push({
      id: randomId(),
      startMs: offsetMs + cur[0].startMs,
      endMs: Math.max(offsetMs + cur[cur.length - 1].endMs, offsetMs + cur[0].startMs + 200),
      text: cur.map((w) => w.text.trim()).join(" "),
      highlights: [],
    });
    cur = [];
  };
  for (const w of words) {
    const text = [...cur, w].map((x) => x.text.trim()).join(" ");
    const gap = cur.length ? w.startMs - cur[cur.length - 1].endMs : 0;
    if (cur.length && (cur.length >= MAX_WORDS || text.length > MAX_CHARS || gap > 700)) flush();
    cur.push(w);
    if (/[.!?]$/.test(w.text.trim())) flush();
  }
  flush();
  return cues;
}

function srtTime(ms: number) {
  const v = Math.max(0, Math.round(ms));
  const h = Math.floor(v / 3_600_000);
  const m = Math.floor((v % 3_600_000) / 60_000);
  const s = Math.floor((v % 60_000) / 1000);
  const r = v % 1000;
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
}

export function toSrt(cues: SubtitleCue[]): string {
  return [...cues]
    .sort((a, b) => a.startMs - b.startMs)
    .filter((c) => c.text.trim())
    .map((c, i) => `${i + 1}\n${srtTime(c.startMs)} --> ${srtTime(c.endMs)}\n${c.text.trim()}\n`)
    .join("\n");
}

/** Kata pada indeks tertentu (untuk sorotan kata). */
export function cueWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}
