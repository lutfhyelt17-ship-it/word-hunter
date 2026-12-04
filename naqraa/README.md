# Naqraa — AI Motion Video Studio

Aplikasi web untuk membuat video pendek dan video edukasi beranimasi:
**Topik → Ide → Naskah → Scene → Visual → Voice-over → Subtitle → Motion → Preview → Export MP4.**

> Status: **Tahap 1 (fondasi) selesai.** Akun, dashboard, dan proyek sudah berfungsi penuh.
> Modul ide/naskah, visual, suara, subtitle, motion, dan export dibangun pada tahap berikutnya —
> lihat [IMPLEMENTATION-PLAN.md](IMPLEMENTATION-PLAN.md). Di aplikasi, modul tersebut ditandai “Segera”.

## Teknologi

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · komponen gaya shadcn/ui (Radix) ·
TanStack Query · Zod 4 · Supabase (Auth, PostgreSQL + RLS, Storage) · Vitest · Playwright.
Remotion akan dipakai untuk komposisi & render video (Tahap 4–5).

## Menjalankan secara lokal

Butuh **Node.js 20.9+** (diuji dengan Node 22).

```bash
cd naqraa
npm install
cp .env.example .env.local   # opsional; tanpa Supabase, aplikasi memakai Mode Lokal
npm run dev
```

Buka http://localhost:3000, klik **Daftar**, lalu buat proyek.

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
| `npm run test:e2e` | Uji browser end-to-end (Playwright, butuh `npm run build` dulu) |
| `npm run check` | lint + typecheck + test + build |

## Dokumentasi

- [PROJECT-AUDIT.md](PROJECT-AUDIT.md) — hasil audit awal
- [IMPLEMENTATION-PLAN.md](IMPLEMENTATION-PLAN.md) — tahapan & status
- [ARCHITECTURE.md](ARCHITECTURE.md) — arsitektur & aliran data
- [DATABASE.md](DATABASE.md) + [`supabase/migrations/`](supabase/migrations) — skema database
- [INTEGRATIONS.md](INTEGRATIONS.md) — Supabase, provider AI, konektor Claude Code
- [TESTING.md](TESTING.md) — cara menjalankan pengujian
