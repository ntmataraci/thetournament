// Kayıtlı efektler (ElevenLabs): ad → [tepeyi 1'e getiren kazanç, baştaki sessizlik (sn)]
export const SAMPLES = {
  'kapi-gicirti': [9.5, .4], 'kapi-carpma': [1.6, .32], 'kapi-kolu': [18, .2], vurus: [2.3, 0],
  'telefon-zili': [4.8, 0], kalp: [2.3, .12], 'bodrum-ugultu': [16, 0], marti: [24, 0],
  kart: [5, .26], fis: [2.6, .08], zar: [2.8, .34], pul: [2.2, .17], domino: [16, .09], raket: [1.9, .21],
  'bilardo-top': [2.7, 0], 'bilardo-isteka': [1.7, 0], 'bilardo-bant': [3.4, 0],
};
// Yalnız sahnesi gelince yüklenenler (prepare)
export const SCENES = { 'final-muzik': [1.1, 0], 'son-muzik': [3.2, .2] };
// Kesintisiz dönen ortam sesleri: ad → kazanç
export const BEDS = { deniz: 3.5, circir: 6, gazino: 8 };
// Dönen müzikler: ad → [süre, sonundaki sönüş (sn), kazanç]; sıradaki tekrar sönüş başlamadan girer
export const TRACKS = { 'bar-muzik': [90, 9, .5], 'gece-muzik': [90, 11, .8] };
const urlOf = name => new URL(`../../yardimci/efektler/${name}.mp3`, import.meta.url).href;

export function createSamples(ctx) {
  const ready = new Map(), tracks = new Map(), beds = new Map();
  const load = name => fetch(urlOf(name)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { console.warn('Efekt yüklenemedi:', name, e); return null; });
  const fetchInto = name => load(name).then(b => { if (b) ready.set(name, b); });
  for (const name in SAMPLES) fetchInto(name);
  return {
    prepare() { for (const name in SCENES) if (!ready.has(name)) fetchInto(name); },
    // Kayıt hazır değilse null döner; çağıran eski yapay sesini çalar. len verilirse o süre boyunca döner.
    play(name, { out, volume = 1, delay = 0, len = 0, rate = 1 }) {
      const buffer = ready.get(name); if (!buffer) return null;
      const [level, skip] = SAMPLES[name] ?? SCENES[name], src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + delay; src.buffer = buffer; src.playbackRate.value = rate; g.gain.value = level * volume;
      if (len) { src.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * volume, t + 2.5); g.gain.setValueAtTime(level * volume, t + len - 2.5); g.gain.linearRampToValueAtTime(0, t + len); }
      src.connect(g).connect(out); src.onended = () => g.disconnect(); src.start(t, skip); if (len) src.stop(t + len); return src;
    },
    // Dönen müzik: yalnız duyulacağı zaman yüklenir. false dönerse kayıt yok demektir.
    music(name, out, audible) {
      let s = tracks.get(name); if (!s) { if (!audible) return true; tracks.set(name, s = { buffer: null, failed: false, next: 0 }); load(name).then(b => { s.buffer = b; s.failed = !b; }); }
      const t = ctx.currentTime, [length, tail, level] = TRACKS[name]; if (!s.buffer || !audible || t < s.next) return !s.failed;
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = s.buffer; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 1.5);
      src.connect(g).connect(out); src.onended = () => g.disconnect(); src.start(t); s.next = t + length - tail; return true;
    },
    // Ortam sesi: amount 0–1. İlk duyulacağı an yüklenir; çalmaya başladıysa true döner.
    bed(name, out, amount) {
      let s = beds.get(name);
      if (!s) { if (amount < .005) return false; beds.set(name, s = { gain: null, now: 0 }); load(name).then(b => { if (!b) return; const src = ctx.createBufferSource(); s.gain = ctx.createGain(); s.gain.gain.value = 0; src.buffer = b; src.loop = true; src.connect(s.gain).connect(out); src.start(); }); }
      if (s.gain && Math.abs(amount - s.now) > (amount ? .02 : 0)) { s.now = amount; s.gain.gain.setTargetAtTime(amount * BEDS[name], ctx.currentTime, .5); }
      return !!s.gain;
    },
  };
}
