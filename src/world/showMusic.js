// Gösteri müziği: darbuka + mızraplı saz, tarayıcıda üretilir. Ezgiler bu oyun için yazıldı.
export const BEAT = { dansoz: .5, dansci: .62 }; // vuruş süresi (sn)
const freq = m => 440 * 2 ** ((m - 69) / 12);
// steps: vuruş başına adım. D: düm, T: tek, k: ka. Ezgi: her adıma bir MIDI notası, 0 = sus. İki gam da Re üzerinde.
const SONGS = {
  dansoz: { steps: 2, drum: 'DTkTDkTk', bass: 38, tune: [ // hicaz, 4/4 maksum
    62, 0, 63, 66, 67, 66, 63, 62, 66, 0, 67, 69, 67, 66, 63, 0, 69, 0, 70, 69, 67, 0, 66, 67, 66, 63, 62, 63, 62, 0, 0, 0,
    69, 69, 70, 72, 74, 0, 72, 70, 69, 0, 70, 69, 67, 66, 67, 0, 66, 67, 69, 67, 66, 63, 66, 63, 62, 0, 63, 0, 62, 0, 0, 0] },
  dansci: { steps: 2, drum: 'D-T-D-TkD-T-T-D-Tk', bass: 38, tune: [ // ağır 9'luk
    62, 0, 0, 65, 67, 0, 69, 0, 0, 0, 67, 65, 67, 0, 65, 64, 62, 0, 69, 0, 0, 70, 69, 0, 67, 0, 65, 0, 67, 69, 67, 0, 65, 64, 65, 0,
    74, 0, 0, 72, 70, 0, 69, 0, 0, 0, 67, 0, 69, 70, 69, 67, 65, 0, 67, 0, 65, 64, 62, 0, 65, 0, 64, 0, 62, 0, 0, 0, 62, 0, 0, 0] },
};

export function createShowMusic(audio) {
  let bus = null, noise, kind = null, start = 0, step = 0;
  function open(ctx, master) {
    bus = ctx.createGain(); bus.gain.value = 0; bus.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(ctx, t, peak, dur) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(bus); return g; }
  function drum(ctx, c, t) {
    if (c === 'D') { const o = ctx.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(68, t + .12); o.connect(env(ctx, t, .55, .32)); o.start(t); o.stop(t + .34); return; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = c === 'T' ? 2300 : 3300; f.Q.value = 1.6; s.connect(f); f.connect(env(ctx, t, c === 'T' ? .3 : .12, .09)); s.start(t); s.stop(t + .1);
  }
  function pluck(ctx, m, t, vol, dur) {
    const f = ctx.createBiquadFilter(), g = env(ctx, t, vol, dur); f.type = 'lowpass'; f.frequency.setValueAtTime(3400, t); f.frequency.exponentialRampToValueAtTime(700, t + dur); f.connect(g);
    for (const [k, detune] of [[1, -5], [1, 6]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq(m) * k; o.detune.value = detune; o.connect(f); o.start(t); o.stop(t + dur + .02); }
  }
  return {
    // Çalan vuruşu döndürür (dans buna uyar); ses kapalı ya da açılmamışsa null
    update(next, volume) {
      const { ctx, music: master } = audio.bus ?? {}; if (!ctx || ctx.state !== 'running') { kind = null; return null; }
      if (!bus) open(ctx, master); const now = ctx.currentTime;
      bus.gain.setTargetAtTime(next ? volume * .4 : 0, now, .25);
      if (next !== kind) { kind = next; start = now + .15; step = 0; }
      if (!kind) return null;
      const song = SONGS[kind], len = BEAT[kind] / song.steps;
      if (start + step * len < now - .3) step = Math.ceil((now - start) / len); // sekme arkadayken biriken notaları atla
      for (; start + step * len < now + .25; step++) {
        const t = Math.max(now, start + step * len); if (volume < .01) continue;
        const c = song.drum[step % song.drum.length], m = song.tune[step % song.tune.length];
        if (c !== '-') drum(ctx, c, t); if (m) pluck(ctx, m, t, .13, .42);
        if (c === 'D') pluck(ctx, song.bass, t, .12, .6);
      }
      return Math.max(0, (now - start) / BEAT[kind]);
    },
  };
}
