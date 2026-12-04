import "server-only";
import type { ProjectStatus } from "@/lib/config/options";
import { PROJECT_STATUSES } from "@/lib/config/options";
import { normalizeMotion, toExit, toTransition, defaultMotion, cameraFromNotes } from "@/lib/scene-defaults";
import { subtitleStyleSchema } from "@/lib/schemas/media";
import type { Asset, BrandKit, BrandKitView, Project, Scene, SubtitleTrack, Workspace } from "@/lib/types";
import type { AuthContext } from "@/server/auth";
import { toAssetView } from "@/server/assets/service";
import { ApiError, notFound } from "@/server/errors";
import { assertUuid } from "@/server/http";
import type { NewRow } from "@/server/data/tables";
import type { SceneDraft } from "@/server/providers/types";
import { SIGNED_URL_TTL_SEC } from "@/server/storage";

export const MAX_SCENES = 60;

export async function requireProject(ctx: AuthContext, id: string): Promise<Project> {
  assertUuid(id);
  const project = await ctx.projects.get(id);
  if (!project) throw notFound("Proyek");
  return project;
}

export async function requireScene(ctx: AuthContext, sceneId: string): Promise<{ scene: Scene; project: Project }> {
  assertUuid(sceneId, "Scene");
  const raw = await ctx.db.scenes.get(sceneId);
  if (!raw) throw notFound("Scene");
  const project = await requireProject(ctx, raw.projectId);
  return { scene: fixScene(raw, project), project };
}

function fixScene(s: Scene, project: Project): Scene {
  return {
    ...s,
    transitionIn: toTransition(s.transitionIn),
    transitionOut: toExit(s.transitionOut),
    motion: normalizeMotion(s.motion, project.settings.visualStyle),
    generatedBy: s.generatedBy ?? null,
  };
}

export async function listScenes(ctx: AuthContext, project: Project): Promise<Scene[]> {
  const rows = await ctx.db.scenes.list({ projectId: project.id }, { orderBy: "position" });
  return rows.map((s) => fixScene(s, project));
}

/** Tulis ulang posisi 0..n-1 sesuai urutan yang diberikan. */
export async function renumber(ctx: AuthContext, scenes: Scene[]) {
  for (const [i, s] of scenes.entries()) {
    if (s.position !== i) await ctx.db.scenes.update(s.id, { position: i });
  }
}

/** Status hanya bergerak maju (draft → … → done), kecuali diubah manual. */
export async function bumpStatus(ctx: AuthContext, project: Project, status: ProjectStatus) {
  const order = PROJECT_STATUSES.map((s) => s.value as string);
  if (order.indexOf(status) > order.indexOf(project.status)) {
    await ctx.projects.update(project.id, { status });
  } else {
    await ctx.projects.update(project.id, { title: project.title }); // sentuh updated_at
  }
}

export function sceneFromDraft(d: SceneDraft, position: number, project: Project, generatedBy: string | null): NewRow<Scene> {
  const motion = defaultMotion(project.settings.visualStyle, d.cameraNotes);
  if (d.transitionIn === "cut") motion.transitionMs = 0;
  return {
    projectId: project.id,
    position,
    title: d.title,
    narration: d.narration,
    onScreenText: d.onScreenText,
    visualDescription: d.visualDescription,
    visualPrompt: d.visualPrompt,
    durationMs: Math.round(Math.min(120, Math.max(0.5, d.durationSec)) * 1000),
    transitionIn: toTransition(d.transitionIn),
    transitionOut: toExit(d.transitionOut),
    cameraNotes: d.cameraNotes,
    motion,
    generatedBy,
  };
}

export function sceneToDraft(s: Scene): SceneDraft {
  return {
    title: s.title,
    narration: s.narration,
    onScreenText: s.onScreenText,
    visualDescription: s.visualDescription,
    visualPrompt: s.visualPrompt,
    durationSec: s.durationMs / 1000,
    transitionIn: s.transitionIn,
    transitionOut: s.transitionOut,
    cameraNotes: s.cameraNotes,
  };
}

export { cameraFromNotes };

export async function requireAsset(ctx: AuthContext, assetId: string, kinds?: Asset["kind"][]): Promise<Asset> {
  assertUuid(assetId, "Aset");
  const asset = await ctx.db.assets.get(assetId);
  if (!asset) throw notFound("Aset");
  if (kinds && !kinds.includes(asset.kind)) throw new ApiError(422, "wrong_asset_kind", "Jenis aset tidak sesuai.");
  return asset;
}

export async function brandKitView(ctx: AuthContext, kit: BrandKit): Promise<BrandKitView> {
  const url = async (id: string | null) => {
    if (!id) return null;
    const a = await ctx.db.assets.get(id);
    return a ? ctx.storage.signedUrl(a.storagePath, SIGNED_URL_TTL_SEC) : null;
  };
  return { ...kit, logoUrl: await url(kit.logoAssetId), watermarkUrl: await url(kit.watermarkAssetId) };
}

export function normalizeTrack(t: SubtitleTrack | null): SubtitleTrack | null {
  if (!t) return null;
  const style = subtitleStyleSchema.safeParse(t.style ?? {});
  return { ...t, cues: Array.isArray(t.cues) ? t.cues : [], style: style.success ? style.data : subtitleStyleSchema.parse({}) };
}

export async function loadWorkspace(ctx: AuthContext, projectId: string): Promise<Workspace> {
  const project = await requireProject(ctx, projectId);
  const scenes = await listScenes(ctx, project);
  const ids = scenes.map((s) => s.id);
  const [visuals, voiceovers, projectAssets, libraryAssets, tracks] = await Promise.all([
    ids.length ? ctx.db.visuals.listIn("sceneId", ids) : [],
    ids.length ? ctx.db.voiceovers.listIn("sceneId", ids) : [],
    ctx.db.assets.list({ projectId: project.id }, { orderBy: "createdAt", ascending: false }),
    ctx.db.assets.list({ projectId: null }, { orderBy: "createdAt", ascending: false }),
    ctx.db.subtitles.list({ projectId: project.id }),
  ]);
  const assets = [...projectAssets, ...libraryAssets].filter((a) => a.source !== "render");
  const kit = project.extras.brandKitId ? await ctx.db.brandKits.get(project.extras.brandKitId) : null;
  return {
    project,
    scenes,
    visuals,
    voiceovers,
    assets: await Promise.all(assets.map((a) => toAssetView(ctx, a))),
    subtitles: normalizeTrack(tracks[0] ?? null),
    brandKit: kit ? await brandKitView(ctx, kit) : null,
  };
}
