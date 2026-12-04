"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PlayerRef } from "@remotion/player";
import { Film, Layers, Music, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api-client";
import { ASPECT_RATIOS } from "@/lib/config/options";
import type { ProjectAudio } from "@/lib/schemas/media";
import type { BrandKitView, Project, Scene } from "@/lib/types";
import { cn } from "@/lib/utils";
import { workspaceTimeline } from "@/lib/video/props";
import { useAutosave } from "@/hooks/use-autosave";
import { usePatchWorkspaceCache, useWorkspaceMutation } from "@/hooks/use-workspace";
import { useQuery } from "@tanstack/react-query";
import { useWs } from "@/components/studio/workspace-context";
import { VideoPreview } from "@/components/studio/video-preview";
import { AssetPicker } from "@/components/studio/asset-picker";
import { SaveIndicator } from "@/components/studio/save-indicator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SliderField } from "@/components/ui/slider";
import { SwitchField } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NextStep } from "../project-shell";
import { SceneAudioPanel, SceneLayersPanel, SceneSettingsPanel } from "./scene-panels";

export function MotionStep() {
  const { ws, projectId } = useWs();
  const player = useRef<PlayerRef>(null);
  const [selectedId, setSelectedId] = useState<string | null>(ws.scenes[0]?.id ?? null);
  const [frame, setFrame] = useState(0);
  const fps = ws.project.extras.fps;
  const timeline = workspaceTimeline(ws, fps);
  const selected = ws.scenes.find((s) => s.id === selectedId) ?? ws.scenes[0] ?? null;

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    p.addEventListener("frameupdate", onFrame);
    return () => p.removeEventListener("frameupdate", onFrame);
  });

  if (!ws.scenes.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-12 text-center">
        <Film className="size-10 text-primary" />
        <p className="font-semibold">Belum ada scene</p>
        <Button asChild>
          <Link href={`/projects/${projectId}/script`}>Ke langkah Naskah</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid content-start gap-4">
          <VideoPreview ref={player} ws={ws} maxHeight="62vh" />
          <section aria-label="Timeline scene">
            <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
              <span>Timeline · klik scene untuk memilih</span>
              <span className="tabular-nums">
                {(frame / fps).toFixed(1)} / {(timeline.durationMs / 1000).toFixed(1)} d
              </span>
            </div>
            <div className="relative flex h-16 w-full overflow-hidden rounded-lg border bg-muted" data-testid="timeline">
              {timeline.entries.map((e, i) => {
                const scene = ws.scenes[i];
                const visual = ws.visuals.find((v) => v.sceneId === scene.id);
                const url = visual ? ws.assets.find((a) => a.id === visual.assetId)?.url : undefined;
                const hasVoice = ws.voiceovers.some((v) => v.sceneId === scene.id && v.status === "ready");
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(scene.id);
                      player.current?.seekTo(e.from + e.transitionInFrames);
                    }}
                    aria-pressed={selected?.id === scene.id}
                    title={`${scene.title} · ${(e.durationMs / 1000).toFixed(1)} d`}
                    className={cn("relative h-full cursor-pointer overflow-hidden border-r border-background text-left", selected?.id === scene.id && "ring-2 ring-inset ring-primary")}
                    style={{ width: `${(e.durationInFrames / timeline.durationInFrames) * 100}%`, backgroundImage: url ? `url("${url}")` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}
                  >
                    <span className="absolute inset-x-0 bottom-0 truncate bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold text-ink-foreground">
                      {i + 1}. {scene.title}
                    </span>
                    {hasVoice ? <span className="absolute right-1 top-1 rounded bg-teal px-1 text-[9px] font-bold text-white">VO</span> : null}
                    {e.extendedByVoice ? <span className="absolute left-1 top-1 rounded bg-warning px-1 text-[9px] font-bold text-white" title="Durasi diperpanjang mengikuti voice-over">+</span> : null}
                  </button>
                );
              })}
              <span className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" style={{ left: `${(frame / timeline.durationInFrames) * 100}%` }} aria-hidden />
            </div>
          </section>
          <ProjectPanel />
        </div>

        {selected ? <SceneInspector key={selected.id} scene={selected} index={ws.scenes.indexOf(selected)} /> : null}
      </div>
      <NextStep to="export" label="Lanjut ke Export" />
    </div>
  );
}

/** Panel kanan: edit scene terpilih. Perubahan langsung terlihat di preview, disimpan otomatis. */
function SceneInspector({ scene, index }: { scene: Scene; index: number }) {
  const { projectId } = useWs();
  const patchCache = usePatchWorkspaceCache(projectId);
  const autosave = useAutosave<Partial<Pick<Scene, "motion" | "durationMs" | "transitionIn" | "transitionOut">>>((patch) => api(`/api/scenes/${scene.id}`, { method: "PATCH", json: patch }));
  const change = (patch: Partial<Pick<Scene, "motion" | "durationMs" | "transitionIn" | "transitionOut">>) => {
    patchCache((w) => ({ ...w, scenes: w.scenes.map((s) => (s.id === scene.id ? { ...s, ...patch } : s)) }));
    autosave.queue(patch);
  };
  return (
    <Card className="h-fit xl:sticky xl:top-4">
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle className="truncate">
          Scene {index + 1} · {scene.title}
        </CardTitle>
        <SaveIndicator state={autosave.state} />
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="scene">
          <TabsList className="w-full">
            <TabsTrigger value="scene" className="flex-1">
              <SlidersHorizontal /> Scene
            </TabsTrigger>
            <TabsTrigger value="layers" className="flex-1">
              <Layers /> Layer
            </TabsTrigger>
            <TabsTrigger value="audio" className="flex-1">
              <Music /> Audio
            </TabsTrigger>
          </TabsList>
          <TabsContent value="scene">
            <SceneSettingsPanel scene={scene} index={index} onChange={change} />
          </TabsContent>
          <TabsContent value="layers">
            <SceneLayersPanel scene={scene} onChange={change} />
          </TabsContent>
          <TabsContent value="audio">
            <SceneAudioPanel scene={scene} onChange={change} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

/** Pengaturan level proyek: rasio, fps, musik, volume, brand kit. */
function ProjectPanel() {
  const { ws, projectId, refresh } = useWs();
  const patchCache = usePatchWorkspaceCache(projectId);
  const [pickMusic, setPickMusic] = useState(false);
  const p = ws.project;
  const audio = p.extras.audio;
  const kits = useQuery({ queryKey: ["brand-kits"], queryFn: () => api<{ kits: BrandKitView[] }>("/api/brand-kits").then((r) => r.kits) });
  const autosave = useAutosave<{ extras: Partial<Project["extras"]> }>((body) => api(`/api/projects/${projectId}`, { method: "PATCH", json: body }));
  const setRatio = useWorkspaceMutation(projectId, (aspectRatio: string) => api(`/api/projects/${projectId}`, { method: "PATCH", json: { aspectRatio } }), { success: "Rasio video diubah." });
  const setKit = useWorkspaceMutation(projectId, (brandKitId: string | null) => api(`/api/projects/${projectId}`, { method: "PATCH", json: { extras: { brandKitId } } }));

  const setAudio = (patch: Partial<ProjectAudio>) => {
    const next = { ...audio, ...patch };
    patchCache((w) => ({ ...w, project: { ...w.project, extras: { ...w.project.extras, audio: next } } }));
    autosave.queue({ extras: { audio: next } });
  };
  const setFps = (fps: 24 | 25 | 30) => {
    patchCache((w) => ({ ...w, project: { ...w.project, extras: { ...w.project.extras, fps } } }));
    autosave.queue({ extras: { fps } });
  };
  const music = audio.musicAssetId ? ws.assets.find((a) => a.id === audio.musicAssetId) : null;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Pengaturan video</CardTitle>
        <SaveIndicator state={autosave.state} />
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <Field id="ratio" label="Rasio">
          <Select id="ratio" value={p.aspectRatio} onValueChange={(v) => setRatio.mutate(v)} options={ASPECT_RATIOS.map((r) => ({ value: r.value, label: r.label }))} />
        </Field>
        <Field id="fps" label="Frame per detik (preview & default export)">
          <Select id="fps" value={String(p.extras.fps)} onValueChange={(v) => setFps(Number(v) as 24 | 25 | 30)} options={["24", "25", "30"].map((v) => ({ value: v, label: `${v} fps` }))} />
        </Field>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">Musik latar</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setPickMusic(true)}>
              <Music /> {music ? "Ganti musik" : "Pilih / unggah musik"}
            </Button>
            {music ? (
              <>
                <span className="max-w-40 truncate text-xs text-muted-foreground" title={music.name}>
                  {music.name}
                </span>
                <Button size="sm" variant="ghost" onClick={() => setAudio({ musicAssetId: null })}>
                  Lepas
                </Button>
              </>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">Musik diulang sepanjang video. Gunakan musik yang Anda punya hak pakainya.</p>
        </div>
        <div className="grid gap-3">
          <SliderField id="music-vol" label="Volume musik" value={audio.musicVolume} min={0} max={1} step={0.05} onChange={(v) => setAudio({ musicVolume: v })} format={(v) => `${Math.round(v * 100)}%`} disabled={!music} />
          <SliderField id="voice-vol" label="Volume voice-over (master)" value={audio.voiceVolume} min={0} max={1} step={0.05} onChange={(v) => setAudio({ voiceVolume: v })} format={(v) => `${Math.round(v * 100)}%`} />
        </div>
        <Field id="kit" label="Brand kit" hint={<Link href="/brand-kit" className="underline">Kelola brand kit</Link>}>
          <Select
            id="kit"
            value={p.extras.brandKitId ?? "none"}
            onValueChange={(v) => setKit.mutate(v === "none" ? null : v)}
            options={[{ value: "none", label: "Tanpa brand kit" }, ...(kits.data ?? []).map((k) => ({ value: k.id, label: k.name }))]}
          />
        </Field>
        <div className="self-center">
          <SwitchField id="show-logo" label="Tampilkan logo di video" hint={ws.brandKit?.logoUrl ? undefined : "Brand kit belum punya logo."} checked={audio.showLogo} disabled={!ws.brandKit?.logoUrl} onCheckedChange={(v) => setAudio({ showLogo: v })} />
        </div>
      </CardContent>
      <AssetPicker open={pickMusic} onOpenChange={setPickMusic} kind="audio" assets={ws.assets} projectId={projectId} selectedId={audio.musicAssetId} onPick={(a) => setAudio({ musicAssetId: a.id })} onChanged={() => void refresh()} title="Pilih musik latar" />
    </Card>
  );
}
