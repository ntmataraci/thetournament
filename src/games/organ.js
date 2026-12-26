import './organ.css';

// Gösteri sahnesindeki orgun dünya konumu: stage(-20, 0, 40, PI/2) + yerel (-1.22, 0.45, -0.83)
export const ORGAN_POS = { x: -20.83, y: 0.45, z: 41.22 };

export const INSTRUMENTS = [
  { id: 'org', label: 'Org' },
  { id: 'piyano', label: 'Piyano' },
  { id: 'gitar', label: 'Gitar' },
  { id: 'davul', label: 'Davul' },
  { id: 'synth', label: 'Synth' },
];

const DRUM_NAMES = [
  'Kick', 'Rim', 'Trampet', 'K.Hat', 'A.Hat', 'Tom 1',
  'Tom 2', 'Tom 3', 'Clap', 'Crash', 'Cowbell', 'Ride',
];

// 2 tam oktav nota serisi (C4 - C6, 25 tuş: 15 beyaz + 10 siyah)
const NOTE_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
const KEY_SPECS = [
  // Alt oktav (C4 - B4)
  { semi: 0,  code: 'KeyZ', label: 'Z' },
  { semi: 1,  code: 'KeyS', label: 'S', black: true },
  { semi: 2,  code: 'KeyX', label: 'X' },
  { semi: 3,  code: 'KeyD', label: 'D', black: true },
  { semi: 4,  code: 'KeyC', label: 'C' },
  { semi: 5,  code: 'KeyV', label: 'V' },
  { semi: 6,  code: 'KeyG', label: 'G', black: true },
  { semi: 7,  code: 'KeyB', label: 'B' },
  { semi: 8,  code: 'KeyH', label: 'H', black: true },
  { semi: 9,  code: 'KeyN', label: 'N' },
  { semi: 10, code: 'KeyJ', label: 'J', black: true },
  { semi: 11, code: 'KeyM', label: 'M' },
  // Üst oktav (C5 - C6)
  { semi: 12, code: 'KeyQ', label: 'Q' },
  { semi: 13, code: 'Digit2', label: '2', black: true },
  { semi: 14, code: 'KeyW', label: 'W' },
  { semi: 15, code: 'Digit3', label: '3', black: true },
  { semi: 16, code: 'KeyE', label: 'E' },
  { semi: 17, code: 'KeyR', label: 'R' },
  { semi: 18, code: 'Digit5', label: '5', black: true },
  { semi: 19, code: 'KeyT', label: 'T' },
  { semi: 20, code: 'Digit6', label: '6', black: true },
  { semi: 21, code: 'KeyY', label: 'Y' },
  { semi: 22, code: 'Digit7', label: '7', black: true },
  { semi: 23, code: 'KeyU', label: 'U' },
  { semi: 24, code: 'KeyI', label: 'I' },
];

export function nearOrgan(pos) {
  return Math.abs(pos.y - ORGAN_POS.y) < 1.25 &&
    Math.hypot(pos.x - ORGAN_POS.x, pos.z - ORGAN_POS.z) < 2.25;
}

export function createOrgan(audio, onExit) {
  const root = document.createElement('section');
  root.id = 'organ';
  root.hidden = true;
  document.body.append(root);

  let active = false;
  let instrument = 'org';
  let octaveShift = 0; // -1, 0, +1 (0 => C4..C6)
  let pointerDown = false;
  const pressedKeys = new Set();
  const keyEls = new Map(); // semi -> button
  const codeToSpec = new Map(KEY_SPECS.map(k => [k.code, k]));

  // Üst bar
  const top = document.createElement('div');
  top.className = 'org-top';

  const title = document.createElement('div');
  title.className = 'org-title';
  title.textContent = 'Sahne Orgu';

  const instWrap = document.createElement('div');
  instWrap.className = 'org-insts';
  const instBtns = new Map();
  for (const ins of INSTRUMENTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = ins.label;
    btn.onclick = () => setInstrument(ins.id);
    instWrap.append(btn);
    instBtns.set(ins.id, btn);
  }

  const octWrap = document.createElement('div');
  octWrap.className = 'org-oct';
  const octDown = document.createElement('button');
  octDown.type = 'button';
  octDown.textContent = '−';
  octDown.onclick = () => setOctave(octaveShift - 1);
  const octLabel = document.createElement('span');
  const octUp = document.createElement('button');
  octUp.type = 'button';
  octUp.textContent = '+';
  octUp.onclick = () => setOctave(octaveShift + 1);
  octWrap.append(octDown, octLabel, octUp);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'org-close';
  closeBtn.textContent = 'Kapat (Esc)';
  closeBtn.onclick = () => leave();

  top.append(title, instWrap, octWrap, closeBtn);

  // 2 oktav klavye
  const keysEl = document.createElement('div');
  keysEl.className = 'org-keys';

  const whiteCount = KEY_SPECS.filter(k => !k.black).length; // 15
  let whiteIdx = 0;

  for (let i = 0; i < KEY_SPECS.length; i++) {
    const spec = KEY_SPECS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = spec.black ? 'org-black' : 'org-white';
    btn.dataset.semi = String(spec.semi);

    if (spec.black) {
      btn.style.left = `${(whiteIdx / whiteCount) * 100}%`;
    } else {
      whiteIdx++;
    }

    const noteEl = document.createElement('span');
    noteEl.className = 'org-note';
    const bindEl = document.createElement('span');
    bindEl.className = 'org-bind';
    bindEl.textContent = spec.label;
    btn.append(noteEl, bindEl);

    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      pointerDown = true;
      pressKey(spec);
    });
    btn.addEventListener('pointerenter', () => {
      if (pointerDown) pressKey(spec);
    });
    btn.addEventListener('pointerup', () => releaseKey(spec));
    btn.addEventListener('pointerleave', () => {
      if (pointerDown) releaseKey(spec);
    });

    keysEl.append(btn);
    keyEls.set(spec.semi, { btn, noteEl, spec });
  }

  addEventListener('pointerup', () => {
    if (!pointerDown) return;
    pointerDown = false;
    releaseAllPointer();
  });

  const foot = document.createElement('div');
  foot.className = 'org-foot';
  foot.innerHTML = '<span>Alt oktav: <b>Z–M</b> (+ S D G H J) · Üst oktav: <b>Q–I</b> (+ 2 3 5 6 7) · Fareyle de çalınabilir</span><span><b>Tab</b> enstrüman değiştir · <b>Esc</b> çık</span>';

  root.append(top, keysEl, foot);

  function updateLabels() {
    const baseOct = 4 + octaveShift;
    octLabel.textContent = `Oktav ${baseOct}–${baseOct + 1}`;
    octWrap.classList.toggle('off', instrument === 'davul');
    for (const [id, b] of instBtns) b.classList.toggle('on', id === instrument);

    for (const { noteEl, spec } of keyEls.values()) {
      if (instrument === 'davul') {
        noteEl.textContent = DRUM_NAMES[spec.semi % DRUM_NAMES.length];
      } else {
        const oct = baseOct + Math.floor(spec.semi / 12);
        const name = NOTE_NAMES[spec.semi % 12];
        noteEl.textContent = spec.black ? name : `${name}${oct}`;
      }
    }
  }

  function setInstrument(id) {
    if (instrument === id) return;
    audio.organStopAll?.();
    for (const { btn } of keyEls.values()) btn.classList.remove('active');
    pressedKeys.clear();
    instrument = id;
    updateLabels();
  }

  function setOctave(next) {
    octaveShift = Math.max(-1, Math.min(1, next));
    audio.organStopAll?.();
    for (const { btn } of keyEls.values()) btn.classList.remove('active');
    pressedKeys.clear();
    updateLabels();
  }

  function pressKey(spec) {
    if (!active) return;
    const id = `k-${spec.semi}`;
    if (pressedKeys.has(id) && instrument !== 'davul') return;
    pressedKeys.add(id);
    const entry = keyEls.get(spec.semi);
    if (entry) entry.btn.classList.add('active');
    const midi = 60 + octaveShift * 12 + spec.semi; // C4 = 60
    audio.organNoteOn?.(id, midi, instrument, spec.semi);
  }

  function releaseKey(spec) {
    const id = `k-${spec.semi}`;
    pressedKeys.delete(id);
    const entry = keyEls.get(spec.semi);
    if (entry) entry.btn.classList.remove('active');
    audio.organNoteOff?.(id);
  }

  function releaseAllPointer() {
    audio.organStopAll?.();
    pressedKeys.clear();
    for (const { btn } of keyEls.values()) btn.classList.remove('active');
  }

  function enter() {
    audio.unlock?.();
    active = true;
    root.hidden = false;
    updateLabels();
  }

  function leave() {
    if (!active) return;
    active = false;
    pointerDown = false;
    releaseAllPointer();
    root.hidden = true;
    onExit?.();
  }

  function keyDown(e) {
    if (!active) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      leave();
      return true;
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      const idx = INSTRUMENTS.findIndex(i => i.id === instrument);
      setInstrument(INSTRUMENTS[(idx + 1) % INSTRUMENTS.length].id);
      return true;
    }
    if (e.code === 'Minus' || e.code === 'BracketLeft') {
      setOctave(octaveShift - 1);
      return true;
    }
    if (e.code === 'Equal' || e.code === 'BracketRight') {
      setOctave(octaveShift + 1);
      return true;
    }
    const spec = codeToSpec.get(e.code);
    if (spec) {
      e.preventDefault();
      if (!e.repeat) pressKey(spec);
      return true;
    }
    return true;
  }

  function keyUp(e) {
    if (!active) return false;
    const spec = codeToSpec.get(e.code);
    if (spec) {
      releaseKey(spec);
      return true;
    }
    return false;
  }

  updateLabels();

  return {
    get active() { return active; },
    near: nearOrgan,
    enter,
    leave,
    keyDown,
    keyUp,
    cancel: releaseAllPointer,
  };
}
