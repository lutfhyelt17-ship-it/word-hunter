"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { BackendMode, SessionUser } from "@/lib/types";

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: () => api<{ user: SessionUser; backend: BackendMode }>("/api/auth/me"),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useBackendMode() {
  return useQuery({
    queryKey: ["backend-mode"],
    queryFn: () => api<{ backend: BackendMode }>("/api/system/mode"),
    staleTime: Infinity,
  });
}
