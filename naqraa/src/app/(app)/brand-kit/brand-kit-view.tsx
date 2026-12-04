"use client";
import "@/lib/font-css";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Palette, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api-client";
import { FONT_FAMILIES, brandKitInputSchema, type BrandKitInput } from "@/lib/schemas/media";
import type { AssetView, BrandKitView as Kit } from "@/lib/types";
import { UploadButton } from "@/components/studio/asset-picker";
import { ColorField } from "@/components/studio/color-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SliderField } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";

const POSITIONS = [
  { value: "top-left", label: "Kiri atas" },
  { value: "top-right", label: "Kanan atas" },
  { value: "bottom-left", label: "Kiri bawah" },
  { value: "bottom-right", label: "Kanan bawah" },
  { value: "center", label: "Tengah" },
];

export function BrandKitView() {
  const qc = useQueryClient();
  const kits = useQuery({ queryKey: ["brand-kits"], queryFn: () => api<{ kits: Kit[] }>("/api/brand-kits").then((r) => r.kits) });
  const [editing, setEditing] = useState<Kit | "new" | null>(null);
  const [deleting, setDeleting] = useState<Kit | null>(null);
  const del = useMutation({
    mutationFn: (id: string) => api(`/api/brand-kits/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Brand kit dihapus.");
      setDeleting(null);
      return qc.invalidateQueries({ queryKey: ["brand-kits"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Brand Kit</h1>
          <p className="text-sm text-muted-foreground">Logo, warna, font, dan watermark yang bisa dipakai ulang di semua proyek (pilih di langkah Motion).</p>
        </div>
        {editing === null ? (
          <Button onClick={() => setEditing("new")} data-testid="new-brand-kit">
            <Plus /> Brand kit baru
          </Button>
        ) : null}
      </div>

      {editing !== null ? (
        <KitForm key={editing === "new" ? "new" : editing.id} kit={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
      ) : null}

      <div className="mt-6">
        {kits.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : kits.isError ? (
          <p className="text-sm text-destructive" role="alert">
            {errorMessage(kits.error)}
          </p>
        ) : kits.data.length === 0 && editing === null ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-12 text-center">
            <Palette className="size-10 text-primary" />
            <p className="font-semibold">Belum ada brand kit</p>
            <p className="max-w-sm text-sm text-muted-foreground">Simpan identitas visual Anda sekali, lalu pakai di setiap video.</p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2" data-testid="brand-kit-list">
            {kits.data.map((k) => (
              <li key={k.id}>
                <Card className="overflow-hidden">
                  <div className="flex h-24 items-center gap-3 px-5" style={{ background: k.secondaryColor }}>
                    {k.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- URL bertanda tangan dinamis
                      <img src={k.logoUrl} alt={`Logo ${k.name}`} className="h-12 w-auto max-w-32 object-contain" />
                    ) : (
                      <span className="flex size-12 items-center justify-center rounded-lg bg-white/15 text-white/70">
                        <ImageIcon className="size-5" />
                      </span>
                    )}
                    <span className="truncate text-2xl font-bold" style={{ color: k.primaryColor, fontFamily: `"${k.fontFamily}"` }}>
                      {k.name}
                    </span>
                  </div>
                  <CardContent className="flex items-center gap-2 pt-4">
                    <span className="size-5 rounded-full border" style={{ background: k.primaryColor }} title={k.primaryColor} />
                    <span className="size-5 rounded-full border" style={{ background: k.secondaryColor }} title={k.secondaryColor} />
                    <span className="text-xs text-muted-foreground">
                      {k.fontFamily} · watermark {k.watermarkUrl ? POSITIONS.find((p) => p.value === k.watermarkPosition)?.label.toLowerCase() : "tidak ada"}
                    </span>
                    <span className="ml-auto flex gap-1">
                      <Button size="icon" variant="ghost" aria-label={`Edit ${k.name}`} onClick={() => setEditing(k)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={`Hapus ${k.name}`} className="hover:text-destructive" onClick={() => setDeleting(k)}>
                        <Trash2 />
                      </Button>
                    </span>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus brand kit?"
        description={`"${deleting?.name}" akan dihapus. Proyek yang memakainya akan kembali tanpa brand kit. File logo tetap ada di pustaka.`}
        confirmLabel="Hapus"
        destructive
        loading={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id)}
      />
    </div>
  );
}

function KitForm({ kit, onDone }: { kit: Kit | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<BrandKitInput>(() =>
    kit
      ? { name: kit.name, logoAssetId: kit.logoAssetId, primaryColor: kit.primaryColor, secondaryColor: kit.secondaryColor, fontFamily: kit.fontFamily, watermarkAssetId: kit.watermarkAssetId, watermarkPosition: kit.watermarkPosition, watermarkOpacity: kit.watermarkOpacity }
      : { ...brandKitInputSchema.parse({ name: "Brand" }), name: "" },
  );
  const [logoUrl, setLogoUrl] = useState(kit?.logoUrl ?? null);
  const [wmUrl, setWmUrl] = useState(kit?.watermarkUrl ?? null);
  const [error, setError] = useState<string>();
  const set = <K extends keyof BrandKitInput>(k: K, v: BrandKitInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const save = useMutation({
    mutationFn: (input: BrandKitInput) => (kit ? api(`/api/brand-kits/${kit.id}`, { method: "PATCH", json: input }) : api("/api/brand-kits", { method: "POST", json: input })),
    onSuccess: async () => {
      toast.success(kit ? "Brand kit diperbarui." : "Brand kit dibuat.");
      await qc.invalidateQueries({ queryKey: ["brand-kits"] });
      await qc.invalidateQueries({ queryKey: ["workspace"] });
      onDone();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>{kit ? `Edit ${kit.name}` : "Brand kit baru"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const r = brandKitInputSchema.safeParse(form);
            if (!r.success) return setError(r.error.issues[0]?.message);
            setError(undefined);
            save.mutate(r.data);
          }}
        >
          <div className="grid gap-5 md:grid-cols-2">
            <Field id="kit-name" label="Nama brand" error={error}>
              <Input id="kit-name" value={form.name} maxLength={80} onChange={(e) => set("name", e.target.value)} placeholder="mis. Toko Kopi Senja" />
            </Field>
            <Field id="kit-font" label="Font">
              <Select id="kit-font" value={form.fontFamily} onValueChange={(v) => set("fontFamily", v as BrandKitInput["fontFamily"])} options={FONT_FAMILIES.map((f) => ({ value: f, label: f }))} />
            </Field>
            <ColorField id="kit-primary" label="Warna utama" value={form.primaryColor} onChange={(v) => set("primaryColor", v)} />
            <ColorField id="kit-secondary" label="Warna kedua" value={form.secondaryColor} onChange={(v) => set("secondaryColor", v)} />
            <ImageSlot label="Logo" url={logoUrl} testId="upload-logo" onUploaded={(a) => (set("logoAssetId", a.id), setLogoUrl(a.url))} onClear={() => (set("logoAssetId", null), setLogoUrl(null))} />
            <ImageSlot label="Watermark (PNG transparan disarankan)" url={wmUrl} testId="upload-watermark" onUploaded={(a) => (set("watermarkAssetId", a.id), setWmUrl(a.url))} onClear={() => (set("watermarkAssetId", null), setWmUrl(null))} />
            <Field id="kit-wm-pos" label="Posisi watermark">
              <Select id="kit-wm-pos" value={form.watermarkPosition} onValueChange={(v) => set("watermarkPosition", v as BrandKitInput["watermarkPosition"])} options={POSITIONS} />
            </Field>
            <SliderField id="kit-wm-op" label="Opasitas watermark" value={form.watermarkOpacity} min={0} max={1} step={0.05} onChange={(v) => set("watermarkOpacity", v)} format={(v) => `${Math.round(v * 100)}%`} className="self-end" />
          </div>
          <div className="rounded-lg p-4" style={{ background: form.secondaryColor }}>
            <p className="text-xl font-bold" style={{ color: form.primaryColor, fontFamily: `"${form.fontFamily}"` }}>
              {form.name || "Pratinjau nama brand"}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onDone}>
              Batal
            </Button>
            <Button type="submit" loading={save.isPending} data-testid="save-brand-kit">
              Simpan brand kit
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function ImageSlot({ label, url, onUploaded, onClear, testId }: { label: string; url: string | null; onUploaded: (a: AssetView) => void; onClear: () => void; testId: string }) {
return (
  <div className="grid gap-2">
    <span className="text-sm font-semibold">{label}</span>
    <div className="flex items-center gap-3">
      <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg border bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:12px_12px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- URL bertanda tangan dinamis */}
        {url ? <img src={url} alt={label} className="max-h-full max-w-full object-contain" /> : <ImageIcon className="size-5 text-muted-foreground" />}
      </div>
      <UploadButton kind="image" projectId={null} onUploaded={onUploaded} label={url ? "Ganti" : "Unggah"} testId={testId} />
      {url ? (
        <Button size="sm" variant="ghost" onClick={onClear}>
          <X /> Hapus
        </Button>
      ) : null}
    </div>
  </div>
);
}
