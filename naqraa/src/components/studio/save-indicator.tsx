import { AlertCircle, Check, Loader2 } from "lucide-react";
import type { SaveState } from "@/hooks/use-autosave";

export function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "idle") return null;
  const map = {
    pending: { icon: <Loader2 className="size-3.5 animate-spin opacity-40" />, text: "Menunggu…" },
    saving: { icon: <Loader2 className="size-3.5 animate-spin" />, text: "Menyimpan…" },
    saved: { icon: <Check className="size-3.5 text-teal" />, text: "Tersimpan" },
    error: { icon: <AlertCircle className="size-3.5 text-destructive" />, text: "Gagal menyimpan" },
  } as const;
  const m = map[state];
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {m.icon}
      {m.text}
    </span>
  );
}
