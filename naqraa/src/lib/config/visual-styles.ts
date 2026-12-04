/**
 * Preset gaya visual Naqraa.
 *
 * Setiap preset adalah konfigurasi yang dibaca oleh:
 *  - cover/thumbnail proyek (sekarang),
 *  - prompt generator gambar (`imagePromptSuffix`),
 *  - komposisi motion Remotion (tipografi, warna, animasi, transisi) — Tahap 4.
 *
 * Menambah gaya baru = menambah satu objek yang memenuhi `VisualStylePreset`.
 */

import type { FontFamily } from "@/lib/schemas/media";

export type TextAnimation = "fade-up" | "pop" | "typewriter" | "slide" | "draw" | "glitch" | "cut";
export type SceneTransition = "fade" | "slide" | "wipe" | "zoom" | "cut" | "paper";

export interface VisualStylePreset {
  id: string;
  name: string;
  description: string;
  palette: {
    background: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
  };
  typography: {
    heading: FontFamily; // font Google yang dimuat oleh komposisi Remotion
    body: FontFamily;
    headingWeight: number;
    uppercase: boolean;
  };
  motion: {
    textIn: TextAnimation;
    defaultTransition: SceneTransition;
    /** 0..1 — seberapa energik easing & gerakan kamera. */
    energy: number;
    cameraZoom: number; // skala zoom Ken Burns, mis. 1.08
  };
  texture: "none" | "paper" | "grid" | "noise" | "scanline";
  imagePromptSuffix: string;
}

export const VISUAL_STYLES = [
  {
    id: "minimal-2d",
    name: "2D Minimal Motion",
    description: "Bentuk datar, warna lembut, gerakan halus.",
    palette: { background: "#F4F1EA", surface: "#FFFFFF", primary: "#FF5A36", accent: "#1F7A8C", text: "#1B1B1F" },
    typography: { heading: "Plus Jakarta Sans", body: "Plus Jakarta Sans", headingWeight: 800, uppercase: false },
    motion: { textIn: "fade-up", defaultTransition: "slide", energy: 0.5, cameraZoom: 1.05 },
    texture: "none",
    imagePromptSuffix: "flat 2D vector illustration, minimal shapes, soft pastel palette, clean background",
  },
  {
    id: "paper-cutout",
    name: "Paper Cutout",
    description: "Potongan kertas berlapis dengan bayangan lembut.",
    palette: { background: "#E9DCC6", surface: "#FBF6EC", primary: "#D9480F", accent: "#2B8A3E", text: "#2B2118" },
    typography: { heading: "Fredoka", body: "Plus Jakarta Sans", headingWeight: 700, uppercase: false },
    motion: { textIn: "pop", defaultTransition: "paper", energy: 0.6, cameraZoom: 1.06 },
    texture: "paper",
    imagePromptSuffix: "layered paper cutout craft style, visible paper texture, soft drop shadows",
  },
  {
    id: "kinetic-type",
    name: "Kinetic Typography",
    description: "Teks besar yang bergerak menjadi bintang utama.",
    palette: { background: "#0E0E12", surface: "#1A1A22", primary: "#F5E663", accent: "#FF5A36", text: "#FFFFFF" },
    typography: { heading: "Anton", body: "Plus Jakarta Sans", headingWeight: 900, uppercase: true },
    motion: { textIn: "slide", defaultTransition: "cut", energy: 0.95, cameraZoom: 1.0 },
    texture: "none",
    imagePromptSuffix: "bold abstract background, high contrast, minimal, space for large typography",
  },
  {
    id: "scribble",
    name: "Hand-drawn / Scribble",
    description: "Coretan tangan, garis spidol, nuansa catatan.",
    palette: { background: "#FFFDF7", surface: "#FFFFFF", primary: "#1C3FAA", accent: "#E03131", text: "#1A1A1A" },
    typography: { heading: "Caveat", body: "Plus Jakarta Sans", headingWeight: 700, uppercase: false },
    motion: { textIn: "draw", defaultTransition: "wipe", energy: 0.55, cameraZoom: 1.04 },
    texture: "noise",
    imagePromptSuffix: "hand-drawn marker doodle sketch on white paper, scribble lines, whiteboard explainer",
  },
  {
    id: "blueprint",
    name: "Blueprint / Educational Diagram",
    description: "Diagram teknis bergaris kisi untuk penjelasan.",
    palette: { background: "#0B3C68", surface: "#104A80", primary: "#FFFFFF", accent: "#7FD1FF", text: "#E8F4FF" },
    typography: { heading: "Space Mono", body: "Plus Jakarta Sans", headingWeight: 700, uppercase: true },
    motion: { textIn: "typewriter", defaultTransition: "wipe", energy: 0.4, cameraZoom: 1.03 },
    texture: "grid",
    imagePromptSuffix: "technical blueprint diagram, white line art on blue grid paper, labeled schematic",
  },
  {
    id: "futuristic",
    name: "Futuristic",
    description: "Neon, gradien gelap, nuansa teknologi.",
    palette: { background: "#05060F", surface: "#111433", primary: "#00E5FF", accent: "#B026FF", text: "#EAF6FF" },
    typography: { heading: "Orbitron", body: "Plus Jakarta Sans", headingWeight: 800, uppercase: true },
    motion: { textIn: "glitch", defaultTransition: "zoom", energy: 0.85, cameraZoom: 1.1 },
    texture: "scanline",
    imagePromptSuffix: "futuristic sci-fi interface, neon cyan and purple glow, dark background, cinematic",
  },
  {
    id: "editorial",
    name: "Editorial / Corporate",
    description: "Rapi, tenang, cocok untuk bisnis dan laporan.",
    palette: { background: "#FFFFFF", surface: "#F3F4F6", primary: "#14213D", accent: "#FCA311", text: "#111827" },
    typography: { heading: "Playfair Display", body: "Plus Jakarta Sans", headingWeight: 700, uppercase: false },
    motion: { textIn: "fade-up", defaultTransition: "fade", energy: 0.3, cameraZoom: 1.03 },
    texture: "none",
    imagePromptSuffix: "clean editorial corporate photography style, neutral tones, professional composition",
  },
  {
    id: "storybook",
    name: "Storybook Illustration",
    description: "Ilustrasi hangat seperti buku cerita anak.",
    palette: { background: "#FFF3E0", surface: "#FFFAF2", primary: "#7B2CBF", accent: "#F4A261", text: "#3D2C2E" },
    typography: { heading: "Lora", body: "Plus Jakarta Sans", headingWeight: 700, uppercase: false },
    motion: { textIn: "pop", defaultTransition: "fade", energy: 0.45, cameraZoom: 1.07 },
    texture: "paper",
    imagePromptSuffix: "warm children's storybook illustration, watercolor and gouache, soft lighting",
  },
] as const satisfies readonly VisualStylePreset[];

export type VisualStyleId = (typeof VISUAL_STYLES)[number]["id"];

export const VISUAL_STYLE_IDS = VISUAL_STYLES.map((s) => s.id) as [VisualStyleId, ...VisualStyleId[]];

export function getVisualStyle(id: string): VisualStylePreset {
  return VISUAL_STYLES.find((s) => s.id === id) ?? VISUAL_STYLES[0];
}
