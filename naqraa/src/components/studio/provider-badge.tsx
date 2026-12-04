import { FlaskConical, PlugZap, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** Label asal konten: DEMO (template, bukan AI) atau nama provider AI. */
export function SourceBadge({ provider, isDemo }: { provider: string | null | undefined; isDemo?: boolean }) {
  if (!provider) return null;
  if (isDemo || provider === "demo") {
    return (
      <Badge variant="demo" title="Dibuat dari template DEMO, bukan oleh AI. Hubungkan provider AI di Pengaturan untuk hasil sungguhan.">
        <FlaskConical /> Demo · template
      </Badge>
    );
  }
  if (provider === "manual") return <Badge variant="outline">Manual</Badge>;
  return (
    <Badge variant="primary" title={`Dibuat oleh provider ${provider}`}>
      <Sparkles /> AI · {provider}
    </Badge>
  );
}

/** Status provider untuk tombol fitur AI. */
export function NotConnectedBadge({ label = "Belum terhubung" }: { label?: string }) {
  return (
    <Badge variant="outline" title="Admin perlu menyetel API key provider di server. Lihat Pengaturan → Integrasi.">
      <PlugZap /> {label}
    </Badge>
  );
}
