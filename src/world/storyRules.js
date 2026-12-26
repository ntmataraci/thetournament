import { END } from '../core/standings.js';

// Hikâyenin saatleri ve sözleri (çizimsiz kısım)
export const GATHER = 10 * 60, DISPERSE = GATHER + 5;   // ilk gün 10:00: herkes lobide
export const HOST = { x: 0, y: 0, z: -8.3, yaw: 0 };    // konuşmayı yapan
export const LISTEN = { x: 0, y: 0, z: -2.9, yaw: 0, pitch: -.03 }; // oyuncunun yeri
// Konuşmacının önünde yaylar; ortadaki koridor oyuncunun görüşü için boş
const RINGS = [[2.7, [24, 46]], [3.7, [19, 36, 52]], [4.7, [16, 29, 42]], [5.8, [14, 25]]];
export const CROWD = RINGS.flatMap(([r, list]) => list.flatMap(a => [-1, 1].map(s => { const t = s * a * Math.PI / 180, x = Math.sin(t) * r, z = HOST.z + Math.cos(t) * r; return { x, y: 0, z, yaw: Math.atan2(HOST.x - x, HOST.z - z), wait: 1e9 }; })));
export const gatherSpot = i => i ? CROWD[(i - 1) % CROWD.length] : { ...HOST, wait: 1e9 }; // 0: resepsiyon görevlisi

export const SPEECH = [ // [söyleyen, söz, saniye]
  ['Derya', 'Hoş geldiniz oyuncular!', 3.6],
  ['Derya', '7 günün sonunda en çok para ve çipe sahip olan oyunu kazanır.', 5.6],
  ['Derya', 'Kaybedenler aşağıda olacaktır.', 4.6],
  ['Nil Aydın', 'Aşağıda mı? Sıralamada demek istedi… değil mi?', 4.4],
  ['Derya', 'İyi şanslar.', 3],
];
// Zaman atlaması (uyku, menüden saat seçme) açılışın ve finalin üstünden geçemez
export const gate = (minutes, seen, over) => !seen && minutes < GATHER ? GATHER : !over && minutes < END ? END : Infinity;

// Bodrumda sandalyeler halka hâlinde; kapı tarafı (−z) boş. 0. sandalye oyuncunun, kapının tam karşısında.
export const seatRing = n => Math.max(4.1, n * 1.45 / 5.5);
export function seatAt(i, n) { const r = seatRing(n), k = i % 2 ? (i + 1) / 2 : -i / 2, a = k * 5.6 / n; return { x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: Math.atan2(-Math.sin(a), -Math.cos(a)) }; }
export const winnerLine = (name, me) => me ? 'Yedi gün doldu. Kazanan sensin.' : `Yedi gün doldu. Kazanan: ${name}.`;
export const WAKE = ['Ne oluyor? Kim bağladı beni? Çözün şunu!', 'Etrafına bak… Biz ilk değiliz.'];
export const CONGRATS = 'Tebrikler, kazandın! Artık bizimlesin.', REST = 'Tabii siz de bizimlesiniz.';
