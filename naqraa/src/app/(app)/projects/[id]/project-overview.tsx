"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { ASPECT_RATIOS, CONTENT_LANGUAGES, PLATFORMS, TONES, VIDEO_GOALS, labelOf } from "@/lib/config/options";
import { VISUAL_STYLES, getVisualStyle } from "@/lib/config/visual-styles";
import { projectSettingsSchema, type ProjectSettingsInput } from "@/lib/schemas/project";
import { STEPS, stepHref, stepProgress } from "@/lib/steps";
import { errorMessage } from "@/lib/api-client";
import { formatDuration } from "@/lib/utils";
import { useUpdateProject } from "@/hooks/use-projects";
import { useWs } from "@/components/studio/workspace-context";
import { ProjectCover } from "@/components/app/project-cover";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function ProjectOverview() {
  const { ws, projectId, refresh } = useWs();
  const [editing, setEditing] = useState(false);
  const p = ws.project;
  const s = p.settings;
  const style = getVisualStyle(s.visualStyle);
  const progress = stepProgress(ws);
  const next = STEPS.slice(1).find((st) => !progress[st.key].done) ?? STEPS[STEPS.length - 1];
  const firstVisual = ws.visuals.find((v) => v.sceneId === ws.scenes[0]?.id);
  const thumb = firstVisual ? (ws.assets.find((a) => a.id === firstVisual.assetId)?.url ?? null) : null;
  const rows: [string, string][] = [
    ["Topik", s.topic],
    ["Tujuan", labelOf(VIDEO_GOALS, s.goal)],
    ["Target penonton", s.audience],
    ["Bahasa", labelOf(CONTENT_LANGUAGES, s.language)],
    ["Platform", labelOf(PLATFORMS, s.platform)],
    ["Rasio", labelOf(ASPECT_RATIOS, p.aspectRatio)],
    ["Durasi target", formatDuration(s.targetDurationSec)],
    ["Penyampaian", labelOf(TONES, s.tone)],
    ["Gaya visual", style.name],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="grid content-start gap-4">
        <Card className="overflow-hidden">
          <ProjectCover title={p.title} styleId={s.visualStyle} ratio={p.aspectRatio} thumbnailUrl={thumb} frame="1:1" />
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Pengaturan proyek</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Settings2 /> Edit
            </Button>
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
          <p className="text-sm text-muted-foreground">Setiap langkah tersimpan otomatis dan bisa diedit kapan saja.</p>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-2.5">
            {STEPS.slice(1).map((step, i) => {
              const pr = progress[step.key];
              return (
                <li key={step.key}>
                  <Link href={stepHref(projectId, step.slug)} className="flex items-center gap-4 rounded-xl border p-4 transition-colors hover:border-primary/50 hover:bg-muted/40">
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
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {pr.note}
                      {pr.done ? <CheckCircle2 className="size-4 text-teal" aria-label="Selesai" /> : <Circle className="size-4 opacity-40" aria-label="Belum" />}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex justify-end">
            <Button asChild>
              <Link href={stepHref(projectId, next.slug)}>
                Lanjut: {next.label} <ArrowRight />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
      <SettingsDialog open={editing} onOpenChange={setEditing} projectId={projectId} settings={s} onSaved={refresh} />
    </div>
  );
}

const opts = <T extends readonly { value: string; label: string }[]>(l: T) => l.map((o) => ({ value: o.value, label: o.label }));

function SettingsDialog({ open, onOpenChange, projectId, settings, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; projectId: string; settings: ProjectSettingsInput; onSaved: () => Promise<unknown> }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {open ? <SettingsForm projectId={projectId} settings={settings} onDone={() => onOpenChange(false)} onSaved={onSaved} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function SettingsForm({ projectId, settings, onDone, onSaved }: { projectId: string; settings: ProjectSettingsInput; onDone: () => void; onSaved: () => Promise<unknown> }) {
  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const update = useUpdateProject();
  const set = <K extends keyof ProjectSettingsInput>(k: K, v: ProjectSettingsInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = projectSettingsSchema.safeParse(form);
        if (!r.success) {
          setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
          return;
        }
        try {
          await update.mutateAsync({ id: projectId, patch: { settings: r.data } });
          await onSaved();
          toast.success("Pengaturan disimpan.");
          onDone();
        } catch (err) {
          toast.error(errorMessage(err));
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>Edit pengaturan proyek</DialogTitle>
        <DialogDescription>Perubahan dipakai untuk ide, naskah, dan visual berikutnya. Naskah yang sudah ada tidak berubah otomatis.</DialogDescription>
      </DialogHeader>
      <Field id="set-topic" label="Topik" error={errors.topic}>
        <Textarea id="set-topic" rows={2} value={form.topic} onChange={(e) => set("topic", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="set-audience" label="Target penonton" error={errors.audience}>
          <Input id="set-audience" value={form.audience} onChange={(e) => set("audience", e.target.value)} />
        </Field>
        <Field id="set-duration" label="Durasi target (detik)" error={errors.targetDurationSec}>
          <Input id="set-duration" type="number" min={5} max={600} value={form.targetDurationSec} onChange={(e) => set("targetDurationSec", Number(e.target.value))} />
        </Field>
        <Field id="set-goal" label="Tujuan">
          <Select id="set-goal" value={form.goal} onValueChange={(v) => set("goal", v as ProjectSettingsInput["goal"])} options={opts(VIDEO_GOALS)} />
        </Field>
        <Field id="set-tone" label="Penyampaian">
          <Select id="set-tone" value={form.tone} onValueChange={(v) => set("tone", v as ProjectSettingsInput["tone"])} options={opts(TONES)} />
        </Field>
        <Field id="set-lang" label="Bahasa naskah">
          <Select id="set-lang" value={form.language} onValueChange={(v) => set("language", v as ProjectSettingsInput["language"])} options={opts(CONTENT_LANGUAGES)} />
        </Field>
        <Field id="set-platform" label="Platform">
          <Select id="set-platform" value={form.platform} onValueChange={(v) => set("platform", v as ProjectSettingsInput["platform"])} options={opts(PLATFORMS)} />
        </Field>
        <Field id="set-style" label="Gaya visual" className="sm:col-span-2">
          <Select id="set-style" value={form.visualStyle} onValueChange={(v) => set("visualStyle", v as ProjectSettingsInput["visualStyle"])} options={VISUAL_STYLES.map((v) => ({ value: v.id, label: v.name }))} />
        </Field>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Batal
        </Button>
        <Button type="submit" loading={update.isPending}>
          Simpan
        </Button>
      </DialogFooter>
    </form>
  );
}

