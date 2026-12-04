"use client";
import { createContext, useContext } from "react";
import type { Workspace } from "@/lib/types";

interface Ctx {
  ws: Workspace;
  projectId: string;
  refresh: () => Promise<unknown>;
}

const WorkspaceContext = createContext<Ctx | null>(null);
export const WorkspaceProvider = WorkspaceContext.Provider;

/** Data proyek yang sedang dibuka (tersedia di semua langkah studio). */
export function useWs(): Ctx {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWs harus dipakai di dalam ProjectShell");
  return ctx;
}
