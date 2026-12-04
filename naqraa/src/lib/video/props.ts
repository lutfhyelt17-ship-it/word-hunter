import { ratioSize } from "@/lib/config/options";
import { RESOLUTIONS, type SceneMotion, type SubtitleCue, type SubtitleStyle } from "@/lib/schemas/media";
import type { BrandKitView, Workspace } from "@/lib/types";
import { computeTimeline, type Timeline, type TimelineSceneInput } from "./timeline";

/**
 * Props komposisi Remotion. Dibangun dari Workspace yang tersimpan, sehingga
 * preview (Player di browser) dan render MP4 (server) memakai data yang sama.
 */

export interface VideoScene {
  id: string;
  title: string;
  onScreenText: string;
  durationMs: number;
  transitionIn: string;
  transitionOut: string;
  motion: SceneMotion;
  image: { url: string; fit: "cover" | "contain"; focalX: number; focalY: number; crop: { x: number; y: number; width: number; height: number } | null } | null;
  voice: { url: string; volume: number; durationMs: number | null } | null;
  sfx: { url: string; volume: number; offsetMs: number } | null;
  /** URL aset gambar untuk layer bertipe image. */
  layerImages: Record<string, string>;
}

export interface VideoBrand {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  logoUrl: string | null;
  showLogo: boolean;
  watermark: { url: string; position: BrandKitView["watermarkPosition"]; opacity: number } | null;
}

export interface VideoProps {
  [key: string]: unknown;
  width: number;
  height: number;
  fps: number;
  styleId: string;
  scenes: VideoScene[];
  brand: VideoBrand | null;
  music: { url: string; volume: number } | null;
  voiceVolume: number;
  subtitles: { cues: SubtitleCue[]; style: SubtitleStyle } | null;
}

export interface BuildOptions {
  resolution?: keyof typeof RESOLUTIONS;
  fps?: number;
  subtitles?: boolean;
  watermark?: boolean;
  /** Ubah URL relatif menjadi absolut (renderer server). */
  mapUrl?: (url: string) => string;
}

/** Ukuran video: sisi pendek = resolusi (720/1080), mengikuti rasio proyek. */
export function videoSize(ratio: Workspace["project"]["aspectRatio"], resolution: keyof typeof RESOLUTIONS = "1080p") {
  const base = ratioSize(ratio);
  const short = Math.min(base.width, base.height);
  const k = RESOLUTIONS[resolution] / short;
  const even = (n: number) => Math.round((n * k) / 2) * 2;
  return { width: even(base.width), height: even(base.height) };
}

export function timelineInputs(ws: Pick<Workspace, "scenes" | "voiceovers" | "assets">): TimelineSceneInput[] {
  const assets = new Map(ws.assets.map((a) => [a.id, a]));
  return ws.scenes.map((s) => {
    const vo = ws.voiceovers.find((v) => v.sceneId === s.id && v.status === "ready" && v.assetId);
    const dur = vo?.assetId ? (assets.get(vo.assetId)?.durationMs ?? null) : null;
    return { id: s.id, durationMs: s.durationMs, transitionMs: s.motion.transitionMs, transitionIn: s.transitionIn, voiceDurationMs: dur };
  });
}

export function workspaceTimeline(ws: Pick<Workspace, "scenes" | "voiceovers" | "assets">, fps: number): Timeline {
  return computeTimeline(timelineInputs(ws), fps);
}

export function buildVideoProps(ws: Workspace, opts: BuildOptions = {}): VideoProps {
  const map = opts.mapUrl ?? ((u: string) => u);
  const assets = new Map(ws.assets.map((a) => [a.id, a]));
  const url = (id: string | null | undefined) => {
    const a = id ? assets.get(id) : undefined;
    return a ? map(a.url) : null;
  };
  const { width, height } = videoSize(ws.project.aspectRatio, opts.resolution);
  const audio = ws.project.extras.audio;

  const scenes: VideoScene[] = ws.scenes.map((s) => {
    const vis = ws.visuals.find((v) => v.sceneId === s.id);
    const imageUrl = url(vis?.assetId);
    const vo = ws.voiceovers.find((v) => v.sceneId === s.id && v.status === "ready" && v.assetId);
    const voiceUrl = url(vo?.assetId);
    const sfxUrl = url(s.motion.sfx?.assetId);
    const layerImages: Record<string, string> = {};
    for (const l of s.motion.layers) {
      const u = l.type === "image" ? url(l.assetId) : null;
      if (u) layerImages[l.id] = u;
    }
    return {
      id: s.id,
      title: s.title,
      onScreenText: s.onScreenText,
      durationMs: s.durationMs,
      transitionIn: s.transitionIn,
      transitionOut: s.transitionOut,
      motion: s.motion,
      image: vis && imageUrl ? { url: imageUrl, fit: vis.fit, focalX: vis.focalX, focalY: vis.focalY, crop: vis.crop } : null,
      voice: vo && voiceUrl ? { url: voiceUrl, volume: vo.volume, durationMs: assets.get(vo.assetId!)?.durationMs ?? null } : null,
      sfx: s.motion.sfx && sfxUrl ? { url: sfxUrl, volume: s.motion.sfx.volume, offsetMs: s.motion.sfx.offsetMs } : null,
      layerImages,
    };
  });

  const kit = ws.brandKit;
  const brand: VideoBrand | null = kit
    ? {
        primaryColor: kit.primaryColor,
        secondaryColor: kit.secondaryColor,
        fontFamily: kit.fontFamily,
        logoUrl: kit.logoUrl ? map(kit.logoUrl) : null,
        showLogo: audio.showLogo,
        watermark: opts.watermark !== false && kit.watermarkUrl ? { url: map(kit.watermarkUrl), position: kit.watermarkPosition, opacity: kit.watermarkOpacity } : null,
      }
    : null;

  const musicUrl = url(audio.musicAssetId);
  const subs = ws.subtitles;
  return {
    width,
    height,
    fps: opts.fps ?? ws.project.extras.fps,
    styleId: ws.project.settings.visualStyle,
    scenes,
    brand,
    music: musicUrl ? { url: musicUrl, volume: audio.musicVolume } : null,
    voiceVolume: audio.voiceVolume,
    subtitles: opts.subtitles !== false && subs && subs.style.enabled && subs.cues.length ? { cues: subs.cues, style: subs.style } : null,
  };
}

export function propsTimeline(p: Pick<VideoProps, "scenes" | "fps">): Timeline {
  return computeTimeline(
    p.scenes.map((s) => ({ id: s.id, durationMs: s.durationMs, transitionMs: s.motion.transitionMs, transitionIn: s.transitionIn, voiceDurationMs: s.voice?.durationMs ?? null })),
    p.fps,
  );
}
