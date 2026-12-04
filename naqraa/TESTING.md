# TESTING — Naqraa

## Ringkas

```bash
cd naqraa
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e
```

Atau sekaligus (tanpa e2e): `npm run check`.

## Unit test (Vitest) — `src/**/*.test.ts`

| File | Cakupan |
|---|---|
| `lib/schemas/project.test.ts` | validasi proyek, pesan error, coercion durasi, patch kosong, aturan kata sandi |
| `server/local/crypto.test.ts` | hash scrypt; token sesi: kedaluwarsa, secret salah, payload dipalsukan |
| `server/repository/local.test.ts` | CRUD, isolasi antar pengguna, duplikasi, cari/filter/urut, 10 penulisan paralel, hapus beserta settings |
| `server/providers/status.test.ts` | nilai secret tidak pernah dikembalikan; tidak mengklaim terhubung sebelum adapter ada |
| `lib/utils.test.ts` | format durasi & tanggal, judul salinan, pencarian |

`server-only` diganti modul kosong saat test (lihat `vitest.config.mts`).

## Uji browser end-to-end — `scripts/e2e.mjs`

Menjalankan build production (`next start`) dalam Mode Lokal dengan folder data sementara, lalu memakai Chromium
(Playwright) untuk 17 langkah:

1. Rute terlindungi → login; API tanpa sesi → 401.
2. Validasi formulir daftar; daftar; empty state; email duplikat → 409.
3. Create Project: validasi, judul opsional tidak dianggap wajib, pilih gaya/rasio/durasi, ringkasan, simpan.
4. Proyek tetap ada setelah refresh.
5. Ubah nama, duplikasi, cari (tersimpan di URL), filter rasio, reset filter, hapus dengan konfirmasi.
6. Halaman Integrasi: kelima provider tampil “Belum terhubung”.
7. Pengguna lain mendapat 404 untuk GET/PATCH/DELETE/duplikasi proyek milik orang lain.
8. Cookie sesi palsu → 401.
9. Navigasi tablet (768px).
10. Keluar, salah kata sandi, masuk kembali.
11. Tidak ada error console browser yang tak terduga.

Screenshot tersimpan di `e2e-artifacts/` (diabaikan git). Port default 3123 (`E2E_PORT` untuk mengganti).

Chromium: skrip memakai paket `playwright`. Bila belum ada browser di mesin Anda, jalankan
`npx playwright install chromium` sekali.

## Hasil terakhir (Tahap 1)

- ESLint: 0 error, 0 warning
- TypeScript: lulus
- Vitest: 25/25 lulus
- Build production: lulus
- E2E: 17/17 langkah lulus
