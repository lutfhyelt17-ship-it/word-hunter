/**
 * Opsi pengaturan proyek. Satu sumber kebenaran untuk formulir, validasi
 * (Zod), dan filter dashboard. Menambah opsi cukup di sini.
 */

export const VIDEO_GOALS = [
  { value: "education", label: "Edukasi" },
  { value: "storytelling", label: "Storytelling" },
  { value: "promotion", label: "Promosi" },
  { value: "tutorial", label: "Tutorial" },
  { value: "motivation", label: "Motivasi" },
  { value: "free", label: "Bebas" },
] as const;

export const PLATFORMS = [
  { value: "tiktok", label: "TikTok", defaultRatio: "9:16" },
  { value: "reels", label: "Instagram Reels", defaultRatio: "9:16" },
  { value: "shorts", label: "YouTube Shorts", defaultRatio: "9:16" },
  { value: "youtube", label: "YouTube", defaultRatio: "16:9" },
  { value: "custom", label: "Custom", defaultRatio: "1:1" },
] as const;

export const ASPECT_RATIOS = [
  { value: "9:16", label: "9:16 · Vertikal", width: 1080, height: 1920 },
  { value: "16:9", label: "16:9 · Lanskap", width: 1920, height: 1080 },
  { value: "1:1", label: "1:1 · Persegi", width: 1080, height: 1080 },
  { value: "4:5", label: "4:5 · Feed", width: 1080, height: 1350 },
] as const;

export const TONES = [
  { value: "informative", label: "Informatif" },
  { value: "casual", label: "Santai" },
  { value: "dramatic", label: "Dramatis" },
  { value: "professional", label: "Profesional" },
  { value: "storytelling", label: "Storytelling" },
] as const;

/**
 * Bahasa konten video. Untuk menambah bahasa: tambahkan entri di sini;
 * prompt AI dan subtitle membaca `promptName`.
 */
export const CONTENT_LANGUAGES = [
  { value: "id", label: "Bahasa Indonesia", promptName: "Indonesian" },
  { value: "en", label: "English", promptName: "English" },
] as const;

export const PROJECT_STATUSES = [
  { value: "draft", label: "Draf" },
  { value: "ideation", label: "Ide" },
  { value: "scripting", label: "Naskah" },
  { value: "visual", label: "Visual" },
  { value: "audio", label: "Audio" },
  { value: "editing", label: "Editing" },
  { value: "rendering", label: "Rendering" },
  { value: "done", label: "Selesai" },
] as const;

export const DURATION_PRESETS = [15, 30, 45, 60, 90, 180] as const;

type Values<T extends readonly { value: string }[]> = T[number]["value"];
export type VideoGoal = Values<typeof VIDEO_GOALS>;
export type Platform = Values<typeof PLATFORMS>;
export type AspectRatio = Values<typeof ASPECT_RATIOS>;
export type Tone = Values<typeof TONES>;
export type ContentLanguage = Values<typeof CONTENT_LANGUAGES>;
export type ProjectStatus = Values<typeof PROJECT_STATUSES>;

export const valuesOf = <T extends readonly { value: string }[]>(list: T) =>
  list.map((o) => o.value) as [Values<T>, ...Values<T>[]];

export function labelOf<T extends readonly { value: string; label: string }[]>(
  list: T,
  value: string,
): string {
  return list.find((o) => o.value === value)?.label ?? value;
}

export function ratioSize(ratio: AspectRatio) {
  const r = ASPECT_RATIOS.find((o) => o.value === ratio) ?? ASPECT_RATIOS[0];
  return { width: r.width, height: r.height };
}
