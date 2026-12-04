# PROJECT-AUDIT — Naqraa

Tanggal audit: 4 Desember 2026 · Tahap 0

## 1. Kondisi repository

| Hal | Temuan |
|---|---|
| Repository | `word-hunter` (GitHub). Branch kerja: `claude/clever-heisenberg-i2b68f`. |
| Isi yang sudah ada | Game edukasi **Word Hunter** (Phaser 3 + TypeScript + Vite) versi 1.0.0, lengkap dengan unit test (Vitest), uji e2e (Playwright) dan workflow deploy GitHub Pages ke branch `main`. |
| Kode Naqraa sebelumnya | Tidak ada. |
| Keputusan | Game **tidak diubah atau dihapus**. Naqraa dibangun di subfolder mandiri `naqraa/` dengan `package.json` sendiri, sehingga build/test/deploy game tetap berjalan seperti sebelumnya. Workflow deploy game hanya membangun root repo, jadi tidak terpengaruh. |

## 2. Lingkungan & tool

| Tool | Status |
|---|---|
| Node.js | v22.23.5, npm 10.9.9 |
| Registry npm | Dapat diakses |
| ffmpeg | Tersedia (`/usr/bin/ffmpeg`) — diperlukan Remotion untuk render lokal |
| Chromium + Playwright 1.63 | Terpasang di lingkungan — dipakai untuk uji browser & render Remotion |
| Google Fonts | Dapat diakses saat build |
| Registry shadcn/ui (`ui.shadcn.com`) | **Diblokir** oleh kebijakan jaringan sesi ini. Komponen dasar ditulis manual mengikuti pola shadcn/ui (Radix + `class-variance-authority` + `cn`). `components.json` disediakan agar CLI shadcn dapat dipakai saat jaringan mengizinkan. |
| GitHub | Terhubung (commit & push ke branch kerja). |
| Context7 / dokumentasi | Tersedia. Next.js 16.5 juga membawa dokumentasi lokal di `node_modules/next/dist/docs/` — dipakai sebagai acuan utama karena versi ini punya perubahan besar (lihat §4). |
| Supabase MCP | **Tidak tersedia** di sesi ini. |
| Kredensial Supabase | **Tidak ada**. |
| Kredensial provider AI (teks, gambar, TTS, STT) | **Tidak ada**. |

## 3. Referensi produk (`satsetmotion.id/app`)

Halaman referensi **tidak dapat diakses** dari lingkungan ini: host `satsetmotion.id` tidak ter-resolve (DNS `ENOTFOUND`). Karena itu:

- **Fitur yang terverifikasi dari referensi:** tidak ada.
- Tidak ada kode, aset, teks, endpoint, atau identitas visual referensi yang dipakai.
- Seluruh fitur dibangun berdasarkan spesifikasi MASTER PROMPT Naqraa. Bila pemilik proyek ingin penyesuaian alur terhadap referensi, cukup berikan screenshot/deskripsi halaman publiknya.

## 4. Temuan teknis penting (Next.js 16.5)

- `create-next-app` menghasilkan konfigurasi dengan **`cacheComponents: true`** dan **`partialPrefetching: true`**. Dengan mode ini, membaca `cookies()` di luar `<Suspense>` adalah error build.
- `middleware.ts` sudah diganti namanya menjadi **`proxy.ts`**.
- Konsekuensi arsitektur: halaman aplikasi berupa *shell* yang dapat di-prerender; data pengguna dibaca dari **Route Handler** (`/api/...`) yang selalu memverifikasi sesi di server. `proxy.ts` hanya melakukan redirect optimistis.

## 5. Fitur yang dapat langsung dibangun (tanpa kredensial)

- Design system, layout, sidebar, dashboard, CRUD proyek, pencarian & filter.
- Autentikasi **mode lokal** (pengembangan): email + kata sandi (scrypt) dan cookie sesi bertanda tangan HMAC, data di file JSON lokal.
- Formulir Create Project dengan validasi Zod.
- Script/scene editor manual (tambah, hapus, duplikasi, drag-and-drop, autosave).
- Upload aset ke storage lokal, crop/fit/fokus gambar.
- Subtitle dari naskah (timing berbasis estimasi yang diberi label jelas), editor timing & gaya, ekspor SRT.
- Motion editor & preview berbasis Remotion Player.
- **Render MP4 nyata** dengan `@remotion/renderer` + Chromium + ffmpeg lokal.
- Brand Kit, Export Center, halaman Integrations dengan status provider yang jujur.

## 6. Fitur yang memerlukan API key atau konektor

| Fitur | Kebutuhan | Perilaku tanpa kredensial |
|---|---|---|
| Daftar/login produksi, database, storage | Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) | Mode lokal (hanya development, berlabel "Mode Lokal") |
| Ide & naskah AI | Provider teks (mis. Anthropic/OpenAI-compatible) | Adapter **DEMO** berbasis template, diberi label DEMO di UI — tidak diklaim sebagai hasil AI |
| Gambar AI per scene | Provider gambar | Status "Belum terhubung"; pengguna tetap bisa upload gambar sendiri |
| Voice-over | Provider TTS | Status "Belum terhubung"; upload audio sendiri tetap bisa |
| Transkripsi / timing kata | Provider STT | Timing subtitle dari estimasi panjang teks, diberi label "estimasi" |
| Render di cloud | Remotion Lambda atau worker | Render lokal di server Node |

## 7. Risiko

1. **Render video berat** — render Remotion butuh Chromium & ffmpeg di server; tidak berjalan di lingkungan serverless biasa (mis. Vercel Functions). Solusi: worker Node terpisah / Remotion Lambda (adapter `VideoRenderProvider`).
2. **Mode Supabase belum diuji terhadap instance nyata** di sesi ini karena tidak ada kredensial. Skema SQL & RLS disediakan; perlu verifikasi saat pemilik proyek menghubungkan Supabase.
3. Versi Next.js 16.5 & Zod 4 sangat baru — selalu cek dokumentasi lokal.
4. Biaya provider AI berbayar — tidak ada panggilan berbayar yang dilakukan tanpa key yang disetel pemilik proyek.
