import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CreateProjectInput } from "@/lib/schemas/project";
import { LocalProjectRepository } from "./local";

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "naqraa-test-"));
  process.env.NAQRAA_LOCAL_DATA_DIR = dir;
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const input = (title: string, extra: Partial<CreateProjectInput["settings"]> = {}): CreateProjectInput => ({
  title,
  aspectRatio: "9:16",
  settings: {
    topic: `Topik ${title}`,
    goal: "education",
    audience: "Umum",
    language: "id",
    platform: "tiktok",
    targetDurationSec: 60,
    tone: "casual",
    visualStyle: "minimal-2d",
    ...extra,
  },
});

describe("LocalProjectRepository", () => {
  const alice = new LocalProjectRepository("alice");
  const bob = new LocalProjectRepository("bob");

  it("membuat, membaca, dan menyimpan ke disk", async () => {
    const p = await alice.create(input("Fotosintesis"));
    expect(p.status).toBe("draft");
    expect(await alice.get(p.id)).toMatchObject({ title: "Fotosintesis", ownerId: "alice" });
    const raw = JSON.parse(await readFile(path.join(dir, "db.json"), "utf8"));
    expect(raw.projects).toHaveLength(1);
  });

  it("mengisolasi data antar pengguna", async () => {
    const [p] = await alice.list({ sort: "updated" });
    expect(await bob.get(p.id)).toBeNull();
    expect(await bob.update(p.id, { title: "Diretas" })).toBeNull();
    expect(await bob.duplicate(p.id)).toBeNull();
    expect(await bob.remove(p.id)).toBe(false);
    expect(await bob.list({ sort: "updated" })).toEqual([]);
  });

  it("mengubah nama & pengaturan, lalu memperbarui updatedAt", async () => {
    const [p] = await alice.list({ sort: "updated" });
    await new Promise((r) => setTimeout(r, 5));
    const u = await alice.update(p.id, { title: "Fotosintesis 101", settings: { tone: "dramatic" } });
    expect(u?.title).toBe("Fotosintesis 101");
    expect(u?.settings.tone).toBe("dramatic");
    expect(u?.settings.topic).toBe("Topik Fotosintesis");
    expect(u!.updatedAt > p.updatedAt).toBe(true);
  });

  it("menduplikasi dengan id baru dan judul salinan", async () => {
    const [p] = await alice.list({ sort: "updated" });
    const copy = await alice.duplicate(p.id);
    expect(copy?.id).not.toBe(p.id);
    expect(copy?.title).toBe("Fotosintesis 101 (salinan)");
    expect(copy?.settings).toEqual(p.settings);
  });

  it("mencari dan memfilter", async () => {
    await alice.create({ ...input("Promo Kopi", { goal: "promotion" }), aspectRatio: "1:1" });
    expect((await alice.list({ q: "kopi", sort: "updated" })).map((p) => p.title)).toEqual(["Promo Kopi"]);
    expect((await alice.list({ ratio: "1:1", sort: "updated" })).length).toBe(1);
    expect((await alice.list({ sort: "title" })).map((p) => p.title)).toEqual(["Fotosintesis 101", "Fotosintesis 101 (salinan)", "Promo Kopi"]);
  });

  it("menangani penulisan paralel tanpa kehilangan data", async () => {
    await Promise.all(Array.from({ length: 10 }, (_, i) => alice.create(input(`Paralel ${i}`))));
    expect((await alice.list({ q: "paralel", sort: "updated" })).length).toBe(10);
  });

  it("menghapus proyek beserta pengaturannya", async () => {
    const [p] = await alice.list({ q: "kopi", sort: "updated" });
    expect(await alice.remove(p.id)).toBe(true);
    expect(await alice.get(p.id)).toBeNull();
    const raw = JSON.parse(await readFile(path.join(dir, "db.json"), "utf8"));
    expect(raw.project_settings.some((s: { project_id: string }) => s.project_id === p.id)).toBe(false);
  });
});
