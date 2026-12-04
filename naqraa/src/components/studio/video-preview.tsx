"use client";
import dynamic from "next/dynamic";
import { forwardRef, useMemo } from "react";
import type { PlayerRef } from "@remotion/player";
import { buildVideoProps, propsTimeline, type BuildOptions, type VideoProps } from "@/lib/video/props";
import type { Workspace } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const PlayerHost = dynamic(() => import("./player-host").then((m) => m.PlayerHost), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

/**
 * Preview video di browser memakai komposisi yang sama dengan render MP4.
 * Preview dapat berbeda sedikit dari MP4 (mis. pemutaran audio browser),
 * tetapi tata letak, waktu, dan animasi berasal dari kode yang sama.
 */
export const VideoPreview = forwardRef<PlayerRef, { ws: Workspace; options?: BuildOptions; props?: VideoProps; className?: string; maxHeight?: string }>(function VideoPreview(
  { ws, options, props, className, maxHeight = "70vh" },
  ref,
) {
  const inputProps = useMemo(() => props ?? buildVideoProps(ws, options), [props, ws, options]);
  const timeline = useMemo(() => propsTimeline(inputProps), [inputProps]);
  const aspect = `${inputProps.width} / ${inputProps.height}`;
  return (
    <div
      className={cn("relative mx-auto overflow-hidden rounded-xl bg-ink shadow-sm", className)}
      // Lebar menyesuaikan agar rasio tetap benar walau tinggi dibatasi.
      style={{ aspectRatio: aspect, width: `min(100%, calc(${maxHeight} * ${inputProps.width / inputProps.height}))` }}
    >
      {ws.scenes.length === 0 ? (
        <div className="flex size-full items-center justify-center p-6 text-center text-sm text-ink-muted">Belum ada scene untuk dipreview.</div>
      ) : (
        <PlayerHost ref={ref} inputProps={inputProps} durationInFrames={timeline.durationInFrames} />
      )}
    </div>
  );
});
