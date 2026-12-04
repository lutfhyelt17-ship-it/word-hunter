import { describe, expect, it } from "vitest";
import { computeTimeline, VOICE_TAIL_MS } from "./timeline";

const scene = (id: string, durationMs: number, extra: Partial<{ transitionMs: number; transitionIn: string; voiceDurationMs: number | null }> = {}) => ({
  id,
  durationMs,
  transitionMs: 500,
  transitionIn: "fade",
  voiceDurationMs: null,
  ...extra,
});

describe("computeTimeline", () => {
  it("scene pertama tanpa transisi, berikutnya tumpang tindih", () => {
    const t = computeTimeline([scene("a", 3000), scene("b", 2000)], 30);
    expect(t.entries[0]).toMatchObject({ from: 0, durationInFrames: 90, transitionInFrames: 0 });
    expect(t.entries[1]).toMatchObject({ from: 75, durationInFrames: 60, transitionInFrames: 15 });
    expect(t.durationInFrames).toBe(135);
    expect(t.durationMs).toBe(4500);
  });

  it("transisi 'cut' tidak tumpang tindih", () => {
    const t = computeTimeline([scene("a", 2000), scene("b", 2000, { transitionIn: "cut" })], 30);
    expect(t.entries[1].from).toBe(60);
    expect(t.durationInFrames).toBe(120);
  });

  it("durasi diperpanjang oleh voice-over + jeda", () => {
    const t = computeTimeline([scene("a", 2000, { voiceDurationMs: 4000 })], 30);
    expect(t.entries[0].extendedByVoice).toBe(true);
    expect(t.entries[0].durationMs).toBe(4000 + VOICE_TAIL_MS);
  });

  it("transisi dibatasi separuh scene terpendek", () => {
    const t = computeTimeline([scene("a", 600), scene("b", 3000, { transitionMs: 2000 })], 30);
    expect(t.entries[1].transitionInFrames).toBe(9);
  });

  it("timeline kosong tetap punya durasi minimal 1 frame", () => {
    expect(computeTimeline([], 30).durationInFrames).toBe(1);
  });
});
