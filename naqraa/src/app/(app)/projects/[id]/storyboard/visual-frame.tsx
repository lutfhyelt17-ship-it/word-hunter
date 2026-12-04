"use client";
import { useState } from "react";
import type { SceneVisualInput } from "@/lib/schemas/media";
import type { AssetView, Scene, SceneVisual } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SliderField } from "@/components/ui/slider";
import { SwitchField } from "@/components/ui/switch";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

/** Tampilan gambar scene — logika sama dengan komposisi video (fit, fokus, crop). */
export function VisualFrame({ visual, url }: { visual: Pick<SceneVisual, "fit" | "focalX" | "focalY" | "crop">; url: string }) {
  if (visual.crop) {
    const c = visual.crop;
    return (
      <div className="absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- URL bertanda tangan dinamis */}
        <img
          src={url}
          alt=""
          className="absolute max-w-none"
          style={{ width: `${100 / c.width}%`, height: `${100 / c.height}%`, left: `${(-c.x / c.width) * 100}%`, top: `${(-c.y / c.height) * 100}%`, objectFit: "fill" }}
        />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- URL bertanda tangan dinamis
  return <img src={url} alt="" className="absolute inset-0 size-full" style={{ objectFit: visual.fit, objectPosition: `${visual.focalX * 100}% ${visual.focalY * 100}%` }} />;
}

/**
 * Atur gambar: fit (cover/contain), titik fokus, dan crop. Crop dikunci ke
 * rasio video agar gambar tidak pernah terdistorsi.
 */
export function CropDialog({ scene, visual, asset, frameAspect, onClose, onSave, saving }: { scene: Scene; visual: SceneVisual; asset: AssetView; frameAspect: number; onClose: () => void; onSave: (v: SceneVisualInput) => void; saving: boolean }) {
  const imgAspect = asset.width && asset.height ? asset.width / asset.height : frameAspect;
  // Ukuran crop maksimum (fraksi gambar) yang rasionya sama dengan video.
  const maxW = imgAspect > frameAspect ? frameAspect / imgAspect : 1;
  const maxH = imgAspect > frameAspect ? 1 : imgAspect / frameAspect;
  const initialZoom = visual.crop ? visual.crop.width / maxW : 1;
  const [fit, setFit] = useState(visual.fit);
  const [focalX, setFocalX] = useState(visual.focalX);
  const [focalY, setFocalY] = useState(visual.focalY);
  const [useCrop, setUseCrop] = useState(Boolean(visual.crop));
  const [zoom, setZoom] = useState(Math.min(1, Math.max(0.2, initialZoom)));
  const w = maxW * zoom;
  const h = maxH * zoom;
  const [px, setPx] = useState(visual.crop && 1 - w > 0 ? visual.crop.x / (1 - w) : 0.5);
  const [py, setPy] = useState(visual.crop && 1 - h > 0 ? visual.crop.y / (1 - h) : 0.5);
  const crop = useCrop ? { x: (1 - w) * px, y: (1 - h) * py, width: w, height: h } : null;
  const draft = { fit, focalX, focalY, crop };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Atur gambar · {scene.title}</DialogTitle>
          <DialogDescription>Klik gambar untuk menentukan titik fokus (dipakai juga oleh gerak kamera).</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-[1fr_260px]">
          <div className="grid gap-3">
            <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-lg bg-ink" style={{ aspectRatio: frameAspect }}>
              <VisualFrame visual={draft} url={asset.url} />
              <span className="absolute bottom-1 left-1 rounded bg-ink/70 px-1.5 text-[10px] text-ink-foreground">Pratinjau bingkai video</span>
            </div>
            <button
              type="button"
              className="relative mx-auto block w-full max-w-md cursor-crosshair overflow-hidden rounded-lg border"
              aria-label="Klik untuk menentukan titik fokus"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setFocalX(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
                setFocalY(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- URL bertanda tangan dinamis */}
              <img src={asset.url} alt={asset.name} className="block w-full" />
              {crop ? (
                <span className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%` }} />
              ) : null}
              <span className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow" style={{ left: `${focalX * 100}%`, top: `${focalY * 100}%` }} />
            </button>
          </div>
          <div className="grid content-start gap-4">
            <Field id="fit" label="Penempatan">
              <Select id="fit" value={fit} onValueChange={(v) => setFit(v as "cover" | "contain")} options={[{ value: "cover", label: "Isi bingkai (cover)" }, { value: "contain", label: "Muat utuh (contain)" }]} />
            </Field>
            <SliderField id="fx" label="Fokus horizontal" value={focalX} onChange={setFocalX} min={0} max={1} format={(v) => `${Math.round(v * 100)}%`} />
            <SliderField id="fy" label="Fokus vertikal" value={focalY} onChange={setFocalY} min={0} max={1} format={(v) => `${Math.round(v * 100)}%`} />
            <SwitchField id="use-crop" label="Crop" hint="Ambil bagian gambar dengan rasio video." checked={useCrop} onCheckedChange={setUseCrop} />
            {useCrop ? (
              <>
                <SliderField id="cz" label="Ukuran crop" value={zoom} onChange={setZoom} min={0.2} max={1} format={(v) => `${Math.round(v * 100)}%`} />
                <SliderField id="cx" label="Posisi horizontal" value={px} onChange={setPx} min={0} max={1} disabled={w >= 0.999} format={(v) => `${Math.round(v * 100)}%`} />
                <SliderField id="cy" label="Posisi vertikal" value={py} onChange={setPy} min={0} max={1} disabled={h >= 0.999} format={(v) => `${Math.round(v * 100)}%`} />
              </>
            ) : null}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button loading={saving} onClick={() => onSave({ assetId: visual.assetId, ...draft })}>
            Simpan pengaturan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
