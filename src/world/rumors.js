import { rumor, asides, ASIDES, FAREWELL } from './rumorRules.js';

// Olayların NPC'lere yansıması: "Nasılsın?" cevapları, yanından geçerken söylenenler, finaldeki son söz
export function createRumors({ npcs, player, clock, saves, omens, police, memory, speech }) {
  const old = saves.part('soylenti', () => [...said]), said = new Set(Array.isArray(old) ? old : []); let wait = 3;
  const ctx = () => ({ day: Math.floor(clock.minutes / 1440), minutes: clock.minutes, heard: omens.heard, police: police.state });
  return {
    said, feel: id => rumor(id, ctx()),
    farewell(winner) { const best = Object.keys(FAREWELL).filter(id => id !== winner).sort((a, b) => memory.of(b).trust - memory.of(a).trust)[0]; return memory.of(best).trust >= 2 ? [npcs.list.find(n => n.id === best)?.name ?? '', FAREWELL[best]] : null; },
    update(dt) {
      if (!dt || (wait -= dt) > 0) return; wait = .5; const p = player.pos; if (player.fly) return;
      for (const [i, row] of ASIDES.entries()) {
        if (said.has(i) || row[0] !== Math.floor(clock.minutes / 1440)) continue; if (!asides(ctx(), said).includes(row)) continue;
        const n = npcs.list.find(n => n.id === row[3]); if (!n?.root.visible || n.asleep || n.swim || n.match || n.talking || n.emote) continue;
        const q = n.root.position; if (Math.abs(q.y - p.y) > 1 || Math.hypot(q.x - p.x, q.z - p.z) > 4.2) continue;
        said.add(i); saves.save(); n.pause = Math.max(n.pause, 4); speech(n, null, row[4]); wait = 9; return;
      }
    },
  };
}
