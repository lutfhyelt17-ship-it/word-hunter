import { z } from "zod";

/**
 * Schema data editor video. Satu sumber kebenaran untuk API (validasi server),
 * editor (klien), dan komposisi Remotion.
 */

const unit = z.number().min(0).max(1);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus format #RRGGBB");
const id = z.string().min(1).max(64);

export const TRANSITIONS = ["fade", "slide", "wipe", "zoom", "paper", "cut"] as const;
export const EXIT_EFFECTS = ["fade", "zoom", "slide", "cut"] as const;
export const TEXT_ANIMATIONS = ["fade-up", "pop", "typewriter", "slide", "draw", "glitch", "cut"] as const;
export const EMPHASIS = ["none", "pulse", "float", "shake", "highlight"] as const;
export const CAMERA_MOVES = ["none", "zoom-in", "zoom-out", "pan-left", "pan-right", "pan-up", "pan-down"] as const;

export const FONT_FAMILIES = [
  "Plus Jakarta Sans",
  "Inter",
  "Poppins",
  "Montserrat",
  "Fredoka",
  "Anton",
  "Caveat",
  "Space Mono",
  "Orbitron",
  "Playfair Display",
  "Lora",
] as const;

export const layerSchema = z.object({
  id,
  type: z.enum(["text", "image"]),
  name: z.string().max(60).default(""),
  /** Teks layer; bila bind = "onScreenText" teks diambil dari scene. */
  text: z.string().max(400).default(""),
  bind: z.enum(["onScreenText"]).nullable().default(null),
  assetId: z.string().nullable().default(null),
  x: unit.default(0.5), // pusat, fraksi lebar
  y: unit.default(0.5),
  width: z.number().min(0.05).max(1).default(0.8),
  rotation: z.number().min(-180).max(180).default(0),
  opacity: unit.default(1),
  scale: z.number().min(0.2).max(3).default(1),
  color: hex.nullable().default(null), // null = warna teks gaya visual
  fontSize: z.number().min(0.015).max(0.2).default(0.06), // fraksi tinggi video
  fontWeight: z.number().int().min(300).max(900).default(800),
  align: z.enum(["left", "center", "right"]).default("center"),
  box: z.boolean().default(false),
  enter: z
    .object({ kind: z.enum(TEXT_ANIMATIONS), durationMs: z.number().int().min(0).max(5000), delayMs: z.number().int().min(0).max(10000) })
    .default({ kind: "fade-up", durationMs: 600, delayMs: 150 }),
  exit: z.object({ kind: z.enum(EXIT_EFFECTS), durationMs: z.number().int().min(0).max(3000) }).default({ kind: "fade", durationMs: 300 }),
  emphasis: z.enum(EMPHASIS).default("none"),
});

export const sceneMotionSchema = z.object({
  background: z
    .object({ kind: z.enum(["auto", "style", "color"]), color: hex.default("#111827") })
    .default({ kind: "auto", color: "#111827" }),
  camera: z.object({ kind: z.enum(CAMERA_MOVES), intensity: unit }).default({ kind: "zoom-in", intensity: 0.5 }),
  transitionMs: z.number().int().min(0).max(2000).default(500),
  layers: z.array(layerSchema).max(12).default([]),
  sfx: z
    .object({ assetId: id, volume: unit, offsetMs: z.number().int().min(0).max(120000) })
    .nullable()
    .default(null),
  decorations: z.boolean().default(true),
});

export const sceneFieldsSchema = z.object({
  title: z.string().max(120),
  narration: z.string().max(3000),
  onScreenText: z.string().max(400),
  visualDescription: z.string().max(1500),
  visualPrompt: z.string().max(1500),
  durationMs: z.number().int().min(500).max(120000),
  transitionIn: z.enum(TRANSITIONS),
  transitionOut: z.enum(EXIT_EFFECTS),
  cameraNotes: z.string().max(500),
  motion: sceneMotionSchema,
});

export const updateSceneSchema = sceneFieldsSchema.partial().refine((v) => Object.keys(v).length > 0, "Tidak ada perubahan");
export const createSceneSchema = z.object({ afterSceneId: z.string().nullable().optional(), fields: sceneFieldsSchema.partial().optional() });
export const reorderScenesSchema = z.object({ order: z.array(z.string()).min(1).max(200) });

export const cropSchema = z.object({ x: unit, y: unit, width: z.number().min(0.05).max(1), height: z.number().min(0.05).max(1) });

export const sceneVisualSchema = z.object({
  assetId: id,
  fit: z.enum(["cover", "contain"]).default("cover"),
  focalX: unit.default(0.5),
  focalY: unit.default(0.5),
  crop: cropSchema.nullable().default(null),
});

export const voiceoverRequestSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("tts"), voiceId: z.string().min(1).max(100), speed: z.number().min(0.5).max(2).default(1) }),
  z.object({ mode: z.literal("upload"), assetId: id }),
]);
export const voiceoverPatchSchema = z.object({ volume: unit.optional(), speed: z.number().min(0.5).max(2).optional() });

export const subtitleCueSchema = z
  .object({
    id,
    startMs: z.number().int().min(0),
    endMs: z.number().int().min(1),
    text: z.string().max(300),
    highlights: z.array(z.number().int().min(0)).max(50).default([]),
  })
  .refine((c) => c.endMs > c.startMs, { message: "Waktu selesai harus setelah waktu mulai", path: ["endMs"] });

export const subtitleStyleSchema = z.object({
  enabled: z.boolean().default(true),
  fontFamily: z.enum(FONT_FAMILIES).default("Plus Jakarta Sans"),
  fontSize: z.number().min(0.02).max(0.1).default(0.045),
  color: hex.default("#FFFFFF"),
  highlightColor: hex.default("#FFD43B"),
  outlineColor: hex.default("#000000"),
  outlineWidth: z.number().min(0).max(12).default(4),
  background: z.enum(["none", "box"]).default("none"),
  backgroundColor: hex.default("#000000"),
  position: z.enum(["bottom", "center", "top"]).default("bottom"),
  animation: z.enum(["none", "fade", "pop", "karaoke"]).default("pop"),
  uppercase: z.boolean().default(false),
});

export const subtitleTrackInputSchema = z.object({
  cues: z.array(subtitleCueSchema).max(2000),
  style: subtitleStyleSchema,
});

export const ideaSchema = z.object({
  id,
  title: z.string().trim().min(1).max(160),
  hook: z.string().max(600),
  summary: z.string().max(1500),
  audience: z.string().max(200),
  estimatedDurationSec: z.number().int().min(5).max(600),
  platformFit: z.string().max(600),
  saved: z.boolean().default(false),
  provider: z.string().max(40).default(""),
  isDemo: z.boolean().default(false),
});

export const projectAudioSchema = z.object({
  musicAssetId: z.string().nullable().default(null),
  musicVolume: unit.default(0.15),
  voiceVolume: unit.default(1),
  showLogo: z.boolean().default(false),
});

export const projectExtrasPatchSchema = z.object({
  ideas: z.array(ideaSchema).max(60).optional(),
  selectedIdea: ideaSchema.nullable().optional(),
  brandKitId: z.string().nullable().optional(),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  audio: projectAudioSchema.optional(),
});

export const generateIdeasSchema = z.object({ count: z.number().int().min(1).max(6).default(4) });

export const brandKitInputSchema = z.object({
  name: z.string().trim().min(1, "Nama brand wajib diisi").max(80),
  logoAssetId: z.string().nullable().default(null),
  primaryColor: hex.default("#FF5A36"),
  secondaryColor: hex.default("#14213D"),
  fontFamily: z.enum(FONT_FAMILIES).default("Plus Jakarta Sans"),
  watermarkAssetId: z.string().nullable().default(null),
  watermarkPosition: z.enum(["top-left", "top-right", "bottom-left", "bottom-right", "center"]).default("bottom-right"),
  watermarkOpacity: unit.default(0.6),
});

export const RESOLUTIONS = { "720p": 720, "1080p": 1080 } as const;
export const QUALITY_CRF = { draft: 28, standard: 22, high: 17 } as const;

export const renderSettingsSchema = z.object({
  resolution: z.enum(["720p", "1080p"]).default("1080p"),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30)]).default(30),
  quality: z.enum(["draft", "standard", "high"]).default("standard"),
  watermark: z.boolean().default(false),
  subtitles: z.boolean().default(true),
});

export type Layer = z.infer<typeof layerSchema>;
export type SceneMotion = z.infer<typeof sceneMotionSchema>;
export type SceneFields = z.infer<typeof sceneFieldsSchema>;
export type SceneTransitionKind = (typeof TRANSITIONS)[number];
export type ExitEffect = (typeof EXIT_EFFECTS)[number];
export type SceneVisualInput = z.infer<typeof sceneVisualSchema>;
export type SubtitleCue = z.infer<typeof subtitleCueSchema>;
export type SubtitleStyle = z.infer<typeof subtitleStyleSchema>;
export type Idea = z.infer<typeof ideaSchema>;
export type ProjectAudio = z.infer<typeof projectAudioSchema>;
export type ProjectExtrasPatch = z.infer<typeof projectExtrasPatchSchema>;
export type BrandKitInput = z.infer<typeof brandKitInputSchema>;
export type RenderSettings = z.infer<typeof renderSettingsSchema>;
export type FontFamily = (typeof FONT_FAMILIES)[number];
