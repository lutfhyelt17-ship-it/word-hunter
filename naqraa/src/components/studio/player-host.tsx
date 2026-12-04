"use client";
import { forwardRef } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import type { VideoProps } from "@/lib/video/props";
import { NaqraaVideo } from "@/remotion/NaqraaVideo";

export const PlayerHost = forwardRef<PlayerRef, { inputProps: VideoProps; durationInFrames: number }>(function PlayerHost({ inputProps, durationInFrames }, ref) {
  return (
    <Player
      ref={ref}
      component={NaqraaVideo}
      inputProps={inputProps}
      durationInFrames={Math.max(1, durationInFrames)}
      fps={inputProps.fps}
      compositionWidth={inputProps.width}
      compositionHeight={inputProps.height}
      controls
      clickToPlay
      style={{ width: "100%", height: "100%" }}
    />
  );
});
