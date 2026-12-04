import { AudioLines, Captions, Clapperboard, Download, Film, LayoutGrid, Lightbulb, ScrollText, type LucideIcon } from "lucide-react";
import type { Workspace } from "@/lib/types";

export interface Step {
  key: string;
  slug: string; // segmen URL ("" = ringkasan)
  label: string;
  text: string;
  icon: LucideIcon;
}

export const STEPS: Step[] = [
  { key: "overview", slug: "", label: "Ringkasan", text: "Pengaturan & progres proyek.", icon: LayoutGrid },
  { key: "ideas", slug: "ideas", label: "Ide", text: "Pilih satu dari beberapa ide yang dibuat dari topik.", icon: Lightbulb },
  { key: "script", slug: "script", label: "Naskah", text: "Narasi, teks layar, prompt visual, durasi per scene.", icon: ScrollText },
  { key: "storyboard", slug: "storyboard", label: "Storyboard", text: "Gambar per scene: unggah, pustaka, atau generate AI.", icon: Clapperboard },
  { key: "voice", slug: "voice", label: "Voice-over", text: "Suara per scene: TTS atau rekaman sendiri.", icon: AudioLines },
  { key: "subtitles", slug: "subtitles", label: "Subtitle", text: "Teks, timing, dan gaya subtitle + ekspor SRT.", icon: Captions },
  { key: "motion", slug: "motion", label: "Motion", text: "Timeline, layer, animasi, transisi, audio.", icon: Film },
  { key: "export", slug: "export", label: "Export", text: "Render MP4 dan unduh.", icon: Download },
];

export const stepHref = (projectId: string, slug: string) => (slug ? `/projects/${projectId}/${slug}` : `/projects/${projectId}`);

/** Progres nyata tiap langkah, dihitung dari data tersimpan. */
export function stepProgress(ws: Workspace): Record<string, { done: boolean; note: string }> {
  const n = ws.scenes.length;
  const withVisual = ws.scenes.filter((s) => ws.visuals.some((v) => v.sceneId === s.id)).length;
  const withVoice = ws.scenes.filter((s) => ws.voiceovers.some((v) => v.sceneId === s.id && v.status === "ready")).length;
  const cues = ws.subtitles?.cues.length ?? 0;
  return {
    overview: { done: true, note: "" },
    ideas: { done: Boolean(ws.project.extras.selectedIdea), note: ws.project.extras.selectedIdea ? "Ide dipilih" : `${ws.project.extras.ideas.length} ide` },
    script: { done: n > 0, note: n ? `${n} scene` : "Belum ada" },
    storyboard: { done: n > 0 && withVisual === n, note: n ? `${withVisual}/${n} visual` : "—" },
    voice: { done: n > 0 && withVoice === n, note: n ? `${withVoice}/${n} suara` : "—" },
    subtitles: { done: cues > 0, note: cues ? `${cues} baris` : "Belum ada" },
    motion: { done: n > 0, note: n ? "Siap diatur" : "—" },
    export: { done: ws.project.status === "done", note: ws.project.status === "done" ? "Sudah dirender" : "" },
  };
}
