/**
 * Gaya gambar game:
 *  - 'faceless' (BARU): anak bersorban + semua makhluk hidup tanpa wajah,
 *  - 'classic'        : katak pemburu + Boss/hewan/orang berwajah (versi lama).
 *
 * Urutan penentuan: ?style=classic|faceless di alamat web → pilihan tersimpan
 * di LocalStorage ('wordhunter:artStyle') → default 'faceless'.
 * Mengganti gaya butuh memuat ulang halaman (gambar dibuat saat game mulai).
 */
export type ArtStyle = 'faceless' | 'classic';

const KEY = 'wordhunter:artStyle';

function read(): ArtStyle {
  try {
    const q = new URLSearchParams(location.search).get('style');
    if (q === 'classic' || q === 'faceless') return q;
  } catch {
    /* abaikan */
  }
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'classic' || v === 'faceless') return v;
  } catch {
    /* abaikan */
  }
  return 'faceless';
}

/** Gaya yang dipakai sesi ini (tetap selama halaman terbuka). */
export const ART_STYLE: ArtStyle = read();
export const isFaceless = ART_STYLE === 'faceless';

/** Simpan pilihan gaya untuk kunjungan berikutnya. */
export function saveArtStyle(style: ArtStyle): void {
  try {
    localStorage.setItem(KEY, style);
  } catch {
    /* abaikan */
  }
}
