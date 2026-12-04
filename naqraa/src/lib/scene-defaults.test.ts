import { describe, expect, it } from "vitest";
import { cameraFromNotes, normalizeMotion, toExit, toTransition } from "./scene-defaults";

describe("scene-defaults", () => {
  it("nilai transisi tak dikenal jatuh ke default yang valid", () => {
    expect(toTransition("fade")).toBe("fade");
    expect(typeof toTransition("teleport")).toBe("string");
    expect(typeof toExit("???")).toBe("string");
  });
  it("catatan kamera diterjemahkan ke gerakan", () => {
    expect(cameraFromNotes("zoom-in pelan")).toMatch(/zoom/);
    expect(cameraFromNotes("pan ke kanan")).toMatch(/pan/);
  });
  it("motion rusak dinormalisasi menjadi bentuk lengkap", () => {
    const m = normalizeMotion({ camera: "bukan objek", layers: "x" }, "paper-cutout");
    expect(m.camera.kind).toBeTruthy();
    expect(Array.isArray(m.layers)).toBe(true);
  });
});
