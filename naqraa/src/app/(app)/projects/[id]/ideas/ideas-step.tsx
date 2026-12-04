"use client";
import { useState } from "react";
import { Bookmark, BookmarkCheck, Check, Clock, Lightbulb, Pencil, Plus, RefreshCw, Sparkles, Trash2, Users } from "lucide-react";
import { api } from "@/lib/api-client";
import { randomId } from "@/lib/id";
import type { Idea } from "@/lib/schemas/media";
import type { Project } from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";
import { useProviderState, useWorkspaceMutation } from "@/hooks/use-workspace";
import { useWs } from "@/components/studio/workspace-context";
import { SourceBadge } from "@/components/studio/provider-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { NextStep } from "../project-shell";

type Extras = Project["extras"];

export function IdeasStep() {
  const { ws, projectId } = useWs();
  const text = useProviderState("text");
  const ideas = ws.project.extras.ideas;
  const selected = ws.project.extras.selectedIdea;
  const [editing, setEditing] = useState<string | null>(null);

  const generate = useWorkspaceMutation(projectId, (count: number) => api<{ generated: number; meta: { isDemo: boolean } }>(`/api/projects/${projectId}/ideas`, { method: "POST", json: { count } }), {
    success: (r) => (r.meta.isDemo ? `${r.generated} ide DEMO dibuat dari template.` : `${r.generated} ide baru dibuat.`),
  });
  const save = useWorkspaceMutation(projectId, (extras: Partial<Extras>) => api(`/api/projects/${projectId}`, { method: "PATCH", json: { extras } }));

  const setIdeas = (next: Idea[], extra: Partial<Extras> = {}) => save.mutate({ ideas: next, ...extra });
  const choose = (idea: Idea) => save.mutate({ selectedIdea: idea });
  const update = (idea: Idea) => {
    const next = ideas.map((i) => (i.id === idea.id ? idea : i));
    setIdeas(next, selected?.id === idea.id ? { selectedIdea: idea } : {});
  };
  const remove = (idea: Idea) => setIdeas(ideas.filter((i) => i.id !== idea.id), selected?.id === idea.id ? { selectedIdea: null } : {});
  const addManual = () => {
    const idea: Idea = {
      id: randomId(),
      title: "Ide saya",
      hook: "",
      summary: "",
      audience: ws.project.settings.audience,
      estimatedDurationSec: ws.project.settings.targetDurationSec,
      platformFit: "",
      saved: true,
      provider: "manual",
      isDemo: false,
    };
    setIdeas([idea, ...ideas]);
    setEditing(idea.id);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Ide konten</h2>
          <p className="text-sm text-muted-foreground">Dari topik: “{ws.project.settings.topic}”. Pilih satu ide sebagai dasar naskah.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={addManual} disabled={save.isPending}>
            <Plus /> Tulis ide sendiri
          </Button>
          <Button onClick={() => generate.mutate(4)} loading={generate.isPending} disabled={text.state === "disconnected"} data-testid="generate-ideas">
            {ideas.length ? <RefreshCw /> : <Sparkles />}
            {ideas.length ? "Minta ide lagi" : "Buat ide"}
          </Button>
        </div>
      </div>

      {text.state === "demo" ? (
        <p className="mt-3 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning" role="note">
          <strong>Mode DEMO:</strong> provider AI teks belum terhubung, jadi ide disusun dari template tetap — bukan hasil AI. Hubungkan Anthropic/OpenAI di Pengaturan untuk ide sungguhan.
        </p>
      ) : text.state === "disconnected" ? (
        <p className="mt-3 rounded-lg border bg-muted px-3 py-2 text-xs text-muted-foreground" role="note">
          Provider teks belum terhubung dan mode DEMO dimatikan. Anda tetap bisa menulis ide sendiri.
        </p>
      ) : null}

      {ideas.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-12 text-center">
          <Lightbulb className="size-10 text-primary" />
          <p className="font-semibold">Belum ada ide</p>
          <p className="max-w-sm text-sm text-muted-foreground">Klik “Buat ide” untuk mendapatkan beberapa pilihan, atau tulis ide Anda sendiri.</p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2" data-testid="idea-list">
          {ideas.map((idea) => (
            <li key={idea.id}>
              {editing === idea.id ? (
                <IdeaEditor idea={idea} onCancel={() => setEditing(null)} onSave={(i) => (update(i), setEditing(null))} />
              ) : (
                <IdeaCard
                  idea={idea}
                  selected={selected?.id === idea.id}
                  busy={save.isPending}
                  onChoose={() => choose(idea)}
                  onToggleSave={() => update({ ...idea, saved: !idea.saved })}
                  onEdit={() => setEditing(idea.id)}
                  onDelete={() => remove(idea)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <NextStep to="script" label="Lanjut ke Naskah" disabled={!selected} hint={selected ? `Ide terpilih: ${selected.title}` : "Pilih satu ide untuk melanjutkan."} />
    </div>
  );
}

function IdeaCard({ idea, selected, busy, onChoose, onToggleSave, onEdit, onDelete }: { idea: Idea; selected: boolean; busy: boolean; onChoose: () => void; onToggleSave: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card className={cn("h-full transition-shadow", selected && "ring-2 ring-primary")} data-testid="idea-card">
      <CardContent className="flex h-full flex-col gap-3 pt-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-snug">{idea.title}</h3>
          <SourceBadge provider={idea.provider} isDemo={idea.isDemo} />
        </div>
        {idea.hook ? <p className="rounded-md bg-muted px-3 py-2 text-sm italic">“{idea.hook}”</p> : null}
        {idea.summary ? <p className="text-sm text-muted-foreground">{idea.summary}</p> : null}
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" /> {idea.audience}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" /> {formatDuration(idea.estimatedDurationSec)}
          </span>
        </div>
        {idea.platformFit ? <p className="text-xs text-muted-foreground">{idea.platformFit}</p> : null}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <Button size="sm" variant={selected ? "secondary" : "default"} onClick={onChoose} disabled={busy || selected} data-testid="choose-idea">
            {selected ? <Check /> : null}
            {selected ? "Dipilih" : "Pilih ide ini"}
          </Button>
          <Button size="sm" variant="ghost" onClick={onToggleSave} disabled={busy} aria-pressed={idea.saved} title="Ide tersimpan tidak terhapus saat meminta ide lagi">
            {idea.saved ? <BookmarkCheck className="text-primary" /> : <Bookmark />} {idea.saved ? "Tersimpan" : "Simpan"}
          </Button>
          <Button size="sm" variant="ghost" onClick={onEdit} disabled={busy}>
            <Pencil /> Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={onDelete} disabled={busy} className="ml-auto text-muted-foreground hover:text-destructive" aria-label={`Hapus ide ${idea.title}`}>
            <Trash2 />
          </Button>
        </div>
        {selected ? <Badge variant="success" className="w-fit">Dasar naskah</Badge> : null}
      </CardContent>
    </Card>
  );
}

function IdeaEditor({ idea, onSave, onCancel }: { idea: Idea; onSave: (i: Idea) => void; onCancel: () => void }) {
  const [d, setD] = useState(idea);
  const [error, setError] = useState<string>();
  const id = idea.id.slice(0, 8);
  return (
    <Card>
      <CardContent className="grid gap-3 pt-5">
        <Field id={`t-${id}`} label="Judul" error={error}>
          <Input id={`t-${id}`} value={d.title} maxLength={160} onChange={(e) => setD({ ...d, title: e.target.value })} />
        </Field>
        <Field id={`h-${id}`} label="Hook pembuka">
          <Textarea id={`h-${id}`} rows={2} maxLength={600} value={d.hook} onChange={(e) => setD({ ...d, hook: e.target.value })} />
        </Field>
        <Field id={`s-${id}`} label="Ringkasan">
          <Textarea id={`s-${id}`} rows={3} maxLength={1500} value={d.summary} onChange={(e) => setD({ ...d, summary: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id={`a-${id}`} label="Target penonton">
            <Input id={`a-${id}`} maxLength={200} value={d.audience} onChange={(e) => setD({ ...d, audience: e.target.value })} />
          </Field>
          <Field id={`d-${id}`} label="Durasi (detik)">
            <Input id={`d-${id}`} type="number" min={5} max={600} value={d.estimatedDurationSec} onChange={(e) => setD({ ...d, estimatedDurationSec: Math.min(600, Math.max(5, Number(e.target.value) || 5)) })} />
          </Field>
        </div>
        <Field id={`p-${id}`} label="Alasan cocok untuk platform">
          <Input id={`p-${id}`} maxLength={600} value={d.platformFit} onChange={(e) => setD({ ...d, platformFit: e.target.value })} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Batal
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (!d.title.trim()) return setError("Judul wajib diisi");
              // Ide yang diedit pengguna tidak lagi murni hasil AI/template.
              onSave({ ...d, title: d.title.trim(), provider: d.provider === "manual" ? "manual" : d.provider, saved: true });
            }}
          >
            Simpan ide
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
