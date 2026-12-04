"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronRight, Pencil } from "lucide-react";
import { toast } from "sonner";
import {
  ASPECT_RATIOS,
  CONTENT_LANGUAGES,
  DURATION_PRESETS,
  PLATFORMS,
  TONES,
  VIDEO_GOALS,
  labelOf,
  type AspectRatio,
} from "@/lib/config/options";
import { VISUAL_STYLES } from "@/lib/config/visual-styles";
import { createProjectSchema, type CreateProjectInput } from "@/lib/schemas/project";
import { ApiClientError, errorMessage } from "@/lib/api-client";
import { cn, formatDuration } from "@/lib/utils";
import { useCreateProject } from "@/hooks/use-projects";
import { ProjectCover } from "@/components/app/project-cover";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

interface FormState {
  title: string;
  topic: string;
  goal: string;
  audience: string;
  language: string;
  platform: string;
  aspectRatio: string;
  targetDurationSec: string;
  tone: string;
  visualStyle: string;
}

const INITIAL: FormState = {
  title: "",
  topic: "",
  goal: "education",
  audience: "",
  language: "id",
  platform: "tiktok",
  aspectRatio: "9:16",
  targetDurationSec: "60",
  tone: "informative",
  visualStyle: "minimal-2d",
};

/** Judul otomatis dari topik bila pengguna tidak mengisi judul. */
function autoTitle(topic: string) {
  const t = topic.trim().replace(/\s+/g, " ");
  return t.length > 60 ? `${t.slice(0, 57).trimEnd()}…` : t;
}

function toInput(f: FormState): unknown {
  return {
    title: f.title.trim() || autoTitle(f.topic),
    aspectRatio: f.aspectRatio,
    settings: {
      topic: f.topic,
      goal: f.goal,
      audience: f.audience,
      language: f.language,
      platform: f.platform,
      targetDurationSec: f.targetDurationSec,
      tone: f.tone,
      visualStyle: f.visualStyle,
    },
  };
}

/** Peta path Zod ("settings.topic") → nama field formulir ("topic"). */
const fieldKey = (path: string) => path.replace(/^settings\./, "");

export function CreateProjectForm() {
  const router = useRouter();
  const create = useCreateProject();
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [review, setReview] = useState<CreateProjectInput | null>(null);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "platform") {
        const p = PLATFORMS.find((x) => x.value === value);
        if (p) next.aspectRatio = p.defaultRatio;
      }
      return next;
    });
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
  };

  function onReview(e: React.FormEvent) {
    e.preventDefault();
    const parsed = createProjectSchema.safeParse(toInput(form));
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[fieldKey(issue.path.join("."))] ??= issue.message;
      // Judul kosong diturunkan dari topik; kesalahannya cukup ditampilkan di field topik.
      if (!form.title.trim()) delete next.title;
      setErrors(next);
      const first = Object.keys(next)[0];
      document.getElementById(first)?.focus();
      return;
    }
    setErrors({});
    setReview(parsed.data);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onCreate() {
    if (!review) return;
    try {
      const project = await create.mutateAsync(review);
      toast.success("Proyek dibuat.");
      router.push(`/projects/${project.id}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.fields) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [fieldKey(k), v[0]])));
        setReview(null);
      }
      toast.error(errorMessage(err));
    }
  }

  const err = (k: keyof FormState) => errors[k] || undefined;
  const aria = (k: keyof FormState) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Dashboard
      </Link>
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Buat video baru</h1>
      <ol className="mt-4 flex items-center gap-2 text-sm" aria-label="Langkah">
        <li className={cn("flex items-center gap-2 font-semibold", review ? "text-muted-foreground" : "text-primary")}>
          <span className={cn("flex size-6 items-center justify-center rounded-full text-xs", review ? "bg-teal text-white" : "bg-primary text-white")}>
            {review ? <Check className="size-3.5" /> : 1}
          </span>
          Pengaturan
        </li>
        <ChevronRight className="size-4 text-muted-foreground" />
        <li className={cn("flex items-center gap-2 font-semibold", review ? "text-primary" : "text-muted-foreground")}>
          <span className={cn("flex size-6 items-center justify-center rounded-full text-xs", review ? "bg-primary text-white" : "bg-secondary")}>2</span>
          Ringkasan
        </li>
      </ol>

      {review ? (
        <Summary input={review} pending={create.isPending} onBack={() => setReview(null)} onCreate={onCreate} />
      ) : (
        <form onSubmit={onReview} noValidate className="mt-6 grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Topik & tujuan</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <Field id="topic" label="Topik atau ide video" error={err("topic")} hint="Jelaskan apa yang ingin disampaikan. Semakin spesifik, semakin baik.">
                <Textarea
                  id="topic"
                  value={form.topic}
                  onChange={(e) => update("topic", e.target.value)}
                  placeholder="Contoh: Mengapa langit berwarna biru, dijelaskan untuk siswa SMP"
                  maxLength={500}
                  {...aria("topic")}
                />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="title" label="Judul proyek (opsional)" hint="Kosongkan untuk memakai topik sebagai judul." error={err("title")}>
                  <Input id="title" value={form.title} onChange={(e) => update("title", e.target.value)} maxLength={120} {...aria("title")} />
                </Field>
                <Field id="audience" label="Target penonton" error={err("audience")}>
                  <Input
                    id="audience"
                    value={form.audience}
                    onChange={(e) => update("audience", e.target.value)}
                    placeholder="Contoh: pelajar SMP, pemilik UMKM"
                    maxLength={200}
                    {...aria("audience")}
                  />
                </Field>
                <Field id="goal" label="Tujuan video" error={err("goal")}>
                  <Select id="goal" value={form.goal} onValueChange={(v) => update("goal", v)} options={VIDEO_GOALS} invalid={!!err("goal")} />
                </Field>
                <Field id="tone" label="Gaya penyampaian" error={err("tone")}>
                  <Select id="tone" value={form.tone} onValueChange={(v) => update("tone", v)} options={TONES} invalid={!!err("tone")} />
                </Field>
                <Field id="language" label="Bahasa naskah" error={err("language")}>
                  <Select id="language" value={form.language} onValueChange={(v) => update("language", v)} options={CONTENT_LANGUAGES} />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Format video</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="platform" label="Platform" error={err("platform")} hint="Rasio menyesuaikan platform; tetap bisa diubah.">
                  <Select id="platform" value={form.platform} onValueChange={(v) => update("platform", v)} options={PLATFORMS} />
                </Field>
                <Field id="targetDurationSec" label="Durasi target (detik)" error={err("targetDurationSec")}>
                  <div className="flex flex-wrap gap-2">
                    {DURATION_PRESETS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => update("targetDurationSec", String(d))}
                        aria-pressed={form.targetDurationSec === String(d)}
                        className={cn(
                          "h-10 cursor-pointer rounded-lg border px-3 text-sm font-semibold transition-colors",
                          form.targetDurationSec === String(d) ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted",
                        )}
                      >
                        {d}d
                      </button>
                    ))}
                    <Input
                      id="targetDurationSec"
                      type="number"
                      min={5}
                      max={600}
                      inputMode="numeric"
                      aria-label="Durasi kustom dalam detik"
                      value={form.targetDurationSec}
                      onChange={(e) => update("targetDurationSec", e.target.value)}
                      className="w-24"
                      {...aria("targetDurationSec")}
                    />
                  </div>
                </Field>
              </div>
              <fieldset>
                <legend className="text-sm font-semibold">Rasio</legend>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Rasio video">
                  {ASPECT_RATIOS.map((r) => {
                    const active = form.aspectRatio === r.value;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => update("aspectRatio", r.value)}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                          active ? "border-primary bg-accent" : "hover:bg-muted",
                        )}
                      >
                        <span className="flex size-10 items-center justify-center">
                          <span
                            className={cn("block rounded-[3px] border-2", active ? "border-primary" : "border-muted-foreground/50")}
                            style={{ aspectRatio: r.value.replace(":", "/"), height: r.width >= r.height ? "auto" : 36, width: r.width >= r.height ? 36 : "auto" }}
                          />
                        </span>
                        <span className="text-sm">
                          <span className="block font-bold">{r.value}</span>
                          <span className="block text-xs text-muted-foreground">{r.label.split("· ")[1]}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gaya visual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="Gaya visual">
                {VISUAL_STYLES.map((s) => {
                  const active = form.visualStyle === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => update("visualStyle", s.id)}
                      className={cn(
                        "cursor-pointer overflow-hidden rounded-xl border text-left transition-all",
                        active ? "border-primary ring-2 ring-primary/30" : "hover:border-muted-foreground/40",
                      )}
                    >
                      <ProjectCover title={form.topic ? autoTitle(form.topic) : s.name} styleId={s.id} ratio="16:9" />
                      <span className="block p-3">
                        <span className="flex items-center justify-between gap-2 text-sm font-bold">
                          {s.name}
                          {active && <Check className="size-4 text-primary" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{s.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button asChild variant="outline">
              <Link href="/dashboard">Batal</Link>
            </Button>
            <Button type="submit" size="lg">
              Lanjut ke ringkasan <ChevronRight />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function Summary({ input, pending, onBack, onCreate }: { input: CreateProjectInput; pending: boolean; onBack: () => void; onCreate: () => void }) {
  const s = input.settings;
  const style = VISUAL_STYLES.find((v) => v.id === s.visualStyle);
  const rows: [string, string][] = [
    ["Topik", s.topic],
    ["Tujuan", labelOf(VIDEO_GOALS, s.goal)],
    ["Target penonton", s.audience],
    ["Bahasa naskah", labelOf(CONTENT_LANGUAGES, s.language)],
    ["Platform", labelOf(PLATFORMS, s.platform)],
    ["Rasio", input.aspectRatio],
    ["Durasi target", formatDuration(s.targetDurationSec)],
    ["Gaya penyampaian", labelOf(TONES, s.tone)],
    ["Gaya visual", style?.name ?? s.visualStyle],
  ];
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{input.title}</CardTitle>
          <p className="text-sm text-muted-foreground">Periksa pengaturan sebelum membuat proyek. Semua pengaturan tetap bisa diubah nanti.</p>
        </CardHeader>
        <CardContent>
          <dl className="divide-y rounded-lg border" data-testid="project-summary">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm text-muted-foreground">{k}</dt>
                <dd className="text-sm font-medium break-words">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Setelah proyek dibuat, langkah berikutnya adalah membuat ide dan naskah. Pembuatan konten AI belum dijalankan pada langkah ini.
          </p>
        </CardContent>
      </Card>
      <div className="grid content-start gap-4">
        <Card className="overflow-hidden">
          <ProjectCover title={input.title} styleId={s.visualStyle} ratio={input.aspectRatio as AspectRatio} frame="1:1" />
        </Card>
        <Button size="lg" onClick={onCreate} loading={pending}>
          <Check /> Buat proyek
        </Button>
        <Button variant="outline" onClick={onBack} disabled={pending}>
          <Pencil /> Ubah pengaturan
        </Button>
      </div>
    </div>
  );
}
