import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SAMPLES, SCENES, BEDS, TRACKS, createSamples } from './samples.js';
import { Carom } from './carom.js';

const all = { ...SAMPLES, ...SCENES, ...BEDS, ...TRACKS };
test('her efektin dosyası var, sahipsiz dosya yok', () => {
  const files = readdirSync(new URL('../../yardimci/efektler/', import.meta.url)).map(f => f.replace('.mp3', '')).sort();
  assert.deepEqual(Object.keys(all).sort(), files);
});
test('oyunun çaldığı her efekt tanımlı', () => {
  for (const f of ['../world/omens', '../world/clues', '../world/story', './audio']) for (const [, name] of readFileSync(new URL(f + '.js', import.meta.url), 'utf8').matchAll(/(?:audio\.sample|samples\.(?:play|bed|music))\('([^']+)'/g)) assert.ok(all[name], name);
  for (const kind of ['top', 'isteka', 'bant']) assert.ok(SAMPLES['bilardo-' + kind]);
});
function fake(t) {
  const starts = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; } }), node = () => ({ gain: param(), playbackRate: param(), connect: o => o, disconnect() {} });
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: async () => null }));
  return { starts, node, ctx: { currentTime: 0, createGain: node, createBufferSource: () => ({ ...node(), start: at => starts.push(at), stop() {} }), decodeAudioData: async () => ({}) } };
}
const wait = () => new Promise(r => setTimeout(r, 5));
test('müzik duyulurken sönüş başlamadan yeniden girer, uzaktayken girmez', async t => {
  for (const [name, [length, tail]] of Object.entries(TRACKS)) {
    const { starts, node, ctx } = fake(t), s = createSamples(ctx); s.music(name, node(), true); await wait();
    for (const at of [1, 40, 1 + length - tail - .1, 1 + length - tail]) { ctx.currentTime = at; s.music(name, node(), true); }
    assert.deepEqual(starts, [1, 1 + length - tail]);
    ctx.currentTime = 400; s.music(name, node(), false); assert.equal(starts.length, 2); t.mock.restoreAll();
  }
});
test('ortam sesi ilk duyulacağı an yüklenir ve bir kez başlar', async t => {
  const { starts, node, ctx } = fake(t), s = createSamples(ctx);
  assert.equal(s.bed('deniz', node(), 0), false); assert.equal(s.bed('deniz', node(), 1), false); await wait();
  assert.equal(s.bed('deniz', node(), 1), true); s.bed('deniz', node(), 0); s.bed('deniz', node(), 1); assert.equal(starts.length, 1);
});
test('bilardo: isteka, bant ve top çarpması duyurulur, oyun sonucu değişmez', () => {
  const heard = new Set(), a = new Carom(), b = new Carom(); a.knock = kind => heard.add(kind);
  for (const g of [a, b]) { g.shoot(Math.atan2(-.18, 1.42), .8); for (let i = 0; i < 1200; i++) g.update(1 / 60); }
  assert.deepEqual([...heard].sort(), ['bant', 'isteka', 'top']); delete a.knock; assert.deepEqual(a, b);
});
