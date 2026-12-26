// Gülme, ağlama ve öfke sesleri; kayıt dosyası yok, hepsi burada üretilir.
let noise;
function breath(ctx, out, at, len, freq, gain) {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + len * .3); g.gain.linearRampToValueAtTime(0, at + len); s.connect(f).connect(g).connect(out); s.start(at, Math.random() * .5); s.stop(at + len + .02);
}
// Tek hece: gırtlak (testere dişi) + iki ağız rezonansı
function syllable(ctx, out, at, len, f0, f1, vowel, gain, wobble = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, at); o.frequency.linearRampToValueAtTime(f1, at + len);
  if (wobble) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6.5; lg.gain.value = wobble; l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + len); }
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + Math.min(.04, len * .3)); g.gain.exponentialRampToValueAtTime(.0008, at + len);
  for (const [f, q, k] of vowel) { const b = ctx.createBiquadFilter(), a = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = k; o.connect(b).connect(a).connect(g); }
  g.connect(out); o.start(at); o.stop(at + len + .02);
}
const A = [[800, 5, 1], [1250, 7, .7], [2700, 8, .2]], U = [[420, 5, 1], [950, 7, .4]], E = [[560, 5, 1], [1850, 8, .5]];
const VOICES = {
  laugh(c, o, t, p) { for (let i = 0; i < 11; i++) { const at = t + i * .17 + (i > 5 ? .32 : 0), f = p * (1.45 - .035 * i) * (.97 + Math.random() * .06); breath(c, o, at - .03, .07, 1900, .1); syllable(c, o, at, .12, f * 1.08, f * .86, A, .55 * (1 - i * .05)); } },
  cry(c, o, t, p) { for (let i = 0; i < 4; i++) { const at = t + i * 1.35; for (let j = 0; j < 3; j++) breath(c, o, at + j * .13, .1, 1500, .2); syllable(c, o, at + .45, .75, p * 1.55, p * 1.05, i % 2 ? U : E, .4, p * .05); } },
  rage(c, o, t, p) { syllable(c, o, t, .32, p * 1.3, p * .8, A, .8, 9); syllable(c, o, t + .5, .55, p * 1.2, p * .65, A, .7, 12); breath(c, o, t + 1.2, .6, 700, .3); },
  cheer(c, o, t, p) { syllable(c, o, t, .22, p * 1.2, p * 1.7, E, .5); syllable(c, o, t + .3, .7, p * 1.9, p * 1.6, E, .55, 6); },
  sigh(c, o, t, p) { breath(c, o, t, .5, 1300, .15); breath(c, o, t + .55, 1.1, 800, .28); syllable(c, o, t + .6, .7, p * 1.1, p * .75, U, .12); },
  clap(c, o, t) { for (let i = 0; i < 12; i++) breath(c, o, t + i * .26, .035, 1500, .9); },
  hum(c, o, t, p) { [1.5, 1.68, 1.88, 2.25, 1.88].forEach((k, i) => syllable(c, o, t + i * .24, .22, p * k, p * k, U, .35, 4)); },
};
const KIND = { laugh: 'laugh', cry: 'cry', rage: 'rage', cheer: 'cheer', sulk: 'sigh', shrug: 'sigh', tremble: 'sigh', swoon: 'sigh', clap: 'clap', dance: 'hum' };
export function speak(bus, act, man, volume) {
  const f = VOICES[KIND[act]]; if (!bus || !f || !(volume > .02)) return; const { ctx, master } = bus, g = ctx.createGain(); g.gain.value = volume * .5; g.connect(master);
  f(ctx, g, ctx.currentTime + .06, man ? 118 : 205); setTimeout(() => g.disconnect(), 8000);
}
