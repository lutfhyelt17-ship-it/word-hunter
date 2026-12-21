/**
 * DATABASE KURIKULUM RESMI WORD HUNTER — 100 KOSAKATA, 10 LEVEL
 * ================================================================
 * Setiap level memperkenalkan TEPAT 10 kosakata baru bertema sama.
 * Level = kategori: Level 1 = animals, Level 2 = fruits, dst.
 *
 * Cara menambah/mengubah kata (jaga agar setiap level tetap 10 kata):
 *
 *   w('id-unik', 'Kata Indonesia', 'english', 'KODE_GAMBAR', [jawaban lain], kesulitan)
 *
 * - 'english'      : jawaban utama (huruf kecil).
 * - [jawaban lain] : variasi yang juga BENAR, mis. ['bike'] untuk bicycle.
 * - KODE_GAMBAR    : kode ilustrasi OpenMoji, atau 'C-NAMA' untuk gambar
 *                    buatan sendiri di src/art/items/C-NAMA.svg (dipakai
 *                    untuk ±12 kata yang tidak ada di OpenMoji).
 * - kesulitan      : 1 = mudah, 2 = sedang, 3 = sulit. Jika dikosongkan,
 *                    dihitung otomatis dari panjang kata.
 *
 * Catatan "Fish": Level 1 (hewan ikan) dan Level 4 (ikan sebagai lauk)
 * sama-sama berarti "fish" dalam bahasa Inggris, tapi diberi ID & konteks
 * berbeda ('fish_animal' vs 'fish_food') sesuai arahan kurikulum. Karena
 * jawabannya sama, keduanya otomatis TIDAK PERNAH muncul sebagai pilihan
 * bersama (lihat ChoiceGenerator.conflicts()).
 */

export const CATEGORIES = [
  'animals',
  'fruits',
  'vegetables',
  'food',
  'body',
  'family',
  'school',
  'household',
  'transportation',
  'nature',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Difficulty = 1 | 2 | 3;

export const CATEGORY_LABELS: Record<Category, { en: string; id: string }> = {
  animals: { en: 'Animals', id: 'Hewan' },
  fruits: { en: 'Fruits', id: 'Buah-buahan' },
  vegetables: { en: 'Vegetables', id: 'Sayuran' },
  food: { en: 'Food and Drinks', id: 'Makanan dan Minuman' },
  body: { en: 'Body Parts', id: 'Anggota Tubuh' },
  family: { en: 'Family and People', id: 'Keluarga dan Orang' },
  school: { en: 'School Objects', id: 'Benda di Sekolah' },
  household: { en: 'Household Objects', id: 'Benda di Rumah' },
  transportation: { en: 'Transportation', id: 'Kendaraan' },
  nature: { en: 'Nature and Weather', id: 'Alam dan Cuaca' },
};

export interface VocabEntry {
  id: string;
  /** Level 1–10 tempat kata ini pertama diperkenalkan. */
  level: number;
  indonesian: string;
  english: string;
  /** Semua jawaban yang diterima (termasuk english). */
  accepted: string[];
  category: Category;
  /** Kode ilustrasi (nama file di src/art/items/, tanpa .svg). */
  icon: string;
  difficulty: Difficulty;
}

function autoDifficulty(english: string): Difficulty {
  const n = english.replace(/\s+/g, '').length;
  return n <= 4 ? 1 : n <= 7 ? 2 : 3;
}

let currentLevel = 1;
let currentCategory: Category = 'animals';
/** Pindah ke level/kategori berikutnya (1 level = 1 kategori = 10 kata). */
function level(n: number, c: Category): void {
  currentLevel = n;
  currentCategory = c;
}
const list: VocabEntry[] = [];
function w(id: string, indonesian: string, english: string, icon: string, also: string[] = [], difficulty?: Difficulty): void {
  list.push({
    id,
    level: currentLevel,
    indonesian,
    english,
    accepted: [english, ...also],
    category: currentCategory,
    icon,
    difficulty: difficulty ?? autoDifficulty(english),
  });
}

// ───────────── Level 1 — Animals / Hewan ─────────────
level(1, 'animals');
w('cat', 'Kucing', 'cat', '1F408', [], 1);
w('dog', 'Anjing', 'dog', '1F415', [], 1);
w('bird', 'Burung', 'bird', '1F426', [], 1);
w('fish_animal', 'Ikan', 'fish', '1F41F', [], 1);
w('rabbit', 'Kelinci', 'rabbit', '1F407', ['bunny']);
w('lion', 'Singa', 'lion', '1F981', [], 1);
w('elephant', 'Gajah', 'elephant', '1F418');
w('monkey', 'Monyet', 'monkey', '1F412', ['ape']);
w('tiger', 'Harimau', 'tiger', '1F405', [], 2);
w('horse', 'Kuda', 'horse', '1F40E', [], 1);

// ───────────── Level 2 — Fruits / Buah-buahan ─────────────
level(2, 'fruits');
w('apple', 'Apel', 'apple', '1F34E', [], 1);
w('banana', 'Pisang', 'banana', '1F34C');
w('orange', 'Jeruk', 'orange', '1F34A', ['tangerine', 'mandarin']);
w('grape', 'Anggur', 'grape', '1F347', ['grapes']);
w('mango', 'Mangga', 'mango', '1F96D', [], 1);
w('watermelon', 'Semangka', 'watermelon', '1F349');
w('pineapple', 'Nanas', 'pineapple', '1F34D');
w('strawberry', 'Stroberi', 'strawberry', '1F353');
w('papaya', 'Pepaya', 'papaya', 'C-PAPAYA', [], 2);
w('avocado', 'Alpukat', 'avocado', '1F951', [], 2);

// ───────────── Level 3 — Vegetables / Sayuran ─────────────
level(3, 'vegetables');
w('carrot', 'Wortel', 'carrot', '1F955');
w('potato', 'Kentang', 'potato', '1F954');
w('tomato', 'Tomat', 'tomato', '1F345');
w('onion', 'Bawang', 'onion', '1F9C5', ['onions', 'shallot']);
w('cabbage', 'Kubis', 'cabbage', 'C-CABBAGE', ['cabbages'], 2);
w('cucumber', 'Mentimun', 'cucumber', '1F952');
w('broccoli', 'Brokoli', 'broccoli', '1F966');
w('corn', 'Jagung', 'corn', '1F33D', ['maize']);
w('eggplant', 'Terong', 'eggplant', '1F346', ['aubergine']);
w('chili', 'Cabai', 'chili', '1F336', ['chilli', 'chile', 'chili pepper', 'chilli pepper'], 2);

// ───────────── Level 4 — Food and Drinks / Makanan dan Minuman ─────────────
level(4, 'food');
w('rice', 'Nasi', 'rice', '1F35A', ['cooked rice']);
w('bread', 'Roti', 'bread', '1F35E', [], 1);
w('egg', 'Telur', 'egg', '1F95A', ['eggs']);
w('milk', 'Susu', 'milk', '1F95B');
w('water', 'Air', 'water', 'C-WATER', [], 1);
w('juice', 'Jus', 'juice', 'C-JUICE');
w('chicken', 'Ayam', 'chicken', '1F414', [], 2);
w('fish_food', 'Ikan (sebagai makanan)', 'fish', 'C-FISH-FOOD', [], 1);
w('cheese', 'Keju', 'cheese', '1F9C0', [], 2);
w('soup', 'Sup', 'soup', 'C-SOUP');

// ───────────── Level 5 — Body Parts / Anggota Tubuh ─────────────
level(5, 'body');
w('head', 'Kepala', 'head', 'C-HEAD', [], 1);
w('hair', 'Rambut', 'hair', 'C-HAIR', [], 1);
w('eye', 'Mata', 'eye', '1F441', ['eyes']);
w('ear', 'Telinga', 'ear', '1F442', ['ears']);
w('nose', 'Hidung', 'nose', '1F443');
w('mouth', 'Mulut', 'mouth', '1F444', ['lips'], 2);
w('hand', 'Tangan', 'hand', '270B', ['hands']);
w('arm', 'Lengan', 'arm', 'C-ARM', ['arms'], 1);
w('leg', 'Kaki', 'leg', '1F9B5', ['legs'], 1);
w('foot', 'Telapak Kaki', 'foot', '1F9B6', ['feet']);

// ───────────── Level 6 — Family and People / Keluarga dan Orang ─────────────
level(6, 'family');
w('father', 'Ayah', 'father', '1F468', [], 2);
w('mother', 'Ibu', 'mother', '1F469', [], 2);
w('brother', 'Saudara Laki-laki', 'brother', '1F466', [], 2);
w('sister', 'Saudara Perempuan', 'sister', '1F467', [], 2);
w('baby', 'Bayi', 'baby', '1F476', [], 1);
w('grandfather', 'Kakek', 'grandfather', '1F474', [], 3);
w('grandmother', 'Nenek', 'grandmother', '1F475', [], 3);
w('boy', 'Anak Laki-laki', 'boy', 'C-BOY', [], 1);
w('girl', 'Anak Perempuan', 'girl', 'C-GIRL', [], 1);
w('friend', 'Teman', 'friend', '1F91D', [], 2);

// ───────────── Level 7 — School Objects / Benda di Sekolah ─────────────
level(7, 'school');
w('book', 'Buku', 'book', '1F4D5', ['books']);
w('pencil', 'Pensil', 'pencil', '270F', [], 1);
w('pen', 'Pulpen', 'pen', '1F58A', ['ballpoint', 'ballpoint pen', 'ball pen']);
w('ruler', 'Penggaris', 'ruler', '1F4CF');
w('eraser', 'Penghapus', 'eraser', 'C-ERASER', [], 2);
w('bag', 'Tas', 'bag', '1F392', ['backpack', 'school bag', 'schoolbag']);
w('chair', 'Kursi', 'chair', '1FA91');
w('table', 'Meja', 'table', 'C-TABLE', [], 1);
w('scissors', 'Gunting', 'scissors', '2702', ['scissor']);
w('notebook', 'Buku Catatan', 'notebook', '1F4D3', ['exercise book']);

// ───────────── Level 8 — Household Objects / Benda di Rumah ─────────────
level(8, 'household');
w('door', 'Pintu', 'door', '1F6AA');
w('window', 'Jendela', 'window', '1FA9F');
w('bed', 'Tempat Tidur', 'bed', '1F6CF');
w('lamp', 'Lampu', 'lamp', '1F4A1', ['light bulb', 'bulb']);
w('clock', 'Jam', 'clock', '23F0', ['watch', 'alarm clock']);
w('fan', 'Kipas Angin', 'fan', '1FAAD', [], 2);
w('television', 'Televisi', 'television', '1F4FA', ['tv'], 2);
w('refrigerator', 'Kulkas', 'refrigerator', 'C-FRIDGE', ['fridge'], 3);
w('sofa', 'Sofa', 'sofa', '1F6CB', ['couch'], 1);
w('mirror', 'Cermin', 'mirror', '1FA9E', [], 2);

// ───────────── Level 9 — Transportation / Kendaraan ─────────────
level(9, 'transportation');
w('car', 'Mobil', 'car', '1F697', ['automobile']);
w('bus', 'Bus', 'bus', '1F68C', [], 1);
w('bicycle', 'Sepeda', 'bicycle', '1F6B2', ['bike', 'cycle']);
w('motorcycle', 'Sepeda Motor', 'motorcycle', '1F3CD', ['motorbike', 'motor bike']);
w('train', 'Kereta Api', 'train', '1F686', [], 1);
w('airplane', 'Pesawat', 'airplane', '2708', ['plane', 'aeroplane', 'aircraft']);
w('ship', 'Kapal', 'ship', '1F6A2');
w('boat', 'Perahu', 'boat', '1F6E5', [], 1);
w('truck', 'Truk', 'truck', '1F69A', ['lorry']);
w('helicopter', 'Helikopter', 'helicopter', '1F681', [], 2);

// ───────────── Level 10 — Nature and Weather / Alam dan Cuaca ─────────────
level(10, 'nature');
w('sun', 'Matahari', 'sun', '2600');
w('moon', 'Bulan', 'moon', '1F319');
w('star', 'Bintang', 'star', '2B50');
w('cloud', 'Awan', 'cloud', '2601');
w('rain', 'Hujan', 'rain', '1F327', [], 1);
w('rainbow', 'Pelangi', 'rainbow', '1F308');
w('tree', 'Pohon', 'tree', '1F333');
w('flower', 'Bunga', 'flower', '1F33C', [], 2);
w('mountain', 'Gunung', 'mountain', '26F0');
w('river', 'Sungai', 'river', 'C-RIVER', [], 2);

export const VOCABULARY: readonly VocabEntry[] = list;

export function getEntry(id: string): VocabEntry | undefined {
  return VOCABULARY.find((e) => e.id === id);
}

/** Kosakata milik satu level, dalam urutan kurikulum (dipakai LearnScreen). */
export function wordsForLevel(lv: number): VocabEntry[] {
  return VOCABULARY.filter((e) => e.level === lv);
}

/** Semua kosakata dari Level 1 s.d. `lv` — dipakai Boss Battle (soal kumulatif). */
export function wordsUpTo(lv: number): VocabEntry[] {
  return VOCABULARY.filter((e) => e.level <= lv);
}

/**
 * Kelompok kata yang artinya terlalu mirip / mudah tertukar.
 * Kata dalam satu kelompok TIDAK akan dijadikan pengecoh satu sama lain.
 * (Pakai jawaban bahasa Inggris utama.)
 */
export const CONFUSABLE_GROUPS: readonly (readonly string[])[] = [
  ['ship', 'boat'],
  ['leg', 'foot'],
  ['hand', 'arm'],
  ['cloud', 'rain'],
  ['boy', 'brother'],
  ['girl', 'sister'],
  ['chair', 'sofa'],
  ['chair', 'table'],
  ['book', 'notebook'],
  ['car', 'truck'],
  ['bicycle', 'motorcycle'],
  ['father', 'grandfather'],
  ['mother', 'grandmother'],
  ['bus', 'truck'],
];
