import type { Project } from "@/lib/types";
import type { CreateProjectInput, ListProjectsQuery, UpdateProjectInput } from "@/lib/schemas/project";

/**
 * Kontrak akses data proyek. Setiap instance sudah terikat ke satu pengguna
 * (owner), sehingga implementasi wajib membatasi semua operasi ke owner itu.
 * Supabase menambah lapisan kedua lewat Row Level Security.
 */
export interface ProjectRepository {
  list(query: ListProjectsQuery): Promise<Project[]>;
  get(id: string): Promise<Project | null>;
  create(input: CreateProjectInput): Promise<Project>;
  update(id: string, patch: UpdateProjectInput): Promise<Project | null>;
  duplicate(id: string): Promise<Project | null>;
  remove(id: string): Promise<boolean>;
}

export function filterAndSort(projects: Project[], query: ListProjectsQuery): Project[] {
  const q = query.q?.toLowerCase();
  const out = projects.filter(
    (p) =>
      (!q || p.title.toLowerCase().includes(q) || p.settings.topic.toLowerCase().includes(q)) &&
      (!query.status || p.status === query.status) &&
      (!query.ratio || p.aspectRatio === query.ratio),
  );
  const sort = query.sort ?? "updated";
  out.sort((a, b) => {
    if (sort === "title") return a.title.localeCompare(b.title, "id");
    const key = sort === "created" ? "createdAt" : "updatedAt";
    return b[key].localeCompare(a[key]);
  });
  return out;
}

export function copyTitle(title: string): string {
  const suffix = " (salinan)";
  return (title.length + suffix.length > 120 ? title.slice(0, 120 - suffix.length) : title) + suffix;
}
