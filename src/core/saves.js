// Yarım kalan maçlar. Sayfa yenilenince masadaki bahis de oyunun durumu da geri gelir.
const KEY = 'maclar';
const skip = new Set(['opponent', 'random']); // canlı nesneler: maça dönünce yeniden bağlanır
export const pack = o => JSON.parse(JSON.stringify(o, (k, v) => skip.has(k) ? undefined : v));
// Kayıttaki alanları yeni kurulmuş bir oyuna işler; içteki sınıf örnekleri (golf) korunur
export function revive(target, data) {
  for (const k in data) {
    const old = target[k], v = data[k], proto = Array.isArray(old) && old[0] && typeof old[0] === 'object' && Object.getPrototypeOf(old[0]);
    if (proto && proto !== Object.prototype && proto !== Array.prototype) v.forEach((d, i) => revive(old[i], d)); else target[k] = v;
  }
  return target;
}

export function createSaves(store = globalThis.localStorage) {
  let data = {}, off = false; const parts = {};
  try { data = JSON.parse(store.getItem(KEY)) ?? {}; } catch { /* bozuk kayıt: maçsız başla */ }
  return {
    // key bölümünün eski kaydını döndürür; bundan sonra snapshot() ile kaydedilir
    part(key, snapshot) { parts[key] = snapshot; return data[key]; },
    save() { if (off) return; for (const k in parts) data[k] = parts[k](); store.setItem(KEY, JSON.stringify(data)); },
    reset() { off = true; store.removeItem(KEY); }, // yeni oyun: ardından sayfa yenilenir
  };
}
