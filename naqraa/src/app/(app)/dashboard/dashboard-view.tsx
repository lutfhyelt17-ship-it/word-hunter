"use client";
import { useDeferredValue, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Copy, FolderOpen, MoreHorizontal, Pencil, Plus, RefreshCw, Search, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { Project } from "@/lib/types";
import { ASPECT_RATIOS, PLATFORMS, PROJECT_STATUSES, labelOf, type ProjectStatus } from "@/lib/config/options";
import { errorMessage } from "@/lib/api-client";
import { cn, formatRelativeDate } from "@/lib/utils";
import { useDuplicateProject, useProjects } from "@/hooks/use-projects";
import { useSession } from "@/hooks/use-session";
import { ProjectCover } from "@/components/app/project-cover";
import { DeleteProjectDialog, RenameProjectDialog } from "@/components/app/project-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const ALL = "all";
const STATUS_OPTIONS = [{ value: ALL, label: "Semua status" }, ...PROJECT_STATUSES];
const RATIO_OPTIONS = [{ value: ALL, label: "Semua rasio" }, ...ASPECT_RATIOS.map((r) => ({ value: r.value, label: r.value }))];
const SORT_OPTIONS = [
  { value: "updated", label: "Terakhir diubah" },
  { value: "created", label: "Terbaru dibuat" },
  { value: "title", label: "Judul A–Z" },
];

const STATUS_VARIANT: Partial<Record<ProjectStatus, "success" | "primary" | "warning">> = {
  done: "success",
  rendering: "warning",
  editing: "primary",
};

function useUrlState() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value || value === ALL) next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const reset = (keep: Record<string, string>) => {
    const next = new URLSearchParams(keep);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  return { params, set, reset };
}

export function DashboardView() {
  const { params, set, reset } = useUrlState();
  const session = useSession();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const deferredSearch = useDeferredValue(search);
  const status = params.get("status") ?? ALL;
  const ratio = params.get("ratio") ?? ALL;
  const sort = params.get("sort") ?? "updated";

  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== deferredSearch.trim()) set("q", deferredSearch.trim() || null);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferredSearch]);

  const query = {
    q: params.get("q") ?? undefined,
    status: status === ALL ? undefined : (status as ProjectStatus),
    ratio: ratio === ALL ? undefined : (ratio as Project["aspectRatio"]),
    sort: sort as "updated" | "created" | "title",
  };
  const projects = useProjects(query);
  const filtered = Boolean(query.q || query.status || query.ratio);

  const [renaming, setRenaming] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const duplicate = useDuplicateProject();

  async function onDuplicate(p: Project) {
    try {
      const copy = await duplicate.mutateAsync(p.id);
      toast.success(`Disalin sebagai “${copy.title}”.`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const firstName = session.data?.user.displayName.split(" ")[0];

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{firstName ? `Halo, ${firstName}` : "Proyek Anda"}</h1>
          <p className="mt-1 text-muted-foreground">Kelola proyek video dan lanjutkan dari tahap terakhir.</p>
        </div>
        <Button asChild size="lg">
          <Link href="/projects/new">
            <Plus /> Buat Video Baru
          </Link>
        </Button>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Cari proyek"
            placeholder="Cari judul atau topik…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter status" className="w-44" value={status} onValueChange={(v) => set("status", v)} options={STATUS_OPTIONS} />
        <Select aria-label="Filter rasio" className="w-36" value={ratio} onValueChange={(v) => set("ratio", v)} options={RATIO_OPTIONS} />
        <Select aria-label="Urutkan" className="w-44" value={sort} onValueChange={(v) => set("sort", v === "updated" ? null : v)} options={SORT_OPTIONS} />
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              reset(sort !== "updated" ? { sort } : {});
            }}
          >
            <X /> Reset filter
          </Button>
        )}
      </div>

      <section aria-label="Daftar proyek" aria-busy={projects.isFetching} className="mt-6">
        {projects.isPending ? (
          <ProjectGridSkeleton />
        ) : projects.isError ? (
          <div role="alert" className="flex flex-col items-center rounded-xl border bg-card px-6 py-14 text-center">
            <AlertTriangle className="size-8 text-destructive" />
            <p className="mt-3 font-bold">Gagal memuat proyek</p>
            <p className="mt-1 text-sm text-muted-foreground">{errorMessage(projects.error)}</p>
            <Button variant="outline" className="mt-5" onClick={() => projects.refetch()}>
              <RefreshCw /> Coba lagi
            </Button>
          </div>
        ) : projects.data.length === 0 ? (
          filtered ? (
            <div className="rounded-xl border border-dashed bg-card px-6 py-14 text-center">
              <p className="font-bold">Tidak ada proyek yang cocok</p>
              <p className="mt-1 text-sm text-muted-foreground">Coba kata kunci lain atau reset filter.</p>
            </div>
          ) : (
            <EmptyState />
          )
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">{projects.data.length} proyek</p>
            <ul className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", projects.isFetching && "opacity-70 transition-opacity")}>
              {projects.data.map((p) => (
                <ProjectCard key={p.id} project={p} onRename={setRenaming} onDelete={setDeleting} onDuplicate={onDuplicate} />
              ))}
            </ul>
          </>
        )}
      </section>

      <RenameProjectDialog project={renaming} onOpenChange={(o) => !o && setRenaming(null)} />
      <DeleteProjectDialog project={deleting} onOpenChange={(o) => !o && setDeleting(null)} />
    </div>
  );
}

function ProjectCard({
  project: p,
  onRename,
  onDelete,
  onDuplicate,
}: {
  project: Project;
  onRename: (p: Project) => void;
  onDelete: (p: Project) => void;
  onDuplicate: (p: Project) => void;
}) {
  const href = `/projects/${p.id}`;
  return (
    <li className="group relative overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md" data-testid="project-card">
      <Link href={href} className="block" aria-label={`Buka proyek ${p.title}`}>
        <ProjectCover title={p.title} styleId={p.settings.visualStyle} ratio={p.aspectRatio} thumbnailUrl={p.thumbnailUrl} />
      </Link>
      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1">
          <Link href={href} className="line-clamp-2 font-bold leading-snug hover:text-primary" data-testid="project-title">
            {p.title}
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">
            Diubah <time dateTime={p.updatedAt}>{formatRelativeDate(p.updatedAt)}</time> · {labelOf(PLATFORMS, p.settings.platform)}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge variant={STATUS_VARIANT[p.status] ?? "default"}>{labelOf(PROJECT_STATUSES, p.status)}</Badge>
            <Badge variant="outline">{p.aspectRatio}</Badge>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="-mr-2 -mt-1 shrink-0" aria-label={`Aksi untuk ${p.title}`}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem asChild>
              <Link href={href}>
                <FolderOpen /> Buka
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onRename(p)}>
              <Pencil /> Ubah nama
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onDuplicate(p)}>
              <Copy /> Duplikasi
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => onDelete(p)}>
              <Trash2 /> Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

function ProjectGridSkeleton() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Memuat proyek">
      {Array.from({ length: 4 }).map((_, i) => (
        <li key={i} className="overflow-hidden rounded-xl border bg-card">
          <Skeleton className="aspect-video rounded-none" />
          <div className="grid gap-2 p-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function EmptyState() {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card px-6 py-16 text-center">
      <div aria-hidden className="mx-auto flex w-fit items-end gap-2">
        {["9/16", "1/1", "16/9"].map((r, i) => (
          <div
            key={r}
            className="rounded-lg border-2 border-dashed border-primary/30 bg-accent"
            style={{ aspectRatio: r, height: i === 1 ? 64 : i === 0 ? 96 : 56 }}
          />
        ))}
      </div>
      <h2 className="mt-6 text-xl font-extrabold">Video pertama Anda dimulai dari satu topik</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        Tentukan topik, platform, dan gaya visual. Naqraa memandu Anda dari ide dan naskah hingga video MP4.
      </p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/projects/new">
          <Sparkles /> Buat proyek pertama
        </Link>
      </Button>
    </div>
  );
}
