// Üçüncü gün öğlen gelen iki polis (çizimsiz kısım)
export const VISIT = { from: 2 * 1440 + 12 * 60, to: 2 * 1440 + 14 * 60 }; // çarşamba 12:00; konuşma başlamadıysa 14:00'te ayrılırlar
export const COPS = [
  { id: 'polis-1', name: 'Komiser Tarık', model: 'man', from: 'barmen', height: 1.82, room: 3, x: 6.75, lag: 0 },
  { id: 'polis-2', name: 'Memur Sevgi', model: 'glasses', from: 'kasiyer', height: 1.72, room: 1, x: 7.75, lag: 1.1 },
];
export const DESK_Z = -5.3, SPEED = 1.25, EAR = 9; // konuşma, sen duyacak kadar yakındayken başlar
export const pathOf = c => [[c.x - 7.2, -24], [c.x - 7.2, -8.6], [c.x - 3.6, -5.2], [c.x, DESK_Z]];
export const TALK = [ // [söyleyen, söz, saniye]
  ['polis-1', 'İyi günler. Kayıp şahıslarla ilgili birkaç soru soracağız.', 4.6],
  ['lobi', 'Elbette. Buyurun, nasıl yardımcı olabilirim?', 3.8],
  ['polis-2', 'Geçen yaz on altı kişi bu otele giriş yapmış. Hiçbiri evine dönmemiş.', 5.4],
  ['lobi', 'Hepsi ayrıldı efendim. Misafirlerimiz bazen… acele ayrılır.', 5.4],
  ['polis-1', 'Defterinizde çıkış sütunu bomboş. On altı kişi, tek bir imza yok.', 5.2],
  ['lobi', 'Mürekkep bitmiştir.', 3.4],
  ['polis-2', 'Merdivenin altındaki kapı nereye iniyor?', 4],
  ['lobi', 'Kazan dairesine. Anahtarı kayıp. Eski borular, bilirsiniz.', 5.2],
  ['polis-1', 'Pazartesi arama izniyle geliriz.', 3.8],
  ['lobi', 'Pazartesi. Tabii. Pazartesiye kadar her yeri temizlemiş oluruz.', 5.5],
];
export const WARN = ['polis-2', 'Siz de misafir misiniz? Geceleri kapınızı kilitleyin.', 5];
// Yol üzerinde t saniyede varılan yer: [x, z, yön, vardı mı]
export function along(path, t) {
  let left = Math.max(0, t) * SPEED;
  for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], d = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); if (left < d) return [ax + (bx - ax) * left / d, az + (bz - az) * left / d, yaw, false]; left -= d; }
  return [...path.at(-1), null, true];
}
