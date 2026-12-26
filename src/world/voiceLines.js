// Seslendirilmiş replikler: söz → yardimci/sesler içindeki dosya (ElevenLabs). Söz değişirse kaydı da yenilenmeli.
import { SPEECH, CONGRATS, REST, WAKE, winnerLine } from './storyRules.js';
import { TALK, WARN } from './policeRules.js';
import { PHONE, ASIDES, FAREWELL } from './rumorRules.js';
import { CHARACTERS } from './characters.js';
import { GUESTS } from './guests.js';

export const WINNERS = { 'Ada Ergin': 'ada', 'Bora Alkan': 'bora', 'Lale Soylu': 'lale', 'Mert Aras': 'mert', 'İdil Eren': 'idil', 'Selin Uçar': 'selin', 'Nil Aydın': 'nil', 'Duru Tan': 'duru', 'Can Keskin': 'can', 'Aslı Sezer': 'asli', 'Ece Akın': 'ece', 'Melis Kurt': 'melis', 'Yasemin Şen': 'yasemin', 'Defne Yalçın': 'defne', 'Sera Polat': 'sera' };
// Sesi olan karakterler: iki sevinç, iki üzüntü, selam, finaldeki veda ve yanından geçerken söyledikleri (çalışanların yalnız selamı ve söylentileri var)
export const CAST = {
  'guest-101': 'ada', 'guest-102': 'bora', 'guest-103': 'lale', 'guest-104': 'mert', 'guest-106': 'selin', 'guest-107': 'nil', 'guest-108': 'duru', 'guest-109': 'idil',
  'guest-201': 'can', 'guest-202': 'asli', 'guest-203': 'ece', 'guest-204': 'melis', 'guest-205': 'yasemin', 'guest-207': 'sera', 'guest-208': 'defne',
  lobi: 'derya', barmen: 'kenan', 'bar-misafiri': 'mine', kasiyer: 'nevin', karsilama: 'ruya', 'plaj-barmeni': 'tuna',
};
const linesOf = ([id, file]) => {
  const c = CHARACTERS[id], row = (kind, list) => list.map((text, i) => [text, `${file}-${kind}-${i + 1}`]);
  return [...row('sevinc', c.win?.[1] ?? []), ...row('uzuntu', c.lose?.[1] ?? []), [(GUESTS.find(g => g.id === id) ?? c).lines[0], file + '-selam'], ...(FAREWELL[id] ? [[FAREWELL[id], file + '-veda']] : []), ...row('gecerken', ASIDES.filter(a => a[3] === id).map(a => a[4]))];
};
export const VOICED = new Map([
  ...Object.entries(CAST).flatMap(linesOf),
  ...SPEECH.map(([, text], i) => [text, 'acilis-' + (i + 1)]),
  ...TALK.map(([, text], i) => [text, 'polis-' + (i + 1)]), [WARN[1], 'polis-uyari'],
  ...[1, 2, 3, 4].map(i => [PHONE[i], 'telefon-' + (i + 1)]), // ilk ve son arama sözsüz
  [WAKE[0], 'final-mert'], [WAKE[1], 'final-nil'], [CONGRATS, 'final-tebrik'], [REST, 'final-kalanlar'],
  [winnerLine('', true), 'kazanan-sen'], ...Object.entries(WINNERS).map(([name, file]) => [winnerLine(name, false), 'kazanan-' + file]),
]);
