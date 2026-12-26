import { F1, WING, heightAt } from './layout.js';
import { SEATS } from './seats.js';
import { isSwim, changingRoom } from './swimwear.js';
import { GATHER, DISPERSE, gatherSpot } from './storyRules.js';
import { holes } from '../games/golf.js';

// Herkesin günü: saat -> iş. Saat, orada olunması gereken vakittir; yola erken çıkılır.
// home: kendi köşesi, room: odasında. Son satır ertesi sabaha kadar sürer.
export const PLANS = {
  // çalışanlar ve bar misafiri
  'lobi':         { bed: [209, 0], day: { 7.1: 'breakfast', 8: 'home', 19.2: 'dinner', 20.1: 'home', 22.5: 'sleep' } },
  'karsilama':    { bed: [209, 1], day: { 6.7: 'home', 9.8: 'breakfast', 10.5: 'home', 21.2: 'dinner', 22: 'home', 23.2: 'sleep' } },
  'plaj-barmeni': { bed: [110, 1], until: 24, table: { x: 12.7, y: -.04, z: 44.15, yaw: -Math.PI / 2, plate: .76 }, day: { 7.5: 'breakfast', 9.6: 'home', 19.5: 'dinner', 20.3: 'home', 24: 'sleep' } }, // bar 00:00'da kapanır; akşam yemeğini barın önünde yer
  'barmen':       { bed: [110, 0], day: { 2.4: 'sleep', 9.6: 'breakfast', 10.4: 'home', 20.9: 'dinner', 21.6: 'home' } },
  'kasiyer':      { bed: [210, 0], day: { 1.6: 'sleep', 9: 'breakfast', 9.8: 'home', 19: 'dinner', 19.8: 'home' } },
  'bar-misafiri': { bed: [210, 1], day: { .5: 'sleep', 9.3: 'breakfast', 11.6: 'sea', 14.6: 'home', 16.2: 'pool', 19.6: 'dinner', 20.7: 'home' } },
  // misafirler
  'guest-101': { day: { 6.8: 'room', 8: 'breakfast', 9: 'home', 14: 'golf', 16.3: 'home', 19.4: 'dinner', 20.4: 'home', 23.3: 'sleep' } },
  'guest-102': { day: { 6.2: 'room', 7.1: 'breakfast', 9: 'sea', 12.6: 'home', 15.5: 'pool', 17.6: 'home', 19.1: 'dinner', 20.2: 'home', 22.3: 'sleep' } },
  'guest-103': { day: { 7.9: 'room', 8.9: 'breakfast', 10: 'home', 20: 'dinner', 21.2: 'home', 24.2: 'sleep' } },
  'guest-104': { day: { 7.3: 'breakfast', 9.5: 'tennis', 11.8: 'pool', 13.8: 'home', 16.5: 'tennis', 18.2: 'room', 19.3: 'dinner', 20.3: 'home', 23.8: 'sleep' } },
  'guest-106': { day: { 6.9: 'room', 7.7: 'breakfast', 8.8: 'home', 11: 'golf', 13: 'home', 19.7: 'dinner', 20.7: 'home', 22.8: 'sleep' } },
  'guest-107': { day: { 8.4: 'room', 9.2: 'breakfast', 10.3: 'home', 14: 'golf', 16.4: 'home', 20.8: 'dinner', 21.8: 'home', 25.3: 'sleep' } },
  'guest-108': { day: { 6.3: 'room', 7.2: 'breakfast', 8.3: 'room', 11: 'golf', 13.2: 'room', 16: 'bar', 17.6: 'room', 19.1: 'dinner', 20.2: 'room', 21.5: 'sleep' } },
  'guest-109': { day: { 8.6: 'room', 9.4: 'breakfast', 11.4: 'pool', 13.4: 'home', 15.4: 'golf', 17.4: 'home', 20.5: 'dinner', 22: 'dance', 25: 'sleep' } },
  'guest-201': { day: { 7.8: 'room', 8.8: 'breakfast', 9.8: 'home', 12.2: 'pool', 14.4: 'home', 20.2: 'dinner', 21.9: 'dance', 24.8: 'sleep' } },
  'guest-202': { day: { 7.6: 'breakfast', 9.5: 'tennis', 12: 'sea', 15.2: 'home', 16.5: 'tennis', 18.2: 'room', 19: 'dinner', 20: 'home', 22: 'sleep' } },
  'guest-203': { day: { 6.6: 'room', 7.5: 'breakfast', 8.4: 'home', 15.4: 'golf', 17.4: 'home', 19.5: 'dinner', 20.4: 'home', 23: 'sleep' } },
  'guest-204': { day: { 6.7: 'home', 8.3: 'breakfast', 9.3: 'home', 19.8: 'dinner', 20.9: 'home', 22.6: 'sleep' } },
  'guest-205': { day: { 8.7: 'room', 9.5: 'breakfast', 10.5: 'room', 13: 'bar', 15: 'room', 20.4: 'dinner', 21.8: 'sing', 25.5: 'sleep' } },
  'guest-207': { day: { 7.6: 'room', 8.5: 'breakfast', 9.6: 'room', 12: 'bar', 14: 'room', 20.1: 'dinner', 22: 'dance', 24.4: 'sleep' } },
  'guest-208': { day: { 6.1: 'home', 7.4: 'breakfast', 8.6: 'home', 14: 'sea', 17.4: 'home', 19.35: 'dinner', 20.35: 'home', 21.8: 'sleep' } },
};
export const ACTIVITY = { gather: 'Lobide toplanıyor', home: 'Otelde', room: 'Odasında', sleep: 'Uyuyor', breakfast: 'Kahvaltıda', dinner: 'Akşam yemeğinde', pool: 'Havuzda', sea: 'Denizde yüzüyor', tennis: 'Tenis oynuyor', golf: 'Mini golf oynuyor', bar: 'Bahçe barında', dance: 'Dans pistinde', sing: 'Sahnede şarkı söylüyor' };

const E = Math.PI / 2, DAY = 1440;
const ids = Object.keys(PLANS), order = act => ids.filter(id => Object.values(PLANS[id].day).includes(act));
const nth = (act, id) => order(act).indexOf(id);
const roomX = no => WING.x0 + (no % 100 - 1) * WING.roomW;

// İşin yapılacağı yerler: {x, y, z, yaw, wait, pose, fix}. fix: eşyanın üstü, doğrudan geçilir
export function spotsFor(def, act) {
  const i = ids.indexOf(def.id), plan = PLANS[def.id];
  const seat = s => [{ ...s, y: F1, wait: 1e9, pose: 'sit', fix: true }];
  const [no, half] = plan.bed ?? [def.room, null], ry = no >= 200 ? F1 : 0, rx = roomX(no);
  switch (act) {
    case 'gather': return [gatherSpot(i)];
    case 'breakfast': return seat(SEATS[i * 7 % SEATS.length]);
    case 'dinner': if (plan.table) return [{ ...plan.table, wait: 1e9, pose: 'sit', fix: true }]; return seat(SEATS[(i * 11 + 3) % SEATS.length]);
    case 'sleep': return [{ x: rx + 2.12, y: ry, z: 4.15 + (half === null || !shared(no) ? 0 : half ? .43 : -.43), yaw: E, wait: 1e9, pose: 'sleep', fix: true }];
    case 'room': return [{ x: rx + 3.04, y: ry, z: 3.3, yaw: 0, wait: 14 + i % 7 }, { x: rx + 3.04, y: ry, z: 6.9, yaw: 0, wait: 22 + i % 9 }];
    case 'pool': { const z = 19 + nth(act, def.id) * 1.35; return [{ x: 1, y: -1.5, z, wait: 1 }, { x: 27.5, y: -1.5, z, wait: 1 }]; }
    case 'sea': { const x = -16 + nth(act, def.id) * 11; return [[x, 82], [x + 9, 84.5], [x + 5, 87.5]].map(([x, z]) => ({ x, y: heightAt(x, z), z, wait: 1 })); }
    case 'tennis': { const s = nth(act, def.id) ? 1 : -1; return [{ x: 41 + s * 9.6, y: 0, z: 40.25, yaw: -s * E, wait: 1e9, pose: 'tennis', side: s }]; }
    case 'golf': { const k = nth(act, def.id); return holes.map((_, n) => { const h = (n + k * 2 + (k >> 1)) % 6, [x, z] = holes[h], s = h < 3 ? 1 : -1; return { x: x - s * .52, y: 0, z: z + s * 2.72, yaw: s * E, wait: 24, pose: 'golf', hole: h, s }; }); }
    case 'bar': return [{ x: 7.2 + nth(act, def.id) * 2.2, y: 0, z: 42.4, yaw: Math.PI, wait: 1e9 }];
    case 'dance': { const k = nth(act, def.id); return [{ x: -12.6 + (k % 2) * 1.5, y: 0, z: 38.6 + k * 1.4, yaw: -E, wait: 9, pose: 'dance' }, { x: -10.6 + (k % 2), y: 0, z: 41.4 - k * 1.2, yaw: -E, wait: 11, pose: 'dance' }]; }
    case 'sing': return [{ x: MIC.x, y: .45, z: MIC.z, yaw: E, wait: 1e9, pose: 'sing' }];
    default: return def.stops.map(([x, z, yaw, wait]) => ({ x, y: def.y, z, yaw, wait }));
  }
}
export const MIC = { x: -19.32, z: 40 };
const shared = no => Object.values(PLANS).filter(p => p.bed?.[0] === no).length > 1;

const flat = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
const STAIR = { x: -10.7, z: 3 };
export const distance = (a, b) => Math.abs(a.y - b.y) > 2.5 && (a.y > 2 || b.y > 2) ? flat(a, STAIR) + flat(STAIR, b) + 7 : flat(a, b);

// Dakika cinsinden program; from = yola çıkış
export const PACE = 1.35; // uzun yolda tempolu yürür
export function timeline(def, speed) {
  const rows = Object.entries(PLANS[def.id].day).map(([h, act]) => ({ at: h * 60, act })).sort((a, b) => a.at - b.at);
  rows.forEach((r, i) => {
    const prev = rows[(i + rows.length - 1) % rows.length];
    const a = spotsFor(def, prev.act)[0], b = spotsFor(def, r.act)[0], via = changingRoom(def), change = isSwim(prev.act) !== isSwim(r.act);
    const lead = Math.min(150, 2 + (change ? distance(a, via) + distance(via, b) + 6 : distance(a, b)) / (speed * PACE) * 1.05);
    r.lead = lead; r.from = PLANS[def.id].until * 60 === r.at ? r.at : r.at - lead; // until: mesai tam bu saatte biter, yola ondan sonra çıkılır
  });
  // çıkışlar sırayla olsun; sofrada en az 45-60 dakika oturulur
  const seed = ids.indexOf(def.id);
  for (let k = 1; k < rows.length + 1; k++) {
    const r = rows[k % rows.length], prev = rows[k - 1], day = k === rows.length ? 1440 : 0;
    const stay = prev.act === 'breakfast' || prev.act === 'dinner' ? prev.lead + 45 + seed * 7 % 16 : 5;
    r.from = Math.max(r.from + day, prev.from + stay) - day;
  }
  rows.forEach(r => { r.arrive = r.from + r.lead; });
  return rows;
}
export function actAt(rows, minutes) {
  const m = minutes % DAY; let best = null, bd = Infinity;
  for (const r of rows) { const d = ((m - r.from) % DAY + DAY) % DAY; if (d < bd) { bd = d; best = r; } }
  return best;
}
// İlk gün herkes 10:00'da lobide olacak şekilde yola çıkar
export function gatherFrom(def, rows, speed) {
  const act = actAt(rows, GATHER - 60).act, a = spotsFor(def, act)[0], b = spotsFor(def, 'gather')[0], via = changingRoom(def);
  return GATHER - Math.min(100, 6 + (isSwim(act) ? distance(a, via) + distance(via, b) + 6 : distance(a, b)) / (speed * PACE) * 1.1);
}
export const gathering = (from, minutes) => minutes >= from && minutes < DISPERSE;
