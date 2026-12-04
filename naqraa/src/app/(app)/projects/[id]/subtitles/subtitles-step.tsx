"use client";
import { useMemo, useRef, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import { AlertTriangle, Captions, Download, FileAudio, Plus, ScrollText, SkipForward, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { randomId } from "@/lib/id";
import { FONT_FAMILIES, subtitleStyleSchema, type SubtitleCue, type SubtitleStyle } from "@/lib/schemas/media";
import { cueWords } from "@/lib/subtitles";
import type { SubtitleTrack } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAutosave } from "@/hooks/use-autosave";
import { usePatchWorkspaceCache, useProviderState, useWorkspaceMutation } from "@/hooks/use-workspace";
import { useWs } from "@/components/studio/workspace-context";
import { VideoPreview } from "@/components/studio/video-preview";
import { NotConnectedBadge } from "@/components/studio/provider-badge";
import { SaveIndicator } from "@/components/studio/save-indicator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SliderField } from "@/components/ui/slider";
import { SwitchField } from "@/components/ui/switch";
import { ColorField } from "@/components/studio/color-field";
import { NextStep } from "../project-shell";

type Timing = SubtitleTrack["timingSource"];

export function SubtitlesStep() {
  const { ws, projectId } = useWs();
  const stt = useProviderState("stt");
  const track = ws.subtitles;
  const [confirm, setConfirm] = useState<"script" | "transcript" | null>(null);
  const generate = useWorkspaceMutation(projectId, (source: "script" | "transcript") => api<{ track: SubtitleTrack; skippedScenes: number }>(`/api/projects/${projectId}/subtitles/generate`, { method: "POST", json: { source } }), {
    success: (r) => (r.skippedScenes ? `Subtitle dibuat. ${r.skippedScenes} scene tanpa voice dilewati.` : "Subtitle dibuat."),
  });
  const run = (source: "script" | "transcript") => (track?.cues.length ? setConfirm(source) : generate.mutate(source));
  const hasVoice = ws.voiceovers.some((v) => v.status === "ready");

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Buat subtitle</CardTitle>
            <p className="text-sm text-muted-foreground">Dari naskah (waktu diperkirakan) atau dari transkripsi audio voice-over (waktu per kata).</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => run("script")} loading={generate.isPending && generate.variables === "script"} disabled={!ws.scenes.length} data-testid="subs-from-script">
              <ScrollText /> Dari naskah
            </Button>
            {stt.state === "connected" ? (
              <Button variant="outline" onClick={() => run("transcript")} loading={generate.isPending && generate.variables === "transcript"} disabled={!hasVoice} title={hasVoice ? undefined : "Buat voice-over terlebih dahulu"}>
                <FileAudio /> Dari transkripsi audio
              </Button>
            ) : (
              <NotConnectedBadge label="Transkripsi belum terhubung" />
            )}
          </div>
        </CardHeader>
      </Card>
      {track ? <TrackEditor key={track.id} track={track} /> : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
          <Captions className="size-8" /> Belum ada subtitle.
        </div>
      )}
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Ganti subtitle yang ada?"
        description="Semua baris subtitle saat ini (termasuk editan manual) akan diganti. Gaya subtitle tetap dipertahankan."
        confirmLabel="Ganti subtitle"
        destructive
        loading={generate.isPending}
        onConfirm={() => confirm && generate.mutate(confirm, { onSettled: () => setConfirm(null) })}
      />
      <NextStep to="motion" label="Lanjut ke Motion" />
    </div>
  );
}

const secs = (ms: number) => Math.round(ms / 100) / 10;

function TrackEditor({ track }: { track: SubtitleTrack }) {
  const { ws, projectId } = useWs();
  const patchCache = usePatchWorkspaceCache(projectId);
  const player = useRef<PlayerRef>(null);
  const [cues, setCues] = useState<SubtitleCue[]>(track.cues);
  const [style, setStyle] = useState<SubtitleStyle>(track.style);
  const [timing, setTiming] = useState<Timing>(track.timingSource);
  const autosave = useAutosave<{ cues: SubtitleCue[]; style: SubtitleStyle; timingSource: Timing }>(async (body) => {
    const r = await api<{ track: SubtitleTrack }>(`/api/projects/${projectId}/subtitles`, { method: "PUT", json: body });
    patchCache((w) => ({ ...w, subtitles: r.track }));
  }, 900);

  const valid = (c: SubtitleCue) => c.endMs > c.startMs && c.startMs >= 0;
  const commit = (nextCues: SubtitleCue[], nextStyle: SubtitleStyle, nextTiming: Timing) => {
    setCues(nextCues);
    setStyle(nextStyle);
    setTiming(nextTiming);
    if (nextCues.every(valid)) autosave.queue({ cues: nextCues, style: nextStyle, timingSource: nextTiming });
  };
  const updateCue = (id: string, patch: Partial<SubtitleCue>, timingChanged = false) =>
    commit(cues.map((c) => (c.id === id ? { ...c, ...patch } : c)), style, timingChanged ? "manual" : timing);
  const setS = <K extends keyof SubtitleStyle>(k: K, v: SubtitleStyle[K]) => commit(cues, { ...style, [k]: v }, timing);

  const latestChange = Math.max(0, ...ws.scenes.map((s) => Date.parse(s.updatedAt)), ...ws.voiceovers.map((v) => Date.parse(v.updatedAt)));
  const stale = latestChange > Date.parse(track.updatedAt);
  const previewWs = useMemo(() => ({ ...ws, subtitles: { ...track, cues: cues.filter(valid), style } }), [ws, track, cues, style]);
  const fps = ws.project.extras.fps;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {timing === "estimated" ? (
            <Badge variant="warning" title="Waktu dihitung dari panjang teks, bukan dari audio. Periksa & sesuaikan bila perlu.">
              <AlertTriangle /> Waktu perkiraan — belum disinkronkan dengan audio
            </Badge>
          ) : timing === "transcribed" ? (
            <Badge variant="success">Waktu dari transkripsi audio</Badge>
          ) : (
            <Badge variant="outline">Waktu diatur manual</Badge>
          )}
          <SaveIndicator state={autosave.state} />
          <Button asChild size="sm" variant="outline" className="ml-auto">
            <a href={`/api/projects/${projectId}/subtitles/srt`} download data-testid="download-srt">
              <Download /> Unduh .SRT
            </a>
          </Button>
        </div>
        {stale ? (
          <p className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning" role="note">
            Naskah atau voice-over berubah setelah subtitle ini dibuat. Buat ulang subtitle agar teks & waktunya sesuai.
          </p>
        ) : null}
        <ol className="grid gap-2" data-testid="cue-list">
          {cues.map((c, i) => {
            const words = cueWords(c.text);
            const bad = !valid(c);
            return (
              <li key={c.id} className={cn("rounded-lg border bg-card p-3", bad && "border-destructive")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-xs font-bold text-muted-foreground">{i + 1}</span>
                  <label className="sr-only" htmlFor={`cs-${c.id}`}>Mulai (detik)</label>
                  <Input id={`cs-${c.id}`} type="number" step={0.1} min={0} value={secs(c.startMs)} onChange={(e) => updateCue(c.id, { startMs: Math.max(0, Math.round(Number(e.target.value) * 1000)) }, true)} className="h-8 w-20 text-xs" />
                  <span className="text-xs text-muted-foreground">→</span>
                  <label className="sr-only" htmlFor={`ce-${c.id}`}>Selesai (detik)</label>
                  <Input id={`ce-${c.id}`} type="number" step={0.1} min={0} value={secs(c.endMs)} onChange={(e) => updateCue(c.id, { endMs: Math.max(1, Math.round(Number(e.target.value) * 1000)) }, true)} className="h-8 w-20 text-xs" />
                  <label className="sr-only" htmlFor={`ct-${c.id}`}>Teks subtitle {i + 1}</label>
                  <Input id={`ct-${c.id}`} value={c.text} maxLength={300} onChange={(e) => updateCue(c.id, { text: e.target.value, highlights: [] })} className="h-8 min-w-40 flex-1 text-sm" />
                  <Button size="icon" variant="ghost" aria-label="Putar dari baris ini" onClick={() => player.current?.seekTo(Math.round((c.startMs / 1000) * fps))}>
                    <SkipForward />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label="Hapus baris" className="hover:text-destructive" onClick={() => commit(cues.filter((x) => x.id !== c.id), style, timing)}>
                    <Trash2 />
                  </Button>
                </div>
                {bad ? <p className="mt-1 text-xs text-destructive">Waktu selesai harus setelah waktu mulai. Baris ini belum disimpan.</p> : null}
                {words.length > 1 ? (
                  <div className="mt-2 flex flex-wrap gap-1" aria-label="Sorot kata">
                    {words.map((w, wi) => {
                      const on = c.highlights.includes(wi);
                      return (
                        <button
                          key={wi}
                          type="button"
                          aria-pressed={on}
                          onClick={() => updateCue(c.id, { highlights: on ? c.highlights.filter((x) => x !== wi) : [...c.highlights, wi] })}
                          className={cn("cursor-pointer rounded px-1.5 py-0.5 text-xs", on ? "bg-warning-soft font-semibold text-warning" : "bg-muted text-muted-foreground hover:text-foreground")}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        <Button
          variant="outline"
          className="w-fit"
          onClick={() => {
            const last = cues.at(-1);
            const start = last ? last.endMs : 0;
            commit([...cues, { id: randomId(), startMs: start, endMs: start + 2000, text: "Teks baru", highlights: [] }], style, "manual");
          }}
        >
          <Plus /> Tambah baris
        </Button>
      </div>

      <div className="grid content-start gap-4 lg:sticky lg:top-4">
        <VideoPreview ref={player} ws={previewWs} maxHeight="60vh" />
        <Card>
          <CardHeader>
            <CardTitle>Gaya subtitle</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <SwitchField id="sub-on" label="Tampilkan subtitle di video" checked={style.enabled} onCheckedChange={(v) => setS("enabled", v)} />
            <div className="grid grid-cols-2 gap-3">
              <Field id="sub-font" label="Font">
                <Select id="sub-font" value={style.fontFamily} onValueChange={(v) => setS("fontFamily", v as SubtitleStyle["fontFamily"])} options={FONT_FAMILIES.map((f) => ({ value: f, label: f }))} />
              </Field>
              <Field id="sub-pos" label="Posisi">
                <Select id="sub-pos" value={style.position} onValueChange={(v) => setS("position", v as SubtitleStyle["position"])} options={[{ value: "bottom", label: "Bawah" }, { value: "center", label: "Tengah" }, { value: "top", label: "Atas" }]} />
              </Field>
              <Field id="sub-anim" label="Animasi">
                <Select id="sub-anim" value={style.animation} onValueChange={(v) => setS("animation", v as SubtitleStyle["animation"])} options={[{ value: "none", label: "Tanpa" }, { value: "fade", label: "Fade" }, { value: "pop", label: "Pop" }, { value: "karaoke", label: "Karaoke (sorot per kata)" }]} />
              </Field>
              <Field id="sub-bg" label="Latar">
                <Select id="sub-bg" value={style.background} onValueChange={(v) => setS("background", v as SubtitleStyle["background"])} options={[{ value: "none", label: "Outline" }, { value: "box", label: "Kotak" }]} />
              </Field>
            </div>
            <SliderField id="sub-size" label="Ukuran" value={style.fontSize} min={0.02} max={0.1} step={0.002} onChange={(v) => setS("fontSize", v)} format={(v) => `${Math.round(v * 1000) / 10}%`} />
            <SliderField id="sub-outline" label="Tebal outline" value={style.outlineWidth} min={0} max={12} step={1} onChange={(v) => setS("outlineWidth", v)} format={(v) => `${v}px`} />
            <div className="grid grid-cols-2 gap-3">
              <ColorField id="sub-color" label="Warna teks" value={style.color} onChange={(v) => setS("color", v)} />
              <ColorField id="sub-hl" label="Warna sorotan" value={style.highlightColor} onChange={(v) => setS("highlightColor", v)} />
              <ColorField id="sub-ol" label="Warna outline" value={style.outlineColor} onChange={(v) => setS("outlineColor", v)} />
              <ColorField id="sub-bgc" label="Warna kotak" value={style.backgroundColor} onChange={(v) => setS("backgroundColor", v)} />
            </div>
            <SwitchField id="sub-upper" label="Huruf kapital" checked={style.uppercase} onCheckedChange={(v) => setS("uppercase", v)} />
            <Button variant="ghost" size="sm" className="w-fit" onClick={() => commit(cues, subtitleStyleSchema.parse({}), timing)}>
              Kembalikan gaya default
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
