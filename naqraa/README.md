# Naqraa — AI Motion Video Studio

Aplikasi web untuk membuat video pendek dan video edukasi beranimasi:
**Topik → Ide → Naskah → Scene → Visual → Voice-over → Subtitle → Motion → Preview → Export MP4.**

> Status: **semua modul berfungsi** — akun, dashboard, ide, naskah, storyboard, voice-over, subtitle, motion editor,
> brand kit, dan export MP4 (render Remotion sungguhan). Tanpa API key, teks memakai **mode DEMO berlabel** dan fitur AI
> lain tampil “Belum terhubung”; Anda tetap bisa mengunggah gambar & rekaman suara sendiri dan merender video.
> Rincian & yang belum: [IMPLEMENTATION-PLAN.md](IMPLEMENTATION-PLAN.md).

## Teknologi

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · komponen gaya shadcn/ui (Radix) ·
TanStack Query · Zod 4 · Supabase (Auth, PostgreSQL + RLS, Storage) · Remotion (preview & render MP4) · dnd-kit ·
Anthropic SDK · Vitest · Playwright.

## Menjalankan secara lokal

Butuh **Node.js 20.9+** (diuji dengan Node 22).

```bash
cd naqraa
npm install
cp .env.example .env.local   # opsional; tanpa Supabase, aplikasi memakai Mode Lokal
npm run dev
```

Buka http://localhost:3000, klik **Daftar**, lalu buat proyek.

### Membuat video pertama (tanpa API key)

1. **Buat Video Baru** → isi topik, pilih gaya visual & rasio → **Buat proyek**.
2. **Ide** → *Buat ide* (hasil DEMO) → pilih satu.
3. **Naskah** → *Buat naskah* → edit teks, tambah/hapus/urutkan scene (tersimpan otomatis).
4. **Storyboard** → *Unggah* gambar untuk tiap scene (atau generate bila OpenAI terhubung).
5. **Voice-over** → unggah rekaman per scene (atau generate bila ElevenLabs/OpenAI terhubung).
6. **Subtitle** → *Dari naskah* → rapikan teks → unduh SRT bila perlu.
7. **Motion** → atur animasi, transisi, musik, brand kit; lihat pratinjau.
8. **Export** → *Render MP4* → tunggu progres → **Unduh MP4**.

Render pertama mengunduh Chromium headless (sekali). Bila server tidak boleh mengunduh, setel `NAQRAA_CHROMIUM_PATH`.

### Menghubungkan AI

Isi di `.env.local` lalu restart `npm run dev` (detail: [INTEGRATIONS.md](INTEGRATIONS.md)):

```
ANTHROPIC_API_KEY=...    # ide & naskah (Claude)
OPENAI_API_KEY=...       # gambar, suara, transkripsi (dan bisa juga teks)
ELEVENLABS_API_KEY=...   # suara (opsional, alternatif OpenAI)
```

Key hanya dibaca di server — jangan pernah menaruhnya di kode atau variabel `NEXT_PUBLIC_*`.

### Deploy

Butuh server Node yang berjalan terus (VPS/container), karena render video memakai Chromium di proses server —
bukan fungsi serverless. `npm run build && npm start`. Lisensi Remotion: lihat [INTEGRATIONS.md](INTEGRATIONS.md).

### Mode Lokal vs Supabase

| | Mode Lokal | Supabase |
|---|---|---|
| Kapan aktif | `NEXT_PUBLIC_SUPABASE_*` kosong dan bukan production | `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` disetel |
| Akun | email + kata sandi (scrypt), cookie sesi bertanda tangan HMAC | Supabase Auth |
| Data | `.naqraa-data/db.json` (tidak di-commit) | PostgreSQL dengan Row Level Security |
| Untuk | pengembangan & uji coba | produksi |

Mode Lokal selalu ditandai di UI (badge “Mode Lokal”). Cara menghubungkan Supabase: [INTEGRATIONS.md](INTEGRATIONS.md).

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build & jalankan production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate tipe rute Next.js + `tsc --noEmit` |
| `npm test` | Unit test (Vitest) |
| `npm run test:e2e` | Uji browser end-to-end sampai unduh MP4 (Playwright, butuh `npm run build` dulu) |
| `npm run check` | lint + typecheck + test + build |

## Dokumentasi

- [PROJECT-AUDIT.md](PROJECT-AUDIT.md) — hasil audit awal
- [IMPLEMENTATION-PLAN.md](IMPLEMENTATION-PLAN.md) — tahapan & status
- [ARCHITECTURE.md](ARCHITECTURE.md) — arsitektur & aliran data
- [DATABASE.md](DATABASE.md) + [`supabase/migrations/`](supabase/migrations) — skema database
- [INTEGRATIONS.md](INTEGRATIONS.md) — Supabase, provider AI, konektor Claude Code
- [TESTING.md](TESTING.md) — cara menjalankan pengujian
