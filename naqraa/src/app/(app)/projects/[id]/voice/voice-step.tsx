"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, AudioLines, FlaskConical, Library, Mic, Play, Square, Trash2, Volume2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiClientError, errorMessage } from "@/lib/api-client";
import type { Scene, VoiceInfo, Voiceover } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { useWorkspaceMutation } from "@/hooks/use-workspace";
import { useWs } from "@/components/studio/workspace-context";
import { AssetPicker, UploadButton } from "@/components/studio/asset-picker";
import { NotConnectedBadge, SourceBadge } from "@/components/studio/provider-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SliderField } from "@/components/ui/slider";
import { NextStep } from "../project-shell";

interface VoicesResponse {
  connected: boolean;
  provider: string | null;
  voices: VoiceInfo[];
}

export function VoiceStep() {
  const { ws, projectId, refresh } = useWs();
  const language = ws.project.settings.language;
  const voices = useQuery({ queryKey: ["voices", language], queryFn: () => api<VoicesResponse>(`/api/voices?language=${language}`), staleTime: 5 * 60_000 });
  const connected = voices.data?.connected ?? false;
  const [voiceId, setVoiceId] = useState<string>("");
  const [speed, setSpeed] = useState(1);
  const [picking, setPicking] = useState<Scene | null>(null);
  const previewAudio = useRef<HTMLAudioElement | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const lastVoice = ws.voiceovers.find((v) => v.voiceId)?.voiceId ?? "";
  const effectiveVoice = voiceId || lastVoice || voices.data?.voices[0]?.id || "";

  const genAll = useWorkspaceMutation(projectId, (onlyMissing: boolean) =>
    api<{ results: { status: string; message?: string }[] }>(`/api/projects/${projectId}/voiceovers`, { method: "POST", json: { voiceId: effectiveVoice, speed, onlyMissing } }),
    {
      success: (r) => {
        const ok = r.results.filter((x) => x.status === "ready").length;
        const failed = r.results.filter((x) => x.status === "failed");
        if (failed.length) toast.error(`${failed.length} scene gagal: ${failed[0].message}`);
        return ok ? `${ok} voice-over dibuat.` : failed.length ? null : "Tidak ada scene yang perlu dibuat.";
      },
    },
  );
  const genOne = useWorkspaceMutation(projectId, (sceneId: string) => api(`/api/scenes/${sceneId}/voiceover`, { method: "POST", json: { mode: "tts", voiceId: effectiveVoice, speed } }), { success: "Voice-over dibuat." });
  const attach = useWorkspaceMutation(projectId, ({ sceneId, assetId }: { sceneId: string; assetId: string }) => api(`/api/scenes/${sceneId}/voiceover`, { method: "POST", json: { mode: "upload", assetId } }), { success: "Audio dipasang ke scene." });
  const remove = useWorkspaceMutation(projectId, (sceneId: string) => api(`/api/scenes/${sceneId}/voiceover`, { method: "DELETE" }), { success: "Voice-over dihapus." });
  const setVolume = useWorkspaceMutation(projectId, ({ sceneId, volume }: { sceneId: string; volume: number }) => api(`/api/scenes/${sceneId}/voiceover`, { method: "PATCH", json: { volume } }));

  const playPreview = async () => {
    setPreviewing(true);
    try {
      const res = await fetch("/api/voices/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ voiceId: effectiveVoice, speed, language }) });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new ApiClientError(res.status, "preview_failed", body?.error?.message ?? "Gagal memutar contoh suara.");
      }
      const url = URL.createObjectURL(await res.blob());
      previewAudio.current?.pause();
      previewAudio.current = new Audio(url);
      previewAudio.current.onended = () => URL.revokeObjectURL(url);
      await previewAudio.current.play();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPreviewing(false);
    }
  };

  const ready = ws.scenes.filter((s) => ws.voiceovers.some((v) => v.sceneId === s.id && v.status === "ready")).length;

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Suara narator</CardTitle>
            <p className="text-sm text-muted-foreground">
              {ready}/{ws.scenes.length} scene memiliki voice-over. Durasi scene otomatis diperpanjang bila suara lebih panjang.
            </p>
          </div>
          {voices.isPending ? null : connected ? <Badge variant="success">Terhubung · {voices.data?.provider}</Badge> : <NotConnectedBadge label="TTS belum terhubung" />}
        </CardHeader>
        <CardContent>
          {voices.isError ? (
            <p className="text-sm text-destructive" role="alert">
              Gagal memuat daftar suara: {errorMessage(voices.error)}
            </p>
          ) : connected ? (
            <div className="grid items-end gap-4 sm:grid-cols-[1fr_200px_auto_auto]">
              <Field id="voice" label="Suara">
                <Select id="voice" value={effectiveVoice} onValueChange={setVoiceId} options={(voices.data?.voices ?? []).map((v) => ({ value: v.id, label: v.description ? `${v.name} — ${v.description}` : v.name }))} />
              </Field>
              <SliderField id="speed" label="Kecepatan" value={speed} onChange={setSpeed} min={0.7} max={1.3} step={0.05} format={(v) => `${v.toFixed(2)}×`} />
              <Button variant="outline" onClick={playPreview} loading={previewing} disabled={!effectiveVoice}>
                <Play /> Contoh
              </Button>
              <Button onClick={() => genAll.mutate(true)} loading={genAll.isPending} disabled={!effectiveVoice || !ws.scenes.length} data-testid="generate-all-voice">
                <Wand2 /> Buat semua yang belum ada
              </Button>
            </div>
          ) : (
            <div className="grid gap-2 text-sm">
              <p>
                Provider text-to-speech (ElevenLabs atau OpenAI) belum disetel di server, jadi suara AI belum bisa dibuat. Anda tetap bisa <strong>mengunggah rekaman sendiri</strong> per scene.
              </p>
              <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-warning">
                <FlaskConical className="mt-0.5 size-4 shrink-0" />
                Tombol “Dengar DEMO” memakai suara bawaan browser hanya untuk mendengar naskah. Suara ini TIDAK disimpan dan TIDAK masuk ke video.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <ol className="grid gap-3" data-testid="voice-list">
        {ws.scenes.map((scene, i) => (
          <VoiceRow
            key={scene.id}
            scene={scene}
            index={i}
            vo={ws.voiceovers.find((v) => v.sceneId === scene.id) ?? null}
            audioUrl={ws.assets.find((a) => a.id === ws.voiceovers.find((v) => v.sceneId === scene.id)?.assetId)?.url ?? null}
            durationMs={ws.assets.find((a) => a.id === ws.voiceovers.find((v) => v.sceneId === scene.id)?.assetId)?.durationMs ?? null}
            connected={connected}
            language={language}
            generating={genOne.isPending && genOne.variables === scene.id}
            onGenerate={() => genOne.mutate(scene.id)}
            onPick={() => setPicking(scene)}
            onUploaded={(assetId) => attach.mutate({ sceneId: scene.id, assetId })}
            onRemove={() => remove.mutate(scene.id)}
            onVolume={(volume) => setVolume.mutate({ sceneId: scene.id, volume })}
            projectId={projectId}
          />
        ))}
      </ol>
      {ws.scenes.length === 0 ? <p className="text-sm text-muted-foreground">Buat naskah terlebih dahulu.</p> : null}

      <AssetPicker
        open={picking !== null}
        onOpenChange={(o) => !o && setPicking(null)}
        kind="audio"
        assets={ws.assets}
        projectId={projectId}
        onPick={(a) => picking && attach.mutate({ sceneId: picking.id, assetId: a.id })}
        onChanged={() => void refresh()}
      />
      <NextStep to="subtitles" label="Lanjut ke Subtitle" />
    </div>
  );
}

function VoiceRow(props: {
  scene: Scene;
  index: number;
  vo: Voiceover | null;
  audioUrl: string | null;
  durationMs: number | null;
  connected: boolean;
  language: string;
  generating: boolean;
  onGenerate: () => void;
  onPick: () => void;
  onUploaded: (assetId: string) => void;
  onRemove: () => void;
  onVolume: (v: number) => void;
  projectId: string;
}) {
  const { scene, vo, index } = props;
  const [volume, setVolume] = useState(vo?.volume ?? 1);
  const [speaking, setSpeaking] = useState(false);
  const hasNarration = scene.narration.trim().length > 0;
  useEffect(() => () => void (speaking && window.speechSynthesis?.cancel()), [speaking]);

  const demoSpeak = () => {
    if (!("speechSynthesis" in window)) return toast.error("Browser ini tidak mendukung suara bawaan.");
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(scene.narration);
    u.lang = props.language === "en" ? "en-US" : "id-ID";
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  };

  return (
    <li>
      <Card className="p-4" data-testid="voice-row">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-ink text-xs font-bold text-ink-foreground">{index + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{scene.title}</p>
              {vo?.status === "ready" ? (
                vo.source === "upload" ? <Badge variant="outline"><Mic /> Rekaman unggahan</Badge> : <SourceBadge provider={vo.provider} />
              ) : vo?.status === "failed" ? (
                <Badge variant="destructive" title={vo.error ?? undefined}>
                  <AlertTriangle /> Gagal
                </Badge>
              ) : (
                <Badge variant="outline">Belum ada suara</Badge>
              )}
              {props.durationMs ? <span className="text-xs text-muted-foreground">{formatDuration(props.durationMs / 1000)}</span> : null}
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{hasNarration ? scene.narration : <em>Narasi kosong — isi di langkah Naskah.</em>}</p>
            {vo?.status === "failed" && vo.error ? <p className="mt-1 text-xs text-destructive">{vo.error}</p> : null}
            {props.audioUrl && vo?.status === "ready" ? (
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <audio controls preload="none" src={props.audioUrl} className="h-9 max-w-full" aria-label={`Voice-over scene ${index + 1}`} />
                <div className="flex w-44 items-center gap-2">
                  <Volume2 className="size-4 text-muted-foreground" />
                  <SliderField id={`vol-${scene.id}`} label="Volume" value={volume} min={0} max={1} step={0.05} onChange={setVolume} format={(v) => `${Math.round(v * 100)}%`} className="flex-1" />
                </div>
                {volume !== vo.volume ? (
                  <Button size="sm" variant="secondary" onClick={() => props.onVolume(volume)}>
                    Simpan volume
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {props.connected ? (
              <Button size="sm" variant="outline" onClick={props.onGenerate} loading={props.generating} disabled={!hasNarration}>
                <AudioLines /> {vo?.status === "ready" ? "Buat ulang" : "Buat suara"}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={demoSpeak} disabled={!hasNarration} title="Suara browser, tidak disimpan">
                {speaking ? <Square /> : <FlaskConical />} {speaking ? "Stop" : "Dengar DEMO"}
              </Button>
            )}
            <UploadButton kind="audio" projectId={props.projectId} onUploaded={(a) => props.onUploaded(a.id)} label="Unggah" testId={`upload-voice-${index}`} />
            <Button size="sm" variant="outline" onClick={props.onPick}>
              <Library /> Pustaka
            </Button>
            {vo ? (
              <Button size="icon" variant="ghost" onClick={props.onRemove} aria-label="Hapus voice-over" className="hover:text-destructive">
                <Trash2 />
              </Button>
            ) : null}
          </div>
        </div>
      </Card>
    </li>
  );
}
