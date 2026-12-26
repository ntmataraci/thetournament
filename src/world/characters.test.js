import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from './characters.js';
import { EMOTES, applyEmote, emoteWeight } from './emotes.js';
import { NPCS } from './npcs.js';
import { createMemory, LAYERS } from './memory.js';

test('her NPC’nin tam ve kendine özgü bir karakteri var', () => {
  assert.deepEqual(Object.keys(CHARACTERS).sort(), NPCS.map(n => n.id).sort());
  const all = [];
  for (const [id, c] of Object.entries(CHARACTERS)) {
    assert.equal(c.story.length, 3, id); assert.equal(c.feel.length, 2, id); assert.equal(c.choice.length, 2, id);
    for (const pair of c.choice) assert.equal(pair.length, 2);
    if (id.startsWith('guest-')) for (const [act, lines] of [c.win, c.lose]) { assert.ok(EMOTES[act], act); assert.equal(lines.length, 2); all.push(...lines); }
    else { assert.equal(c.lines.length, 3); assert.ok(c.alias); }
    all.push(c.secret, ...c.story, ...c.feel, ...c.choice.flat());
  }
  assert.equal(new Set(all).size, all.length, 'aynı söz iki kişide');
  const pairs = new Set(Object.values(CHARACTERS).filter(c => c.win).map(c => c.win[0] + c.lose[0])); assert.ok(pairs.size >= 10);
});

test('yakınlık konuşmayla ve maçla artar, hikâye sırayla açılır, kayda dönüşür', () => {
  let snap; const saves = { part: (k, f) => { snap = f; return undefined; }, save() {} }, m = createMemory(saves), id = 'guest-102';
  assert.equal(m.unlocked(id), 1); m.chat(id, 1); m.chat(id, 1); assert.equal(m.of(id).trust, 1);
  m.result(id, -50); assert.equal(m.of(id).trust, 2); assert.equal(m.unlocked(id), 2); assert.deepEqual([m.of(id).won, m.of(id).lost], [0, 1]);
  m.answer(id, 0); m.answer(id, 0); assert.equal(m.of(id).trust, LAYERS[2]); assert.equal(m.unlocked(id), 3);
  const old = JSON.parse(JSON.stringify(snap())); assert.ok(Array.isArray(old));
  assert.deepEqual(createMemory({ part: () => old, save() {} }).of(id), m.of(id));
  assert.equal(createMemory({ part: () => 'bozuk', save() {} }).of(id).trust, 0);
});

test('ruh hâli oyuna yansır ama sınırda kalır', () => {
  const m = createMemory({ part() {}, save() {} });
  assert.ok(m.temper('guest-102', 22).skill < m.temper('guest-102', 12).skill);
  assert.equal(m.temper('guest-104', 12).risk, 0); m.result('guest-104', -50); assert.ok(m.temper('guest-104', 12).risk > 0);
  m.result('guest-104', 50); assert.equal(m.temper('guest-104', 12).risk, 0);
});

test('duygu hareketi yumuşak girer, çıkar ve biter', () => {
  assert.equal(emoteWeight(0, 5), 0); assert.equal(emoteWeight(2.5, 5), 1); assert.equal(emoteWeight(5, 5), 0);
  const n = { bones: {}, body: { position: { x: 0, y: 0, z: 0, set() {} }, rotation: { x: 0, y: 0, z: 0 } }, t: 1, seed: 0 };
  for (const act in EMOTES) { n.emote = { act, t: 0, dur: 1 }; for (let i = 0; i < 30; i++) applyEmote(n, .05); assert.equal(n.emote, null, act); }
});
