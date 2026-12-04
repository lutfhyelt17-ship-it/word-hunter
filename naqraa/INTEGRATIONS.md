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

Jangan pernah menaruh *service role key* di variabel berawalan `NEXT_PUBLIC_`. Tahap 1 tidak membutuhkannya.

> Catatan kejujuran: implementasi Supabase sudah ditulis sesuai dokumentasi `@supabase/ssr`, tetapi belum diuji
> terhadap instance Supabase nyata karena sesi pengembangan ini tidak memiliki kredensial. Uji e2e berjalan pada Mode Lokal.

## 2. Provider AI

Semua provider dipanggil dari server; key tidak pernah dikirim ke browser.

| Slot | Env var | Adapter | Status |
|---|---|---|---|
| Teks (ide & naskah) | `ANTHROPIC_API_KEY` atau `OPENAI_API_KEY`, pilih dengan `NAQRAA_TEXT_PROVIDER` | Anthropic, OpenAI-compatible, DEMO | Tahap 2 |
| Gambar | `OPENAI_API_KEY` | OpenAI Images | Tahap 3 |
| Text-to-speech | `ELEVENLABS_API_KEY` atau `OPENAI_API_KEY` | ElevenLabs, OpenAI TTS | Tahap 3 |
| Speech-to-text | `OPENAI_API_KEY` | OpenAI transkripsi | Tahap 3 |
| Render video | — | Remotion lokal (Chromium + ffmpeg) | Tahap 5 |

Menambah vendor baru: implementasikan interface di `src/server/providers/types.ts`, daftarkan di
`src/server/providers/status.ts` (dan registry adapter mulai Tahap 2). Tidak ada bagian UI yang perlu diubah.

Tanpa key, fitur terkait menampilkan “Belum terhubung”. Adapter DEMO (Tahap 2) selalu diberi label **DEMO**.

## 3. Konektor Claude Code (untuk pengembangan)

| Konektor | Status di sesi Tahap 1 | Kegunaan |
|---|---|---|
| GitHub | Terhubung | commit, push branch |
| Playwright | Tersedia (Chromium terpasang) | `npm run test:e2e` |
| Context7 / dokumentasi | Tersedia; Next.js 16 juga membawa docs di `node_modules/next/dist/docs/` | cek API versi terbaru |
| Supabase MCP | **Tidak tersedia** | Aktifkan Supabase MCP di Claude Code untuk inspeksi skema & log. Kredensial aplikasi tetap lewat env var. |
| Registry shadcn/ui | Diblokir jaringan | Komponen ditulis manual; `components.json` siap bila jaringan mengizinkan `ui.shadcn.com` |
