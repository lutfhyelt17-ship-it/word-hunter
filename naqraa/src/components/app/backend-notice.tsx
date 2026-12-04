import { HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pemberitahuan jujur bahwa aplikasi berjalan dalam Mode Lokal (bukan Supabase). */
export function BackendModeNotice({ className }: { className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-lg border border-warning/30 bg-warning-soft p-3 text-xs text-warning", className)}>
      <HardDrive className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong className="font-bold">Mode Lokal.</strong> Akun dan proyek disimpan di server ini (file JSON) untuk pengembangan. Hubungkan Supabase untuk
        penggunaan produksi.
      </p>
    </div>
  );
}
