import { describe, expect, it } from "vitest";
import { videoSize } from "./props";

describe("videoSize", () => {
  it("sisi pendek mengikuti resolusi dan selalu genap", () => {
    expect(videoSize("9:16", "1080p")).toEqual({ width: 1080, height: 1920 });
    expect(videoSize("16:9", "720p")).toEqual({ width: 1280, height: 720 });
    expect(videoSize("1:1", "720p")).toEqual({ width: 720, height: 720 });
    const s = videoSize("4:5", "720p");
    expect(s.width).toBe(720);
    expect(s.height % 2).toBe(0);
  });
});
