import { CHARACTERS } from './characters.js';

// Her karakterin oyuncuyla geçmişi: yakınlık, konuşulanlar ve son maç. Kayıt yuvalarıyla birlikte saklanır.
export const LAYERS = [0, 2, 3]; // hikâyenin 1., 2. ve 3. katmanı için gereken yakınlık
const FIELDS = { trust: 0, heard: 0, day: -1, answer: -1, won: 0, lost: 0, last: 0 }; // last: +1 son maçı o kazandı, -1 oyuncu
export const isNight = hour => hour >= 20 || hour < 5;

export function createMemory(saves) {
  const people = new Map(), old = saves?.part('gonul', () => [...people]);
  if (Array.isArray(old)) for (const row of old) {
    const [id, v] = Array.isArray(row) ? row : []; if (!CHARACTERS[id] || !v) continue;
    people.set(id, Object.fromEntries(Object.entries(FIELDS).map(([k, d]) => [k, Number.isInteger(v[k]) ? v[k] : d])));
  }
  const of = id => { let p = people.get(id); if (!p) people.set(id, p = { ...FIELDS }); return p; };
  const unlocked = id => LAYERS.filter(n => of(id).trust >= n).length;
  return {
    of, unlocked,
    chat(id, day) { const p = of(id); if (p.day === day) return; p.day = day; p.trust++; saves?.save(); }, // günde bir kez yakınlaştırır
    hear(id, layer) { const p = of(id); if (layer > p.heard) { p.heard = layer; saves?.save(); } },
    answer(id, i) { const p = of(id); if (p.answer >= 0) return; p.answer = i; p.trust = Math.max(0, p.trust + (i ? -1 : 1)); saves?.save(); },
    result(id, gain) { const p = of(id); p[gain > 0 ? 'won' : 'lost']++; p.last = Math.sign(gain); p.trust++; saves?.save(); },
    temper(id, hour) { const c = CHARACTERS[id] ?? {}, [skill, risk] = isNight(hour) && c.night || [0, 0]; return { skill, risk: risk + (c.tilt && of(id).last < 0 ? c.tilt : 0) }; },
  };
}
