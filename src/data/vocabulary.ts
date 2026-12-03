/**
 * DATABASE KOSAKATA WORD HUNTER
 * ==============================
 * Cara menambah kata baru (cukup tambahkan satu baris di kategori yang
 * sesuai):
 *
 *   w('id-unik', 'Kata Indonesia', 'english', 'KODE_GAMBAR', [jawaban lain], kesulitan)
 *
 * - 'english'      : jawaban utama (huruf kecil).
 * - [jawaban lain] : variasi yang juga BENAR, mis. ['bike'] untuk bicycle.
 * - KODE_GAMBAR    : kode ilustrasi OpenMoji (lihat src/art/items/).
 * - kesulitan      : 1 = mudah, 2 = sedang, 3 = sulit. Jika dikosongkan,
 *                    dihitung otomatis dari panjang kata.
 */

export const CATEGORIES = [
  'animals',
  'fruits',
  'vegetables',
  'food',
  'body',
  'school',
  'household',
  'transportation',
  'nature',
  'activities',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Difficulty = 1 | 2 | 3;

export const CATEGORY_LABELS: Record<Category, { en: string; id: string }> = {
  animals: { en: 'Animals', id: 'Hewan' },
  fruits: { en: 'Fruits', id: 'Buah' },
  vegetables: { en: 'Vegetables', id: 'Sayur' },
  food: { en: 'Food & Drinks', id: 'Makanan & Minuman' },
  body: { en: 'Body Parts', id: 'Anggota Tubuh' },
  school: { en: 'School Supplies', id: 'Alat Sekolah' },
  household: { en: 'Household Objects', id: 'Benda Rumah' },
  transportation: { en: 'Transportation', id: 'Transportasi' },
  nature: { en: 'Nature', id: 'Alam' },
  activities: { en: 'Daily Activities', id: 'Kegiatan Sehari-hari' },
};

export interface VocabEntry {
  id: string;
  indonesian: string;
  english: string;
  /** Semua jawaban yang diterima (termasuk english). */
  accepted: string[];
  category: Category;
  /** Kode ilustrasi (nama file di src/art/items/). */
  icon: string;
  difficulty: Difficulty;
}

function autoDifficulty(english: string): Difficulty {
  const n = english.replace(/\s+/g, '').length;
  return n <= 4 ? 1 : n <= 7 ? 2 : 3;
}

let currentCategory: Category = 'animals';
function cat(c: Category): void {
  currentCategory = c;
}
const list: VocabEntry[] = [];
function w(id: string, indonesian: string, english: string, icon: string, also: string[] = [], difficulty?: Difficulty): void {
  list.push({
    id,
    indonesian,
    english,
    accepted: [english, ...also],
    category: currentCategory,
    icon,
    difficulty: difficulty ?? autoDifficulty(english),
  });
}

// ───────────── 1. Animals / Hewan ─────────────
cat('animals');
w('cat', 'Kucing', 'cat', '1F408');
w('dog', 'Anjing', 'dog', '1F415');
w('fish', 'Ikan', 'fish', '1F41F');
w('bird', 'Burung', 'bird', '1F426');
w('cow', 'Sapi', 'cow', '1F404');
w('rabbit', 'Kelinci', 'rabbit', '1F407', ['bunny']);
w('monkey', 'Monyet', 'monkey', '1F412', ['ape']);
w('elephant', 'Gajah', 'elephant', '1F418');
w('tiger', 'Harimau', 'tiger', '1F405', [], 2);
w('butterfly', 'Kupu-kupu', 'butterfly', '1F98B');

// ───────────── 2. Fruits / Buah ─────────────
cat('fruits');
w('apple', 'Apel', 'apple', '1F34E', [], 1);
w('banana', 'Pisang', 'banana', '1F34C');
w('grapes', 'Anggur', 'grapes', '1F347', ['grape']);
w('orange', 'Jeruk', 'orange', '1F34A', ['tangerine', 'mandarin']);
w('mango', 'Mangga', 'mango', '1F96D', [], 1);
w('pineapple', 'Nanas', 'pineapple', '1F34D');
w('watermelon', 'Semangka', 'watermelon', '1F349');
w('strawberry', 'Stroberi', 'strawberry', '1F353');
w('cherry', 'Ceri', 'cherry', '1F352', ['cherries'], 2);

// ───────────── 3. Vegetables / Sayur ─────────────
cat('vegetables');
w('carrot', 'Wortel', 'carrot', '1F955');
w('corn', 'Jagung', 'corn', '1F33D', ['maize']);
w('potato', 'Kentang', 'potato', '1F954');
w('tomato', 'Tomat', 'tomato', '1F345');
w('onion', 'Bawang Merah', 'onion', '1F9C5', ['shallot', 'red onion']);
w('chili', 'Cabai', 'chili', '1F336', ['chilli', 'chile', 'chili pepper', 'chilli pepper', 'hot pepper'], 2);
w('cucumber', 'Mentimun', 'cucumber', '1F952');
w('broccoli', 'Brokoli', 'broccoli', '1F966');
w('eggplant', 'Terong', 'eggplant', '1F346', ['aubergine']);

// ───────────── 4. Food & Drinks / Makanan & Minuman ─────────────
cat('food');
w('rice', 'Nasi', 'rice', '1F35A', ['cooked rice']);
w('bread', 'Roti', 'bread', '1F35E', [], 1);
w('egg', 'Telur', 'egg', '1F95A');
w('milk', 'Susu', 'milk', '1F95B');
w('tea', 'Teh', 'tea', '1F375');
w('cake', 'Kue', 'cake', '1F370');
w('candy', 'Permen', 'candy', '1F36C', ['sweet', 'sweets']);
w('noodles', 'Mi', 'noodles', '1F35C', ['noodle']);
w('icecream', 'Es Krim', 'ice cream', '1F368', ['icecream'], 2);

// ───────────── 5. Body Parts / Anggota Tubuh ─────────────
cat('body');
w('eye', 'Mata', 'eye', '1F441', ['eyes']);
w('ear', 'Telinga', 'ear', '1F442', ['ears']);
w('nose', 'Hidung', 'nose', '1F443');
w('mouth', 'Mulut', 'mouth', '1F444', ['lips'], 2);
w('hand', 'Tangan', 'hand', '270B', ['hands']);
w('foot', 'Kaki', 'foot', '1F9B6', ['feet', 'leg', 'legs']);
w('tooth', 'Gigi', 'tooth', '1F9B7', ['teeth'], 2);
w('tongue', 'Lidah', 'tongue', '1F445', [], 3);
w('bone', 'Tulang', 'bone', '1F9B4', ['bones']);

// ───────────── 6. School Supplies / Alat Sekolah ─────────────
cat('school');
w('book', 'Buku', 'book', '1F4D5', ['books']);
w('pencil', 'Pensil', 'pencil', '270F', [], 1);
w('pen', 'Pulpen', 'pen', '1F58A', ['ballpoint', 'ballpoint pen', 'ball pen']);
w('ruler', 'Penggaris', 'ruler', '1F4CF');
w('scissors', 'Gunting', 'scissors', '2702', ['scissor']);
w('backpack', 'Tas Ransel', 'backpack', '1F392', ['bag', 'school bag', 'schoolbag', 'rucksack']);
w('crayon', 'Krayon', 'crayon', '1F58D', ['crayons'], 1);
w('notebook', 'Buku Tulis', 'notebook', '1F4D3', ['exercise book', 'writing book']);

// ───────────── 7. Household Objects / Benda Rumah ─────────────
cat('household');
w('bed', 'Tempat Tidur', 'bed', '1F6CF');
w('chair', 'Kursi', 'chair', '1FA91');
w('door', 'Pintu', 'door', '1F6AA');
w('window', 'Jendela', 'window', '1FA9F');
w('key', 'Kunci', 'key', '1F511');
w('clock', 'Jam', 'clock', '23F0', ['alarm clock', 'watch']);
w('broom', 'Sapu', 'broom', '1F9F9', [], 2);
w('soap', 'Sabun', 'soap', '1F9FC');
w('toothbrush', 'Sikat Gigi', 'toothbrush', '1FAA5', ['tooth brush']);

// ───────────── 8. Transportation / Transportasi ─────────────
cat('transportation');
w('car', 'Mobil', 'car', '1F697', ['automobile']);
w('bicycle', 'Sepeda', 'bicycle', '1F6B2', ['bike', 'cycle']);
w('train', 'Kereta Api', 'train', '1F686', [], 1);
w('ship', 'Kapal', 'ship', '1F6A2', ['boat']);
w('airplane', 'Pesawat', 'airplane', '2708', ['plane', 'aeroplane', 'aircraft']);
w('truck', 'Truk', 'truck', '1F69A', ['lorry']);
w('motorcycle', 'Sepeda Motor', 'motorcycle', '1F3CD', ['motorbike', 'motor bike', 'motor cycle']);
w('helicopter', 'Helikopter', 'helicopter', '1F681', [], 2);

// ───────────── 9. Nature / Alam ─────────────
cat('nature');
w('sun', 'Matahari', 'sun', '2600');
w('moon', 'Bulan', 'moon', '1F319');
w('star', 'Bintang', 'star', '2B50');
w('tree', 'Pohon', 'tree', '1F333');
w('flower', 'Bunga', 'flower', '1F33C', [], 2);
w('cloud', 'Awan', 'cloud', '2601');
w('fire', 'Api', 'fire', '1F525');
w('mountain', 'Gunung', 'mountain', '26F0');
w('rainbow', 'Pelangi', 'rainbow', '1F308');
w('volcano', 'Gunung Berapi', 'volcano', '1F30B', [], 3);

// ───────────── 10. Daily Activities / Kegiatan Sehari-hari ─────────────
cat('activities');
w('run', 'Berlari', 'run', '1F3C3', ['running', 'runs']);
w('walk', 'Berjalan', 'walk', '1F6B6', ['walking', 'walks']);
w('swim', 'Berenang', 'swim', '1F3CA', ['swimming', 'swims']);
w('sleep', 'Tidur', 'sleep', '1F6CC', ['sleeping', 'sleeps'], 2);
w('cook', 'Memasak', 'cook', '1F373', ['cooking', 'cooks'], 2);
w('write', 'Menulis', 'write', '270D', ['writing', 'writes'], 2);
w('sing', 'Bernyanyi', 'sing', '1F9D1-200D-1F3A4', ['singing', 'sings'], 2);
w('dance', 'Menari', 'dance', '1F483', ['dancing', 'dances'], 2);
w('bathe', 'Mandi', 'take a bath', '1F6C0', ['bathe', 'bath', 'have a bath', 'take a shower', 'shower', 'bathing'], 3);

export const VOCABULARY: readonly VocabEntry[] = list;

export function getEntry(id: string): VocabEntry | undefined {
  return VOCABULARY.find((e) => e.id === id);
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
  ['book', 'notebook'],
  ['eye', 'eyes'],
  ['car', 'truck'],
  ['bicycle', 'motorcycle'],
];
