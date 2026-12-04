import { describe, expect, it } from "vitest";
import { chunkText, cuesFromWords, estimateCues, toSrt } from "./subtitles";
import { computeTimeline } from "./video/timeline";

describe("chunkText", () => {
  it("memotong di akhir kalimat dan membatasi panjang", () => {
    const chunks = chunkText("Halo semua. Hari ini kita belajar tentang gunung api yang meletus dengan sangat dahsyat sekali di Indonesia.");
    expect(chunks[0]).toBe("Halo semua.");
    for (const c of chunks) {
      expect(c.split(" ").length).toBeLessThanOrEqual(7);
      expect(c.length).toBeLessThanOrEqual(42 + 20);
    }
    expect(chunks.join(" ")).toContain("Indonesia.");
  });
  it("teks kosong menghasilkan nol potongan", () => {
    expect(chunkText("   ")).toEqual([]);
  });
});

describe("estimateCues", () => {
  it("cue berurutan, berada di dalam rentang scene", () => {
    const tl = computeTimeline(
      [
        { id: "a", durationMs: 4000, transitionMs: 0, transitionIn: "cut", voiceDurationMs: null },
        { id: "b", durationMs: 4000, transitionMs: 500, transitionIn: "fade", voiceDurationMs: null },
      ],
      30,
    );
    const cues = estimateCues(
      [
        { id: "a", narration: "Kalimat pertama. Kalimat kedua." },
        { id: "b", narration: "Penutup video." },
      ],
      tl,
    );
    expect(cues).toHaveLength(3);
    for (let i = 1; i < cues.length; i++) expect(cues[i].startMs).toBeGreaterThanOrEqual(cues[i - 1].endMs - 1);
    expect(cues[2].startMs).toBeGreaterThanOrEqual(tl.entries[1].startMs);
    expect(cues[2].endMs).toBeLessThanOrEqual(tl.durationMs);
  });
});

describe("cuesFromWords", () => {
  it("memakai timestamp kata + offset scene dan memecah pada titik", () => {
    const cues = cuesFromWords(
      [
        { text: "Halo", startMs: 0, endMs: 300 },
        { text: "dunia.", startMs: 350, endMs: 800 },
        { text: "Lagi", startMs: 900, endMs: 1200 },
      ],
      1000,
    );
    expect(cues.map((c) => [c.text, c.startMs, c.endMs])).toEqual([
      ["Halo dunia.", 1000, 1800],
      ["Lagi", 1900, 2200],
    ]);
  });
  it("jeda panjang memulai cue baru", () => {
    const cues = cuesFromWords(
      [
        { text: "satu", startMs: 0, endMs: 200 },
        { text: "dua", startMs: 2000, endMs: 2200 },
      ],
      0,
    );
    expect(cues).toHaveLength(2);
  });
});

describe("toSrt", () => {
  it("format SRT standar, terurut, tanpa cue kosong", () => {
    const srt = toSrt([
      { id: "2", startMs: 3_723_004, endMs: 3_725_000, text: "Kedua", highlights: [] },
      { id: "x", startMs: 100, endMs: 200, text: "  ", highlights: [] },
      { id: "1", startMs: 0, endMs: 1500, text: "Pertama", highlights: [] },
    ]);
    expect(srt).toBe("1\n00:00:00,000 --> 00:00:01,500\nPertama\n\n2\n01:02:03,004 --> 01:02:05,000\nKedua\n");
  });
});
