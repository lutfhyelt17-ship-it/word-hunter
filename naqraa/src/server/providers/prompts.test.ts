import { describe, expect, it } from "vitest";
import { sanitizeIdeas, sanitizeScenes } from "./prompts";

const req = { topic: "x", goal: "education", audience: "Umum", language: "id", platform: "tiktok", tone: "casual", targetDurationSec: 30, count: 2 } as const;

describe("sanitize output model", () => {
  it("ide dibatasi jumlah, panjang, dan durasi", () => {
    const ideas = sanitizeIdeas(
      {
        ideas: [1, 2, 3].map(() => ({ title: "  ", hook: "h".repeat(900), summary: "s", audience: "", estimatedDurationSec: 9999, platformFit: "p" })),
      },
      req,
    );
    expect(ideas).toHaveLength(2);
    expect(ideas[0].title).toBe("Ide tanpa judul");
    expect(ideas[0].hook).toHaveLength(600);
    expect(ideas[0].audience).toBe("Umum");
    expect(ideas[0].estimatedDurationSec).toBe(600);
  });
  it("durasi scene di-clamp dan judul kosong diberi nama", () => {
    const [s] = sanitizeScenes({
      scenes: [{ title: "", narration: "n", onScreenText: "", visualDescription: "", visualPrompt: "", durationSec: Number.NaN, transitionIn: "fade", transitionOut: "fade", cameraNotes: "" }],
    } as Parameters<typeof sanitizeScenes>[0]);
    expect(s.title).toBe("Scene 1");
    expect(s.durationSec).toBe(5);
  });
});
