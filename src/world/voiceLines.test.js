import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { VOICED, WINNERS } from './voiceLines.js';
import { SPEECH, CONGRATS, REST } from './storyRules.js';
import { TALK, WARN } from './policeRules.js';
import { GUESTS } from './guests.js';

const dir = new URL('../../yardimci/sesler/', import.meta.url);
// MP3 çerçevelerini sayarak süre (sn)
function seconds(name) {
  const b = readFileSync(new URL(name + '.mp3', dir)), rates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; let t = 0;
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0;
  while (i + 4 < b.length) {
    if (b[i] !== 255 || (b[i + 1] & 0xfe) !== 0xfa) { i++; continue; } // MPEG-1 Layer III
    const rate = rates[b[i + 2] >> 4], hz = [44100, 48000, 32000][b[i + 2] >> 2 & 3]; if (!rate || !hz) { i++; continue; }
    t += 1152 / hz; i += Math.floor(144000 * rate / hz) + (b[i + 2] >> 1 & 1);
  }
  return t;
}
test('her repliğin ses dosyası var, sahipsiz dosya yok', () => {
  const files = readdirSync(dir).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
  assert.deepEqual([...VOICED.values()].sort(), files); assert.deepEqual(Object.keys(WINNERS).sort(), GUESTS.map(g => g.name).sort());
});
test('ses, altyazısı değişmeden biter', () => {
  const fits = (text, len) => { const s = seconds(VOICED.get(text)); assert.ok(s > .8 && s < len, `${text} ${s.toFixed(2)} / ${len}`); };
  for (const [, text, len] of [...SPEECH, ...TALK, WARN]) fits(text, len);
  fits(CONGRATS, 5); fits(REST, 4.8); for (const [text, file] of VOICED) { if (file === 'final-mert') fits(text, 3.7); if (file === 'final-nil') fits(text, 3.3); if (file.startsWith('kazanan')) fits(text, 4.2); if (file.startsWith('telefon')) fits(text, 5); if (file.endsWith('-veda')) fits(text, 5.35); if (/-(sevinc|uzuntu|gecerken)-/.test(file)) fits(text, 7); }
});
