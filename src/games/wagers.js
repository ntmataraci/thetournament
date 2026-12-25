import { STAKE, money } from '../core/wallet.js';

export const price = money(STAKE);
export const insufficient = price+' nakit gerekiyor. Kasada çip bozdurabilirsin.';

// Keep unfinished matches available even after leaving the court or table.
export function createMatchPool(wallet) {
  const pending = new Map();
  const key = (name, guest) => name + ':' + (guest?.id ?? 'cpu');
  return {
    hint(name, guest) {
      if (pending.has(key(name, guest))) return 'Maça devam et';
      return wallet.cash < STAKE ? insufficient : price+' iddia';
    },
    enter(name, guest, create) {
      const id = key(name, guest);
      const saved = pending.get(id);
      if (saved) {
        if (guest) saved.game.opponent = guest;
        return saved;
      }
      const bet = wallet.wager();
      if (!bet) return null;
      const entry = {
        game: create(), bet,
        finish(outcome) {
          if (!bet.active) return;
          bet.finish(outcome);
          pending.delete(id);
        }
      };
      pending.set(id, entry);
      return entry;
    }
  };
}
