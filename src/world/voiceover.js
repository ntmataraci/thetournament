import { VOICED } from './voiceLines.js';

const urlOf = name => new URL(`../../yardimci/sesler/${name}.mp3`, import.meta.url).href;
// Kayıtlı replikleri çalar; aynı anda tek ses. Kaydı olmayan söz sessizce altyazıda kalır.
export function createVoiceover(audio) {
  const clips = new Map(); let now = null, turn = 0;
  function load(name) {
    const { ctx } = audio.bus;
    if (!clips.has(name)) clips.set(name, fetch(urlOf(name)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { clips.delete(name); console.warn('Replik yüklenemedi:', name, e); return null; }));
    return clips.get(name);
  }
  function stop() {
    turn++; if (!now) return; const { src, gain, ctx } = now; now = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, .02); src.stop(ctx.currentTime + .12);
  }
  return {
    stop, get playing() { return !!now; },
    preload(texts) { if (audio.bus) for (const t of texts) if (VOICED.has(t)) load(VOICED.get(t)); },
    // Başlayan kaydın süresini (sn) döndürür, çalmadıysa 0. out: otelin sesi kısıkken başka çıkış. phone: ahize sesi
    async play(text, { volume = 1, out = null, phone = false } = {}) {
      stop(); const bus = audio.bus, name = VOICED.get(text); if (!bus || !name || !(volume > .02)) return 0;
      const mine = turn, buffer = await load(name); if (!buffer || mine !== turn) return 0; // bu arada başka söze geçildi
      const { ctx, speech } = bus, src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = buffer; gain.gain.value = out ? volume * audio.gain('speech') : volume; let last = src;
      if (phone) for (const [type, f] of [['highpass', 420], ['lowpass', 2900]]) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; last = last.connect(b); }
      last.connect(gain).connect(out ?? speech); const me = now = { src, gain, ctx };
      src.onended = () => { gain.disconnect(); if (now === me) now = null; }; src.start(); return buffer.duration;
    },
  };
}
