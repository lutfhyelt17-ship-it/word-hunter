import type { ProjectExtras } from "@/lib/types";
import { ideaSchema, projectAudioSchema } from "@/lib/schemas/media";
import { z } from "zod";

/** Normalisasi data tambahan proyek dari database (kolom JSON bisa kosong/lama). */
export function normalizeExtras(raw: {
  ideas?: unknown;
  selectedIdea?: unknown;
  brandKitId?: unknown;
  fps?: unknown;
  audio?: unknown;
}): ProjectExtras {
  const ideas = z.array(ideaSchema).safeParse(raw.ideas ?? []);
  const selected = ideaSchema.nullable().safeParse(raw.selectedIdea ?? null);
  const audio = projectAudioSchema.safeParse(raw.audio ?? {});
  const fps = [24, 25, 30, 60].includes(Number(raw.fps)) ? (Number(raw.fps) as ProjectExtras["fps"]) : 30;
  return {
    ideas: ideas.success ? ideas.data : [],
    selectedIdea: selected.success ? selected.data : null,
    brandKitId: typeof raw.brandKitId === "string" ? raw.brandKitId : null,
    fps,
    audio: audio.success ? audio.data : projectAudioSchema.parse({}),
  };
}
