"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api-client";

export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

/**
 * Kumpulkan perubahan (patch) lalu simpan otomatis setelah jeda. Patch
 * yang tertunda tetap dikirim saat komponen dilepas (pindah halaman).
 */
export function useAutosave<P extends object>(save: (patch: P) => Promise<unknown>, delay = 700) {
  const [state, setState] = useState<SaveState>("idle");
  const pending = useRef<P | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    if (!patch) return;
    pending.current = null;
    setState("saving");
    try {
      await saveRef.current(patch);
      setState(pending.current ? "pending" : "saved");
    } catch (err) {
      setState("error");
      toast.error(`Perubahan gagal disimpan: ${errorMessage(err)}`);
    }
  }, []);

  const queue = useCallback(
    (patch: P) => {
      pending.current = { ...(pending.current ?? {}), ...patch } as P;
      setState("pending");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    [delay, flush],
  );

  useEffect(() => () => void flush(), [flush]);
  return { state, queue, flush };
}
