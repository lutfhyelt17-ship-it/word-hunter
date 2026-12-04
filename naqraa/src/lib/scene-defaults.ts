import { randomId } from "@/lib/id";
import { getVisualStyle } from "@/lib/config/visual-styles";
import { CAMERA_MOVES, EXIT_EFFECTS, TRANSITIONS, layerSchema, sceneMotionSchema, type Layer, type SceneMotion } from "@/lib/schemas/media";

/** Motion awal scene baru: satu layer judul yang terikat ke "teks layar". */
export function defaultMotion(styleId: string, cameraHint = ""): SceneMotion {
  const style = getVisualStyle(styleId);
  return sceneMotionSchema.parse({
    camera: { kind: cameraFromNotes(cameraHint), intensity: Math.min(1, Math.max(0.2, style.motion.energy)) },
    transitionMs: style.motion.defaultTransition === "cut" ? 0 : 500,
    layers: [defaultTextLayer(styleId)],
  });
}

export function defaultTextLayer(styleId: string, overrides: Partial<Layer> = {}): Layer {
  const style = getVisualStyle(styleId);
  return layerSchema.parse({
    id: randomId(),
    type: "text",
    name: "Teks layar",
    bind: "onScreenText",
    y: 0.32,
    fontSize: 0.065,
    fontWeight: style.typography.headingWeight,
    enter: { kind: style.motion.textIn, durationMs: 600, delayMs: 150 },
    exit: { kind: "fade", durationMs: 300 },
    box: style.id === "kinetic-type" || style.id === "futuristic",
    ...overrides,
  });
}

/** Terjemahkan catatan kamera bebas (dari AI) menjadi gerak kamera yang didukung. */
export function cameraFromNotes(notes: string): SceneMotion["camera"]["kind"] {
  const n = notes.toLowerCase();
  if (/zoom[- ]?out|mundur/.test(n)) return "zoom-out";
  if (/pan[- ]?(ke )?(kiri|left)/.test(n)) return "pan-left";
  if (/pan[- ]?(ke )?(kanan|right)/.test(n)) return "pan-right";
  if (/(tilt|pan)[- ]?(ke )?(atas|up)/.test(n)) return "pan-up";
  if (/(tilt|pan)[- ]?(ke )?(bawah|down)/.test(n)) return "pan-down";
  if (/static|diam|statis/.test(n)) return "none";
  return CAMERA_MOVES[1]; // zoom-in
}

export function toTransition(v: string): (typeof TRANSITIONS)[number] {
  return (TRANSITIONS as readonly string[]).includes(v) ? (v as (typeof TRANSITIONS)[number]) : "fade";
}
export function toExit(v: string): (typeof EXIT_EFFECTS)[number] {
  if ((EXIT_EFFECTS as readonly string[]).includes(v)) return v as (typeof EXIT_EFFECTS)[number];
  if (v === "wipe" || v === "paper") return "slide";
  return "fade";
}

/** Data motion lama/rusak → default yang valid. */
export function normalizeMotion(raw: unknown, styleId: string): SceneMotion {
  const r = sceneMotionSchema.safeParse(raw ?? {});
  if (r.success) return r.data;
  return defaultMotion(styleId);
}
