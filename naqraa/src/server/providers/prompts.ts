import "server-only";
import { z } from "zod";
import { CONTENT_LANGUAGES, PLATFORMS, TONES, VIDEO_GOALS, labelOf } from "@/lib/config/options";
import { getVisualStyle } from "@/lib/config/visual-styles";
import { TRANSITIONS } from "@/lib/schemas/media";
import type { IdeaRequest, SceneDraft, ScriptRequest, VideoIdea } from "./types";

/**
 * Prompt & skema keluaran untuk provider teks. Skema dipakai sebagai
 * structured output (Anthropic) / JSON mode (OpenAI) dan selalu divalidasi
 * ulang dengan Zod sebelum disimpan.
 */

export const ideaOutputSchema = z.object({
  ideas: z.array(
    z.object({
      title: z.string(),
      hook: z.string(),
      summary: z.string(),
      audience: z.string(),
      estimatedDurationSec: z.number(),
      platformFit: z.string(),
    }),
  ),
});

export const sceneOutputSchema = z.object({
  title: z.string(),
  narration: z.string(),
  onScreenText: z.string(),
  visualDescription: z.string(),
  visualPrompt: z.string(),
  durationSec: z.number(),
  transitionIn: z.enum(TRANSITIONS),
  transitionOut: z.enum(TRANSITIONS),
  cameraNotes: z.string(),
});

export const scriptOutputSchema = z.object({ scenes: z.array(sceneOutputSchema) });

const langName = (l: string) => CONTENT_LANGUAGES.find((c) => c.value === l)?.promptName ?? "Indonesian";

export const SYSTEM_PROMPT =
  "You are a senior short-form video scriptwriter and motion designer. You write concise, vivid, platform-native scripts " +
  "for animated explainer videos. Narration must be natural spoken language that fits the requested duration " +
  "(about 2.3 words per second). On-screen text is a short headline (max ~8 words), never a copy of the narration. " +
  "Visual prompts are detailed English prompts for an image model and must not contain any text, letters or logos. " +
  "Never invent statistics you cannot support; prefer general, verifiable statements.";

function brief(req: Omit<IdeaRequest, "count" | "avoidTitles">) {
  return [
    `Topic: ${req.topic}`,
    `Goal: ${labelOf(VIDEO_GOALS, req.goal)}`,
    `Target audience: ${req.audience}`,
    `Platform: ${labelOf(PLATFORMS, req.platform)}`,
    `Tone: ${labelOf(TONES, req.tone)}`,
    `Target duration: ${req.targetDurationSec} seconds`,
    `Write all human-facing text in ${langName(req.language)}.`,
  ].join("\n");
}

export function ideasPrompt(req: IdeaRequest) {
  const avoid = req.avoidTitles?.length ? `\nDo not repeat or closely paraphrase these existing ideas: ${req.avoidTitles.map((t) => `"${t}"`).join(", ")}.` : "";
  return `${brief(req)}\n\nPropose exactly ${req.count} distinct video ideas. For each: a catchy title, the opening hook line (first 3 seconds), a 2-3 sentence summary, the specific audience, an estimated duration in seconds, and why it fits the platform.${avoid}`;
}

function sceneCountHint(sec: number) {
  return Math.max(3, Math.min(12, Math.round(sec / 6)));
}

export function scriptPrompt(req: ScriptRequest) {
  const style = getVisualStyle(req.visualStyle);
  return `${brief(req)}
Visual style: ${style.name} — ${style.description} (image style keywords: ${style.imagePromptSuffix})

Chosen idea:
Title: ${req.idea.title}
Hook: ${req.idea.hook}
Summary: ${req.idea.summary}

Write the full storyboard as about ${sceneCountHint(req.targetDurationSec)} scenes whose durations sum to roughly ${req.targetDurationSec} seconds. Scene 1 must open with the hook. The last scene ends with a clear closing or call to action. Allowed transitions: ${TRANSITIONS.join(", ")}.`;
}

export function regeneratePrompt(req: ScriptRequest & { scenes: SceneDraft[]; index: number }) {
  const list = req.scenes
    .map((s, i) => `${i + 1}. ${s.title} (${s.durationSec}s): ${s.narration}`)
    .join("\n");
  return `${scriptPrompt(req)}

Current storyboard:
${list}

Rewrite ONLY scene ${req.index + 1} so it is fresher and flows naturally between its neighbours. Keep a similar duration (${req.scenes[req.index]?.durationSec ?? 5}s). Return it as a single-element "scenes" array.`;
}

/** Bersihkan & batasi hasil model agar aman disimpan. */
export function sanitizeIdeas(raw: z.infer<typeof ideaOutputSchema>, req: IdeaRequest): VideoIdea[] {
  return raw.ideas.slice(0, req.count).map((i) => ({
    title: i.title.trim().slice(0, 160) || "Ide tanpa judul",
    hook: i.hook.trim().slice(0, 600),
    summary: i.summary.trim().slice(0, 1500),
    audience: (i.audience.trim() || req.audience).slice(0, 200),
    estimatedDurationSec: clampInt(i.estimatedDurationSec, 5, 600, req.targetDurationSec),
    platformFit: i.platformFit.trim().slice(0, 600),
  }));
}

export function sanitizeScenes(raw: z.infer<typeof scriptOutputSchema>): SceneDraft[] {
  return raw.scenes.slice(0, 30).map((s, i) => ({
    title: s.title.trim().slice(0, 120) || `Scene ${i + 1}`,
    narration: s.narration.trim().slice(0, 2000),
    onScreenText: s.onScreenText.trim().slice(0, 200),
    visualDescription: s.visualDescription.trim().slice(0, 1000),
    visualPrompt: s.visualPrompt.trim().slice(0, 1500),
    durationSec: clampNum(s.durationSec, 1, 60, 5),
    transitionIn: s.transitionIn,
    transitionOut: s.transitionOut,
    cameraNotes: s.cameraNotes.trim().slice(0, 300),
  }));
}

function clampNum(v: number, min: number, max: number, fallback: number) {
  if (!Number.isFinite(v)) return fallback;
  return Math.round(Math.min(max, Math.max(min, v)) * 10) / 10;
}
function clampInt(v: number, min: number, max: number, fallback: number) {
  return Math.round(clampNum(v, min, max, fallback));
}
