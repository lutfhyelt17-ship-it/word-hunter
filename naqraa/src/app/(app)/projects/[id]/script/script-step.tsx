"use client";
import { useState } from "react";
import Link from "next/link";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, Plus, RefreshCw, ScrollText, Sparkles, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api-client";
import { EXIT_EFFECTS, TRANSITIONS, type SceneFields } from "@/lib/schemas/media";
import type { Scene } from "@/lib/types";
import { EXIT_LABELS, TRANSITION_LABELS } from "@/lib/labels";
import { formatDuration } from "@/lib/utils";
import { workspaceTimeline } from "@/lib/video/props";
import { useAutosave } from "@/hooks/use-autosave";
import { usePatchWorkspaceCache, useProviderState, useWorkspaceMutation } from "@/hooks/use-workspace";
import { useWs } from "@/components/studio/workspace-context";
import { SaveIndicator } from "@/components/studio/save-indicator";
import { SourceBadge } from "@/components/studio/provider-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { NextStep } from "../project-shell";


export function ScriptStep() {
  const { ws, projectId, refresh } = useWs();
  const text = useProviderState("text");
  const patchCache = usePatchWorkspaceCache(projectId);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [versions, setVersions] = useState<Record<string, number>>({});
  const [deleting, setDeleting] = useState<Scene | null>(null);
  const idea = ws.project.extras.selectedIdea;
  const scenes = ws.scenes;
  const timeline = workspaceTimeline(ws, ws.project.extras.fps);

  const generate = useWorkspaceMutation(projectId, (replace: boolean) => api<{ meta: { isDemo: boolean } }>(`/api/projects/${projectId}/script`, { method: "POST", json: { replace } }), {
    success: (r) => (r.meta.isDemo ? "Naskah DEMO dibuat dari template." : "Naskah dibuat."),
  });
  const addScene = useWorkspaceMutation(projectId, (afterSceneId: string | null) => api(`/api/projects/${projectId}/scenes`, { method: "POST", json: { afterSceneId } }));
  const duplicate = useWorkspaceMutation(projectId, (id: string) => api(`/api/scenes/${id}/duplicate`, { method: "POST" }), { success: "Scene diduplikasi." });
  const del = useWorkspaceMutation(projectId, (id: string) => api(`/api/scenes/${id}`, { method: "DELETE" }), { success: "Scene dihapus." });
  const regen = useWorkspaceMutation(projectId, (id: string) => api<{ scene: Scene; meta: { isDemo: boolean } }>(`/api/scenes/${id}/regenerate`, { method: "POST" }), {
    success: (r) => {
      setVersions((v) => ({ ...v, [r.scene.id]: (v[r.scene.id] ?? 0) + 1 }));
      return r.meta.isDemo ? "Scene ditulis ulang (DEMO template)." : "Scene ditulis ulang.";
    },
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = async (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = scenes.findIndex((s) => s.id === e.active.id);
    const to = scenes.findIndex((s) => s.id === e.over!.id);
    const next = arrayMove(scenes, from, to).map((s, i) => ({ ...s, position: i }));
    patchCache((w) => ({ ...w, scenes: next }));
    try {
      await api(`/api/projects/${projectId}/scenes`, { method: "PUT", json: { order: next.map((s) => s.id) } });
    } catch (err) {
      toast.error(`Urutan gagal disimpan: ${errorMessage(err)}`);
    }
    await refresh();
  };

  if (!idea && scenes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-12 text-center">
        <ScrollText className="size-10 text-primary" />
        <p className="font-semibold">Pilih ide terlebih dahulu</p>
        <p className="max-w-sm text-sm text-muted-foreground">Naskah dibuat berdasarkan ide yang Anda pilih. Anda juga bisa menulis naskah manual.</p>
        <div className="flex gap-2">
          <Button asChild>
            <Link href={`/projects/${projectId}/ideas`}>Ke langkah Ide</Link>
          </Button>
          <Button variant="outline" onClick={() => addScene.mutate(null)} loading={addScene.isPending}>
            <Plus /> Tulis manual
          </Button>
        </div>
      </div>
    );
  }

  const total = timeline.durationMs / 1000;
  const target = ws.project.settings.targetDurationSec;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Naskah & scene</h2>
          <p className="text-sm text-muted-foreground">
            {idea ? <>Ide: <strong className="text-foreground">{idea.title}</strong> · </> : null}
            {scenes.length} scene · total {formatDuration(total)} (target {formatDuration(target)})
          </p>
        </div>
        <Button
          onClick={() => (scenes.length ? setConfirmReplace(true) : generate.mutate(false))}
          loading={generate.isPending}
          disabled={!idea || text.state === "disconnected"}
          variant={scenes.length ? "outline" : "default"}
          data-testid="generate-script"
          title={!idea ? "Pilih ide terlebih dahulu" : undefined}
        >
          {scenes.length ? <RefreshCw /> : <Sparkles />}
          {scenes.length ? "Buat ulang seluruh naskah" : "Buat naskah"}
        </Button>
      </div>
      {text.state === "demo" ? (
        <p className="mt-3 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning" role="note">
          <strong>Mode DEMO:</strong> naskah disusun dari template tetap, bukan oleh AI. Semua teks bisa Anda edit langsung.
        </p>
      ) : null}
      {Math.abs(total - target) > Math.max(5, target * 0.25) && scenes.length ? (
        <p className="mt-3 text-xs text-warning">Total durasi berbeda cukup jauh dari target. Sesuaikan durasi scene bila perlu.</p>
      ) : null}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={scenes.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ol className="mt-5 grid gap-4" data-testid="scene-list">
            {scenes.map((scene, i) => (
              <SortableScene key={`${scene.id}:${versions[scene.id] ?? 0}`} id={scene.id}>
                {(handle) => (
                  <SceneEditor
                    scene={scene}
                    index={i}
                    effectiveMs={timeline.entries[i]?.durationMs ?? scene.durationMs}
                    extended={timeline.entries[i]?.extendedByVoice ?? false}
                    handle={handle}
                    onSaved={(s) => patchCache((w) => ({ ...w, scenes: w.scenes.map((x) => (x.id === s.id ? s : x)) }))}
                    onRegenerate={() => regen.mutate(scene.id)}
                    regenerating={regen.isPending && regen.variables === scene.id}
                    canRegenerate={Boolean(idea) && text.state !== "disconnected"}
                    onDuplicate={() => duplicate.mutate(scene.id)}
                    onDelete={() => setDeleting(scene)}
                    onAddAfter={() => addScene.mutate(scene.id)}
                  />
                )}
              </SortableScene>
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <div className="mt-4 flex justify-center">
        <Button variant="outline" onClick={() => addScene.mutate(scenes.at(-1)?.id ?? null)} loading={addScene.isPending} data-testid="add-scene">
          <Plus /> Tambah scene
        </Button>
      </div>

      <NextStep to="storyboard" label="Lanjut ke Storyboard" disabled={!scenes.length} />

      <ConfirmDialog
        open={confirmReplace}
        onOpenChange={setConfirmReplace}
        title="Buat ulang seluruh naskah?"
        description="Semua scene saat ini beserta pengaturan visual & voice-over per scene akan diganti. File gambar/audio tetap ada di pustaka."
        confirmLabel="Ganti naskah"
        destructive
        loading={generate.isPending}
        onConfirm={() => generate.mutate(true, { onSettled: () => setConfirmReplace(false) })}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus scene?"
        description={`Scene "${deleting?.title}" beserta pengaturan visual & voice-over-nya akan dihapus.`}
        confirmLabel="Hapus scene"
        destructive
        loading={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
      />
    </div>
  );
}

type Handle = { attributes: React.HTMLAttributes<HTMLElement>; listeners: Record<string, unknown> | undefined };

function SortableScene({ id, children }: { id: string; children: (h: Handle) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, opacity: isDragging ? 0.85 : 1 }} data-testid="scene-item">
      {children({ attributes, listeners })}
    </li>
  );
}

type TextFields = Pick<SceneFields, "title" | "narration" | "onScreenText" | "visualDescription" | "visualPrompt" | "durationMs" | "transitionIn" | "transitionOut" | "cameraNotes">;

function SceneEditor({
  scene,
  index,
  effectiveMs,
  extended,
  handle,
  onSaved,
  onRegenerate,
  regenerating,
  canRegenerate,
  onDuplicate,
  onDelete,
  onAddAfter,
}: {
  scene: Scene;
  index: number;
  effectiveMs: number;
  extended: boolean;
  handle: Handle;
  onSaved: (s: Scene) => void;
  onRegenerate: () => void;
  regenerating: boolean;
  canRegenerate: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddAfter: () => void;
}) {
  const [d, setD] = useState<TextFields>({
    title: scene.title,
    narration: scene.narration,
    onScreenText: scene.onScreenText,
    visualDescription: scene.visualDescription,
    visualPrompt: scene.visualPrompt,
    durationMs: scene.durationMs,
    transitionIn: scene.transitionIn,
    transitionOut: scene.transitionOut,
    cameraNotes: scene.cameraNotes,
  });
  const autosave = useAutosave<Partial<TextFields>>(async (patch) => {
    const r = await api<{ scene: Scene }>(`/api/scenes/${scene.id}`, { method: "PATCH", json: patch });
    onSaved(r.scene);
  });
  const set = <K extends keyof TextFields>(k: K, v: TextFields[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    autosave.queue({ [k]: v } as Partial<TextFields>);
  };
  const fid = (f: string) => `scene-${scene.id.slice(0, 8)}-${f}`;
  const words = d.narration.trim() ? d.narration.trim().split(/\s+/).length : 0;
  const speakSec = words / 2.3;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-2">
        <button type="button" className="cursor-grab touch-none rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing" aria-label={`Seret untuk mengubah urutan scene ${index + 1}`} {...handle.attributes} {...handle.listeners}>
          <GripVertical className="size-4" />
        </button>
        <span className="flex size-7 items-center justify-center rounded-md bg-ink text-xs font-bold text-ink-foreground">{index + 1}</span>
        <Input aria-label={`Judul scene ${index + 1}`} value={d.title} maxLength={120} onChange={(e) => set("title", e.target.value)} className="h-8 max-w-xs flex-1 font-semibold" />
        <SourceBadge provider={scene.generatedBy} />
        <span className="ml-auto flex items-center gap-1">
          <SaveIndicator state={autosave.state} />
          <Button size="sm" variant="ghost" onClick={onRegenerate} loading={regenerating} disabled={!canRegenerate} title="Tulis ulang scene ini dengan AI">
            <Wand2 /> <span className="hidden sm:inline">Tulis ulang</span>
          </Button>
          <Button size="icon" variant="ghost" onClick={onDuplicate} aria-label="Duplikat scene" title="Duplikat">
            <Copy />
          </Button>
          <Button size="icon" variant="ghost" onClick={onAddAfter} aria-label="Tambah scene setelah ini" title="Tambah setelahnya">
            <Plus />
          </Button>
          <Button size="icon" variant="ghost" onClick={onDelete} aria-label="Hapus scene" title="Hapus" className="hover:text-destructive">
            <Trash2 />
          </Button>
        </span>
      </div>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <div className="grid content-start gap-3">
          <Field id={fid("narr")} label="Narasi (voice-over)" hint={`${words} kata · ±${speakSec.toFixed(1)} detik dibacakan`}>
            <Textarea id={fid("narr")} rows={4} maxLength={3000} value={d.narration} onChange={(e) => set("narration", e.target.value)} />
          </Field>
          <Field id={fid("ost")} label="Teks di layar">
            <Input id={fid("ost")} maxLength={400} value={d.onScreenText} onChange={(e) => set("onScreenText", e.target.value)} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field id={fid("dur")} label="Durasi (detik)" hint={extended ? `Diperpanjang ke ${(effectiveMs / 1000).toFixed(1)} d mengikuti voice` : undefined}>
              <Input id={fid("dur")} type="number" min={0.5} max={120} step={0.1} value={d.durationMs / 1000} onChange={(e) => set("durationMs", Math.round(Math.min(120, Math.max(0.5, Number(e.target.value) || 0.5)) * 1000))} />
            </Field>
            <Field id={fid("tin")} label="Transisi masuk">
              <Select id={fid("tin")} value={d.transitionIn} onValueChange={(v) => set("transitionIn", v as TextFields["transitionIn"])} options={TRANSITIONS.map((t) => ({ value: t, label: TRANSITION_LABELS[t] }))} />
            </Field>
            <Field id={fid("tout")} label="Efek keluar teks">
              <Select id={fid("tout")} value={d.transitionOut} onValueChange={(v) => set("transitionOut", v as TextFields["transitionOut"])} options={EXIT_EFFECTS.map((t) => ({ value: t, label: EXIT_LABELS[t] }))} />
            </Field>
          </div>
        </div>
        <div className="grid content-start gap-3">
          <Field id={fid("vdesc")} label="Deskripsi visual">
            <Textarea id={fid("vdesc")} rows={2} maxLength={1500} value={d.visualDescription} onChange={(e) => set("visualDescription", e.target.value)} />
          </Field>
          <Field id={fid("vprompt")} label="Prompt visual (untuk generator gambar)">
            <Textarea id={fid("vprompt")} rows={3} maxLength={1500} value={d.visualPrompt} onChange={(e) => set("visualPrompt", e.target.value)} />
          </Field>
          <Field id={fid("cam")} label="Catatan kamera">
            <Input id={fid("cam")} maxLength={500} value={d.cameraNotes} onChange={(e) => set("cameraNotes", e.target.value)} />
          </Field>
        </div>
      </div>
    </Card>
  );
}
