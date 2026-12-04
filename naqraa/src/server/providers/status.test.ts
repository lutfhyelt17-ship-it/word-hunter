import { afterEach, describe, expect, it, vi } from "vitest";
import { getProviderStatuses } from "./status";

afterEach(() => vi.unstubAllEnvs());

describe("getProviderStatuses", () => {
  it("melaporkan semua slot provider", () => {
    expect(getProviderStatuses().map((p) => p.kind)).toEqual(["text", "image", "tts", "stt", "render"]);
  });

  it("tidak pernah mengembalikan nilai secret", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-SANGAT-RAHASIA");
    const json = JSON.stringify(getProviderStatuses());
    expect(json).not.toContain("SANGAT-RAHASIA");
    expect(json).toContain("ANTHROPIC_API_KEY");
  });

  it("tidak mengklaim terhubung bila adapter belum dibangun", () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    const text = getProviderStatuses().find((p) => p.kind === "text")!;
    expect(text.state).toBe("disconnected");
    expect(text.provider).toBe("openai");
  });
});
