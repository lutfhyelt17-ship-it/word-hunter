"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clapperboard, Download, Loader2, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api-client";
import { renderSettingsSchema, type RenderSettings } from "@/lib/schemas/media";
import type { RenderJobView } from "@/lib/types";
import { formatRelativeDate } from "@/lib/utils";
import { videoSize, workspaceTimeline } from "@/lib/video/props";
import { useRefreshWorkspace } from "@/hooks/use-workspace";
import { useWs } from "@/components/studio/workspace-context";
import { VideoPreview } from "@/components/studio/video-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SwitchField } from "@/components/ui/switch";

const ACTIVE = new Set(["queued", "rendering"]);
const fmtBytes = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);
const fmtSec = (ms: number) => `${(ms / 1000).toFixed(1)} detik`;

export function ExportStep() {
  const { ws, projectId } = useWs();
  const qc = useQueryClient();
  const refreshWs = useRefreshWorkspace(projectId);
  const [settings, setSettings] = useState<RenderSettings>(() => renderSettingsSchema.parse({ fps: ws.project.extras.fps === 60 ? 30 : ws.project.extras.fps }));
  const set = <K extends keyof RenderSettings>(k: K, v: RenderSettings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  const jobs = useQuery({
    queryKey: ["renders", projectId],
    queryFn: () => api<{ jobs: RenderJobView[] }>(`/api/projects/${projectId}/renders`).then((r) => r.jobs),
    // Polling hanya selama ada job aktif — progres berasal dari renderer sungguhan.
    refetchInterval: (q) => (q.state.data?.some((j) => ACTIVE.has(j.status)) ? 1500 : false),
  });
  const active = jobs.data?.find((j) => ACTIVE.has(j.status));
  const prevActive = useRef<string | null>(null);
  useEffect(() => {
    // Status proyek berubah setelah render selesai → muat ulang workspace sekali.
    if (prevActive.current && !active) void refreshWs();
    prevActive.current = active?.id ?? null;
  }, [active, refreshWs]);

  const start = useMutation({
    mutationFn: (s: RenderSettings) => api<{ job: RenderJobView }>(`/api/projects/${projectId}/renders`, { method: "POST", json: s }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["renders", projectId] }),
    onError: (err) => toast.error(errorMessage(err)),
  });
  const cancel = useMutation({
    mutationFn: (jobId: string) => api(`/api/renders/${jobId}/cancel`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["renders", projectId] }),
    onError: (err) => toast.error(errorMessage(err)),
  });

  const timeline = workspaceTimeline(ws, settings.fps);
  const size = videoSize(ws.project.aspectRatio, settings.resolution);
  const previewOptions = useMemo(() => ({ fps: settings.fps, subtitles: settings.subtitles, watermark: settings.watermark }), [settings.fps, settings.subtitles, settings.watermark]);

  const missingVisual = ws.scenes.filter((s) => !ws.visuals.some((v) => v.sceneId === s.id)).length;
  const missingVoice = ws.scenes.filter((s) => !ws.voiceovers.some((v) => v.sceneId === s.id && v.status === "ready")).length;
  const hasWatermark = Boolean(ws.brandKit?.watermarkUrl);
  const hasSubs = Boolean(ws.subtitles?.cues.length && ws.subtitles.style.enabled);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid content-start gap-4">
        <VideoPreview ws={ws} options={previewOptions} maxHeight="62vh" />
        <Card>
          <CardHeader>
            <CardTitle>Riwayat render</CardTitle>
          </CardHeader>
          <CardContent>
            {jobs.isPending ? (
              <p className="text-sm text-muted-foreground">Memuat…</p>
            ) : jobs.isError ? (
              <p className="text-sm text-destructive" role="alert">
                {errorMessage(jobs.error)}
              </p>
            ) : jobs.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum pernah dirender.</p>
            ) : (
              <ul className="grid gap-3" data-testid="render-jobs">
                {jobs.data.map((j) => (
                  <JobRow key={j.id} job={j} onCancel={() => cancel.mutate(j.id)} onRetry={() => start.mutate(j.settings)} retrying={start.isPending} disabled={Boolean(active)} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit lg:sticky lg:top-4">
        <CardHeader>
          <CardTitle>Export MP4</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field id="res" label="Resolusi">
              <Select id="res" value={settings.resolution} onValueChange={(v) => set("resolution", v as RenderSettings["resolution"])} options={[{ value: "720p", label: "720p" }, { value: "1080p", label: "1080p" }]} />
            </Field>
            <Field id="xfps" label="FPS">
              <Select id="xfps" value={String(settings.fps)} onValueChange={(v) => set("fps", Number(v) as RenderSettings["fps"])} options={["24", "25", "30"].map((v) => ({ value: v, label: `${v} fps` }))} />
            </Field>
            <Field id="q" label="Kualitas" className="col-span-2">
              <Select id="q" value={settings.quality} onValueChange={(v) => set("quality", v as RenderSettings["quality"])} options={[{ value: "draft", label: "Draf (file kecil, cepat)" }, { value: "standard", label: "Standar" }, { value: "high", label: "Tinggi (file besar)" }]} />
            </Field>
          </div>
          <SwitchField id="wm" label="Watermark brand kit" hint={hasWatermark ? undefined : "Pilih brand kit yang punya watermark di langkah Motion."} checked={settings.watermark && hasWatermark} disabled={!hasWatermark} onCheckedChange={(v) => set("watermark", v)} />
          <SwitchField id="subs" label="Subtitle ditanam ke video" hint={hasSubs ? undefined : "Belum ada subtitle aktif."} checked={settings.subtitles && hasSubs} disabled={!hasSubs} onCheckedChange={(v) => set("subtitles", v)} />
          <dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-3 text-sm">
            <dt className="text-muted-foreground">Durasi</dt>
            <dd className="text-right font-semibold tabular-nums">{fmtSec(timeline.durationMs)}</dd>
            <dt className="text-muted-foreground">Ukuran frame</dt>
            <dd className="text-right font-semibold tabular-nums">
              {size.width}×{size.height}
            </dd>
            <dt className="text-muted-foreground">Total frame</dt>
            <dd className="text-right font-semibold tabular-nums">{timeline.durationInFrames}</dd>
          </dl>
          {missingVisual || missingVoice ? (
            <ul className="grid gap-1 text-xs text-muted-foreground">
              {missingVisual ? <li>• {missingVisual} scene memakai latar gaya visual (tanpa gambar).</li> : null}
              {missingVoice ? <li>• {missingVoice} scene tanpa voice-over.</li> : null}
            </ul>
          ) : null}
          <Button size="lg" onClick={() => start.mutate(settings)} loading={start.isPending} disabled={Boolean(active) || !ws.scenes.length} data-testid="render-button">
            <Clapperboard /> {active ? "Sedang merender…" : "Render MP4"}
          </Button>
          {!ws.scenes.length ? (
            <p className="text-xs text-muted-foreground">
              Belum ada scene. <Link href={`/projects/${projectId}/script`} className="underline">Buat naskah</Link>.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function JobRow({ job, onCancel, onRetry, retrying, disabled }: { job: RenderJobView; onCancel: () => void; onRetry: () => void; retrying: boolean; disabled: boolean }) {
  const pct = Math.round(job.progress * 100);
  const s = job.settings;
  return (
    <li className="rounded-lg border p-3" data-testid="render-job" data-status={job.status}>
      <div className="flex flex-wrap items-center gap-2">
        {job.status === "succeeded" ? (
          <Badge variant="success">
            <CheckCircle2 /> Berhasil
          </Badge>
        ) : job.status === "failed" ? (
          <Badge variant="destructive">
            <XCircle /> Gagal
          </Badge>
        ) : job.status === "cancelled" ? (
          <Badge variant="outline">Dibatalkan</Badge>
        ) : (
          <Badge variant="primary">
            <Loader2 className="animate-spin" /> {job.status === "queued" ? "Antre" : `Merender ${pct}%`}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">
          {s.resolution} · {s.fps} fps · {s.quality} · <time dateTime={job.createdAt}>{formatRelativeDate(job.createdAt)}</time>
        </span>
        <span className="ml-auto flex gap-1.5">
          {ACTIVE.has(job.status) ? (
            <Button size="sm" variant="outline" onClick={onCancel}>
              Batalkan
            </Button>
          ) : null}
          {job.status === "failed" || job.status === "cancelled" ? (
            <Button size="sm" variant="outline" onClick={onRetry} loading={retrying} disabled={disabled}>
              <RotateCcw /> Coba lagi
            </Button>
          ) : null}
          {job.downloadUrl ? (
            <Button asChild size="sm">
              <a href={job.downloadUrl} download data-testid="download-mp4">
                <Download /> Unduh MP4{job.outputSizeBytes ? ` · ${fmtBytes(job.outputSizeBytes)}` : ""}
              </a>
            </Button>
          ) : null}
        </span>
      </div>
      {ACTIVE.has(job.status) ? (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progres render">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
      ) : null}
      {job.error ? (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {job.error}
        </p>
      ) : null}
    </li>
  );
}
