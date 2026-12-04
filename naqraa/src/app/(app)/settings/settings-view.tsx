"use client";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, AudioLines, CheckCircle2, CircleDashed, Database, Film, Image as ImageIcon, Mic, Type } from "lucide-react";
import type { ProviderKind, ProviderStatus, SystemStatus } from "@/lib/types";
import { api, errorMessage } from "@/lib/api-client";
import { useSession } from "@/hooks/use-session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ICONS: Record<ProviderKind, typeof Type> = { text: Type, image: ImageIcon, tts: AudioLines, stt: Mic, render: Film };

function StateBadge({ state }: { state: ProviderStatus["state"] | "supabase" | "local" | "unconfigured" }) {
  switch (state) {
    case "connected":
    case "supabase":
      return (
        <Badge variant="success">
          <CheckCircle2 /> Terhubung
        </Badge>
      );
    case "demo":
      return <Badge variant="demo">Demo</Badge>;
    case "local":
      return <Badge variant="warning">Mode Lokal</Badge>;
    default:
      return (
        <Badge variant="outline">
          <CircleDashed /> Belum terhubung
        </Badge>
      );
  }
}

export function SettingsView() {
  const session = useSession();
  const status = useQuery({ queryKey: ["system-status"], queryFn: () => api<SystemStatus>("/api/system/status") });

  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Integrasi & Pengaturan</h1>
        <p className="mt-1 text-muted-foreground">Status layanan yang dipakai Naqraa. Kunci API hanya disimpan di server sebagai environment variable dan tidak pernah ditampilkan.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Akun</CardTitle>
        </CardHeader>
        <CardContent>
          {session.data ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Nama</dt>
                <dd className="font-medium">{session.data.user.displayName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="font-medium">{session.data.user.email}</dd>
              </div>
            </dl>
          ) : (
            <Skeleton className="h-10" />
          )}
        </CardContent>
      </Card>

      {status.isPending ? (
        <Skeleton className="h-80" />
      ) : status.isError ? (
        <Card role="alert" className="p-6 text-center">
          <AlertTriangle className="mx-auto size-6 text-destructive" />
          <p className="mt-2 font-semibold">Gagal memuat status integrasi</p>
          <p className="text-sm text-muted-foreground">{errorMessage(status.error)}</p>
          <Button variant="outline" className="mt-4" onClick={() => status.refetch()}>
            Coba lagi
          </Button>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2">
                  <Database className="size-4" /> Database, Auth & Storage
                </CardTitle>
                <StateBadge state={status.data.backend} />
              </div>
              <CardDescription>{status.data.backendDetail}</CardDescription>
            </CardHeader>
            {status.data.backend !== "supabase" && (
              <CardContent>
                <p className="text-sm">
                  Setel <code className="rounded bg-muted px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, jalankan migrasi di{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase/migrations</code>, lalu restart server. Panduan: INTEGRATIONS.md.
                </p>
              </CardContent>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Provider AI & render</CardTitle>
              <CardDescription>Provider dapat diganti tanpa mengubah aplikasi. Tanpa provider, fitur terkait ditandai “Belum terhubung” — tidak ada hasil palsu.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y rounded-lg border" data-testid="provider-list">
                {status.data.providers.map((p) => {
                  const Icon = ICONS[p.kind];
                  return (
                    <li key={p.kind} className="flex flex-wrap items-start gap-4 p-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{p.label}</p>
                        <p className="text-sm text-muted-foreground">{p.detail}</p>
                        {p.envVars.length > 0 && (
                          <p className="mt-1.5 flex flex-wrap gap-1">
                            {p.envVars.map((v) => (
                              <code key={v} className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                                {v}
                              </code>
                            ))}
                          </p>
                        )}
                      </div>
                      <StateBadge state={p.state} />
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
