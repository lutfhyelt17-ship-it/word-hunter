import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Project } from "@/lib/types";
import type { AspectRatio, ProjectStatus } from "@/lib/config/options";
import type { ProjectSettingsInput } from "@/lib/schemas/project";
import { ApiError } from "@/server/errors";
import { normalizeExtras } from "@/lib/defaults";
import { copyTitle, type ProjectRepository } from "./types";

/**
 * Repository Supabase. Memakai client yang membawa sesi pengguna, sehingga
 * RLS di database ikut membatasi akses. Filter owner_id tetap ditambahkan
 * secara eksplisit sebagai pertahanan berlapis.
 */

interface SettingsRow {
  topic: string;
  goal: string;
  audience: string;
  language: string;
  platform: string;
  target_duration_sec: number;
  tone: string;
  visual_style: string;
  ideas?: unknown;
  selected_idea?: unknown;
  brand_kit_id?: string | null;
  fps?: number;
  audio?: unknown;
}

interface ProjectRow {
  id: string;
  owner_id: string;
  title: string;
  status: string;
  aspect_ratio: string;
  thumbnail_path: string | null;
  created_at: string;
  updated_at: string;
  project_settings: SettingsRow | SettingsRow[] | null;
}

const SELECT = "id, owner_id, title, status, aspect_ratio, thumbnail_path, created_at, updated_at, project_settings(topic, goal, audience, language, platform, target_duration_sec, tone, visual_style, ideas, selected_idea, brand_kit_id, fps, audio)";

function toProject(row: ProjectRow): Project | null {
  const s = Array.isArray(row.project_settings) ? row.project_settings[0] : row.project_settings;
  if (!s) return null;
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

function settingsToRow(s: Partial<ProjectSettingsInput>) {
  const row: Partial<SettingsRow> = {};
  if (s.topic !== undefined) row.topic = s.topic;
  if (s.goal !== undefined) row.goal = s.goal;
  if (s.audience !== undefined) row.audience = s.audience;
  if (s.language !== undefined) row.language = s.language;
  if (s.platform !== undefined) row.platform = s.platform;
  if (s.targetDurationSec !== undefined) row.target_duration_sec = s.targetDurationSec;
  if (s.tone !== undefined) row.tone = s.tone;
  if (s.visualStyle !== undefined) row.visual_style = s.visualStyle;
  return row;
}

function dbError(op: string, error: { message: string; code?: string }): never {
  // Log detail teknis di server; pengguna hanya menerima pesan umum.
  console.error(`[supabase] ${op} gagal`, { code: error.code, message: error.message });
  throw new ApiError(502, "database_error", "Gagal mengakses database. Coba lagi beberapa saat.");
}

export class SupabaseProjectRepository implements ProjectRepository {
  constructor(
    private readonly client: SupabaseClient,
    private readonly ownerId: string,
  ) {}

  list: ProjectRepository["list"] = async (query) => {
    let req = this.client.from("projects").select(SELECT).eq("owner_id", this.ownerId);
    if (query.status) req = req.eq("status", query.status);
    if (query.ratio) req = req.eq("aspect_ratio", query.ratio);
    if (query.q) {
      const escaped = query.q.replace(/[%_\\,()]/g, (c) => `\\${c}`);
      req = req.ilike("title", `%${escaped}%`);
    }
    const sort = query.sort ?? "updated";
    req =
      sort === "title"
        ? req.order("title", { ascending: true })
        : req.order(sort === "created" ? "created_at" : "updated_at", { ascending: false });
    const { data, error } = await req;
    if (error) dbError("list projects", error);
    return (data as ProjectRow[]).map(toProject).filter((p): p is Project => p !== null);
  };

  get: ProjectRepository["get"] = async (id) => {
    const { data, error } = await this.client.from("projects").select(SELECT).eq("id", id).eq("owner_id", this.ownerId).maybeSingle();
    if (error) dbError("get project", error);
    return data ? toProject(data as ProjectRow) : null;
  };

  create: ProjectRepository["create"] = async (input) => {
    const { data, error } = await this.client
      .from("projects")
      .insert({ owner_id: this.ownerId, title: input.title, aspect_ratio: input.aspectRatio })
      .select("id")
      .single();
    if (error) dbError("insert project", error);
    const id = (data as { id: string }).id;
    const { error: sErr } = await this.client
      .from("project_settings")
      .insert({ project_id: id, owner_id: this.ownerId, ...settingsToRow(input.settings) });
    if (sErr) {
      await this.client.from("projects").delete().eq("id", id);
      dbError("insert project_settings", sErr);
    }
    const created = await this.get(id);
    if (!created) throw new ApiError(500, "create_failed", "Proyek gagal dibuat.");
    return created;
  };

  update: ProjectRepository["update"] = async (id, patch) => {
    const fields: Record<string, unknown> = {};
    if (patch.title !== undefined) fields.title = patch.title;
    if (patch.status !== undefined) fields.status = patch.status;
    if (patch.aspectRatio !== undefined) fields.aspect_ratio = patch.aspectRatio;
    // Selalu sentuh projects agar updated_at ikut berubah.
    const { data, error } = await this.client
      .from("projects")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", this.ownerId)
      .select("id");
    if (error) dbError("update project", error);
    if (!data || data.length === 0) return null;
    if (patch.settings || patch.extras) {
      const e = patch.extras ?? {};
      const extraRow: Record<string, unknown> = {};
      if (e.ideas !== undefined) extraRow.ideas = e.ideas;
      if (e.selectedIdea !== undefined) extraRow.selected_idea = e.selectedIdea;
      if (e.brandKitId !== undefined) extraRow.brand_kit_id = e.brandKitId;
      if (e.fps !== undefined) extraRow.fps = e.fps;
      if (e.audio !== undefined) extraRow.audio = e.audio;
      const { error: sErr } = await this.client
        .from("project_settings")
        .update({ ...settingsToRow(patch.settings ?? {}), ...extraRow })
        .eq("project_id", id)
        .eq("owner_id", this.ownerId);
      if (sErr) dbError("update project_settings", sErr);
    }
    return this.get(id);
  };

  duplicate: ProjectRepository["duplicate"] = async (id) => {
    const src = await this.get(id);
    if (!src) return null;
    const copy = await this.create({ title: copyTitle(src.title), aspectRatio: src.aspectRatio, settings: src.settings });
    return this.update(copy.id, { extras: src.extras });
  };

  remove: ProjectRepository["remove"] = async (id) => {
    const { data, error } = await this.client.from("projects").delete().eq("id", id).eq("owner_id", this.ownerId).select("id");
    if (error) dbError("delete project", error);
    return (data?.length ?? 0) > 0;
  };
}
