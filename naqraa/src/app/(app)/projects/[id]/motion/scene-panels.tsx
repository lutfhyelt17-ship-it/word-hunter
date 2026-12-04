"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ImagePlus, Music, Trash2, Type } from "lucide-react";
import { randomId } from "@/lib/id";
import { CAMERA_LABELS, EMPHASIS_LABELS, EXIT_LABELS, TEXT_ANIMATION_LABELS, TRANSITION_LABELS, toOptions } from "@/lib/labels";
import { CAMERA_MOVES, EMPHASIS, EXIT_EFFECTS, TEXT_ANIMATIONS, TRANSITIONS, layerSchema, type Layer, type SceneMotion } from "@/lib/schemas/media";
import { defaultTextLayer } from "@/lib/scene-defaults";
import type { Scene } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWs } from "@/components/studio/workspace-context";
import { AssetPicker } from "@/components/studio/asset-picker";
import { ColorField } from "@/components/studio/color-field";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SliderField } from "@/components/ui/slider";
import { SwitchField } from "@/components/ui/switch";

type Patch = Partial<Pick<Scene, "motion" | "durationMs" | "transitionIn" | "transitionOut">>;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const ms = (v: number) => `${(v / 1000).toFixed(1)} d`;

export function SceneSettingsPanel({ scene, index, onChange }: { scene: Scene; index: number; onChange: (p: Patch) => void }) {
  const m = scene.motion;
  const setM = (patch: Partial<SceneMotion>) => onChange({ motion: { ...m, ...patch } });
  return (
    <div className="grid gap-4">
      <SliderField id="dur" label="Durasi scene" value={scene.durationMs} min={500} max={30000} step={100} onChange={(v) => onChange({ durationMs: v })} format={ms} />
      <div className="grid grid-cols-2 gap-3">
        <Field id="tin" label="Transisi masuk">
          <Select id="tin" value={scene.transitionIn} onValueChange={(v) => onChange({ transitionIn: v as Scene["transitionIn"] })} options={toOptions(TRANSITION_LABELS, TRANSITIONS)} />
        </Field>
        <SliderField id="tms" label="Durasi transisi" value={m.transitionMs} min={0} max={2000} step={50} onChange={(v) => setM({ transitionMs: v })} format={ms} disabled={index === 0 || scene.transitionIn === "cut"} className="self-end" />
      </div>
      {index === 0 ? <p className="-mt-2 text-xs text-muted-foreground">Scene pertama tidak memiliki transisi masuk.</p> : null}
      <Field id="bg" label="Latar">
        <Select
          id="bg"
          value={m.background.kind}
          onValueChange={(v) => setM({ background: { ...m.background, kind: v as SceneMotion["background"]["kind"] } })}
          options={[{ value: "auto", label: "Otomatis (gambar scene / gaya visual)" }, { value: "style", label: "Gaya visual + tekstur" }, { value: "color", label: "Warna polos" }]}
        />
      </Field>
      {m.background.kind === "color" ? <ColorField id="bgc" label="Warna latar" value={m.background.color} onChange={(c) => setM({ background: { ...m.background, color: c } })} /> : null}
      <div className="grid grid-cols-2 gap-3">
        <Field id="cam" label="Gerak kamera (pan/zoom)">
          <Select id="cam" value={m.camera.kind} onValueChange={(v) => setM({ camera: { ...m.camera, kind: v as SceneMotion["camera"]["kind"] } })} options={toOptions(CAMERA_LABELS, CAMERA_MOVES)} />
        </Field>
        <SliderField id="camint" label="Intensitas" value={m.camera.intensity} min={0} max={1} step={0.05} onChange={(v) => setM({ camera: { ...m.camera, intensity: v } })} format={pct} disabled={m.camera.kind === "none"} className="self-end" />
      </div>
      <SwitchField id="deco" label="Bentuk dekoratif" hint="Bentuk bergerak berwarna palet gaya visual." checked={m.decorations} onCheckedChange={(v) => setM({ decorations: v })} />
    </div>
  );
}

export function SceneLayersPanel({ scene, onChange }: { scene: Scene; onChange: (p: Patch) => void }) {
  const { ws, projectId, refresh } = useWs();
  const layers = scene.motion.layers;
  const [selId, setSelId] = useState<string | null>(layers[0]?.id ?? null);
  const [pickImage, setPickImage] = useState(false);
  const sel = layers.find((l) => l.id === selId) ?? null;
  const setLayers = (next: Layer[]) => onChange({ motion: { ...scene.motion, layers: next } });
  const updateLayer = (patch: Partial<Layer>) => sel && setLayers(layers.map((l) => (l.id === sel.id ? { ...l, ...patch } : l)));
  const move = (dir: -1 | 1) => {
    if (!sel) return;
    const i = layers.indexOf(sel);
    const j = i + dir;
    if (j < 0 || j >= layers.length) return;
    const next = [...layers];
    [next[i], next[j]] = [next[j], next[i]];
    setLayers(next);
  };
  const add = (layer: Layer) => {
    setLayers([...layers, layer]);
    setSelId(layer.id);
  };
  const full = layers.length >= 12;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={full} onClick={() => add(defaultTextLayer(ws.project.settings.visualStyle, { id: randomId(), name: "Teks", bind: null, text: "Teks baru", y: 0.6, fontSize: 0.045 }))}>
          <Type /> Teks
        </Button>
        <Button size="sm" variant="outline" disabled={full} onClick={() => setPickImage(true)}>
          <ImagePlus /> Gambar
        </Button>
        {full ? <span className="text-xs text-muted-foreground">Maksimal 12 layer.</span> : null}
      </div>
      {layers.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada layer. Tambahkan teks atau gambar.</p>
      ) : (
        <ul className="grid gap-1" aria-label="Daftar layer (atas = paling belakang)">
          {layers.map((l) => (
            <li key={l.id}>
              <button type="button" onClick={() => setSelId(l.id)} aria-pressed={sel?.id === l.id} className={cn("flex w-full cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm", sel?.id === l.id ? "border-primary bg-accent" : "hover:bg-muted")}>
                {l.type === "text" ? <Type className="size-3.5" /> : <ImagePlus className="size-3.5" />}
                <span className="truncate">{l.name || (l.type === "text" ? "Teks" : "Gambar")}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">{l.bind === "onScreenText" ? "teks layar" : l.type === "text" ? l.text : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {sel ? (
        <div className="grid gap-3 border-t pt-4">
          <div className="flex items-center gap-1">
            <Input aria-label="Nama layer" value={sel.name} maxLength={60} onChange={(e) => updateLayer({ name: e.target.value })} className="h-8 flex-1" />
            <Button size="icon" variant="ghost" onClick={() => move(-1)} aria-label="Pindah ke belakang">
              <ArrowUp />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => move(1)} aria-label="Pindah ke depan">
              <ArrowDown />
            </Button>
            <Button size="icon" variant="ghost" className="hover:text-destructive" aria-label="Hapus layer" onClick={() => (setLayers(layers.filter((l) => l.id !== sel.id)), setSelId(null))}>
              <Trash2 />
            </Button>
          </div>
          {sel.type === "text" ? (
            <>
              <SwitchField id="bind" label="Pakai “teks layar” dari naskah" checked={sel.bind === "onScreenText"} onCheckedChange={(v) => updateLayer({ bind: v ? "onScreenText" : null, text: v ? sel.text : sel.text || scene.onScreenText })} />
              {sel.bind === "onScreenText" ? (
                <p className="text-xs text-muted-foreground">Teks: “{scene.onScreenText || "(kosong)"}” — ubah di langkah Naskah.</p>
              ) : (
                <Textarea aria-label="Isi teks" rows={2} maxLength={400} value={sel.text} onChange={(e) => updateLayer({ text: e.target.value })} />
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <span className="truncate text-muted-foreground">{ws.assets.find((a) => a.id === sel.assetId)?.name ?? "Gambar tidak ditemukan"}</span>
              <Button size="sm" variant="outline" onClick={() => setPickImage(true)}>
                Ganti
              </Button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <SliderField id="lx" label="Posisi X" value={sel.x} min={0} max={1} onChange={(v) => updateLayer({ x: v })} format={pct} />
            <SliderField id="ly" label="Posisi Y" value={sel.y} min={0} max={1} onChange={(v) => updateLayer({ y: v })} format={pct} />
            <SliderField id="lw" label="Lebar" value={sel.width} min={0.05} max={1} onChange={(v) => updateLayer({ width: v })} format={pct} />
            <SliderField id="ls" label="Skala" value={sel.scale} min={0.2} max={3} step={0.05} onChange={(v) => updateLayer({ scale: v })} format={(v) => `${v.toFixed(2)}×`} />
            <SliderField id="lr" label="Rotasi" value={sel.rotation} min={-180} max={180} step={1} onChange={(v) => updateLayer({ rotation: v })} format={(v) => `${v}°`} />
            <SliderField id="lo" label="Opasitas" value={sel.opacity} min={0} max={1} onChange={(v) => updateLayer({ opacity: v })} format={pct} />
          </div>
          {sel.type === "text" ? (
            <div className="grid grid-cols-2 gap-3">
              <SliderField id="lfs" label="Ukuran teks" value={sel.fontSize} min={0.015} max={0.2} step={0.005} onChange={(v) => updateLayer({ fontSize: v })} format={(v) => `${Math.round(v * 1000) / 10}%`} />
              <Field id="lfw" label="Ketebalan">
                <Select id="lfw" value={String(sel.fontWeight)} onValueChange={(v) => updateLayer({ fontWeight: Number(v) })} options={[400, 600, 700, 800, 900].map((w) => ({ value: String(w), label: String(w) }))} />
              </Field>
              <Field id="lal" label="Rata">
                <Select id="lal" value={sel.align} onValueChange={(v) => updateLayer({ align: v as Layer["align"] })} options={[{ value: "left", label: "Kiri" }, { value: "center", label: "Tengah" }, { value: "right", label: "Kanan" }]} />
              </Field>
              <div className="self-end">
                <SwitchField id="lbox" label="Kotak latar" checked={sel.box} onCheckedChange={(v) => updateLayer({ box: v })} />
              </div>
              <SwitchField id="lauto" label="Warna otomatis" checked={sel.color === null} onCheckedChange={(v) => updateLayer({ color: v ? null : "#FFFFFF" })} />
              {sel.color !== null ? <ColorField id="lcol" label="Warna teks" value={sel.color} onChange={(c) => updateLayer({ color: c })} /> : null}
            </div>
          ) : null}
          <fieldset className="grid gap-3 rounded-lg border p-3">
            <legend className="px-1 text-xs font-semibold">Animasi</legend>
            <div className="grid grid-cols-2 gap-3">
              <Field id="ein" label="Masuk">
                <Select id="ein" value={sel.enter.kind} onValueChange={(v) => updateLayer({ enter: { ...sel.enter, kind: v as Layer["enter"]["kind"] } })} options={toOptions(TEXT_ANIMATION_LABELS, TEXT_ANIMATIONS)} />
              </Field>
              <Field id="eout" label="Keluar">
                <Select id="eout" value={sel.exit.kind} onValueChange={(v) => updateLayer({ exit: { ...sel.exit, kind: v as Layer["exit"]["kind"] } })} options={toOptions(EXIT_LABELS, EXIT_EFFECTS)} />
              </Field>
              <SliderField id="eind" label="Durasi masuk" value={sel.enter.durationMs} min={0} max={3000} step={50} onChange={(v) => updateLayer({ enter: { ...sel.enter, durationMs: v } })} format={ms} />
              <SliderField id="edel" label="Jeda mulai" value={sel.enter.delayMs} min={0} max={10000} step={50} onChange={(v) => updateLayer({ enter: { ...sel.enter, delayMs: v } })} format={ms} />
              <SliderField id="eoutd" label="Durasi keluar" value={sel.exit.durationMs} min={0} max={3000} step={50} onChange={(v) => updateLayer({ exit: { ...sel.exit, durationMs: v } })} format={ms} disabled={sel.exit.kind === "cut"} />
              <Field id="emph" label="Penekanan">
                <Select id="emph" value={sel.emphasis} onValueChange={(v) => updateLayer({ emphasis: v as Layer["emphasis"] })} options={toOptions(EMPHASIS_LABELS, EMPHASIS)} />
              </Field>
            </div>
          </fieldset>
        </div>
      ) : null}

      <AssetPicker
        open={pickImage}
        onOpenChange={setPickImage}
        kind="image"
        assets={ws.assets}
        projectId={projectId}
        onPick={(a) => {
          if (sel?.type === "image") updateLayer({ assetId: a.id });
          else add(layerSchema.parse({ id: randomId(), type: "image", name: a.name.slice(0, 60), assetId: a.id, width: 0.4, y: 0.5, enter: { kind: "pop", durationMs: 500, delayMs: 200 } }));
        }}
        onChanged={() => void refresh()}
        title="Pilih gambar untuk layer"
      />
    </div>
  );
}

export function SceneAudioPanel({ scene, onChange }: { scene: Scene; onChange: (p: Patch) => void }) {
  const { ws, projectId, refresh } = useWs();
  const [pick, setPick] = useState(false);
  const sfx = scene.motion.sfx;
  const sfxAsset = sfx ? ws.assets.find((a) => a.id === sfx.assetId) : null;
  const vo = ws.voiceovers.find((v) => v.sceneId === scene.id && v.status === "ready");
  const setSfx = (next: SceneMotion["sfx"]) => onChange({ motion: { ...scene.motion, sfx: next } });
  return (
    <div className="grid gap-4">
      <div className="rounded-lg border p-3 text-sm">
        <p className="font-semibold">Voice-over</p>
        <p className="text-xs text-muted-foreground">
          {vo ? `Ada (${vo.source === "upload" ? "rekaman" : vo.provider}), volume ${Math.round(vo.volume * 100)}%.` : "Belum ada voice-over untuk scene ini."}{" "}
          <Link href={`/projects/${projectId}/voice`} className="underline">
            Atur di Voice-over
          </Link>
        </p>
      </div>
      <div className="grid gap-3 rounded-lg border p-3">
        <p className="text-sm font-semibold">Efek suara (SFX)</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setPick(true)}>
            <Music /> {sfx ? "Ganti SFX" : "Pilih / unggah SFX"}
          </Button>
          {sfx ? (
            <>
              <span className="max-w-40 truncate text-xs text-muted-foreground">{sfxAsset?.name ?? "File tidak ditemukan"}</span>
              <Button size="sm" variant="ghost" onClick={() => setSfx(null)}>
                Lepas
              </Button>
            </>
          ) : null}
        </div>
        {sfx ? (
          <>
            <SliderField id="sfxv" label="Volume SFX" value={sfx.volume} min={0} max={1} step={0.05} onChange={(v) => setSfx({ ...sfx, volume: v })} format={pct} />
            <SliderField id="sfxo" label="Mulai pada" value={sfx.offsetMs} min={0} max={Math.max(500, scene.durationMs)} step={50} onChange={(v) => setSfx({ ...sfx, offsetMs: v })} format={ms} />
          </>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">Musik latar & volume master diatur di panel “Pengaturan video”.</p>
      <AssetPicker
        open={pick}
        onOpenChange={setPick}
        kind="audio"
        assets={ws.assets}
        projectId={projectId}
        selectedId={sfx?.assetId}
        onPick={(a) => setSfx({ assetId: a.id, volume: sfx?.volume ?? 0.8, offsetMs: sfx?.offsetMs ?? 0 })}
        onChanged={() => void refresh()}
        title="Pilih efek suara"
      />
    </div>
  );
}
