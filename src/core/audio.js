import { F1, SEA_Y, POOL_WATER_Y, inPool, heightAt, shoreZ } from '../world/layout.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Kutu hacmine olan en kısa Öklid mesafesi (içindeyse 0)
function boxDist(p, x0, x1, y0, y1, z0, z1) {
  const dx = Math.max(x0 - p.x, 0, p.x - x1);
  const dy = Math.max(y0 - p.y, 0, p.y - y1);
  const dz = Math.max(z0 - p.z, 0, p.z - z1);
  return Math.hypot(dx, dy, dz);
}

// Beyaz / pembe / kahverengi gürültü tamponları
function makeNoiseBuffer(ctx, seconds = 4, type = 'white') {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'white') {
        d[i] = w;
      } else if (type === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else {
        // brown
        last = (last + 0.02 * w) / 1.02;
        d[i] = Math.max(-0.9, Math.min(0.9, last * 2.8));
      }
    }
    // Döngü geçişini yumuşat (crossfade)
    const fade = Math.min(2048, len >> 3);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      d[i] = d[i] * t + d[len - fade + i] * (1 - t);
    }
  }
  return buf;
}

// AudioParam'a yalnızca hedef değer değiştiğinde yumuşak geçiş uygula (gereksiz timeline yığılmasını önler)
function smoothParam(param, target, now, tc, eps = 0.002) {
  if (param._lastTarget !== undefined && Math.abs(param._lastTarget - target) < eps) return;
  param._lastTarget = target;
  param.setTargetAtTime(target, now, tc);
}

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Oyuncunun bastığı zemin türünü konum ve bölgeye göre belirle
function getSurface(pos, areaName) {
  const { x, y, z } = pos;
  const inSeaWater = z > shoreZ(x) - 0.6 && y < SEA_Y + 0.25;
  const inPoolWater = inPool(x, z) && y < POOL_WATER_Y + 0.25;
  if (inSeaWater || inPoolWater) return 'water';

  if (areaName === 'Gazino' || areaName.startsWith('Oda koridoru')) return 'carpet';
  if (
    areaName.startsWith('Oda ') ||
    areaName === 'Yemek salonu' ||
    areaName === 'Deniz terası & bar' ||
    areaName === 'Üst galeri' ||
    areaName === 'Oda balkonları'
  ) return 'wood';
  if (areaName === 'Kumsal' || areaName === 'Deniz') return 'sand';
  if (areaName === 'Çim bahçe' || areaName === 'Bahçe') {
    // Kumsala yakın geçiş bölgesi
    if (shoreZ(x) - z < 16) return 'sand';
    return 'grass';
  }
  // Lobi, WC, Havuz çevresi, Otel girişi, Gazino terası, Oda terasları -> taş/mermer
  return 'stone';
}

// Oyuncu kapalı mekân içinde mi? (Deniz dalgası ve dış ses sönümlemesi için)
function isIndoors(p) {
  // Oda kanadı
  if (p.x > 12 && p.x < 57 && p.y >= -0.2 && p.y < 7.6 && p.z > -2.4 && p.z < 8) return true;
  // Lobi & üst galeri & WC
  if (p.x > -12 && p.x < 12 && p.y >= -0.2 && p.y < 7.6 && p.z > -10 && p.z < 9) return true;
  // Gazino (alt kat)
  if (p.x > -40 && p.x < -12 && p.y >= -0.2 && p.y < 3.7 && p.z > -10 && p.z < 12) return true;
  // Yemek salonu (üst kat kapalı kısım)
  if (p.x > -40 && p.x < -12 && p.y >= 3.8 && p.y < 7.6 && p.z > -10 && p.z < 1) return true;
  return false;
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = localStorage.getItem('ses') === 'kapali';
  let ready = false;

  // Gürültü tamponları
  let whiteBuf = null;
  let pinkBuf = null;
  let brownBuf = null;

  // 1) Deniz dalga düğümleri
  let seaGain = null;
  let seaLowFilter = null;
  let seaWashGain = null;
  let seaWashFilter = null;
  let seaSubGain = null;
  let seaPhase1 = 0;
  let seaPhase2 = 1.7;
  let seaUpdateAccum = 0;

  // 2) Oyun salonu (Gazino) düğümleri
  let casinoGain = null;
  let casinoFilter = null;
  let nextCasinoEvent = 0.8;
  let casinoIntensity = 0;
  let tableBus = null;

  // 3) Bar & Yemekhane müziği düğümleri
  let musicGain = null;
  let musicFilter = null;
  let musicNextBeat = 0;
  let musicStep = 0;
  let musicIntensity = 0;

  // 4) Adım sesi durumu
  let stepDist = 0;
  let stepSide = 1;
  let wasOnGround = true;
  let prevY = 0;
  let swimTimer = 0;

  // Akdeniz Bossa-Lounge akor yürüyüşü (MIDI notaları)
  // Her bar 8 sekizlik adım (toplam 8 bar = 64 adım)
  const CHORDS = [
    { bass: 41, notes: [57, 60, 64, 67], mel: [72, 74, 76, 72] }, // Fmaj9
    { bass: 38, notes: [57, 60, 64, 65], mel: [69, 72, 74, 69] }, // Dm9
    { bass: 43, notes: [58, 62, 65, 69], mel: [74, 72, 70, 69] }, // Gm9
    { bass: 48, notes: [58, 62, 64, 69], mel: [76, 74, 72, 67] }, // C13
    { bass: 45, notes: [55, 60, 64, 67], mel: [72, 76, 79, 76] }, // Am7
    { bass: 50, notes: [54, 60, 63, 69], mel: [74, 72, 69, 66] }, // D7b9
    { bass: 43, notes: [58, 62, 65, 69], mel: [70, 74, 77, 74] }, // Gm9
    { bass: 48, notes: [58, 62, 64, 67], mel: [72, 70, 67, 64] }, // C9
  ];
  // Bossa nova ritim kalıbı (8 sekizlik per bar)
  const CHORD_HITS = [1, 0, 0, 1, 0, 0, 1, 0];
  const BASS_HITS = [1, 0, 0, 1, 1, 0, 0, 1];
  const RIM_HITS = [1, 0, 0, 1, 0, 0, 1, 0];

  function init() {
    if (ready) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // 'playback' tampon boyutu WebGL kare yükü altında ses cızırtısını / buffer underrun'ı önler
    try { ctx = new AC({ latencyHint: 'playback' }); } catch { ctx = new AC(); }

    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;

    // Yumuşak güvenlik sınırlayıcısı (clipping'i önler, normal sese dokunmaz)
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.005;
    comp.release.value = 0.15;
    master.connect(comp);
    comp.connect(ctx.destination);

    whiteBuf = makeNoiseBuffer(ctx, 4, 'white');
    pinkBuf = makeNoiseBuffer(ctx, 5, 'pink');
    brownBuf = makeNoiseBuffer(ctx, 6, 'brown');

    setupSea();
    setupCasino();
    setupMusic();

    ready = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function makeLoopNoise(buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start(0, Math.random() * 2);
    return src;
  }

  /* ============ 1. DENİZ DALGA SESİ ============ */
  function setupSea() {
    seaGain = ctx.createGain();
    seaGain.gain.value = 0;
    seaGain.connect(master);

    // Derin dalga uğultusu (kahverengi gürültü + alçak geçiren filtre)
    const surfSrc = makeLoopNoise(brownBuf);
    seaLowFilter = ctx.createBiquadFilter();
    seaLowFilter.type = 'lowpass';
    seaLowFilter.frequency.value = 260;
    seaLowFilter.Q.value = 0.7;

    seaSubGain = ctx.createGain();
    seaSubGain.gain.value = 0.55;
    surfSrc.connect(seaLowFilter);
    seaLowFilter.connect(seaSubGain);
    seaSubGain.connect(seaGain);

    // Kıyı köpük/yıkama sesi (pembe gürültü + bant geçiren filtre)
    const washSrc = makeLoopNoise(pinkBuf);
    seaWashFilter = ctx.createBiquadFilter();
    seaWashFilter.type = 'bandpass';
    seaWashFilter.frequency.value = 850;
    seaWashFilter.Q.value = 0.6;

    seaWashGain = ctx.createGain();
    seaWashGain.gain.value = 0.25;
    washSrc.connect(seaWashFilter);
    seaWashFilter.connect(seaWashGain);
    seaWashGain.connect(seaGain);
  }

  /* ============ 2. OYUN SALONU (GAZİNO) SESİ ============ */
  function setupCasino() {
    casinoGain = ctx.createGain();
    casinoGain.gain.value = 0;

    casinoFilter = ctx.createBiquadFilter();
    casinoFilter.type = 'lowpass';
    casinoFilter.frequency.value = 3600;
    casinoFilter.connect(casinoGain);
    casinoGain.connect(master);
  }

  // Fiş şıngırtısı (seramik/kil poker fişi)
  function playChipClink(now, pan = 0, vol = 1, destination = casinoFilter) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = p || destination;
    if (p) { p.pan.value = pan; p.connect(destination); }

    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.045 + Math.random() * 0.035);
      const baseFreq = 2600 + Math.random() * 900;
      for (const mult of [1, 1.52, 2.38]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq * mult, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.032 * vol / mult, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045 + Math.random() * 0.025);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.08);
      }
    }
  }

  // Kart karıştırma / dağıtma sesi
  function playCardFlick(now, pan = 0, vol = 1) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = p || casinoFilter;
    if (p) { p.pan.value = pan; p.connect(casinoFilter); }

    const count = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.04 + Math.random() * 0.025);
      const src = ctx.createBufferSource();
      src.buffer = whiteBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1800 + Math.random() * 1200;
      flt.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055 * vol, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      src.connect(flt); flt.connect(g); g.connect(out);
      src.start(t, Math.random() * 2, 0.04);
    }
  }

  // Tavla zarı veya domino taşı tıkırtısı (ahşap/fildişi)
  function playWoodClack(now, pan = 0, vol = 1) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = p || casinoFilter;
    if (p) { p.pan.value = pan; p.connect(casinoFilter); }

    const taps = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < taps; i++) {
      const t = now + i * (0.055 + Math.random() * 0.045);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const f = 750 + Math.random() * 450;
      osc.frequency.setValueAtTime(f * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.028);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06 * vol * (1 - i * 0.16), t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      osc.connect(g); g.connect(out);
      osc.start(t); osc.stop(t + 0.045);
    }
  }

  // Masa sesleri ortam filtresinden bağımsızdır. Masadan kalkınca sıradaki
  // dağıtım ve zar seslerini de aynı kanaldan kes.
  function stopTable() {
    tableBus?.disconnect();
    tableBus = null;
    if (ready) musicNextBeat = ctx.currentTime + .1;
  }

  function tableSound(kind, count = 1, opponent = false, delay = 0) {
    if (!ready || muted || ctx.state !== 'running') return;
    if (!tableBus) {
      tableBus = ctx.createGain();
      tableBus.connect(master);
    }
    const now = ctx.currentTime + delay;
    const level = opponent ? .76 : 1;
    const pan = opponent ? .18 : -.12;
    if (kind === 'chips') return playChipClink(now, pan, level * 1.75, tableBus);
    const out = ctx.createStereoPanner?.() || ctx.createGain();
    if (out.pan) out.pan.value = pan;
    out.connect(tableBus);

    function envelope(t, peak, attack, duration) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(peak * level, t + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
      gain.connect(out);
      return gain;
    }
    function brush(t, hz, end, volume, duration) {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      source.buffer = whiteBuf;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(hz, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + duration);
      source.connect(filter).connect(envelope(t, volume, duration * .18, duration));
      source.start(t, Math.random() * 3, duration);
    }
    function tap(t, hz, volume) {
      const pitch = hz * (.94 + Math.random() * .12);
      brush(t, 4400, 1100, volume * .85, .015);
      for (const [ratio, weight, tail] of [[1,1,.066],[2.73,.52,.038],[5.1,.28,.022]]) {
        const osc = ctx.createOscillator();
        osc.frequency.value = pitch * ratio;
        osc.connect(envelope(t, volume * weight, .001, tail));
        osc.start(t);
        osc.stop(t + tail);
      }
    }
    if (kind === 'putt') {
      tap(now,1030,.1);tap(now+.005,340,.063);
    } else if (kind === 'rail') tap(now,510,.063);
    else if (kind === 'cup') {
      tap(now,480,.087);tap(now+.065,730,.062);tap(now+.118,550,.035);
    } else if (kind === 'water') brush(now,2800,340,.24,.34);
    else if (kind === 'racket') {
      brush(now,3800,730,.25,.09);tap(now,195,.16);tap(now+.002,585,.085);
    } else if (kind === 'bounce') tap(now,175,.105);
    else if (kind === 'card') {
      for (let i = 0; i < count; i++) {
        const t = now + i * .105;
        brush(t, 2500 + Math.random()*900, 750, .21, .12);
        brush(t + .035, 5500, 2700, .1, .042);
        tap(t + .069, 245, .047);
      }
    } else if (kind === 'dice') {
      [0,.023,.094,.136,.187,.226,.27,.295,.319].forEach((dt,i) =>
        tap(now + dt, i%2 ? 930 : 730, .085 * (1-i*.09)));
    } else if (kind === 'domino') {
      for (let i = 0; i < count; i++) {
        const t = now + i * .063;
        tap(t, 610, .115);
        tap(t + .021, 1160, .062);
      }
    } else if (kind === 'draw') {
      brush(now, 1300, 520, .16, .17);
      tap(now + .1, 830, .052);
    } else if (kind === 'checker') {
      brush(now, 850, 390, .14, .095);
      tap(now + .055, 365, .13);
      if (count > 1) tap(now + .125, 690, .096);
    }
  }

  /* ============ 3. BAR & YEMEKHANE MÜZİĞİ ============ */
  function setupMusic() {
    musicGain = ctx.createGain();
    musicGain.gain.value = 0;

    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 4800;
    musicFilter.Q.value = 0.5;

    musicFilter.connect(musicGain);
    musicGain.connect(master);

    musicNextBeat = ctx.currentTime + 0.1;
  }

  function playRhodesNote(freq, time, dur, gainPeak) {
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const g = ctx.createGain();
    const hg = ctx.createGain();

    g.gain.value = 0;
    hg.gain.value = 0;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, time);

    hg.gain.setValueAtTime(0, time);
    hg.gain.linearRampToValueAtTime(0.14, time + 0.015);
    hg.gain.exponentialRampToValueAtTime(0.005, time + Math.min(0.28, dur * 0.5));
    hg.gain.linearRampToValueAtTime(0, time + dur);

    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(gainPeak, time + 0.025);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0005, gainPeak * 0.35), time + dur * 0.55);
    g.gain.linearRampToValueAtTime(0, time + dur);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(musicFilter);

    osc.start(time);
    harm.start(time);
    osc.stop(time + dur + 0.03);
    harm.stop(time + dur + 0.03);
    osc.onended = () => { osc.disconnect(); harm.disconnect(); hg.disconnect(); g.disconnect(); };
  }

  function playBassNote(freq, time, dur) {
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    g.gain.value = 0;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(260, time);

    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(0.16, time + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.9);
    g.gain.linearRampToValueAtTime(0, time + dur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(musicFilter);

    osc.start(time);
    osc.stop(time + dur + 0.03);
    osc.onended = () => { osc.disconnect(); flt.disconnect(); g.disconnect(); };
  }

  function playRimClick(time) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, time);
    osc.frequency.exponentialRampToValueAtTime(480, time + 0.024);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(0.016, time + 0.006);
    g.gain.linearRampToValueAtTime(0, time + 0.036);
    osc.connect(g); g.connect(musicFilter);
    osc.start(time); osc.stop(time + 0.045);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
  }

  function scheduleMusic() {
    if (musicIntensity < 0.008) {
      musicNextBeat = ctx.currentTime + 0.1;
      return;
    }
    // Sekme/menü/masa duraklaması sonrası biriken notaların aynı anda patlamasını önle
    if (musicNextBeat < ctx.currentTime - 0.35) {
      musicNextBeat = ctx.currentTime + 0.05;
    }
    const stepDur = 0.275; // ~109 BPM rahat Akdeniz bossa-lounge temposu
    const lookahead = 0.22;

    while (musicNextBeat < ctx.currentTime + lookahead) {
      const t = musicNextBeat;
      const bar = Math.floor(musicStep / 8) % CHORDS.length;
      const sub = musicStep % 8;
      const chord = CHORDS[bar];

      // Yumuşak bossa ritim vuruşu (gürültüsüz, saf ton)
      if (RIM_HITS[sub]) playRimClick(t);

      // Akor vuruşları (Rhodes / elektrik piyano)
      if (CHORD_HITS[sub]) {
        const dur = sub === 6 ? stepDur * 2.2 : stepDur * 2.8;
        chord.notes.forEach((n, idx) => {
          playRhodesNote(midiToFreq(n), t + idx * 0.012, dur, 0.048);
        });
      }

      // Akustik bas yürüyüşü
      if (BASS_HITS[sub]) {
        const fifth = sub === 4 ? chord.bass + 7 : chord.bass;
        playBassNote(midiToFreq(fifth), t, stepDur * 1.9);
      }

      // Ara sıra yumuşak melodi notası (vibrafon / sıcak gitar hissi)
      if ((sub === 0 || sub === 3 || sub === 5) && ((musicStep * 7 + bar * 3) % 5 !== 0)) {
        const mIdx = (sub + bar) % chord.mel.length;
        const mNote = chord.mel[mIdx];
        playRhodesNote(midiToFreq(mNote), t + 0.01, stepDur * 2.4, 0.036);
      }

      musicStep = (musicStep + 1) % (CHORDS.length * 8);
      musicNextBeat += stepDur;
    }
  }

  /* ============ 4. ADIM SESİ (ZEMİNE DUYARLI) ============ */
  function playFootstep(surface, running, landing = false) {
    if (!ready || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const vol = (running ? 1.0 : 0.68) * (landing ? 1.35 : 1.0);
    const pitchJit = 0.9 + Math.random() * 0.2;

    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = p || master;
    if (p) {
      stepSide = -stepSide;
      p.pan.value = stepSide * 0.08;
      p.connect(master);
    }

    if (surface === 'water') {
      // Suda yürüme / kulaç şıpırtısı
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(900 * pitchJit, now);
      flt.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      flt.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24 * vol, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      src.connect(flt); flt.connect(g); g.connect(out);
      src.start(now, Math.random() * 2, 0.25);
      return;
    }

    // Temel düşük frekanslı topuk darbesi
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';

    if (surface === 'stone') {
      // Mermer / traverten / taş: net tok klik + hafif çınlama
      thud.frequency.setValueAtTime(145 * pitchJit, now);
      thud.frequency.exponentialRampToValueAtTime(52, now + 0.055);
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.20 * vol, now + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      thud.connect(tg); tg.connect(out);
      thud.start(now); thud.stop(now + 0.08);

      const click = ctx.createBufferSource();
      click.buffer = whiteBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 2100 * pitchJit;
      flt.Q.value = 2.4;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.11 * vol, now + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      click.connect(flt); flt.connect(cg); cg.connect(out);
      click.start(now, Math.random() * 2, 0.045);
    } else if (surface === 'wood') {
      // Ahşap parke / teras deck: sıcak boşluklu tık
      thud.frequency.setValueAtTime(195 * pitchJit, now);
      thud.frequency.exponentialRampToValueAtTime(68, now + 0.065);
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.23 * vol, now + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      thud.connect(tg); tg.connect(out);
      thud.start(now); thud.stop(now + 0.095);

      const tap = ctx.createBufferSource();
      tap.buffer = pinkBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 780 * pitchJit;
      flt.Q.value = 2.2;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.13 * vol, now + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      tap.connect(flt); flt.connect(cg); cg.connect(out);
      tap.start(now, Math.random() * 2, 0.06);
    } else if (surface === 'carpet') {
      // Halı: yumuşak, boğuk darbe
      thud.frequency.setValueAtTime(105 * pitchJit, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.065);
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.16 * vol, now + 0.006);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      thud.connect(tg); tg.connect(out);
      thud.start(now); thud.stop(now + 0.085);

      const brush = ctx.createBufferSource();
      brush.buffer = brownBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 520;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.10 * vol, now + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      brush.connect(flt); flt.connect(cg); cg.connect(out);
      brush.start(now, Math.random() * 2, 0.09);
    } else if (surface === 'sand') {
      // Kum: hışırtılı, taneli ezilme sesi
      thud.frequency.setValueAtTime(110 * pitchJit, now);
      thud.frequency.exponentialRampToValueAtTime(45, now + 0.06);
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.12 * vol, now + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      thud.connect(tg); tg.connect(out);
      thud.start(now); thud.stop(now + 0.08);

      const grit = ctx.createBufferSource();
      grit.buffer = whiteBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(3200 * pitchJit, now);
      flt.frequency.exponentialRampToValueAtTime(1600, now + 0.11);
      flt.Q.value = 1.1;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.13 * vol, now + 0.016);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      grit.connect(flt); flt.connect(cg); cg.connect(out);
      grit.start(now, Math.random() * 2, 0.15);
    } else {
      // Çim / bahçe
      thud.frequency.setValueAtTime(115 * pitchJit, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.055);
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.14 * vol, now + 0.006);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
      thud.connect(tg); tg.connect(out);
      thud.start(now); thud.stop(now + 0.08);

      const rustle = ctx.createBufferSource();
      rustle.buffer = pinkBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1850 * pitchJit;
      flt.Q.value = 1.0;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.10 * vol, now + 0.012);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      rustle.connect(flt); flt.connect(cg); cg.connect(out);
      rustle.start(now, Math.random() * 2, 0.11);
    }
  }

  /* ============ HER KAREDE GÜNCELLEME ============ */
  function update(dt, player, areaName, playing, billiardsActive) {
    if (!ready) return;
    const now = ctx.currentTime;

    // Menüdeyken sesleri hafifçe kıs, oyundayken tam aç
    const targetMaster = muted ? 0 : (playing ? 0.85 : 0.30);
    smoothParam(master.gain, targetMaster, now, 0.12, 0.002);

    const p = player.pos;
    const indoors = isIndoors(p);

    // --- 1. DENİZ DALGA SESİ ---
    // Kıyıya olan uzaklık (deniz içindeyken 0); bina içinde hiç duyulmaz, yalnızca denize yaklaşınca açılır
    const distToShore = Math.max(0, shoreZ(p.x) - p.z);
    const seaProx = 1 - smoothstep(2, 40, distToShore);
    const targetSea = indoors ? 0 : seaProx * 0.68;

    smoothParam(seaGain.gain, targetSea, now, 0.22, 0.003);
    seaPhase1 += dt * 0.72; // ~8.7 sn döngü
    seaPhase2 += dt * 0.49; // ~12.8 sn döngü
    seaUpdateAccum += dt;
    if (targetSea > 0.005 && seaUpdateAccum >= 0.1) {
      seaUpdateAccum = 0;
      const swell = 0.55 + 0.30 * Math.sin(seaPhase1) + 0.15 * Math.sin(seaPhase2);
      const wash = Math.pow(0.5 + 0.5 * Math.sin(seaPhase1 - 0.65), 2.1) * 0.75 +
                   Math.pow(0.5 + 0.5 * Math.sin(seaPhase2 - 0.4), 2.0) * 0.25;
      smoothParam(seaSubGain.gain, 0.38 + swell * 0.45, now, 0.18, 0.005);
      smoothParam(seaLowFilter.frequency, 160 + swell * 240, now, 0.18, 4);
      smoothParam(seaWashGain.gain, 0.06 + wash * 0.38, now, 0.15, 0.005);
      smoothParam(seaWashFilter.frequency, 650 + wash * 950, now, 0.15, 8);
    }

    // --- 2. OYUN SALONU (GAZİNO) SESİ ---
    const dCasino = boxDist(p, -40, -12, 0, 3.6, -10, 12);
    const casinoProx = 1 - smoothstep(0, 7, dCasino);
    // Yalnızca alt katta duyulur; üst katta (yemek salonu/bar) tamamen izole
    const sameFloorCasino = 1 - smoothstep(3.0, 3.8, p.y);
    casinoIntensity = casinoProx * sameFloorCasino;

    smoothParam(casinoGain.gain, casinoIntensity * 0.45, now, 0.22, 0.003);
    smoothParam(casinoFilter.frequency, dCasino < 0.5 ? 4200 : 1200 + casinoIntensity * 2200, now, 0.2, 15);

    if (casinoIntensity > 0.08 && !muted && ctx.state === 'running') {
      nextCasinoEvent -= dt;
      if (nextCasinoEvent <= 0) {
        nextCasinoEvent = 0.9 + Math.random() * 2.0;
        const pan = (Math.random() * 2 - 1) * 0.7;
        const r = Math.random();
        const evVol = 0.65 + Math.random() * 0.35;
        if (r < 0.42) playChipClink(now, pan, evVol);
        else if (r < 0.72) playCardFlick(now, pan, evVol);
        else playWoodClack(now, pan, evVol);
      }
    }

    // --- 3. BAR & YEMEKHANE MÜZİĞİ ---
    // Yemek salonu + Deniz terası & bar (yalnızca üst katta duyulur; alt kattaki Gazino'ya sızmaz)
    const dDiningBar = boxDist(p, -40, -12, F1 - 0.2, F1 + 4, -10, 12.2);
    const musicProx = 1 - smoothstep(0, 18, dDiningBar);
    const upperFloor = smoothstep(2.6, 3.8, p.y);
    const inMusicZone = dDiningBar < 0.5 && p.y >= 3.4;
    musicIntensity = musicProx * upperFloor;

    smoothParam(musicGain.gain, musicIntensity * 0.48, now, 0.22, 0.003);
    // Kapalı/uzak konumdayken hoparlör sesi sıcak ve boğuk duyulur
    smoothParam(musicFilter.frequency, inMusicZone ? 5000 : 1100 + musicIntensity * 2200, now, 0.22, 20);
    if (!muted && ctx.state === 'running') scheduleMusic();

    // --- 4. ADIM SESİ ---
    if (!playing || billiardsActive || player.fly) {
      stepDist = 0;
      wasOnGround = true;
      prevY = p.y;
      return;
    }

    const speed = Math.hypot(player.vel.x, player.vel.z);
    const running = player.keys.has('ShiftLeft') || player.keys.has('ShiftRight');

    if (player.swim) {
      if (speed > 0.35) {
        swimTimer += dt * (running ? 1.45 : 1.0);
        if (swimTimer >= 0.65) {
          swimTimer = 0;
          playFootstep('water', running, false);
        }
      }
      wasOnGround = false;
      prevY = p.y;
      return;
    }

    const g = player.ph.ground(p.x, p.y, p.z, 0.45);
    const onGround = p.y <= g + 0.08;
    const surface = getSurface(p, areaName);

    // Zıplamadan iniş sesi
    if (onGround && !wasOnGround && prevY - p.y > 0.02 && player.vel.y <= 0.1) {
      playFootstep(surface, true, true);
      stepDist = 0;
    }
    wasOnGround = onGround;
    prevY = p.y;

    if (onGround && speed > 0.45) {
      stepDist += speed * dt;
      const stride = running ? 1.75 : 1.25;
      if (stepDist >= stride) {
        stepDist -= stride;
        playFootstep(surface, running, false);
      }
    } else if (speed <= 0.45) {
      // Bir sonraki yürüyüşte ilk adım hızlı gelsin
      stepDist = Math.min(stepDist, 0.75);
    }
  }

  function toggleMute() {
    init();
    muted = !muted;
    localStorage.setItem('ses', muted ? 'kapali' : 'acik');
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05);
    return muted;
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });

  return {
    unlock: init,
    tableSound,
    stopTable,
    update,
    toggleMute,
    get muted() { return muted; },
  };
}
