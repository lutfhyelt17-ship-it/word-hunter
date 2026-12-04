# ARCHITECTURE — Naqraa

## Gambaran umum

```
Browser (React Client Components + TanStack Query)
   │  fetch JSON (cookie sesi, same-origin)
   ▼
proxy.ts ── redirect optimistis (cookie ada/tidak) + refresh sesi Supabase
   ▼
Route Handlers /api/*  ── handle(): validasi Zod, ApiError → JSON, log tanpa secret
   │  requireAuth()  ← verifikasi sesi yang sebenarnya (Data Access Layer)
   ▼
ProjectRepository (terikat ke 1 pemilik)
   ├─ LocalProjectRepository     → .naqraa-data/db.json (Mode Lokal)
   └─ SupabaseProjectRepository  → PostgreSQL + RLS (client membawa sesi pengguna)

Provider (server only, Tahap 2+)
   TextGeneration · ImageGeneration · TextToSpeech · SpeechToText · VideoRender
```

## Keputusan utama

1. **Halaman = shell statis, data = API dinamis.** Next.js 16 dengan `cacheComponents` mewajibkan akses data request
   (cookie) berada di balik `<Suspense>`. Halaman aplikasi di-prerender sebagai shell; komponen klien mengambil data
   dari `/api/*`. Bagian yang membaca URL (`usePathname`, `useSearchParams`, `useParams`) dibungkus `<Suspense>` kecil.
2. **Otorisasi di server, berlapis.** `proxy.ts` hanya mengecek keberadaan cookie. Setiap Route Handler memanggil
   `requireAuth()`, yang memverifikasi sesi dan mengembalikan repository yang sudah dibatasi ke pemilik.
   Di Supabase, RLS menjadi lapisan kedua; trigger `assert_project_owner` mencegah relasi lintas pemilik.
3. **Satu kontrak data, dua backend.** Mode Lokal meniru struktur tabel Supabase sehingga perpindahan mudah.
   Mode Lokal ditolak di production kecuali diizinkan eksplisit.
4. **Provider bisa diganti.** Aplikasi hanya bergantung pada interface di `src/server/providers/types.ts`.
   Hasil membawa `provider` & `isDemo`; adapter DEMO diberi label dan tidak pernah disamarkan sebagai hasil AI.
   Status provider (`/api/system/status`) hanya melaporkan nama env var, tidak pernah nilainya, dan tidak
   menyatakan “terhubung” sebelum adapter benar-benar diimplementasikan.
5. **Gaya visual = konfigurasi.** `src/lib/config/visual-styles.ts` mendefinisikan palet, tipografi, animasi,
   transisi, tekstur, dan sufiks prompt gambar. Dipakai cover proyek sekarang; komposisi Remotion nanti.

## Struktur folder

```
naqraa/
├─ supabase/migrations/      Skema SQL + RLS + bucket storage
├─ scripts/e2e.mjs           Uji browser end-to-end
└─ src/
   ├─ proxy.ts               Redirect auth optimistis
   ├─ app/
   │  ├─ page.tsx            Landing
   │  ├─ (auth)/             Login, Register
   │  ├─ (app)/              Dashboard, Create Project, Workspace, Settings (berbagi AppShell)
   │  └─ api/                auth/*, projects/*, system/*
   ├─ components/ui/         Komponen dasar (pola shadcn/ui)
   ├─ components/app/        Komponen produk: AppShell, Logo, ProjectCover, dialog proyek
   ├─ hooks/                 useSession, useProjects (TanStack Query)
   ├─ lib/                   Config (opsi, gaya visual), schema Zod, tipe, api-client, utils
   └─ server/                env, errors, http, auth, local store, repository, providers
```

## Aliran data: membuat proyek

1. Formulir memvalidasi dengan `createProjectSchema` (Zod) di klien → layar ringkasan.
2. `POST /api/projects` → `requireAuth()` → validasi ulang skema yang sama di server.
3. Repository menulis `projects` + `project_settings` (lokal: atomik dalam satu antrean; Supabase: insert berurutan
   dengan rollback manual bila settings gagal).
4. Klien memperbarui cache query lalu membuka workspace `/projects/[id]`.

## API (Tahap 1)

| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/auth/register` | Daftar (Supabase: bisa meminta konfirmasi email) |
| POST | `/api/auth/login` · `/api/auth/logout` | Masuk / keluar |
| GET | `/api/auth/me` | Pengguna aktif + mode backend |
| GET | `/api/projects?q=&status=&ratio=&sort=` | Daftar proyek milik pengguna |
| POST | `/api/projects` | Buat proyek |
| GET/PATCH/DELETE | `/api/projects/:id` | Baca / ubah / hapus |
| POST | `/api/projects/:id/duplicate` | Duplikasi |
| GET | `/api/system/status` | Status backend & provider (butuh login) |
| GET | `/api/system/mode` | Mode backend saja (publik) |

Format error seragam: `{ "error": { "code", "message", "fields?" } }`. Proyek milik orang lain dijawab **404**,
bukan 403, agar keberadaannya tidak bocor.
