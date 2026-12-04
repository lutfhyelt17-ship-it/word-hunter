import { getVisualStyle } from "@/lib/config/visual-styles";
import type { AspectRatio } from "@/lib/config/options";
import { cn } from "@/lib/utils";

const RATIO_CLASS: Record<AspectRatio, string> = {
  "9:16": "aspect-[9/16]",
  "16:9": "aspect-video",
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
};

const TEXTURE: Record<string, string> = {
  none: "none",
  paper: "radial-gradient(rgba(0,0,0,0.05) 1px, transparent 1px)",
  grid: "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)",
  noise: "radial-gradient(rgba(0,0,0,0.06) 1px, transparent 1px)",
  scanline: "repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 4px)",
};

/**
 * Cover proyek yang dirender dari preset gaya visual (bukan gambar palsu).
 * Saat scene memiliki visual (Tahap 3), cover memakai thumbnail scene pertama.
 */
export function ProjectCover({
  title,
  styleId,
  ratio,
  thumbnailUrl,
  className,
  frame = "16:9",
}: {
  title: string;
  styleId: string;
  ratio: AspectRatio;
  thumbnailUrl?: string | null;
  className?: string;
  /** Rasio wadah; isi poster mengikuti rasio proyek di dalamnya. */
  frame?: AspectRatio;
}) {
  const s = getVisualStyle(styleId);
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-muted", RATIO_CLASS[frame], className)}>
      {thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnailUrl} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div
          className={cn("relative h-[86%] overflow-hidden rounded-md shadow-md", RATIO_CLASS[ratio])}
          style={{
            background: s.palette.background,
            backgroundImage: TEXTURE[s.texture],
            backgroundSize: s.texture === "grid" ? "14px 14px" : "6px 6px",
            maxWidth: "86%",
          }}
        >
          <div className="absolute -right-4 -top-4 size-16 rounded-full opacity-90" style={{ background: s.palette.primary }} />
          <div className="absolute -bottom-6 -left-6 size-20 rounded-full opacity-60" style={{ background: s.palette.accent }} />
          <div className="absolute inset-0 flex items-center p-[9%]">
            <p
              className="line-clamp-4 text-[clamp(9px,1.1vw,15px)] leading-tight break-words"
              style={{
                color: s.palette.text,
                fontFamily: s.typography.heading,
                fontWeight: s.typography.headingWeight,
                textTransform: s.typography.uppercase ? "uppercase" : "none",
              }}
            >
              {title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
