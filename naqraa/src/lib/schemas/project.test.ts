import { describe, expect, it } from "vitest";
import { createProjectSchema, listProjectsQuerySchema, updateProjectSchema } from "./project";
import { registerSchema } from "./auth";

const valid = {
  title: "Mengapa langit biru",
  aspectRatio: "9:16",
  settings: {
    topic: "Mengapa langit berwarna biru",
    goal: "education",
    audience: "Pelajar SMP",
    language: "id",
    platform: "tiktok",
    targetDurationSec: "60",
    tone: "informative",
    visualStyle: "minimal-2d",
  },
};

describe("createProjectSchema", () => {
  it("menerima input valid dan mengubah durasi menjadi angka", () => {
    const r = createProjectSchema.parse(valid);
    expect(r.settings.targetDurationSec).toBe(60);
  });

  it("memangkas spasi dan menolak topik terlalu pendek", () => {
    const r = createProjectSchema.safeParse({ ...valid, settings: { ...valid.settings, topic: "  abc  " } });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path.join(".")).toBe("settings.topic");
  });

  it("menolak opsi di luar daftar dan durasi di luar batas", () => {
    const r = createProjectSchema.safeParse({
      ...valid,
      aspectRatio: "21:9",
      settings: { ...valid.settings, visualStyle: "unknown", targetDurationSec: 2 },
    });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["aspectRatio", "settings.visualStyle", "settings.targetDurationSec"]));
  });
});

describe("updateProjectSchema", () => {
  it("menolak patch kosong", () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(false);
  });
  it("menerima patch parsial", () => {
    expect(updateProjectSchema.parse({ title: " Baru " })).toEqual({ title: "Baru" });
  });
});

describe("listProjectsQuerySchema", () => {
  it("memberi default sort", () => {
    expect(listProjectsQuerySchema.parse({}).sort).toBe("updated");
  });
});

describe("registerSchema", () => {
  it("mewajibkan kata sandi berisi huruf dan angka", () => {
    expect(registerSchema.safeParse({ displayName: "Ani", email: "a@b.co", password: "abcdefgh" }).success).toBe(false);
    expect(registerSchema.safeParse({ displayName: "Ani", email: "A@B.co", password: "abcdefg1" }).data?.email).toBe("a@b.co");
  });
});
