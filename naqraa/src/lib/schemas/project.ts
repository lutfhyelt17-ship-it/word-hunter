import { z } from "zod";
import {
  ASPECT_RATIOS,
  CONTENT_LANGUAGES,
  PLATFORMS,
  PROJECT_STATUSES,
  TONES,
  VIDEO_GOALS,
  valuesOf,
} from "@/lib/config/options";
import { VISUAL_STYLE_IDS } from "@/lib/config/visual-styles";
import { projectExtrasPatchSchema } from "@/lib/schemas/media";

const trimmed = (min: number, max: number, field: string) =>
  z
    .string({ error: `${field} wajib diisi` })
    .trim()
    .min(min, min <= 1 ? `${field} wajib diisi` : `${field} minimal ${min} karakter`)
    .max(max, `${field} maksimal ${max} karakter`);

export const projectTitleSchema = trimmed(1, 120, "Judul");

export const projectSettingsSchema = z.object({
  topic: trimmed(5, 500, "Topik"),
  goal: z.enum(valuesOf(VIDEO_GOALS), { error: "Pilih tujuan video" }),
  audience: trimmed(3, 200, "Target penonton"),
  language: z.enum(valuesOf(CONTENT_LANGUAGES), { error: "Pilih bahasa naskah" }),
  platform: z.enum(valuesOf(PLATFORMS), { error: "Pilih platform" }),
  targetDurationSec: z.coerce
    .number({ error: "Durasi harus berupa angka" })
    .int("Durasi harus bilangan bulat")
    .min(5, "Durasi minimal 5 detik")
    .max(600, "Durasi maksimal 600 detik"),
  tone: z.enum(valuesOf(TONES), { error: "Pilih gaya penyampaian" }),
  visualStyle: z.enum(VISUAL_STYLE_IDS, { error: "Pilih gaya visual" }),
});

export const createProjectSchema = z.object({
  title: projectTitleSchema,
  aspectRatio: z.enum(valuesOf(ASPECT_RATIOS), { error: "Pilih rasio" }),
  settings: projectSettingsSchema,
});

export const updateProjectSchema = z
  .object({
    title: projectTitleSchema.optional(),
    status: z.enum(valuesOf(PROJECT_STATUSES)).optional(),
    aspectRatio: z.enum(valuesOf(ASPECT_RATIOS)).optional(),
    settings: projectSettingsSchema.partial().optional(),
    extras: projectExtrasPatchSchema.optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "Tidak ada perubahan yang dikirim",
  });

export const listProjectsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(valuesOf(PROJECT_STATUSES)).optional(),
  ratio: z.enum(valuesOf(ASPECT_RATIOS)).optional(),
  sort: z.enum(["updated", "created", "title"]).default("updated"),
});

export type ProjectSettingsInput = z.infer<typeof projectSettingsSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
