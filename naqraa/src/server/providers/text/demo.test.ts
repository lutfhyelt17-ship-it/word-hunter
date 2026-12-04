import { describe, expect, it } from "vitest";
import { DemoTextProvider } from "./demo";

const req = { topic: "Gunung api", goal: "education", audience: "Pelajar", language: "id", platform: "tiktok", tone: "casual", targetDurationSec: 30 } as const;

describe("DemoTextProvider", () => {
  const p = new DemoTextProvider();
  it("ditandai sebagai DEMO", () => {
    expect(p.isDemo).toBe(true);
  });
  it("ide memakai topik & jumlah yang diminta", async () => {
    const ideas = await p.generateIdeas({ ...req, count: 3 });
    expect(ideas).toHaveLength(3);
    expect(ideas[0].title).toContain("Gunung api");
  });
  it("naskah: scene pertama 'cut', durasi total mendekati target", async () => {
    const [idea] = await p.generateIdeas({ ...req, count: 1 });
    const scenes = await p.generateScript({ ...req, idea, visualStyle: "paper-cutout" });
    expect(scenes.length).toBeGreaterThanOrEqual(3);
    expect(scenes[0].transitionIn).toBe("cut");
    const total = scenes.reduce((a, s) => a + s.durationSec, 0);
    expect(Math.abs(total - 30)).toBeLessThanOrEqual(3);
  });
  it("bahasa Inggris memakai template Inggris", async () => {
    const [idea] = await p.generateIdeas({ ...req, language: "en", count: 1 });
    const scenes = await p.generateScript({ ...req, language: "en", idea, visualStyle: "paper-cutout" });
    expect(scenes.at(-1)?.narration).toMatch(/share/i);
  });
});
