import React from "react";
import { AbsoluteFill, Easing, Html5Audio, Img, Sequence, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { getVisualStyle, type VisualStylePreset } from "@/lib/config/visual-styles";
import type { Layer } from "@/lib/schemas/media";
import { cueWords } from "@/lib/subtitles";
import { propsTimeline, type VideoProps, type VideoScene } from "@/lib/video/props";
import type { TimelineEntry } from "@/lib/video/timeline";
import { fontStack } from "./fonts";

/**
 * Komposisi utama Naqraa. Murni fungsi dari props (VideoProps) + frame,
 * sehingga preview Player dan render MP4 identik.
 */

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const NaqraaVideo: React.FC<VideoProps> = (props) => {
  const style = getVisualStyle(props.styleId);
  const timeline = propsTimeline(props);
  const headingFont = fontStack(props.brand?.fontFamily ?? style.typography.heading);
  const subtitleFont = props.subtitles ? fontStack(props.subtitles.style.fontFamily) : headingFont;

  return (
    <AbsoluteFill style={{ backgroundColor: style.palette.background, fontFamily: headingFont }}>
      {timeline.entries.map((entry, i) => {
        const scene = props.scenes[i];
        return (
          <Sequence key={scene.id} from={entry.from} durationInFrames={entry.durationInFrames} name={scene.title || `Scene ${i + 1}`}>
            <SceneView scene={scene} entry={entry} style={style} props={props} font={headingFont} />
          </Sequence>
        );
      })}
      {props.music ? <Html5Audio src={props.music.url} volume={props.music.volume} loop /> : null}
      {props.subtitles ? <Subtitles subtitles={props.subtitles} font={subtitleFont} /> : null}
      {props.brand ? <BrandOverlay brand={props.brand} /> : null}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- scene ----

const SceneView: React.FC<{ scene: VideoScene; entry: TimelineEntry; style: VisualStylePreset; props: VideoProps; font: string }> = ({ scene, entry, style, props, font }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = entry.transitionInFrames;
  const p = t > 0 ? interpolate(frame, [0, t], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 1;

  let container: React.CSSProperties = {};
  switch (t > 0 ? scene.transitionIn : "cut") {
    case "fade":
      container = { opacity: p };
      break;
    case "slide":
      container = { transform: `translateX(${(1 - p) * 100}%)` };
      break;
    case "wipe":
      container = { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
      break;
    case "zoom":
      container = { opacity: p, transform: `scale(${1.25 - 0.25 * p})` };
      break;
    case "paper":
      container = { transform: `translateY(${(1 - p) * 110}%) rotate(${(1 - p) * -6}deg)`, boxShadow: `0 ${20 * (1 - p)}px 60px rgba(0,0,0,${0.35 * (1 - p)})` };
      break;
  }

  const sceneFrames = entry.durationInFrames;
  const hasImage = Boolean(scene.image);
  const voiceStart = t; // voice mulai setelah transisi masuk selesai

  return (
    <AbsoluteFill style={{ overflow: "hidden", ...container }}>
      <Background scene={scene} style={style} frame={frame} total={sceneFrames} width={width} height={height} />
      {scene.motion.layers.map((layer) => (
        <LayerView key={layer.id} layer={layer} scene={scene} style={style} frame={frame} total={sceneFrames} height={height} font={font} onImage={hasImage} />
      ))}
      {scene.voice ? (
        <Sequence from={voiceStart} layout="none" name="Voice-over">
          <Html5Audio src={scene.voice.url} volume={scene.voice.volume * props.voiceVolume} />
        </Sequence>
      ) : null}
      {scene.sfx ? (
        <Sequence from={Math.round((scene.sfx.offsetMs / 1000) * props.fps)} layout="none" name="SFX">
          <Html5Audio src={scene.sfx.url} volume={scene.sfx.volume} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

const Background: React.FC<{ scene: VideoScene; style: VisualStylePreset; frame: number; total: number; width: number; height: number }> = ({ scene, style, frame, total, width, height }) => {
  const { background, camera, decorations } = scene.motion;
  const k = interpolate(frame, [0, Math.max(1, total)], [0, 1], clamp);
  const amt = camera.intensity * (style.motion.cameraZoom - 1 + 0.08);
  let transform = "none";
  switch (camera.kind) {
    case "zoom-in":
      transform = `scale(${1 + amt * k})`;
      break;
    case "zoom-out":
      transform = `scale(${1 + amt * (1 - k)})`;
      break;
    case "pan-left":
      transform = `scale(${1 + amt}) translateX(${(0.5 - k) * amt * 90}%)`;
      break;
    case "pan-right":
      transform = `scale(${1 + amt}) translateX(${(k - 0.5) * amt * 90}%)`;
      break;
    case "pan-up":
      transform = `scale(${1 + amt}) translateY(${(0.5 - k) * amt * 90}%)`;
      break;
    case "pan-down":
      transform = `scale(${1 + amt}) translateY(${(k - 0.5) * amt * 90}%)`;
      break;
  }
  const bgColor = background.kind === "color" ? background.color : style.palette.background;
  const img = scene.image;
  return (
    <AbsoluteFill style={{ backgroundColor: bgColor }}>
      {background.kind !== "color" ? <Texture style={style} /> : null}
      {(!img || decorations) && background.kind !== "color" ? <Decorations style={style} frame={frame} seed={scene.id} width={width} height={height} subtle={Boolean(img)} /> : null}
      {img ? (
        <AbsoluteFill style={{ transform, transformOrigin: `${img.focalX * 100}% ${img.focalY * 100}%` }}>
          {img.crop ? (
            <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
              <Img
                src={img.url}
                style={{
                  position: "absolute",
                  width: `${100 / img.crop.width}%`,
                  height: `${100 / img.crop.height}%`,
                  left: `${(-img.crop.x / img.crop.width) * 100}%`,
                  top: `${(-img.crop.y / img.crop.height) * 100}%`,
                  objectFit: "fill",
                }}
              />
            </div>
          ) : (
            <Img src={img.url} style={{ width: "100%", height: "100%", objectFit: img.fit, objectPosition: `${img.focalX * 100}% ${img.focalY * 100}%` }} />
          )}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const Texture: React.FC<{ style: VisualStylePreset }> = ({ style }) => {
  const c = style.palette.text;
  const map: Record<VisualStylePreset["texture"], React.CSSProperties | null> = {
    none: null,
    grid: { backgroundImage: `linear-gradient(${c}14 1px, transparent 1px), linear-gradient(90deg, ${c}14 1px, transparent 1px)`, backgroundSize: "6% 6%" },
    paper: { backgroundImage: `radial-gradient(${c}10 1px, transparent 1px)`, backgroundSize: "0.6% 0.6%" },
    noise: { backgroundImage: `radial-gradient(${c}0c 1px, transparent 1.5px)`, backgroundSize: "0.9% 0.9%" },
    scanline: { backgroundImage: `repeating-linear-gradient(0deg, ${c}10 0, ${c}10 2px, transparent 2px, transparent 6px)` },
  };
  const s = map[style.texture];
  return s ? <AbsoluteFill style={s} /> : null;
};

/** Bentuk dekoratif bergerak, warna dari palet gaya visual. */
const Decorations: React.FC<{ style: VisualStylePreset; frame: number; seed: string; width: number; height: number; subtle: boolean }> = ({ style, frame, seed, width, height, subtle }) => {
  const colors = [style.palette.primary, style.palette.accent, style.palette.surface];
  const base = Math.min(width, height);
  return (
    <AbsoluteFill style={{ opacity: subtle ? 0.25 : 0.9 }}>
      {Array.from({ length: 5 }, (_, i) => {
        const r = (n: number) => random(`${seed}-${i}-${n}`);
        const size = base * (0.12 + r(1) * 0.3);
        const x = r(2) * width - size / 2;
        const y = r(3) * height - size / 2;
        const drift = Math.sin((frame / 30) * (0.4 + r(4) * 0.6) + r(5) * 6) * base * 0.02 * (0.5 + style.motion.energy);
        const shape = Math.floor(r(6) * 3);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y + drift,
              width: size,
              height: size,
              backgroundColor: colors[i % colors.length],
              borderRadius: shape === 0 ? "50%" : shape === 1 ? base * 0.03 : "50% 50% 8% 50%",
              transform: `rotate(${r(7) * 360 + frame * 0.2 * style.motion.energy}deg)`,
              opacity: 0.18 + r(8) * 0.25,
              boxShadow: style.texture === "paper" ? "0 10px 24px rgba(0,0,0,0.18)" : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------- layers ----

const LayerView: React.FC<{ layer: Layer; scene: VideoScene; style: VisualStylePreset; frame: number; total: number; height: number; font: string; onImage: boolean }> = ({ layer, scene, style, frame, total, height, font, onImage }) => {
  const { fps } = useVideoConfig();
  const ms = (v: number) => Math.round((v / 1000) * fps);
  const start = ms(layer.enter.delayMs);
  const inDur = Math.max(1, ms(layer.enter.durationMs));
  const outDur = layer.exit.kind === "cut" ? 0 : Math.max(1, ms(layer.exit.durationMs));
  const local = frame - start;
  if (local < 0) return null;

  const pin = interpolate(local, [0, inDur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pout = outDur ? interpolate(frame, [total - outDur, total], [0, 1], clamp) : 0;

  let opacity = layer.opacity;
  let tx = 0;
  let ty = 0;
  let scale = layer.scale;
  let rot = layer.rotation;
  let clip: string | undefined;
  let text = layer.bind === "onScreenText" ? scene.onScreenText : layer.text;

  switch (layer.enter.kind) {
    case "fade-up":
      opacity *= pin;
      ty += (1 - pin) * 6;
      break;
    case "pop": {
      const s = spring({ frame: local, fps, config: { damping: 12, stiffness: 180 } });
      scale *= 0.4 + 0.6 * s;
      opacity *= Math.min(1, s * 1.5);
      break;
    }
    case "typewriter":
      text = text.slice(0, Math.round(text.length * pin));
      break;
    case "slide":
      opacity *= pin;
      tx -= (1 - pin) * 30;
      break;
    case "draw":
      clip = `inset(0 ${(1 - pin) * 100}% 0 0)`;
      break;
    case "glitch":
      if (local < inDur) {
        tx += (random(`g${local}`) - 0.5) * 3;
        opacity *= random(`o${local}`) > 0.25 ? 1 : 0.2;
      }
      break;
  }

  switch (layer.exit.kind) {
    case "fade":
      opacity *= 1 - pout;
      break;
    case "zoom":
      scale *= 1 + pout * 0.4;
      opacity *= 1 - pout;
      break;
    case "slide":
      tx += pout * 40;
      opacity *= 1 - pout;
      break;
  }

  const sec = frame / fps;
  switch (layer.emphasis) {
    case "pulse":
      scale *= 1 + Math.sin(sec * Math.PI * 2 * 0.8) * 0.04;
      break;
    case "float":
      ty += Math.sin(sec * Math.PI * 2 * 0.4) * 1.2;
      break;
    case "shake":
      rot += Math.sin(sec * 40) * (Math.floor(sec * 1.5) % 2 === 0 ? 2 : 0);
      break;
  }

  const common: React.CSSProperties = {
    position: "absolute",
    left: `${layer.x * 100}%`,
    top: `${layer.y * 100}%`,
    width: `${layer.width * 100}%`,
    transform: `translate(-50%, -50%) translate(${tx}%, ${ty}%) scale(${scale}) rotate(${rot}deg)`,
    opacity,
    clipPath: clip,
  };

  if (layer.type === "image") {
    const url = scene.layerImages[layer.id];
    return url ? <Img src={url} style={{ ...common, height: "auto" }} /> : null;
  }
  if (!text.trim()) return null;

  const color = layer.color ?? (onImage && !layer.box ? "#FFFFFF" : style.palette.text);
  const highlight = layer.emphasis === "highlight" ? interpolate(local, [inDur, inDur + ms(500)], [0, 100], clamp) : 0;
  return (
    <div style={{ ...common, textAlign: layer.align }}>
      <span
        style={{
          display: "inline",
          fontFamily: font,
          fontSize: layer.fontSize * height,
          fontWeight: layer.fontWeight,
          lineHeight: 1.15,
          color,
          textTransform: style.typography.uppercase ? "uppercase" : "none",
          textShadow: onImage && !layer.box ? "0 4px 18px rgba(0,0,0,0.55)" : undefined,
          backgroundColor: layer.box ? style.palette.surface : undefined,
          backgroundImage: highlight ? `linear-gradient(transparent 60%, ${style.palette.primary}AA 60%)` : undefined,
          backgroundSize: highlight ? `${highlight}% 100%` : undefined,
          backgroundRepeat: "no-repeat",
          padding: layer.box ? `${0.2 * layer.fontSize * height}px ${0.4 * layer.fontSize * height}px` : undefined,
          borderRadius: layer.box ? 0.15 * layer.fontSize * height : undefined,
          boxDecorationBreak: "clone",
          WebkitBoxDecorationBreak: "clone",
          whiteSpace: "pre-wrap",
        }}
      >
        {text}
      </span>
    </div>
  );
};

// ------------------------------------------------------------ subtitles ----

const Subtitles: React.FC<{ subtitles: NonNullable<VideoProps["subtitles"]>; font: string }> = ({ subtitles, font }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const nowMs = (frame / fps) * 1000;
  const cue = subtitles.cues.find((c) => nowMs >= c.startMs && nowMs < c.endMs);
  if (!cue) return null;
  const s = subtitles.style;
  const localFrame = Math.round(((nowMs - cue.startMs) / 1000) * fps);
  let opacity = 1;
  let scale = 1;
  if (s.animation === "fade") opacity = interpolate(localFrame, [0, Math.round(fps * 0.15)], [0, 1], clamp);
  if (s.animation === "pop") scale = 0.85 + 0.15 * spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 220 } });
  const words = cueWords(cue.text);
  const progress = (nowMs - cue.startMs) / Math.max(1, cue.endMs - cue.startMs);
  const activeWord = s.animation === "karaoke" ? Math.floor(progress * words.length) : -1;
  const size = s.fontSize * height;
  const top = s.position === "top" ? "10%" : s.position === "center" ? "50%" : "82%";

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: "6%", right: "6%", top, transform: `translateY(-50%) scale(${scale})`, opacity, textAlign: "center" }}>
        <span
          style={{
            fontFamily: font,
            fontSize: size,
            fontWeight: 800,
            lineHeight: 1.25,
            color: s.color,
            textTransform: s.uppercase ? "uppercase" : "none",
            WebkitTextStroke: s.outlineWidth > 0 && s.background === "none" ? `${s.outlineWidth * (height / 1080)}px ${s.outlineColor}` : undefined,
            paintOrder: "stroke fill",
            backgroundColor: s.background === "box" ? `${s.backgroundColor}CC` : undefined,
            padding: s.background === "box" ? `${size * 0.15}px ${size * 0.35}px` : undefined,
            borderRadius: s.background === "box" ? size * 0.2 : undefined,
            boxDecorationBreak: "clone",
            WebkitBoxDecorationBreak: "clone",
          }}
        >
          {words.map((w, i) => {
            const hl = cue.highlights.includes(i) || i === activeWord;
            return (
              <span key={i} style={{ color: hl ? s.highlightColor : undefined }}>
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            );
          })}
        </span>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- brand ----

const BrandOverlay: React.FC<{ brand: NonNullable<VideoProps["brand"]> }> = ({ brand }) => {
  const { width, height } = useVideoConfig();
  const unit = Math.min(width, height);
  const pos: Record<string, React.CSSProperties> = {
    "top-left": { top: unit * 0.04, left: unit * 0.04 },
    "top-right": { top: unit * 0.04, right: unit * 0.04 },
    "bottom-left": { bottom: unit * 0.04, left: unit * 0.04 },
    "bottom-right": { bottom: unit * 0.04, right: unit * 0.04 },
    center: { top: "50%", left: "50%", transform: "translate(-50%, -50%)" },
  };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {brand.showLogo && brand.logoUrl ? (
        <Img src={brand.logoUrl} style={{ position: "absolute", top: unit * 0.04, left: unit * 0.04, height: unit * 0.08, width: "auto" }} />
      ) : null}
      {brand.watermark ? (
        <Img src={brand.watermark.url} style={{ position: "absolute", height: unit * 0.07, width: "auto", opacity: brand.watermark.opacity, ...pos[brand.watermark.position] }} />
      ) : null}
    </AbsoluteFill>
  );
};
