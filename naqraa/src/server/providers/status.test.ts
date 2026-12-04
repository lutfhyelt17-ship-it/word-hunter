import { afterEach, describe, expect, it, vi } from "vitest";
import { getProviderStatuses } from "./status";

afterEach(() => vi.unstubAllEnvs());

const clean = () => {
  for (const k of ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "ELEVENLABS_API_KEY", "NAQRAA_TEXT_PROVIDER", "NAQRAA_DEMO_MODE"]) vi.stubEnv(k, "");
};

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

  it("tanpa key: teks memakai DEMO berlabel, gambar/suara tidak terhubung", () => {
    clean();
    const s = getProviderStatuses();
    expect(s.find((p) => p.kind === "text")!.state).toBe("demo");
    expect(s.find((p) => p.kind === "image")!.state).toBe("disconnected");
    expect(s.find((p) => p.kind === "tts")!.state).toBe("disconnected");
  });

  it("DEMO bisa dimatikan untuk production", () => {
    clean();
    vi.stubEnv("NAQRAA_DEMO_MODE", "off");
    expect(getProviderStatuses().find((p) => p.kind === "text")!.state).toBe("disconnected");
  });

  it("memilih provider sesuai key & selector", () => {
    clean();
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant");
    expect(getProviderStatuses().find((p) => p.kind === "text")!.provider).toBe("anthropic");
    vi.stubEnv("NAQRAA_TEXT_PROVIDER", "openai");
    expect(getProviderStatuses().find((p) => p.kind === "text")!.provider).toBe("openai");
  });
});
