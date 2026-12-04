import type { AspectRatio, ProjectStatus } from "@/lib/config/options";
import type { ProjectSettingsInput } from "@/lib/schemas/project";

/** Tipe domain yang dipakai bersama oleh server dan klien (tanpa data rahasia). */

export type BackendMode = "supabase" | "local" | "unconfigured";

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
}

export type ProjectSettings = ProjectSettingsInput;

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  status: ProjectStatus;
  aspectRatio: AspectRatio;
  thumbnailUrl: string | null;
  settings: ProjectSettings;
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
