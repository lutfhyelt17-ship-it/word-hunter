# DATABASE — Naqraa

Skema lengkap: [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Skema mencakup semua modul
sejak awal agar tahap berikutnya tidak perlu mengubah relasi inti.

## Relasi

```
auth.users ─1:1─ profiles
     │
     ├─< brand_kits
     ├─< projects ─1:1─ project_settings ──> brand_kits (opsional)
     │      ├─< scenes ─< scene_assets >── generated_assets
     │      │      └─< voiceovers ──> generated_assets
     │      ├─< subtitle_tracks
     │      ├─< generated_assets      (file di Storage, metadata di sini)
     │      └─< render_jobs ──> generated_assets (output MP4)
```

## Tabel

| Tabel | Isi | Dipakai sejak |
|---|---|---|
| `profiles` | nama tampilan, avatar (dibuat otomatis oleh trigger saat sign-up) | Tahap 1 |
| `projects` | judul, status alur, rasio, thumbnail | Tahap 1 |
| `project_settings` | topik, tujuan, audiens, bahasa, platform, durasi, gaya penyampaian, gaya visual, fps, brand kit, `ideas` (JSON), ide terpilih, `audio` (musik & volume) | Tahap 1–4 |
| `scenes` | urutan, narasi, teks layar, deskripsi & prompt visual, durasi, transisi, catatan kamera, `motion` (JSON layer/animasi), `generated_by` (`anthropic`/`openai`/`demo`/null = manual) | Tahap 2 |
| `generated_assets` | metadata file: jenis, sumber (upload/ai/render), provider, prompt, nama file asli, path storage, mime, ukuran, dimensi, durasi | Tahap 3 |
| `scene_assets` | aset per scene: peran (unik per scene), fit, focal point, crop | Tahap 3 |
| `voiceovers` | sumber (tts/upload), suara, kecepatan, volume, status | Tahap 3 |
| `subtitle_tracks` | bahasa, sumber timing (`estimated`/`transcribed`/`manual`), cues, gaya | Tahap 3 |
| `brand_kits` | nama, `logo_asset_id`, warna, font, `watermark_asset_id` + posisi & opacity | Tahap 3 |
| `render_jobs` | status (queued/rendering/succeeded/failed/cancelled), progres, pengaturan, output, error | Tahap 5 |

`subtitle_tracks.timing_source` sengaja eksplisit agar UI tidak pernah mengklaim subtitle tersinkron dengan audio bila
timing hanya estimasi.

## Kepemilikan & keamanan

- Setiap tabel menyimpan `owner_id` dan memiliki RLS `owner_id = auth.uid()` untuk semua operasi.
- Trigger `assert_project_owner` memastikan baris anak (`project_settings`, `scenes`, `subtitle_tracks`, `render_jobs`)
  hanya bisa merujuk proyek milik pemilik yang sama.
- `on delete cascade` dari `projects` membersihkan semua data turunan.
- `updated_at` diperbarui otomatis oleh trigger.

## Storage

- Bucket privat `naqraa-assets` (batas 500 MB per file di tingkat bucket; batas per jenis divalidasi di API).
- Path wajib `<user_id>/<project_id>/<file>`; policy storage hanya mengizinkan folder milik `auth.uid()`.
- File diakses lewat signed URL yang dibuat server. Database hanya menyimpan path, bukan blob.

## Menerapkan migrasi

```bash
# Dengan Supabase CLI (proyek sudah di-link)
supabase db push
```

Atau buka **Supabase Dashboard → SQL Editor**, tempel isi `0001_init.sql`, lalu jalankan.

> Status: migrasi ini belum pernah diterapkan ke instance Supabase nyata (belum ada proyek Supabase). Setelah
> diterapkan, jalankan *Security Advisor* di dashboard untuk memastikan semua tabel ber-RLS.

## Mode Lokal

`.naqraa-data/db.json` meniru semua tabel di atas (plus `users`) dengan nama kolom yang sama; file disimpan di
`.naqraa-data/storage/` dan dilayani lewat `/api/files` dengan URL bertanda tangan HMAC yang kedaluwarsa. Penulisan
diserialkan dan atomik (file sementara + rename). Data ini hanya untuk pengembangan dan tidak dimigrasikan otomatis
ke Supabase.
