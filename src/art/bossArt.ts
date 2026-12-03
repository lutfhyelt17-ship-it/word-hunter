/**
 * Potret Boss (gambar tangan sendiri) — ditampilkan langsung sebagai markup
 * SVG di overlay HTML (BossHud), sama seperti LearnScreen memakai itemArt.
 */
const RAW = import.meta.glob('./bosses/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const SOURCES = new Map<string, string>();
for (const [path, svg] of Object.entries(RAW)) {
  const name = path.slice(path.lastIndexOf('/') + 1, -4);
  SOURCES.set(name, svg);
}

export function getBossSvgMarkup(icon: string): string | null {
  return SOURCES.get(icon) ?? null;
}
