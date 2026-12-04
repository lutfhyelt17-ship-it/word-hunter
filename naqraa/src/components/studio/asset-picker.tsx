"use client";
import { useRef, useState } from "react";
import { Check, ImageIcon, Music, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api-client";
import type { AssetView } from "@/lib/types";
import { ACCEPT, uploadAsset } from "@/lib/upload";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SourceBadge } from "./provider-badge";

/** Tombol unggah file tersembunyi + tombol pemicu. */
export function UploadButton({
  kind,
  projectId,
  onUploaded,
  label = "Unggah",
  variant = "outline",
  size = "sm",
  testId,
}: {
  kind: "image" | "audio";
  projectId: string | null;
  onUploaded: (a: AssetView) => void | Promise<void>;
  label?: string;
  variant?: "outline" | "default" | "secondary" | "ghost";
  size?: "sm" | "default";
  testId?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={ACCEPT[kind]}
        className="sr-only"
        tabIndex={-1}
        data-testid={testId}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            const asset = await uploadAsset(file, { projectId, kind });
            await onUploaded(asset);
            toast.success(`${file.name} diunggah.`);
          } catch (err) {
            toast.error(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      />
      <Button type="button" variant={variant} size={size} loading={busy} onClick={() => input.current?.click()}>
        <Upload /> {busy ? "Mengunggah…" : label}
      </Button>
    </>
  );
}

export function AssetThumb({ asset, className }: { asset: AssetView; className?: string }) {
  if (asset.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- URL bertanda tangan dinamis; tidak lewat optimizer
    return <img src={asset.url} alt={asset.name} loading="lazy" className={cn("size-full object-cover", className)} />;
  }
  return (
    <div className={cn("flex size-full flex-col items-center justify-center gap-1 bg-muted p-2 text-muted-foreground", className)}>
      <Music className="size-6" />
      {asset.durationMs ? <span className="text-[11px] tabular-nums">{formatDuration(asset.durationMs / 1000)}</span> : null}
    </div>
  );
}

/** Dialog pustaka aset proyek: pilih, unggah, atau hapus. */
export function AssetPicker({
  open,
  onOpenChange,
  kind,
  assets,
  projectId,
  selectedId,
  onPick,
  onChanged,
  title,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  kind: "image" | "audio";
  assets: AssetView[];
  projectId: string;
  selectedId?: string | null;
  onPick: (a: AssetView) => void;
  onChanged: () => void;
  title?: string;
}) {
  const list = assets.filter((a) => a.kind === kind);
  const [deleting, setDeleting] = useState<AssetView | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title ?? (kind === "image" ? "Pustaka gambar" : "Pustaka audio")}</DialogTitle>
          <DialogDescription>
            File proyek ini dan pustaka pribadi Anda. {kind === "image" ? "PNG, JPG, WEBP, GIF · maks 15 MB." : "MP3, WAV, M4A, OGG, FLAC · maks 40 MB."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end">
          <UploadButton
            kind={kind}
            projectId={projectId}
            onUploaded={(a) => {
              onChanged();
              onPick(a);
              onOpenChange(false);
            }}
            label={kind === "image" ? "Unggah gambar" : "Unggah audio"}
            variant="default"
          />
        </div>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
            {kind === "image" ? <ImageIcon className="size-8" /> : <Music className="size-8" />}
            Belum ada file. Unggah untuk memulai.
          </div>
        ) : (
          <ul className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
            {list.map((a) => (
              <li key={a.id} className={cn("group relative overflow-hidden rounded-lg border", selectedId === a.id && "ring-2 ring-primary")}>
                <button type="button" className="block aspect-square w-full cursor-pointer" onClick={() => (onPick(a), onOpenChange(false))} aria-label={`Pilih ${a.name}`}>
                  <AssetThumb asset={a} />
                </button>
                <div className="flex items-center gap-1 border-t bg-card px-2 py-1">
                  <span className="min-w-0 flex-1 truncate text-[11px]" title={a.name}>
                    {a.name}
                  </span>
                  {selectedId === a.id ? <Check className="size-3.5 text-primary" /> : null}
                  <button type="button" className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-destructive" aria-label={`Hapus ${a.name}`} onClick={() => setDeleting(a)}>
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                {a.source === "ai" ? (
                  <div className="absolute left-1 top-1">
                    <SourceBadge provider={a.provider} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus file?"
        description={`"${deleting?.name}" akan dihapus permanen dan dilepas dari scene/brand kit yang memakainya.`}
        confirmLabel="Hapus file"
        destructive
        loading={busy}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await api(`/api/assets/${deleting.id}`, { method: "DELETE" });
            toast.success("File dihapus.");
            onChanged();
            setDeleting(null);
          } catch (err) {
            toast.error(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Dialog>
  );
}
