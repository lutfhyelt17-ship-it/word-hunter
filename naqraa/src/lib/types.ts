import type { AspectRatio, ProjectStatus } from "@/lib/config/options";
import type { ProjectSettingsInput } from "@/lib/schemas/project";
import type {
  ExitEffect,
  Idea,
  ProjectAudio,
  RenderSettings,
  SceneMotion,
  SceneTransitionKind,
  SubtitleCue,
  SubtitleStyle,
  BrandKitInput,
} from "@/lib/schemas/media";

/** Tipe domain yang dipakai bersama oleh server dan klien (tanpa data rahasia). */

export type BackendMode = "supabase" | "local" | "unconfigured";

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
}

export type ProjectSettings = ProjectSettingsInput;

export interface ProjectExtras {
  ideas: Idea[];
  selectedIdea: Idea | null;
  brandKitId: string | null;
  fps: 24 | 25 | 30 | 60;
  audio: ProjectAudio;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  status: ProjectStatus;
  aspectRatio: AspectRatio;
  thumbnailUrl: string | null;
  settings: ProjectSettings;
  extras: ProjectExtras;
  createdAt: string;
  updatedAt: string;
}

export type ProviderKind = "text" | "image" | "tts" | "stt" | "render";

export interface ProviderStatus {
  kind: ProviderKind;
  label: string;
  /** connected = key ada & adapter siap; demo = adapter DEMO; disconnected = belum ada. */
  state: "connected" | "demo" | "disconnected";
  provider: string | null;
  detail: string;
  envVars: string[];
}

export interface SystemStatus {
  backend: BackendMode;
  backendDetail: string;
  providers: ProviderStatus[];
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string[]> };
}

/** Kolom dasar semua tabel milik pengguna. */
export interface OwnedRow {
  id: string;
  ownerId: string;
  createdAt: string;
}

export interface Scene extends OwnedRow {
  projectId: string;
  position: number;
  title: string;
  narration: string;
  onScreenText: string;
  visualDescription: string;
  visualPrompt: string;
  durationMs: number;
  transitionIn: SceneTransitionKind;
  transitionOut: ExitEffect;
  cameraNotes: string;
  motion: SceneMotion;
  /** Asal isi teks: provider AI (mis. "anthropic"), "demo" (template), atau null bila ditulis manual. */
  generatedBy: string | null;
  updatedAt: string;
}

export type AssetKind = "image" | "audio" | "video" | "subtitle" | "other";

export interface Asset extends OwnedRow {
  projectId: string | null;
  kind: AssetKind;
  source: "upload" | "ai" | "render" | "system";
  provider: string | null;
  prompt: string | null;
  name: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationMs: number | null;
}

/** Aset yang dikirim ke klien: path storage diganti URL bertanda tangan. */
export interface AssetView extends Omit<Asset, "storagePath" | "ownerId"> {
  url: string;
}

export interface SceneVisual extends OwnedRow {
  sceneId: string;
  assetId: string;
  role: "background";
  fit: "cover" | "contain";
  focalX: number;
  focalY: number;
  crop: { x: number; y: number; width: number; height: number } | null;
}

export interface Voiceover extends OwnedRow {
  sceneId: string;
  assetId: string | null;
  source: "tts" | "upload";
  provider: string | null;
  voiceId: string | null;
  speed: number;
  volume: number;
  status: "pending" | "ready" | "failed";
  error: string | null;
  updatedAt: string;
}

export interface SubtitleTrack extends OwnedRow {
  projectId: string;
  language: string;
  timingSource: "estimated" | "transcribed" | "manual";
  cues: SubtitleCue[];
  style: SubtitleStyle;
  updatedAt: string;
}

export interface BrandKit extends OwnedRow, BrandKitInput {
  updatedAt: string;
}

export interface BrandKitView extends BrandKit {
  logoUrl: string | null;
  watermarkUrl: string | null;
}

export interface RenderJob extends OwnedRow {
  projectId: string;
  status: "queued" | "rendering" | "succeeded" | "failed" | "cancelled";
  progress: number;
  settings: RenderSettings;
  outputAssetId: string | null;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  updatedAt: string;
}

export interface RenderJobView extends RenderJob {
  downloadUrl: string | null;
  outputSizeBytes: number | null;
}

/** Semua data yang dibutuhkan editor satu proyek, diambil dalam satu request. */
export interface Workspace {
  project: Project;
  scenes: Scene[];
  visuals: SceneVisual[];
  voiceovers: Voiceover[];
  assets: AssetView[];
  subtitles: SubtitleTrack | null;
  brandKit: BrandKitView | null;
}

export interface AiMeta {
  provider: string;
  isDemo: boolean;
}

export interface VoiceInfo {
  id: string;
  name: string;
  language: string;
  description?: string;
  previewUrl?: string;
}
