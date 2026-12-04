"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { Project } from "@/lib/types";
import type { CreateProjectInput, ListProjectsQuery, UpdateProjectInput } from "@/lib/schemas/project";

export const projectKeys = {
  all: ["projects"] as const,
  list: (q: Partial<ListProjectsQuery>) => ["projects", "list", q] as const,
  detail: (id: string) => ["projects", "detail", id] as const,
};

export function useProjects(query: Partial<ListProjectsQuery>) {
  const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v) as [string, string][]);
  return useQuery({
    queryKey: projectKeys.list(query),
    queryFn: () => api<{ projects: Project[] }>(`/api/projects?${params}`).then((r) => r.projects),
    placeholderData: (prev) => prev,
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => api<{ project: Project }>(`/api/projects/${id}`).then((r) => r.project),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return (project?: Project) => {
    if (project) qc.setQueryData(projectKeys.detail(project.id), project);
    return qc.invalidateQueries({ queryKey: ["projects", "list"] });
  };
}

export function useCreateProject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => api<{ project: Project }>("/api/projects", { method: "POST", json: input }).then((r) => r.project),
    onSuccess: (p) => invalidate(p),
  });
}

export function useUpdateProject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateProjectInput }) =>
      api<{ project: Project }>(`/api/projects/${id}`, { method: "PATCH", json: patch }).then((r) => r.project),
    onSuccess: (p) => invalidate(p),
  });
}

export function useDuplicateProject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => api<{ project: Project }>(`/api/projects/${id}/duplicate`, { method: "POST" }).then((r) => r.project),
    onSuccess: (p) => invalidate(p),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ ok: true }>(`/api/projects/${id}`, { method: "DELETE" }),
    onSuccess: (_r, id) => {
      qc.removeQueries({ queryKey: projectKeys.detail(id) });
      return qc.invalidateQueries({ queryKey: ["projects", "list"] });
    },
  });
}
