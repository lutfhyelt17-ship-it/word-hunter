import "server-only";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { QUALITY_CRF, type RenderSettings } from "@/lib/schemas/media";
import type { RenderJob } from "@/lib/types";
import { buildVideoProps } from "@/lib/video/props";
import type { AuthContext } from "@/server/auth";
import { storeAsset } from "@/server/assets/service";
import { ApiError } from "@/server/errors";
import { absoluteUrl } from "@/server/storage";
import { bumpStatus, loadWorkspace } from "@/server/services/workspace";

/**
 * Render MP4 di server memakai Remotion (bundle sekali, lalu renderMedia
 * dengan Chromium headless). Job dijalankan satu per satu (antrean global)
 * agar CPU/RAM server tidak habis. Progres nyata dari Remotion disimpan ke
 * tabel render_jobs; file hasil disimpan sebagai aset (source "render").
 *
 * Catatan: butuh server Node yang berjalan lama (bukan serverless).
 */

const COMPOSITION_ID = "NaqraaVideo";

interface Active {
  projectId: string;
  cancel: () => void;
  cancelled: boolean;
}

interface RenderState {
  active: Map<string, Active>;
  queue: Promise<unknown>;
  bundle?: Promise<string>;
}
const g = globalThis as typeof globalThis & { __naqraaRender?: RenderState };
const state: RenderState = (g.__naqraaRender ??= { active: new Map(), queue: Promise.resolve() });

export async function isRenderActive(projectId: string) {
  return [...state.active.values()].some((a) => a.projectId === projectId);
}

export function isJobTracked(jobId: string) {
  return state.active.has(jobId);
}

function bundleOnce(): Promise<string> {
  state.bundle ??= (async () => {
    const { bundle } = await import("@remotion/bundler");
    const root = process.cwd();
    return bundle({
      entryPoint: path.join(root, "src/remotion/index.ts"),
      // Bundle dibuat sekali per proses server; cache webpack dimatikan agar tidak memakai kode lama.
      enableCaching: false,
      webpackOverride: (config) => ({
        ...config,
        resolve: { ...config.resolve, alias: { ...(config.resolve?.alias ?? {}), "@": path.join(root, "src") } },
      }),
    });
  })().catch((err) => {
    state.bundle = undefined; // izinkan percobaan ulang
    throw err;
  });
  return state.bundle;
}

/** Origin internal agar Chromium renderer bisa mengambil file lokal (/api/files). */
function internalOrigin(requestOrigin: string) {
  return process.env.NAQRAA_INTERNAL_ORIGIN || (process.env.PORT ? `http://127.0.0.1:${process.env.PORT}` : requestOrigin);
}

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/cancel/i.test(msg)) return "Render dibatalkan.";
  if (/Error loading (image|audio|video)|Failed to load resource/i.test(msg)) return "Salah satu file gambar/audio tidak bisa dimuat saat render. Periksa aset proyek lalu coba lagi.";
  if (/Failed to launch|executable|browser was not found|Could not find.*(chrom|browser)/i.test(msg)) return "Chromium untuk render tidak tersedia di server. Admin perlu menyetel NAQRAA_CHROMIUM_PATH.";
  if (/delayRender|timeout/i.test(msg)) return "Render melebihi batas waktu saat memuat aset (gambar/audio/font). Periksa koneksi server lalu coba lagi.";
  if (/ENOSPC/i.test(msg)) return "Ruang disk server penuh.";
  if (err instanceof ApiError) return err.message;
  return "Render gagal karena kesalahan tak terduga. Coba lagi.";
}

export async function startRender(ctx: AuthContext, projectId: string, settings: RenderSettings, requestOrigin: string): Promise<RenderJob> {
  const ws = await loadWorkspace(ctx, projectId);
  if (!ws.scenes.length) throw new ApiError(422, "no_scenes", "Proyek belum memiliki scene untuk dirender.");
  if (await isRenderActive(projectId)) throw new ApiError(409, "render_running", "Proyek ini sedang dirender. Tunggu sampai selesai atau batalkan.");

  const job = await ctx.db.renderJobs.insert({
    projectId,
    status: "queued",
    progress: 0,
    settings,
    outputAssetId: null,
    error: null,
    startedAt: null,
    finishedAt: null,
  });

  let cancelFn: (() => void) | null = null;
  const active: Active = {
    projectId,
    cancelled: false,
    cancel: () => {
      active.cancelled = true;
      cancelFn?.();
    },
  };
  state.active.set(job.id, active);

  const origin = internalOrigin(requestOrigin);
  const run = async () => {
    const tmp = path.join(os.tmpdir(), `naqraa-${job.id}.mp4`);
    try {
      if (active.cancelled) throw new Error("cancelled");
      await ctx.db.renderJobs.update(job.id, { status: "rendering", startedAt: new Date().toISOString(), progress: 0 });
      await bumpStatus(ctx, ws.project, "rendering");
      // Ambil ulang workspace agar URL bertanda tangan masih segar saat job dimulai.
      const fresh = await loadWorkspace(ctx, projectId);
      const inputProps = buildVideoProps(fresh, {
        resolution: settings.resolution,
        fps: settings.fps,
        subtitles: settings.subtitles,
        watermark: settings.watermark,
        mapUrl: (u) => absoluteUrl(u, origin),
      });
      const { renderMedia, selectComposition, makeCancelSignal } = await import("@remotion/renderer");
      const serveUrl = await bundleOnce();
      const browserExecutable = process.env.NAQRAA_CHROMIUM_PATH || null;
      const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps, browserExecutable, logLevel: "error" });
      const { cancelSignal, cancel } = makeCancelSignal();
      cancelFn = cancel;
      if (active.cancelled) cancel();
      let last = 0;
      await renderMedia({
        composition,
        serveUrl,
        codec: "h264",
        crf: QUALITY_CRF[settings.quality],
        outputLocation: tmp,
        inputProps,
        browserExecutable,
        cancelSignal,
        logLevel: "error",
        concurrency: Math.max(1, Math.min(4, Math.floor(os.cpus().length / 2))),
        timeoutInMilliseconds: 60_000,
        onProgress: ({ progress }) => {
          const now = Date.now();
          if (now - last > 1000) {
            last = now;
            // 95% untuk render; 5% terakhir untuk menyimpan file.
            void ctx.db.renderJobs.update(job.id, { progress: Math.min(0.95, progress * 0.95) }).catch(() => undefined);
          }
        },
      });
      const data = new Uint8Array(await fs.readFile(tmp));
      const asset = await storeAsset(ctx, {
        projectId,
        data,
        name: `${fresh.project.title}.mp4`,
        source: "render",
        provider: "remotion-local",
        accept: ["video"],
        trusted: true,
      });
      await ctx.db.renderJobs.update(job.id, { status: "succeeded", progress: 1, outputAssetId: asset.id, finishedAt: new Date().toISOString() });
      await bumpStatus(ctx, fresh.project, "done");
    } catch (err) {
      const cancelled = active.cancelled;
      if (!cancelled) console.error(`[render] job ${job.id} gagal:`, err instanceof Error ? err.message.slice(0, 500) : String(err));
      await ctx.db.renderJobs
        .update(job.id, { status: cancelled ? "cancelled" : "failed", error: cancelled ? "Render dibatalkan." : friendlyError(err), finishedAt: new Date().toISOString() })
        .catch(() => undefined);
    } finally {
      state.active.delete(job.id);
      await fs.rm(tmp, { force: true }).catch(() => undefined);
    }
  };

  state.queue = state.queue.then(run, run);
  return job;
}

export async function cancelRender(ctx: AuthContext, job: RenderJob) {
  const active = state.active.get(job.id);
  if (active) {
    active.cancel();
    return;
  }
  if (job.status === "queued" || job.status === "rendering") {
    await ctx.db.renderJobs.update(job.id, { status: "cancelled", error: "Render dibatalkan.", finishedAt: new Date().toISOString() });
  }
}

/** Job "queued/rendering" yang tidak dilacak proses ini = terputus (server restart). */
export async function reconcileJob(ctx: AuthContext, job: RenderJob): Promise<RenderJob> {
  if ((job.status === "queued" || job.status === "rendering") && !isJobTracked(job.id)) {
    return (
      (await ctx.db.renderJobs.update(job.id, {
        status: "failed",
        error: "Render terhenti karena server dimulai ulang. Silakan render ulang.",
        finishedAt: new Date().toISOString(),
      })) ?? job
    );
  }
  return job;
}
