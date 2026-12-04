import "server-only";
import { randomUUID } from "node:crypto";
import type { Project } from "@/lib/types";
import type { AspectRatio, ProjectStatus } from "@/lib/config/options";
import type { ProjectSettingsInput } from "@/lib/schemas/project";
import { mutateLocal, readLocal, type LocalDb, type LocalProjectRow, type LocalProjectSettingsRow } from "@/server/local/store";
import { normalizeExtras } from "@/lib/defaults";
import { copyTitle, filterAndSort, type ProjectRepository } from "./types";

function toProject(row: LocalProjectRow, s: LocalProjectSettingsRow): Project {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    status: row.status as ProjectStatus,
    aspectRatio: row.aspect_ratio as AspectRatio,
    thumbnailUrl: null,
    settings: {
      topic: s.topic,
      goal: s.goal as ProjectSettingsInput["goal"],
      audience: s.audience,
      language: s.language as ProjectSettingsInput["language"],
      platform: s.platform as ProjectSettingsInput["platform"],
      targetDurationSec: s.target_duration_sec,
      tone: s.tone as ProjectSettingsInput["tone"],
      visualStyle: s.visual_style as ProjectSettingsInput["visualStyle"],
    },
    extras: normalizeExtras({ ideas: s.ideas, selectedIdea: s.selected_idea, brandKitId: s.brand_kit_id, fps: s.fps, audio: s.audio }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function settingsRow(projectId: string, ownerId: string, s: ProjectSettingsInput, now: string): LocalProjectSettingsRow {
  return {
    project_id: projectId,
    owner_id: ownerId,
    topic: s.topic,
    goal: s.goal,
    audience: s.audience,
    language: s.language,
    platform: s.platform,
    target_duration_sec: s.targetDurationSec,
    tone: s.tone,
    visual_style: s.visualStyle,
    created_at: now,
    updated_at: now,
  };
}

export class LocalProjectRepository implements ProjectRepository {
  constructor(private readonly ownerId: string) {}

  private owned(db: LocalDb) {
    return db.projects
      .filter((p) => p.owner_id === this.ownerId)
      .flatMap((p) => {
        const s = db.project_settings.find((x) => x.project_id === p.id && x.owner_id === this.ownerId);
        return s ? [toProject(p, s)] : [];
      });
  }

  list: ProjectRepository["list"] = (query) => readLocal((db) => filterAndSort(this.owned(db), query));

  get: ProjectRepository["get"] = (id) => readLocal((db) => this.owned(db).find((p) => p.id === id) ?? null);

  create: ProjectRepository["create"] = (input) =>
    mutateLocal((db) => {
      const now = new Date().toISOString();
      const row: LocalProjectRow = {
        id: randomUUID(),
        owner_id: this.ownerId,
        title: input.title,
        status: "draft",
        aspect_ratio: input.aspectRatio,
        thumbnail_path: null,
        created_at: now,
        updated_at: now,
      };
      const s = settingsRow(row.id, this.ownerId, input.settings, now);
      db.projects.push(row);
      db.project_settings.push(s);
      return toProject(row, s);
    });

  update: ProjectRepository["update"] = (id, patch) =>
    mutateLocal((db) => {
      const row = db.projects.find((p) => p.id === id && p.owner_id === this.ownerId);
      const s = db.project_settings.find((x) => x.project_id === id && x.owner_id === this.ownerId);
      if (!row || !s) return null;
      const now = new Date().toISOString();
      if (patch.title !== undefined) row.title = patch.title;
      if (patch.status !== undefined) row.status = patch.status;
      if (patch.aspectRatio !== undefined) row.aspect_ratio = patch.aspectRatio;
      if (patch.settings) {
        const merged = settingsRow(id, this.ownerId, { ...toProject(row, s).settings, ...patch.settings }, now);
        Object.assign(s, { ...merged, created_at: s.created_at });
      }
      if (patch.extras) {
        const e = patch.extras;
        if (e.ideas !== undefined) s.ideas = e.ideas;
        if (e.selectedIdea !== undefined) s.selected_idea = e.selectedIdea;
        if (e.brandKitId !== undefined) s.brand_kit_id = e.brandKitId;
        if (e.fps !== undefined) s.fps = e.fps;
        if (e.audio !== undefined) s.audio = e.audio;
        s.updated_at = now;
      }
      row.updated_at = now;
      return toProject(row, s);
    });

  duplicate: ProjectRepository["duplicate"] = (id) =>
    mutateLocal((db) => {
      const src = db.projects.find((p) => p.id === id && p.owner_id === this.ownerId);
      const srcSettings = db.project_settings.find((x) => x.project_id === id && x.owner_id === this.ownerId);
      if (!src || !srcSettings) return null;
      const now = new Date().toISOString();
      const row: LocalProjectRow = { ...src, id: randomUUID(), title: copyTitle(src.title), created_at: now, updated_at: now };
      const s: LocalProjectSettingsRow = { ...srcSettings, project_id: row.id, created_at: now, updated_at: now };
      db.projects.push(row);
      db.project_settings.push(s);
      return toProject(row, s);
    });

  remove: ProjectRepository["remove"] = (id) =>
    mutateLocal((db) => {
      const before = db.projects.length;
      db.projects = db.projects.filter((p) => !(p.id === id && p.owner_id === this.ownerId));
      if (db.projects.length === before) return false;
      db.project_settings = db.project_settings.filter((s) => s.project_id !== id);
      return true;
    });
}
