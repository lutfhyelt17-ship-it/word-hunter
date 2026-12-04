# IMPLEMENTATION-PLAN — Naqraa

Alur produk: **Topik → Ide → Naskah → Scene/Storyboard → Visual → Voice-over → Subtitle → Motion → Preview → Export MP4.**

Status: ✅ selesai · 🟡 sebagian · ⬜ belum

## Tahap 0 — Audit & rencana ✅
- `PROJECT-AUDIT.md`, `IMPLEMENTATION-PLAN.md`.

## Tahap 1 — Fondasi aplikasi ✅
- Scaffold Next.js 16 (App Router, TS, Tailwind v4) di `naqraa/`.
- Design system: token warna/tipografi Naqraa, komponen dasar gaya shadcn (Button, Input, Textarea, Label, Card, Badge, Dialog, AlertDialog, DropdownMenu, Select, Skeleton, Toaster).
- Identitas: logo SVG Naqraa, font Plus Jakarta Sans.
- Layout aplikasi: sidebar konsisten, topbar, menu pengguna, indikator mode backend.
- Autentikasi: Register/Login/Logout — mode Supabase (`@supabase/ssr`) dan mode lokal (scrypt + cookie HMAC). `proxy.ts` untuk redirect.
- Lapisan data: `Repository` (interface) → `LocalRepository` (file JSON, tulis atomik) & `SupabaseRepository` (RLS).
- Skema database lengkap untuk semua modul: `supabase/migrations/0001_init.sql` + `DATABASE.md`.
- API proyek: list (cari/filter/urut), buat, baca, ubah nama/status, duplikasi, hapus.
- Dashboard: daftar proyek, thumbnail (cover dari preset gaya), judul, tanggal, rasio, status, pencarian, filter, duplikasi, ubah nama, hapus, buka, empty state.
- Create Project: formulir lengkap + validasi + ringkasan sebelum dibuat.
- Workspace proyek: ringkasan pengaturan & langkah alur.
- Konfigurasi: preset gaya visual (8), bahasa konten (id, en), platform & rasio.
- Kontrak provider: `TextGenerationProvider`, `ImageGenerationProvider`, `TextToSpeechProvider`, `SpeechToTextProvider`, `VideoRenderProvider` + registry & status.
- Settings / Integrations: status nyata tiap provider (tanpa membocorkan secret).
- Test: unit (Vitest) + e2e browser (Playwright).

## Tahap 2 — Alur konten AI ⬜
- Adapter teks: Anthropic (Claude) + OpenAI-compatible; adapter DEMO berlabel.
- Idea Generator: beberapa ide (judul, hook, konsep, audiens, durasi, alasan platform); pilih/minta lagi/edit/simpan.
- Script Generator → scene (narasi, teks layar, deskripsi & prompt visual, durasi, transisi, catatan kamera).
- Scene editor: edit inline, tambah/hapus/duplikasi, drag-and-drop (`@dnd-kit`), regenerate satu scene / seluruh naskah, autosave.

## Tahap 3 — Visual & audio ⬜
- Storyboard + Asset Studio: upload (validasi tipe/ukuran), library proyek, generate/regenerate gambar, crop, focal point, fit/fill.
- Brand Kit: logo, warna, font, watermark.
- Voice-over Studio: daftar suara provider, preview, kecepatan/volume, generate per scene/semua, upload audio.
- Subtitle Studio: dari naskah/transkrip, edit teks & timing, gaya, highlight, preview, ekspor SRT.

## Tahap 4 — Motion engine ⬜
- Komposisi Remotion berbasis data scene; preset gaya memengaruhi tipografi, warna, animasi.
- Timeline scene, durasi, layer (visual/teks/gambar/audio), transform, animasi masuk/keluar/penekanan, transisi, pan/zoom, background, musik & SFX, volume per track, rasio/resolusi.

## Tahap 5 — Render & export ⬜
- `render_jobs`: antrean, progres nyata, hasil di storage, download hanya bila file ada, retry & pesan error.
- Adapter render lokal (`@remotion/renderer`) + kontrak untuk Remotion Lambda/worker.

## Tahap 6 — Pengujian & deployment ⬜
- Lint, typecheck, unit test, e2e penuh; dokumentasi deployment.
