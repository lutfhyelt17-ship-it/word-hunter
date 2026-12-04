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

## Tahap 2 — Alur konten AI ✅
- Adapter teks: Anthropic (Claude, structured output + fallback server-side) dan OpenAI-compatible (JSON mode); adapter DEMO dari template, selalu berlabel **DEMO** dan bisa dimatikan (`NAQRAA_DEMO_MODE=off`).
- Idea Generator: beberapa ide (judul, hook, ringkasan, audiens, durasi, alasan platform); pilih, minta lagi.
- Script Generator → scene (narasi, teks layar, deskripsi & prompt visual, durasi, transisi, catatan kamera). Menimpa naskah lama hanya dengan konfirmasi (409 `script_exists`).
- Scene editor: edit inline + autosave, tambah/hapus/duplikasi, drag-and-drop (`@dnd-kit`), tulis ulang satu scene / seluruh naskah. Label sumber (DEMO / AI / manual) per scene.

## Tahap 3 — Visual & audio ✅
- Storyboard: upload (validasi tipe & ukuran di klien dan server), pustaka aset, generate gambar AI (bila terhubung), crop (terkunci ke rasio video), focal point, fit/fill, hapus.
- Brand Kit: logo, warna, font, watermark + posisi & opasitas; dipilih per proyek.
- Voice-over: daftar suara provider, contoh suara, kecepatan/volume, generate per scene/semua, upload rekaman sendiri. Tanpa provider: “Belum terhubung” + pratinjau suara browser yang jelas diberi label *tidak disimpan*.
- Subtitle: dari naskah (waktu **perkiraan**, ditandai) atau transkrip STT (timestamp per kata), edit teks & waktu, gaya, highlight kata, peringatan bila naskah/suara berubah, ekspor SRT.

## Tahap 4 — Motion engine ✅
- Komposisi Remotion `NaqraaVideo` berbasis data scene; preset gaya memengaruhi font, warna, tekstur, dekorasi, animasi.
- Timeline bersama (`computeTimeline`) untuk Player, renderer, subtitle; durasi scene otomatis diperpanjang mengikuti voice-over.
- Layer teks dengan animasi masuk/keluar/penekanan, transisi (fade, slide, wipe, zoom, paper, cut), pan/zoom kamera, musik & SFX dengan volume, logo & watermark brand, rasio & resolusi.

## Tahap 5 — Render & export ✅
- `render_jobs`: antrean in-process, progres nyata (dibatasi 95% sampai file tersimpan), batal, coba lagi, pesan error yang dapat dipahami.
- Unduhan hanya muncul bila job sukses **dan** file benar-benar ada di storage.
- Adapter render lokal (`@remotion/renderer`). Kontrak `VideoRenderProvider` siap untuk worker/Lambda.

## Tahap 6 — Pengujian & deployment 🟡
- ✅ Lint, typecheck, 48 unit test, e2e 26 langkah sampai MP4 terunduh.
- 🟡 Supabase belum diuji pada instance nyata (belum ada proyek Supabase).
- 🟡 Provider AI berbayar belum diuji dengan key nyata (tidak ada key di sesi pengembangan).
- ⬜ Worker render terpisah / Remotion Lambda untuk skala besar.
- ⬜ Thumbnail dashboard dari visual scene pertama (sekarang cover dari preset gaya).
