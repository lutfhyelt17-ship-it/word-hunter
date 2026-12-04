# INTEGRATIONS — Naqraa

Status setiap integrasi juga terlihat di aplikasi: **Integrasi & Pengaturan** (`/settings`).

## 1. Supabase (Auth, Database, Storage)

1. Buat proyek di https://supabase.com.
2. Jalankan migrasi `supabase/migrations/0001_init.sql` (lihat [DATABASE.md](DATABASE.md)).
3. Di **Project Settings → API**, salin *Project URL* dan *anon/publishable key* ke `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
4. **Authentication → URL Configuration**: setel *Site URL* ke alamat aplikasi.
   Bila konfirmasi email aktif, pengguna baru akan diminta memeriksa email sebelum masuk (UI sudah menanganinya).
5. Restart server. Badge “Mode Lokal” hilang dan halaman Integrasi menunjukkan Supabase **Terhubung**.

Jangan pernah menaruh *service role key* di variabel berawalan `NEXT_PUBLIC_`. Aplikasi ini tidak membutuhkannya:
semua query memakai sesi pengguna sehingga RLS selalu berlaku. File disimpan di bucket privat `naqraa-assets`
(dibuat oleh migrasi) dan diakses lewat signed URL.

> Catatan kejujuran: implementasi Supabase sudah ditulis sesuai dokumentasi `@supabase/ssr`, tetapi belum diuji
> terhadap instance Supabase nyata karena sesi pengembangan ini tidak memiliki kredensial. Uji e2e berjalan pada Mode Lokal.

## 2. Provider AI

Semua provider dipanggil dari server; key tidak pernah dikirim ke browser dan tidak pernah dicatat di log
(log hanya berisi kode status & pesan singkat). Setel key di `.env.local` (lokal) atau di pengaturan environment
hosting, lalu restart server. Halaman Integrasi langsung menunjukkan **Terhubung**.

| Slot | Env var | Adapter | Tanpa key |
|---|---|---|---|
| Teks (ide & naskah) | `ANTHROPIC_API_KEY` atau `OPENAI_API_KEY` | Anthropic (Claude), OpenAI-compatible | **DEMO** (template, berlabel) |
| Gambar | `OPENAI_API_KEY` | OpenAI Images (`gpt-image-1`) | Belum terhubung — upload manual tetap bisa |
| Text-to-speech | `ELEVENLABS_API_KEY` atau `OPENAI_API_KEY` | ElevenLabs (multilingual), OpenAI TTS | Belum terhubung — upload rekaman tetap bisa |
| Speech-to-text | `OPENAI_API_KEY` | OpenAI Whisper (timestamp per kata) | Belum terhubung — subtitle dari naskah (perkiraan) |
| Render video | — | Remotion lokal (Chromium headless + ffmpeg bawaan Remotion) | selalu tersedia di server Node |

Bila beberapa key ada, pilih dengan `NAQRAA_TEXT_PROVIDER`, `NAQRAA_TTS_PROVIDER`, dst. Model bawaan bisa diganti
dengan `NAQRAA_*_MODEL` (lihat `.env.example`). `OPENAI_BASE_URL` memungkinkan endpoint OpenAI-compatible lain.

**Anthropic:** memakai structured output (skema Zod) dan *server-side fallback* — bila model utama sedang
kelebihan beban, API otomatis mencoba model cadangan sehingga permintaan tidak langsung gagal. Penolakan
(`refusal`) dan jawaban terpotong ditangani dengan pesan yang jelas, bukan hasil kosong.

**Mode DEMO:** hanya untuk teks. Hasilnya disusun dari template tetap, ditandai **DEMO** di setiap ide dan scene,
dan tidak pernah disebut “AI”. Matikan untuk production dengan `NAQRAA_DEMO_MODE=off`.

**Biaya:** setiap klik “Buat ide/naskah/gambar/suara” memanggil API berbayar milik Anda bila key disetel.

Menambah vendor baru: implementasikan interface di `src/server/providers/types.ts`, tambahkan kandidat di
`src/server/providers/status.ts` dan `registry.ts`. UI tidak perlu diubah.

### Render (Remotion)

- Render berjalan **di dalam proses server Node** (`next start`). Butuh server yang berjalan terus (VPS, container,
  Railway/Render/Fly, dsb.) — **tidak cocok untuk fungsi serverless** (Vercel Functions) karena butuh Chromium,
  waktu proses panjang, dan disk sementara. Untuk skala besar, implementasikan `VideoRenderProvider` dengan worker
  terpisah atau Remotion Lambda.
- Chromium: Remotion mengunduh *chrome-headless-shell* otomatis saat render pertama. Bila server tidak boleh
  mengunduh, pasang Chromium sendiri dan setel `NAQRAA_CHROMIUM_PATH`.
- Renderer mengambil gambar & audio dari aplikasi sendiri lewat `NAQRAA_INTERNAL_ORIGIN`
  (default `http://127.0.0.1:$PORT`).
- Font video di-*self-host* dari paket `@fontsource` (tanpa akses ke Google Fonts saat render).
- **Lisensi Remotion:** gratis untuk individu & perusahaan kecil; perusahaan dengan lebih dari 3 karyawan wajib
  membeli *Company License* (lihat https://remotion.dev/license). Periksa ini sebelum dipakai secara komersial.

## 3. Konektor Claude Code (untuk pengembangan)

| Konektor | Status di sesi pengembangan | Kegunaan |
|---|---|---|
| GitHub | Terhubung | commit, push branch |
| Playwright | Tersedia (Chromium terpasang) | `npm run test:e2e` |
| Context7 / dokumentasi | Tersedia; Next.js 16 juga membawa docs di `node_modules/next/dist/docs/` | cek API versi terbaru |
| Supabase MCP | Terhubung, tetapi akun belum memiliki proyek | Bisa membuat proyek & menerapkan migrasi setelah Anda setuju (Supabase bisa berbayar). Kredensial aplikasi tetap lewat env var. |
| Registry shadcn/ui | Diblokir jaringan | Komponen ditulis manual; `components.json` siap bila jaringan mengizinkan `ui.shadcn.com` |
