"use client";
import "@/lib/font-css";
import { useState } from "react";
import { Crop, ImageIcon, ImagePlus, Library, Sparkles, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { VISUAL_STYLES, getVisualStyle } from "@/lib/config/visual-styles";
import type { SceneVisualInput } from "@/lib/schemas/media";
import type { AssetView, Scene, SceneVisual } from "@/lib/types";
import { cn } from "@/lib/utils";
import { videoSize } from "@/lib/video/props";
import { useProviderState, useWorkspaceMutation } from "@/hooks/use-workspace";
import { useWs } from "@/components/studio/workspace-context";
import { AssetPicker, UploadButton } from "@/components/studio/asset-picker";
import { NotConnectedBadge, SourceBadge } from "@/components/studio/provider-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { NextStep } from "../project-shell";
import { CropDialog, VisualFrame } from "./visual-frame";

export function StoryboardStep() {
  const { ws, projectId, refresh } = useWs();
  const image = useProviderState("image");
  const [picking, setPicking] = useState<Scene | null>(null);
  const [cropping, setCropping] = useState<Scene | null>(null);
  const style = getVisualStyle(ws.project.settings.visualStyle);
  const { width, height } = videoSize(ws.project.aspectRatio, "720p");

  const setStyle = useWorkspaceMutation(projectId, (visualStyle: string) => api(`/api/projects/${projectId}`, { method: "PATCH", json: { settings: { visualStyle } } }), { success: "Gaya visual diterapkan ke seluruh video." });
  const setVisual = useWorkspaceMutation(projectId, ({ sceneId, input }: { sceneId: string; input: SceneVisualInput }) => api(`/api/scenes/${sceneId}/visual`, { method: "PUT", json: input }));
  const removeVisual = useWorkspaceMutation(projectId, (sceneId: string) => api(`/api/scenes/${sceneId}/visual`, { method: "DELETE" }), { success: "Visual dilepas dari scene." });
  const gen = useWorkspaceMutation(projectId, ({ sceneId, prompt }: { sceneId: string; prompt: string }) => api(`/api/scenes/${sceneId}/image`, { method: "POST", json: { prompt } }), { success: "Gambar AI dibuat." });
  const savePrompt = (sceneId: string, visualPrompt: string) => api(`/api/scenes/${sceneId}`, { method: "PATCH", json: { visualPrompt } });

  const attach = (scene: Scene, asset: AssetView) => setVisual.mutate({ sceneId: scene.id, input: { assetId: asset.id, fit: "cover", focalX: 0.5, focalY: 0.5, crop: null } });

  return (
    <div className="grid gap-8">
      <section>
        <h2 className="text-lg font-bold">Gaya visual</h2>
        <p className="text-sm text-muted-foreground">Preset mengatur palet warna, font, animasi teks, transisi default, tekstur, dan kata kunci prompt gambar.</p>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {VISUAL_STYLES.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => s.id !== style.id && setStyle.mutate(s.id)}
                disabled={setStyle.isPending}
                aria-pressed={s.id === style.id}
                className={cn("w-full cursor-pointer overflow-hidden rounded-xl border text-left transition-shadow hover:shadow-md", s.id === style.id && "ring-2 ring-primary")}
              >
                <div className="flex h-16 items-end gap-1 p-2" style={{ background: s.palette.background }}>
                  {[s.palette.primary, s.palette.accent, s.palette.surface, s.palette.text].map((c) => (
                    <span key={c} className="size-5 rounded-full border border-black/10" style={{ background: c }} />
                  ))}
                  <span className="ml-auto text-lg font-bold" style={{ color: s.palette.text, fontFamily: `"${s.typography.heading}"` }}>
                    Aa
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-sm font-semibold">{s.name}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{s.description}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Storyboard</h2>
            <p className="text-sm text-muted-foreground">Scene tanpa gambar memakai latar gaya visual. Gambar AI membutuhkan provider gambar.</p>
          </div>
          {image.state === "disconnected" ? <NotConnectedBadge label="Generator gambar belum terhubung" /> : null}
        </div>
        {ws.scenes.length === 0 ? (
          <div className="mt-5 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
            <ImageIcon className="size-8" /> Buat naskah terlebih dahulu.
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="storyboard-grid">
            {ws.scenes.map((scene, i) => {
              const visual = ws.visuals.find((v) => v.sceneId === scene.id) ?? null;
              const asset = visual ? (ws.assets.find((a) => a.id === visual.assetId) ?? null) : null;
              return (
                <li key={scene.id}>
                  <StoryCard
                    scene={scene}
                    index={i}
                    visual={visual}
                    asset={asset}
                    aspect={`${width} / ${height}`}
                    landscape={width >= height}
                    styleId={style.id}
                    imageConnected={image.state === "connected"}
                    generating={gen.isPending && gen.variables?.sceneId === scene.id}
                    onGenerate={(prompt) => gen.mutate({ sceneId: scene.id, prompt })}
                    onSavePrompt={(p) => savePrompt(scene.id, p)}
                    onPick={() => setPicking(scene)}
                    onCrop={() => setCropping(scene)}
                    onRemove={() => removeVisual.mutate(scene.id)}
                    onUploaded={(a) => attach(scene, a)}
                    projectId={projectId}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AssetPicker
        open={picking !== null}
        onOpenChange={(o) => !o && setPicking(null)}
        kind="image"
        assets={ws.assets}
        projectId={projectId}
        selectedId={picking ? ws.visuals.find((v) => v.sceneId === picking.id)?.assetId : null}
        onPick={(a) => picking && attach(picking, a)}
        onChanged={() => void refresh()}
      />
      {cropping ? (
        <CropDialog
          scene={cropping}
          visual={ws.visuals.find((v) => v.sceneId === cropping.id)!}
          asset={ws.assets.find((a) => a.id === ws.visuals.find((v) => v.sceneId === cropping.id)?.assetId)!}
          frameAspect={width / height}
          onClose={() => setCropping(null)}
          onSave={(input) => setVisual.mutate({ sceneId: cropping.id, input }, { onSuccess: () => setCropping(null) })}
          saving={setVisual.isPending}
        />
      ) : null}
      <NextStep to="voice" label="Lanjut ke Voice-over" />
    </div>
  );
}

function StoryCard(props: {
  scene: Scene;
  index: number;
  visual: SceneVisual | null;
  asset: AssetView | null;
  aspect: string;
  landscape: boolean;
  styleId: string;
  imageConnected: boolean;
  generating: boolean;
  onGenerate: (prompt: string) => void;
  onSavePrompt: (p: string) => Promise<unknown>;
  onPick: () => void;
  onCrop: () => void;
  onRemove: () => void;
  onUploaded: (a: AssetView) => void;
  projectId: string;
}) {
  const { scene, index, visual, asset } = props;
  const [prompt, setPrompt] = useState(scene.visualPrompt);
  const style = getVisualStyle(props.styleId);
  return (
    <Card className="overflow-hidden" data-testid="story-card">
      <div className={cn("flex justify-center bg-muted", !props.landscape && "h-72")}>
        <div className={cn("relative overflow-hidden", props.landscape ? "w-full" : "h-full")} style={{ aspectRatio: props.aspect }}>
          {visual && asset ? (
            <VisualFrame visual={visual} url={asset.url} />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center" style={{ background: style.palette.background, color: style.palette.text }}>
              <span className="text-xs font-semibold opacity-70">Latar gaya “{style.name}”</span>
              <span className="line-clamp-3 text-sm font-bold">{scene.onScreenText || scene.title}</span>
            </div>
          )}
          <span className="absolute left-2 top-2 rounded-md bg-ink/80 px-2 py-0.5 text-xs font-bold text-ink-foreground">{index + 1}</span>
          {asset?.source === "ai" ? (
            <span className="absolute right-2 top-2">
              <SourceBadge provider={asset.provider} />
            </span>
          ) : null}
          {props.generating ? (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/60 text-sm font-semibold text-ink-foreground" role="status">
              Membuat gambar…
            </div>
          ) : null}
        </div>
      </div>
      <div className="grid gap-2 p-3">
        <p className="truncate text-sm font-semibold">{scene.title}</p>
        <label className="sr-only" htmlFor={`vp-${scene.id}`}>
          Prompt visual scene {index + 1}
        </label>
        <Textarea
          id={`vp-${scene.id}`}
          rows={2}
          value={prompt}
          maxLength={1500}
          placeholder="Prompt visual…"
          className="text-xs"
          onChange={(e) => setPrompt(e.target.value)}
          onBlur={() => prompt !== scene.visualPrompt && void props.onSavePrompt(prompt)}
        />
        <div className="flex flex-wrap gap-1.5">
          <UploadButton kind="image" projectId={props.projectId} onUploaded={props.onUploaded} label="Unggah" testId={`upload-image-${index}`} />
          <Button size="sm" variant="outline" onClick={props.onPick}>
            <Library /> Pustaka
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!props.imageConnected || prompt.trim().length < 3}
            loading={props.generating}
            onClick={() => props.onGenerate(prompt)}
            title={props.imageConnected ? "Generate gambar dengan AI" : "Provider gambar belum terhubung"}
          >
            {visual ? <ImagePlus /> : <Sparkles />} {visual ? "Generate ulang" : "Generate AI"}
          </Button>
          {visual ? (
            <>
              <Button size="sm" variant="ghost" onClick={props.onCrop}>
                <Crop /> Atur
              </Button>
              <Button size="sm" variant="ghost" onClick={props.onRemove} aria-label="Lepas visual" className="hover:text-destructive">
                <Trash2 />
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
