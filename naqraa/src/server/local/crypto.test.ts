import { describe, expect, it } from "vitest";
import { createSessionToken, hashPassword, verifyPassword, verifySessionToken } from "./crypto";

const SECRET = "x".repeat(40);

describe("password hashing", () => {
  it("memverifikasi kata sandi yang benar dan menolak yang salah", async () => {
    const hash = await hashPassword("rahasia123");
    expect(hash).not.toContain("rahasia123");
    expect(await verifyPassword("rahasia123", hash)).toBe(true);
    expect(await verifyPassword("rahasia124", hash)).toBe(false);
  });
  it("menolak format hash yang rusak", async () => {
    expect(await verifyPassword("a", "bukan-hash")).toBe(false);
  });
});

describe("session token", () => {
  const now = 1_000_000;
  it("round-trip token yang valid", () => {
    const t = createSessionToken({ sub: "u1", exp: now + 60 }, SECRET);
    expect(verifySessionToken(t, SECRET, now)?.sub).toBe("u1");
  });
  it("menolak token kedaluwarsa, secret berbeda, dan payload yang diubah", () => {
    const t = createSessionToken({ sub: "u1", exp: now + 60 }, SECRET);
    expect(verifySessionToken(t, SECRET, now + 61)).toBeNull();
    expect(verifySessionToken(t, "y".repeat(40), now)).toBeNull();
    const [, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "admin", exp: now + 60 })).toString("base64url");
    expect(verifySessionToken(`${forged}.${sig}`, SECRET, now)).toBeNull();
    expect(verifySessionToken("rusak", SECRET, now)).toBeNull();
  });
});
