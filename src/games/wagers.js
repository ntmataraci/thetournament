import { STAKE, money } from '../core/wallet.js';
import { pack, revive } from '../core/saves.js';

export const price = money(STAKE);
export const insufficient = price+' nakit gerekiyor. Kasada çip bozdurabilirsin.';

// Keep unfinished matches available even after leaving the court or table.
export function createMatchPool(wallet, saves, part) {
  const pending = new Map();
  const key = (name, guest) => name + ':' + (guest?.id ?? 'cpu');
  function open(id, guest, bet, game) {
    const entry = {
      game, bet,
      finish(outcome) {
        if (!bet.active) return;
        pending.delete(id);
        bet.finish(outcome);
        saves?.save();
      }
    };
    pending.set(id, entry);
    return entry;
  }
  // Kayıttan gelenler oyuna dönülene kadar ham veri olarak bekler
  const old = saves?.part(part, () => [...pending].map(([id, e]) => [id, e.guest, e.raw ?? pack(e.game)]));
  for (const [id, guest, raw] of old ?? []) pending.set(id, { raw, guest });
  return {
    // turnuva bitti: süren maçların parası iade edilir
    refund() {
      for (const e of [...pending.values()]) (e.bet ?? wallet.resume(e.guest)).finish(0);
      pending.clear();
      saves?.save();
    },
    hint(name, guest) {
      if (pending.has(key(name, guest))) return 'Maça devam et';
      return wallet.cash < STAKE ? insufficient : price+' iddia';
    },
    enter(name, guest, create) {
      const id = key(name, guest);
      const saved = pending.get(id);
      if (saved?.raw) {
        const entry = open(id, guest, wallet.resume(saved.guest), revive(create(), saved.raw));
        entry.guest = saved.guest;
        return entry;
      }
      if (saved) {
        if (guest) saved.game.opponent = guest;
        return saved;
      }
      const bet = wallet.wager(guest?.id);
      if (!bet) return null;
      const entry = open(id, guest, bet, create());
      entry.guest = guest?.id ?? null;
      saves?.save();
      return entry;
    }
  };
}
