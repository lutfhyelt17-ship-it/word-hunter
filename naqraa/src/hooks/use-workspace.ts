"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api-client";
import type { SystemStatus, Workspace } from "@/lib/types";
import { projectKeys } from "./use-projects";

export const workspaceKey = (id: string) => ["workspace", id] as const;

export function useWorkspaceQuery(id: string) {
  return useQuery({
    queryKey: workspaceKey(id),
    queryFn: () => api<Workspace>(`/api/projects/${id}/workspace`),
    // URL bertanda tangan berlaku 12 jam; muat ulang berkala agar tidak kedaluwarsa di tab yang lama terbuka.
    refetchInterval: 1000 * 60 * 60,
  });
}

/** Invalidasi semua data yang bergantung pada proyek. */
export function useRefreshWorkspace(id: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: workspaceKey(id) }),
      qc.invalidateQueries({ queryKey: projectKeys.detail(id) }),
      qc.invalidateQueries({ queryKey: ["projects", "list"] }),
    ]);
}

/** Ubah cache workspace secara lokal (optimistis) tanpa request. */
export function usePatchWorkspaceCache(id: string) {
  const qc = useQueryClient();
  return (fn: (ws: Workspace) => Workspace) => qc.setQueryData<Workspace>(workspaceKey(id), (ws) => (ws ? fn(ws) : ws));
}

/**
 * Mutasi standar: jalankan request, tampilkan error sebagai toast, lalu
 * muat ulang workspace. `success` = pesan toast saat berhasil (opsional).
 */
export function useWorkspaceMutation<TVars, TRes>(id: string, fn: (vars: TVars) => Promise<TRes>, opts: { success?: string | ((r: TRes) => string | null); silentError?: boolean } = {}) {
  const refresh = useRefreshWorkspace(id);
  return useMutation({
    mutationFn: fn,
    onSuccess: async (res) => {
      await refresh();
      const msg = typeof opts.success === "function" ? opts.success(res) : opts.success;
      if (msg) toast.success(msg);
    },
    onError: (err) => {
      if (!opts.silentError) toast.error(errorMessage(err));
    },
  });
}

export function useSystemStatus() {
  return useQuery({ queryKey: ["system-status"], queryFn: () => api<SystemStatus>("/api/system/status"), staleTime: 60_000 });
}

export function useProviderState(kind: "text" | "image" | "tts" | "stt" | "render") {
  const status = useSystemStatus();
  const p = status.data?.providers.find((x) => x.kind === kind);
  return { state: p?.state ?? null, provider: p?.provider ?? null, detail: p?.detail ?? "", loading: status.isPending };
}
