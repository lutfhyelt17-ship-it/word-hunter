"use client";
import { useState } from "react";
import { toast } from "sonner";
import type { Project } from "@/lib/types";
import { projectTitleSchema } from "@/lib/schemas/project";
import { errorMessage } from "@/lib/api-client";
import { useDeleteProject, useUpdateProject } from "@/hooks/use-projects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function RenameProjectDialog({ project, onOpenChange, onRenamed }: { project: Project | null; onOpenChange: (open: boolean) => void; onRenamed?: () => void }) {
  return (
    <Dialog open={project !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {project && (
          <RenameForm
            key={project.id}
            project={project}
            onDone={() => {
              onOpenChange(false);
              onRenamed?.();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Di-mount ulang per proyek (key) sehingga state awal selalu dari judul terbaru. */
function RenameForm({ project, onDone }: { project: Project; onDone: () => void }) {
  const [title, setTitle] = useState(project.title);
  const [error, setError] = useState<string>();
  const update = useUpdateProject();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = projectTitleSchema.safeParse(title);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    try {
      await update.mutateAsync({ id: project.id, patch: { title: parsed.data } });
      toast.success("Nama proyek diperbarui.");
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Ubah nama proyek</DialogTitle>
        <DialogDescription>Nama hanya terlihat oleh Anda di dashboard.</DialogDescription>
      </DialogHeader>
      <Field id="rename-title" label="Judul proyek" error={error}>
        <Input id="rename-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} autoFocus aria-invalid={!!error || undefined} />
      </Field>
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

export function DeleteProjectDialog({
  project,
  onOpenChange,
  onDeleted,
}: {
  project: Project | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const del = useDeleteProject();
  return (
    <ConfirmDialog
      open={project !== null}
      onOpenChange={onOpenChange}
      title="Hapus proyek?"
      description={
        <>
          Proyek <strong className="text-foreground">{project?.title}</strong> beserta seluruh scene dan asetnya akan dihapus permanen.
        </>
      }
      confirmLabel="Hapus permanen"
      destructive
      loading={del.isPending}
      onConfirm={async () => {
        if (!project) return;
        try {
          await del.mutateAsync(project.id);
          toast.success("Proyek dihapus.");
          onOpenChange(false);
          onDeleted?.();
        } catch (err) {
          toast.error(errorMessage(err));
        }
      }}
    />
  );
}
