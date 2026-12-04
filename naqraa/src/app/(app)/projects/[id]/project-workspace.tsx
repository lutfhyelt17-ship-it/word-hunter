"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  Captions,
  Clapperboard,
  Download,
  Film,
  Lightbulb,
  Pencil,
  ScrollText,
  Trash2,
} from "lucide-react";
import { ASPECT_RATIOS, CONTENT_LANGUAGES, PLATFORMS, PROJECT_STATUSES, TONES, VIDEO_GOALS, labelOf } from "@/lib/config/options";
import { getVisualStyle } from "@/lib/config/visual-styles";
import { ApiClientError, errorMessage } from "@/lib/api-client";
import { formatDuration, formatRelativeDate } from "@/lib/utils";
import { useProject } from "@/hooks/use-projects";
import { ProjectCover } from "@/components/app/project-cover";
import { DeleteProjectDialog, RenameProjectDialog } from "@/components/app/project-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Tahapan alur video. Modul yang belum dibangun ditandai jujur dengan tahapnya. */
const STEPS = [
  { key: "idea", label: "Ide konten", text: "Pilih satu dari beberapa ide yang dibuat dari topik.", icon: Lightbulb, stage: "Tahap 2" },
  { key: "script", label: "Naskah & scene", text: "Narasi, teks layar, prompt visual, durasi per scene.", icon: ScrollText, stage: "Tahap 2" },
  { key: "storyboard", label: "Storyboard & visual", text: "Gambar per scene: unggah atau generate.", icon: Clapperboard, stage: "Tahap 3" },
  { key: "voice", label: "Voice-over", text: "Suara per scene atau rekaman sendiri.", icon: AudioLines, stage: "Tahap 3" },
  { key: "subtitle", label: "Subtitle", text: "Teks, timing, dan gaya subtitle.", icon: Captions, stage: "Tahap 3" },
  { key: "motion", label: "Motion editor", text: "Timeline, animasi, transisi, audio.", icon: Film, stage: "Tahap 4" },
  { key: "export", label: "Export MP4", text: "Render dan unduh video.", icon: Download, stage: "Tahap 5" },
] as const;

export function ProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const project = useProject(id);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (project.isPending) {
    return (
      <div className="mx-auto grid max-w-6xl gap-6">
        <Skeleton className="h-8 w-80" />
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Skeleton className="aspect-square" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (project.isError) {
    const missing = project.error instanceof ApiClientError && project.error.status === 404;
    return (
      <div role="alert" className="mx-auto max-w-lg rounded-xl border bg-card p-10 text-center">
        <AlertTriangle className="mx-auto size-8 text-destructive" />
        <h1 className="mt-3 text-lg font-bold">{missing ? "Proyek tidak ditemukan" : "Gagal memuat proyek"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {missing ? "Proyek mungkin sudah dihapus atau bukan milik akun ini." : errorMessage(project.error)}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          {!missing && (
            <Button variant="outline" onClick={() => project.refetch()}>
              Coba lagi
            </Button>
          )}
          <Button asChild>
            <Link href="/dashboard">Kembali ke dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const p = project.data;
  const s = p.settings;
  const style = getVisualStyle(s.visualStyle);
  const ratio = ASPECT_RATIOS.find((r) => r.value === p.aspectRatio);
  const rows: [string, string][] = [
    ["Topik", s.topic],
    ["Tujuan", labelOf(VIDEO_GOALS, s.goal)],
    ["Target penonton", s.audience],
    ["Bahasa", labelOf(CONTENT_LANGUAGES, s.language)],
    ["Platform", labelOf(PLATFORMS, s.platform)],
    ["Rasio", `${p.aspectRatio} · ${ratio?.width}×${ratio?.height}`],
    ["Durasi target", formatDuration(s.targetDurationSec)],
    ["Penyampaian", labelOf(TONES, s.tone)],
    ["Gaya visual", style.name],
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Dashboard
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight break-words sm:text-3xl" data-testid="workspace-title">
            {p.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="primary">{labelOf(PROJECT_STATUSES, p.status)}</Badge>
            <span>
              Diubah <time dateTime={p.updatedAt}>{formatRelativeDate(p.updatedAt)}</time>
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setRenaming(true)}>
            <Pencil /> Ubah nama
          </Button>
          <Button variant="outline" onClick={() => setDeleting(true)} className="text-destructive hover:bg-destructive-soft">
            <Trash2 /> Hapus
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="grid content-start gap-4">
          <Card className="overflow-hidden">
            <ProjectCover title={p.title} styleId={s.visualStyle} ratio={p.aspectRatio} thumbnailUrl={p.thumbnailUrl} frame="1:1" />
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Pengaturan proyek</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-3 text-sm">
                {rows.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="font-medium break-words">{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Alur produksi</CardTitle>
            <p className="text-sm text-muted-foreground">Setiap tahap tersimpan dan dapat diedit. Modul berlabel “Segera” sedang dibangun.</p>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3">
              {STEPS.map((step, i) => (
                <li key={step.key} className="flex items-center gap-4 rounded-xl border p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <step.icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      <span className="mr-1.5 text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                      {step.label}
                    </p>
                    <p className="text-sm text-muted-foreground">{step.text}</p>
                  </div>
                  <Badge variant="outline" title={`Modul dibangun pada ${step.stage}`}>
                    Segera · {step.stage}
                  </Badge>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <RenameProjectDialog project={renaming ? p : null} onOpenChange={setRenaming} />
      <DeleteProjectDialog project={deleting ? p : null} onOpenChange={setDeleting} onDeleted={() => router.replace("/dashboard")} />
    </div>
  );
}
