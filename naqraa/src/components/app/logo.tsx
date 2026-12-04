import { cn } from "@/lib/utils";

/** Logo Naqraa: bingkai frame video dengan huruf N yang diagonalnya menjadi garis gerak. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="naqraa-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF7A45" />
          <stop offset="1" stopColor="#FF3D5A" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#naqraa-g)" />
      <path d="M12 28V12l16 16V12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="31" cy="9" r="2.4" fill="#FFE3D6" />
    </svg>
  );
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-none">
        <span className={cn("block text-lg font-extrabold tracking-tight", tone === "light" ? "text-white" : "text-foreground")}>Naqraa</span>
        <span className={cn("block text-[10px] font-semibold uppercase tracking-[0.14em]", tone === "light" ? "text-ink-muted" : "text-muted-foreground")}>
          AI Motion Video Studio
        </span>
      </span>
    </span>
  );
}
