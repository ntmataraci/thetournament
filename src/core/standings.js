// Turnuva sıralaması: herkes 1000 $ ile başlar, bir hafta sonunda parası + çipi en çok olan kazanır.
import { START } from './clock.js';
import { START_CASH } from './wallet.js';

export const END = 6 * 1440 + 21 * 60;           // yedinci gün, pazar 21:00
const FIRST = 10, LAST = 23;                      // misafirler her gün 10:00-23:00 arası saat başı oynar

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const five = n => Math.round(n / 5) * 5;

// Aynı tohum ve aynı saat her zaman aynı sonucu verir; kayıt için tohum yeter.
// deals: oyuncunun misafirlerle maçları, [misafir, dakika, misafirin kazancı]; zaman sırasında.
export function createField(guests, seed, deals = []) {
  const base = rng(seed), skill = guests.map(() => base());
  let done = START, dealt = 0, money, share;
  const restart = () => { done = START; dealt = 0; money = guests.map(() => START_CASH); share = guests.map((_, i) => .2 + .4 * rng(seed + i)()); };
  restart();
  function settle(until) {
    for (; dealt < deals.length && deals[dealt][1] <= until; dealt++) { const i = guests.findIndex(g => g.id === deals[dealt][0]); if (i >= 0) money[i] = Math.max(0, money[i] + deals[dealt][2]); }
  }
  function round(at) { // rastgele eşleşme; kaybeden kazanana öder, tek kalan kasaya karşı oynar
    const r = rng(seed ^ Math.imul(at, 2654435761)), order = guests.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let k = 0; k < order.length; k += 2) {
      const a = order[k], b = order[k + 1], stake = five(Math.min(money[a], money[b] ?? Infinity) * (.04 + .08 * r()));
      const win = r() < .5 + .22 * (skill[a] - (b === undefined ? .55 : skill[b]));
      money[a] += win ? stake : -stake; if (b !== undefined) money[b] += win ? -stake : stake;
      for (const i of [a, b]) if (i !== undefined) share[i] = .15 + .5 * r();
    }
  }
  return minutes => {
    const now = Math.min(minutes, END); if (now < done) restart();
    for (let t = (Math.floor(done / 60) + 1) * 60; t <= now; t += 60) { settle(t); const h = t / 60 % 24; if (h >= FIRST && h <= LAST) round(t); done = t; }
    settle(now);
    return guests.map((g, i) => { const chips = five(money[i] * share[i]); return { id: g.id, name: g.name, cash: money[i] - chips, chips, total: money[i] }; });
  };
}
// Eşitlikte oyuncu öndedir
// others: odadaki arkadaşlar
export function rank(field, player, others = []) {
  return [{ id: 'player', name: 'Sen', cash: player.cash, chips: player.chips, total: player.cash + player.chips }, ...others, ...field].sort((a, b) => b.total - a.total).map((r, i) => ({ ...r, place: i + 1 }));
}
// Odadaki eşitlikte son sözü oda sahibinin listesi söyler: orada bulunmayan sıra benimdir
export function settleTies(rows) {
  const used = new Set(rows.map(r => r.order)); let mine = 0; while (used.has(mine)) mine++;
  return rows.map(r => r.id === 'player' ? { ...r, order: mine } : r).sort((a, b) => b.total - a.total || a.order - b.order).map((r, i) => ({ ...r, place: i + 1 }));
}
export function left(minutes) {
  const m = Math.max(0, Math.ceil(END - minutes)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d} gün ${h} saat` : h ? `${h} saat` : `${m} dakika`;
}
