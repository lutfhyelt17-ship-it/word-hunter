"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { PROJECT_STATUSES, labelOf } from "@/lib/config/options";
import { ApiClientError, errorMessage } from "@/lib/api-client";
import { STEPS, stepHref, stepProgress } from "@/lib/steps";
import { cn, formatRelativeDate } from "@/lib/utils";
import { useRefreshWorkspace, useWorkspaceQuery } from "@/hooks/use-workspace";
import { DeleteProjectDialog, RenameProjectDialog } from "@/components/app/project-dialogs";
import { WorkspaceProvider } from "@/components/studio/workspace-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

export function ProjectShellSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-5">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-[60vh] w-full" />
    </div>
  );
}

export function ProjectShell({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaceQuery(id);
  const refresh = useRefreshWorkspace(id);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (ws.isPending) return <ProjectShellSkeleton />;
  if (ws.isError) {
    const missing = ws.error instanceof ApiClientError && ws.error.status === 404;
    return (
      <div role="alert" className="mx-auto max-w-lg rounded-xl border bg-card p-10 text-center">
        <AlertTriangle className="mx-auto size-8 text-destructive" />
        <h1 className="mt-3 text-lg font-bold">{missing ? "Proyek tidak ditemukan" : "Gagal memuat proyek"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{missing ? "Proyek mungkin sudah dihapus atau bukan milik akun ini." : errorMessage(ws.error)}</p>
        <div className="mt-5 flex justify-center gap-2">
          {!missing && (
            <Button variant="outline" onClick={() => ws.refetch()}>
              Coba lagi
            </Button>
          )}
          <Button asChild>
            <Link href="/dashboard">Kembali ke dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const data = ws.data;
  const p = data.project;
  const progress = stepProgress(data);
  const base = `/projects/${id}`;
  const current = STEPS.find((s) => (s.slug ? pathname.startsWith(`${base}/${s.slug}`) : pathname === base)) ?? STEPS[0];

  return (
    <WorkspaceProvider value={{ ws: data, projectId: id, refresh }}>
      <div className="mx-auto max-w-7xl">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold tracking-tight break-words sm:text-2xl" data-testid="workspace-title">
              {p.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="primary">{labelOf(PROJECT_STATUSES, p.status)}</Badge>
              <span>{p.aspectRatio}</span>
              <span>
                Diubah <time dateTime={p.updatedAt}>{formatRelativeDate(p.updatedAt)}</time>
              </span>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" aria-label="Aksi proyek">
                <MoreHorizontal /> Aksi
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setRenaming(true)}>
                <Pencil /> Ubah nama
              </DropdownMenuItem>
              <DropdownMenuItem destructive onSelect={() => setDeleting(true)}>
                <Trash2 /> Hapus proyek
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <nav aria-label="Langkah produksi" className="-mx-1 mt-4 overflow-x-auto pb-1">
          <ol className="flex min-w-max gap-1 px-1">
            {STEPS.map((s, i) => {
              const active = s.key === current.key;
              const done = progress[s.key]?.done && s.key !== "overview";
              return (
                <li key={s.key}>
                  <Link
                    href={stepHref(id, s.slug)}
                    aria-current={active ? "step" : undefined}
                    data-testid={`step-${s.key}`}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                      active ? "border-primary bg-accent text-accent-foreground" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {done ? <CheckCircle2 className="size-4 text-teal" /> : <s.icon className="size-4" />}
                    <span>
                      {i > 0 ? <span className="mr-1 text-[10px] opacity-60">{i}</span> : null}
                      {s.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="mt-5">{children}</div>
      </div>
      <RenameProjectDialog project={renaming ? p : null} onOpenChange={setRenaming} onRenamed={() => refresh()} />
      <DeleteProjectDialog project={deleting ? p : null} onOpenChange={setDeleting} onDeleted={() => router.replace("/dashboard")} />
    </WorkspaceProvider>
  );
}

/** Tombol "langkah berikutnya" di bawah tiap halaman. */
export function NextStep({ to, label, disabled, hint }: { to: string; label: string; disabled?: boolean; hint?: string }) {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t pt-5">
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      {disabled ? (
        <Button disabled>{label}</Button>
      ) : (
        <Button asChild>
          <Link href={stepHref(id, to)}>{label}</Link>
        </Button>
      )}
    </div>
  );
}
