/** Lencana (badge) yang bisa didapat pemain — Tahap 7: Reward & Progress. */
export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export const BADGES: readonly BadgeDef[] = [
  {id:'three-days',name:'Rajin Belajar',desc:'Latihan tiga hari berturut-turut',icon:'✦'},
  {id:'five-right',name:'Bidikan Jitu',desc:'Lima jawaban benar beruntun dalam sehari',icon:'★'},
  { id: 'first-hunt', name: 'Pemburu Pemula', desc: 'Menyelesaikan Vocabulary Hunt pertama', icon: '🎯' },
  { id: 'first-boss', name: 'Penakluk Boss', desc: 'Mengalahkan Boss pertama', icon: '⚔️' },
  { id: 'all-hunts', name: 'Penjelajah Kata', desc: 'Menyelesaikan semua 10 Vocabulary Hunt', icon: '🗺️' },
  { id: 'all-bosses', name: 'Juara WORD HUNTER', desc: 'Mengalahkan semua 10 Boss', icon: '🏆' },
  { id: 'master-100', name: 'Master Kosakata', desc: 'Menguasai (Mastered) 100 kata', icon: '📚' },
  { id: 'perfect-boss', name: 'Tanpa Luka', desc: 'Mengalahkan Boss tanpa kehilangan nyawa', icon: '✨' },
];

export function getBadge(id: string): BadgeDef | undefined {
  return BADGES.find((b) => b.id === id);
}
