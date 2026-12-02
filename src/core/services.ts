import type { Viewport } from './Viewport';

/** Tempat menyimpan objek bersama (dibuat sekali di main.ts). */
let viewportRef: Viewport | null = null;

export function setViewport(v: Viewport): void {
  viewportRef = v;
}

export function getViewport(): Viewport {
  if (!viewportRef) throw new Error('Viewport belum dibuat');
  return viewportRef;
}
