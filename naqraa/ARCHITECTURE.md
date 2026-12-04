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
AuthContext { projects, db (Tables), storage }  ← semua terikat ke 1 pemilik
   ├─ Mode Lokal : .naqraa-data/db.json + .naqraa-data/storage/ (URL /api/files bertanda tangan HMAC)
   └─ Supabase   : PostgreSQL + RLS, bucket privat naqraa-assets (signed URL)
   ▼
Services (server/services): workspace, media (gambar, suara, aset)
   ▼
Provider registry (server only) — dipilih dari env var
   Text: Anthropic | OpenAI-compatible | DEMO (berlabel)
   Image: OpenAI · TTS: ElevenLabs | OpenAI · STT: OpenAI Whisper
   Render: Remotion lokal (antrean in-process → render_jobs → storage)

Remotion
   src/remotion/NaqraaVideo.tsx  ← dipakai oleh @remotion/player (preview di browser)
                                   DAN @remotion/renderer (MP4 di server): satu komposisi, satu timeline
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
   transisi, tekstur, dan sufiks prompt gambar. Dipakai cover proyek, default motion scene, prompt gambar, dan
   komposisi Remotion.
6. **Satu timeline.** `src/lib/video/timeline.ts` (`computeTimeline`) dipakai Player, renderer, subtitle, dan editor.
   Durasi efektif scene = max(durasi naskah, durasi suara + 300 ms); transisi tumpang tindih dengan scene sebelumnya.
   Props video dibangun oleh `buildVideoProps` dari workspace yang sama, sehingga preview = hasil render.
7. **Render butuh server Node yang hidup terus.** Renderer di-bundle sekali per proses, job dijalankan berurutan
   dalam antrean global, progres disimpan ke `render_jobs` (maks. 1×/detik, dibatasi 95% sampai MP4 tersimpan).
   Job yatim setelah restart ditandai gagal oleh `reconcileJob`. Karena itu aplikasi dideploy sebagai server
   (`next start`/container), bukan serverless. Untuk skala besar, ganti adapter render dengan worker/Lambda.
8. **Jujur soal status.** Tombol yang butuh provider disembunyikan/dinonaktifkan dengan alasan bila provider belum
   terhubung; tidak ada progres atau unduhan palsu; subtitle dari naskah selalu ditandai “perkiraan”.

## Struktur folder

```
naqraa/
├─ supabase/migrations/      Skema SQL + RLS + bucket storage
├─ scripts/e2e.mjs           Uji browser end-to-end (sampai unduh MP4)
└─ src/
   ├─ proxy.ts               Redirect auth optimistis (tidak memproses /api)
   ├─ app/
   │  ├─ (auth)/             Login, Register
   │  ├─ (app)/              Dashboard, Create Project, Brand Kit, Settings
   │  │  └─ projects/[id]/   Ringkasan, ideas, script, storyboard, voice, subtitles, motion, export
   │  └─ api/                auth, projects, scenes, assets, files, voices, brand-kits, renders, system
   ├─ components/ui/         Komponen dasar (pola shadcn/ui)
   ├─ components/app/        AppShell, Logo, ProjectCover, dialog proyek
   ├─ components/studio/     Preview video, pemilih aset, badge sumber/provider, indikator simpan
   ├─ hooks/                 useWorkspace*, useAutosave, useSession, useProjects
   ├─ lib/                   Config, schema Zod, tipe, timeline, subtitle, props video, label
   ├─ remotion/              Komposisi NaqraaVideo + font
   └─ server/                auth, data (tables), storage, services, providers, render, local store
```

## Aliran data: membuat proyek

1. Formulir memvalidasi dengan `createProjectSchema` (Zod) di klien → layar ringkasan.
2. `POST /api/projects` → `requireAuth()` → validasi ulang skema yang sama di server.
3. Repository menulis `projects` + `project_settings` (lokal: atomik dalam satu antrean; Supabase: insert berurutan
   dengan rollback manual bila settings gagal).
4. Klien memperbarui cache query lalu membuka workspace `/projects/[id]`.

## API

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
| GET | `/api/projects/:id/workspace` | Semua data editor proyek dalam satu request |
| POST | `/api/projects/:id/ideas` | Buat ide (AI atau DEMO berlabel) |
| POST | `/api/projects/:id/script` | Buat naskah (`replace: true` untuk menimpa) |
| POST/PUT | `/api/projects/:id/scenes` | Tambah scene / ubah urutan |
| PATCH/DELETE | `/api/scenes/:id` | Ubah / hapus scene |
| POST | `/api/scenes/:id/duplicate` · `/regenerate` · `/image` | Duplikasi, tulis ulang, generate gambar |
| PUT/DELETE | `/api/scenes/:id/visual` | Pasang/atur/hapus visual scene |
| POST/PATCH/DELETE | `/api/scenes/:id/voiceover` | TTS atau upload, atur, hapus suara |
| POST | `/api/projects/:id/voiceovers` | TTS untuk semua scene |
| GET · POST | `/api/voices` · `/api/voices/preview` | Daftar suara provider, contoh suara |
| POST · DELETE | `/api/assets` · `/api/assets/:id` | Upload (multipart) / hapus aset |
| GET | `/api/files?…&sig=` | File Mode Lokal (URL bertanda tangan, kedaluwarsa) |
| GET/PUT | `/api/projects/:id/subtitles` | Track subtitle |
| POST | `/api/projects/:id/subtitles/generate` | Dari naskah (perkiraan) atau transkrip |
| GET | `/api/projects/:id/subtitles/srt` | Unduh SRT |
| GET/POST · PATCH/DELETE | `/api/brand-kits` · `/api/brand-kits/:id` | Brand kit |
| GET/POST | `/api/projects/:id/renders` | Daftar / mulai render (202) |
| GET · POST | `/api/renders/:id` · `/api/renders/:id/cancel` | Status / batal |

Format error seragam: `{ "error": { "code", "message", "fields?" } }`. Proyek milik orang lain dijawab **404**,
bukan 403, agar keberadaannya tidak bocor.
