import "@/lib/font-css";
import { continueRender, delayRender } from "remotion";
import type { FontFamily } from "@/lib/schemas/media";

/**
 * Font dibundel lokal lewat paket @fontsource (lisensi SIL OFL) — render tidak
 * bergantung pada Google Fonts/internet. Hanya subset latin dan ketebalan umum.
 * Sebelum frame pertama diambil, render ditahan sampai font yang dipakai termuat.
 */

export const FONT_WEIGHTS: Record<FontFamily, number[]> = {
  "Plus Jakarta Sans": [400, 600, 700, 800],
  "Inter": [400, 600, 700, 800, 900],
  "Poppins": [400, 600, 700, 800, 900],
  "Montserrat": [400, 600, 700, 800, 900],
  "Fredoka": [400, 500, 600, 700],
  "Anton": [400],
  "Caveat": [400, 700],
  "Space Mono": [400, 700],
  "Orbitron": [400, 700, 800, 900],
  "Playfair Display": [400, 700, 800, 900],
  "Lora": [400, 600, 700],
};

const waited = new Set<string>();

function waitFor(family: FontFamily) {
  if (waited.has(family) || typeof document === "undefined" || !document.fonts) return;
  waited.add(family);
  const handle = delayRender(`Memuat font ${family}`);
  Promise.all(FONT_WEIGHTS[family].map((w) => document.fonts.load(`${w} 32px "${family}"`)))
    .catch(() => undefined) // font gagal → tetap lanjut memakai fallback, jangan gantung render
    .finally(() => continueRender(handle));
}

/** Nama CSS font-family (dengan fallback) & pastikan font sudah dimuat. */
export function fontStack(name: string): string {
  const family = (name in FONT_WEIGHTS ? name : "Plus Jakarta Sans") as FontFamily;
  waitFor(family);
  return `"${family}", "Plus Jakarta Sans", system-ui, sans-serif`;
}
