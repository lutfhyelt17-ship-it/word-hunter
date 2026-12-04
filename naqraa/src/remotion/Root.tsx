import React from "react";
import { Composition, type CalculateMetadataFunction } from "remotion";
import { propsTimeline, type VideoProps } from "@/lib/video/props";
import { NaqraaVideo } from "./NaqraaVideo";

export const COMPOSITION_ID = "NaqraaVideo";

const defaultProps: VideoProps = {
  width: 1080,
  height: 1920,
  fps: 30,
  styleId: "minimal-2d",
  scenes: [],
  brand: null,
  music: null,
  voiceVolume: 1,
  subtitles: null,
};

const calculateMetadata: CalculateMetadataFunction<VideoProps> = ({ props }) => ({
  durationInFrames: propsTimeline(props).durationInFrames,
  fps: props.fps,
  width: props.width,
  height: props.height,
});

export const RemotionRoot: React.FC = () => (
  <Composition
    id={COMPOSITION_ID}
    component={NaqraaVideo}
    durationInFrames={30}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={defaultProps}
    calculateMetadata={calculateMetadata}
  />
);
