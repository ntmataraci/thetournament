import { F1, WING, shoreZ, heightAt, SEA_Y } from './layout.js';

// Gizli sürprizlerin kuralları (çizimsiz, denenebilir kısım).
export const CORRIDOR = { x0: WING.x0, x1: WING.x1, z0: WING.z0, z1: 0, z: WING.z0 / 2 };
export const night = minutes => minutes % 1440 < 5 * 60;             // 00:00 - 05:00
export const floorOf = p => p.x > CORRIDOR.x0 && p.x < CORRIDOR.x1 && p.z > CORRIDOR.z0 && p.z < CORRIDOR.z1 ? (Math.abs(p.y) < .6 ? 0 : Math.abs(p.y - F1) < .6 ? 1 : -1) : -1;
// Aynı kat koridorunda (ya da girişinde) başka kimse yoksa yalnızsın
export const alone = (floor, others) => !others.some(p => Math.abs(p.y - floor * F1) < 1.5 && p.x > CORRIDOR.x0 - 3 && p.x < CORRIDOR.x1 && p.z > CORRIDOR.z0 - .2 && p.z < .2);
// Kızlar koridorun uzak ucunda belirir; her zaman en az 14 m ötede
export function twinSpot(x) { const far = x < (CORRIDOR.x0 + CORRIDOR.x1) / 2 ? CORRIDOR.x1 - 1.6 : CORRIDOR.x0 + 1.6; return Math.abs(far - x) > 27 ? x + Math.sign(far - x) * 27 : far; }
export const VANISH = 7.5, CREEP = 4.5; // bu kadar yaklaşınca kaybolurlar; bakmadığın her sefer bu kadar yaklaşırlar

export const deep = ({ pos: p, swim, dive }) => swim && dive > .8 && p.z > shoreZ(p.x) + 16;
export const LONG = 15; // canavarın geçişi, sn
const { sin, cos, PI, max, min } = Math, soft = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Başın yolu: açıktan gelir, etrafında döner, 5. metreye kadar sokulur, derine döner. o: oyuncunun yeri
export function monsterAt(t, o) {
  const a = PI / 2 + t / LONG * PI * 2.15, r = 7 + 30 * soft(4.5, 0, t) + 34 * soft(11, LONG, t) - 2 * soft(6, 7.5, t) * soft(9.5, 8, t), x = o.x + cos(a) * r, z = o.z + sin(a) * r;
  return [x, max(heightAt(x, z) + .9, SEA_Y - 3.3 + .5 * sin(t * 1.1) - 1.5 * soft(11, LONG, t)), z];
}
