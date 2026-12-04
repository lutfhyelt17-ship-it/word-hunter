/** Label Bahasa Indonesia untuk opsi motion. */
export const TRANSITION_LABELS: Record<string, string> = { fade: "Fade", slide: "Geser", wipe: "Wipe", zoom: "Zoom", paper: "Kertas", cut: "Potong (tanpa transisi)" };
export const EXIT_LABELS: Record<string, string> = { fade: "Fade", zoom: "Zoom", slide: "Geser", cut: "Potong" };
export const TEXT_ANIMATION_LABELS: Record<string, string> = { "fade-up": "Fade naik", pop: "Pop", typewriter: "Mesin ketik", slide: "Geser masuk", draw: "Goresan", glitch: "Glitch", cut: "Langsung" };
export const EMPHASIS_LABELS: Record<string, string> = { none: "Tidak ada", pulse: "Denyut", float: "Mengambang", shake: "Goyang", highlight: "Stabilo" };
export const CAMERA_LABELS: Record<string, string> = { none: "Diam", "zoom-in": "Zoom masuk", "zoom-out": "Zoom keluar", "pan-left": "Geser kiri", "pan-right": "Geser kanan", "pan-up": "Geser atas", "pan-down": "Geser bawah" };
export const toOptions = (labels: Record<string, string>, values: readonly string[]) => values.map((v) => ({ value: v, label: labels[v] ?? v }));
