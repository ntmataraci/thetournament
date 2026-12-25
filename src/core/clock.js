// Oyun saati. Pazartesi 07:00'de başlar; menüde durur, masada oynarken de işler.
export const START = 7 * 60;            // pazartesi 00:00'dan itibaren dakika
export const MINUTES_PER_SECOND = 1;    // 1 oyun dakikası = 1 gerçek saniye (bir gün 24 dakika)
export const SPEEDS = [1, 10, 30];
export const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const MEALS = [
  { id: 'breakfast', name: 'Kahvaltı', from: 7, to: 10.5 },
  { id: 'dinner', name: 'Akşam yemeği', from: 19, to: 22 },
];
const KEY = 'zaman', DAY = 1440;
export const hhmm = h => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

export function createClock(store = globalThis.localStorage) {
  let t = START, saved = 0, speed = 1;
  const old = store.getItem(KEY), n = Number(old); if (old !== null && Number.isFinite(n) && n >= START) t = n;
  saved = t;
  const save = () => { saved = t; store.setItem(KEY, t.toFixed(2)); };
  return {
    get minutes() { return t; },
    get hour() { return (t % DAY) / 60; },
    get day() { return DAYS[Math.floor(t / DAY) % 7]; },
    get text() { return this.day + ' ' + hhmm(Math.floor(t % DAY) / 60); },
    get meal() { const h = this.hour; return MEALS.find(m => h >= m.from && h < m.to) ?? null; },
    get speed() { return speed; },
    faster() { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; },
    normal() { speed = 1; },
    advance(sec) { t += sec * MINUTES_PER_SECOND * speed; if (t - saved >= 5) save(); },
    skip(min) { t += min; save(); },
    // verilen saate kadar ileri sar (gerekirse ertesi gün)
    skipTo(hour) { const d = (hour * 60 - t % DAY + DAY) % DAY; t += d || DAY; save(); },
    reset() { t = START; saved = t; store.removeItem(KEY); },
  };
}
