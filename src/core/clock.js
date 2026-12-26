// Oyun saati. Pazartesi 07:00'de başlar; menüde durur, oyun oynarken yavaşlar.
export const START = 7 * 60;            // pazartesi 00:00'dan itibaren dakika
export const MINUTES_PER_SECOND = 1;    // 1 oyun dakikası = 1 gerçek saniye (bir gün 24 dakika)
export const PLAY_RATE = 1 / 10;       // masada, kortta, parkurda: 10 gerçek saniye = 1 oyun dakikası
export const SPEEDS = [1, 10, 30];
export const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const MEALS = [
  { id: 'breakfast', name: 'Kahvaltı', from: 7, to: 10.5 },
  { id: 'dinner', name: 'Akşam yemeği', from: 19, to: 22 },
];
const KEY = 'zaman', DAY = 1440;
export const hhmm = h => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

export function createClock(store = globalThis.localStorage) {
  let t = START, saved = 0, speed = 1, own = null, goal = 0, flow = 1; // own: arkadaşın odasındayken duran kendi saatim
  const old = store.getItem(KEY), n = Number(old); if (old !== null && Number.isFinite(n) && n >= START) t = n;
  saved = t;
  let gate = () => Infinity; // zaman atlaması bu dakikayı geçemez
  const leap = to => { const g = gate(t); t = t < g ? Math.min(to, g) : to; save(); };
  const save = () => { saved = t; store.setItem(KEY, (own ?? t).toFixed(2)); };
  return {
    get minutes() { return t; },
    get hour() { return (t % DAY) / 60; },
    get day() { return DAYS[Math.floor(t / DAY) % 7]; },
    get text() { return this.day + ' ' + hhmm(Math.floor(t % DAY) / 60); },
    get meal() { const h = this.hour; return MEALS.find(m => h >= m.from && h < m.to) ?? null; },
    get speed() { return speed; },
    faster() { if (own !== null) return; speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; },
    normal() { if (own === null) speed = 1; },
    // Odadayken saat oda sahibininkidir; rate: saniyede kaç dakika aktığı
    get following() { return own !== null; },
    get own() { return own ?? t; },
    follow(minutes, rate) { if (own === null) { own = t; t = minutes; } goal = minutes; flow = rate; speed = Math.max(1, Math.round(rate)); if (Math.abs(goal - t) > 10 + 2 * rate) t = goal; },
    release() { if (own === null) return; t = saved = own; own = null; speed = 1; },
    save,
    set gate(f) { gate = f; },
    advance(sec, rate = 1) {
      if (own !== null) { const d = sec * flow; goal += d; t += Math.max(0, d + (goal - t - d) * Math.min(1, sec * 2)); return; } // geri sarmadan yetişir
      t += sec * MINUTES_PER_SECOND * speed * rate; if (t - saved >= 5) save();
    },
    skip(min) { if (own !== null) return; leap(t + min); },
    // verilen saate kadar ileri sar (gerekirse ertesi gün)
    skipTo(hour) { if (own !== null) return; const d = (hour * 60 - t % DAY + DAY) % DAY; leap(t + (d || DAY)); },
    reset() { own = null; t = START; saved = t; store.removeItem(KEY); },
  };
}
