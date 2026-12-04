import { normalizeExtras } from "@/lib/defaults";
import { describe, expect, it } from "vitest";
import { formatDuration, formatRelativeDate } from "./utils";
import { copyTitle, filterAndSort } from "@/server/repository/types";

describe("utils", () => {
  it("format durasi", () => {
    expect(formatDuration(45)).toBe("45 detik");
    expect(formatDuration(90)).toBe("1m 30d");
  });
  it("tanggal relatif", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    expect(formatRelativeDate("2026-01-10T11:59:50Z", now)).toBe("baru saja");
    expect(formatRelativeDate("2026-01-10T10:00:00Z", now)).toMatch(/2 jam/);
  });
  it("judul salinan tidak melebihi 120 karakter", () => {
    expect(copyTitle("A".repeat(120)).length).toBe(120);
    expect(copyTitle("Video")).toBe("Video (salinan)");
  });
  it("filterAndSort mencari di judul dan topik", () => {
    const base = { ownerId: "u", status: "draft" as const, aspectRatio: "9:16" as const, thumbnailUrl: null, createdAt: "2026-01-01", updatedAt: "2026-01-01", extras: normalizeExtras({}) };
    const settings = { goal: "education", audience: "x", language: "id", platform: "tiktok", targetDurationSec: 30, tone: "casual", visualStyle: "minimal-2d" } as const;
    const list = [
      { ...base, id: "1", title: "Alpha", settings: { ...settings, topic: "gunung berapi" } },
      { ...base, id: "2", title: "Beta", settings: { ...settings, topic: "laut" } },
    ];
    expect(filterAndSort(list, { q: "GUNUNG", sort: "updated" }).map((p) => p.id)).toEqual(["1"]);
  });
});
