// Masa oyunlarında herkes kendini 0. oyuncu görür. Hamle yapan, oyunun aynadaki hâlini karşıya yollar.

const swap = a => a && [a[1], a[0]], neg = n => n ? -n : n, other = t => t === undefined ? t : 1 - t;
const call = s => String(s ?? '').replace(/Sen|Rakip/g, w => w === 'Sen' ? 'Rakip' : 'Sen');
const flip = {
  blackjack: s => ({ ...s, player: s.dealer, dealer: s.player, turn: s.turn === 1 ? 0 : 1 }),
  poker: s => ({ ...s, hands: swap(s.hands), button: other(s.button), turn: other(s.turn), paid: swap(s.paid), folded: other(s.folded), showdown: swap(s.showdown), last: s.last && [1 - s.last[0], s.last[1]], log: s.last ? [(s.last[0] ? 'Sen ' : 'Rakip ') + s.last[1]] : [] }),
  domino: s => ({ ...s, hands: swap(s.hands), turn: other(s.turn), sums: swap(s.sums), message: { 'Taş çektin': 'Rakip taş çekti', 'Pas geçtin': 'Rakip pas geçti', 'Taşını oynadın': 'Rakip oynadı' }[s.message] ?? '' }),
  tavla: s => ({ ...s, points: s.points.map(n => n ? -n : 0).reverse(), bar: swap(s.bar), off: swap(s.off), turn: other(s.turn),
    message: call(s.message).replace(/(\S+) → (\S+)/, (_, a, b) => [a, b].map(v => /^\d+$/.test(v) ? 25 - v : v).join(' → ')) }),
};
export function mirror(type, state) {
  const o = flip[type]({ ...state, result: neg(state.result) }); for (const k in o) if (o[k] === undefined) delete o[k]; return o;
}

// Karşıdan gelen durum olduğu gibi kabul edilmez: yalnız beklenen alanlar, beklenen türde
const num = n => Number.isFinite(n) && Math.abs(n) < 1e9, whole = (a, b) => n => Number.isInteger(n) && n >= a && n <= b, bool = b => typeof b === 'boolean';
const list = (f, max, min = 0) => a => Array.isArray(a) && a.length >= min && a.length <= max && a.every(f), card = whole(0, 51), pair = f => list(f, 2, 2), side = whole(0, 1);
const text = s => typeof s === 'string' && s.length < 120 && !/[<>&"'$]/.test(s), tile = pair(whole(0, 6)), hand = v => v && num(v.score) && whole(0, 8)(v.category);
const base = { done: bool, result: num, turn: side };
const SHAPE = {
  blackjack: { ...base, player: list(card, 22, 2), dealer: list(card, 22, 2), deck: list(card, 52), bet: num, stood: bool },
  poker: { ...base, deck: list(card, 52), hands: pair(pair(card)), board: list(card, 5), button: side, blind: num, paid: pair(num), pot: num, street: whole(0, 3), raises: whole(0, 3), acted: bool, log: list(text, 2), folded: side, showdown: pair(hand), last: a => Array.isArray(a) && side(a[0]) && text(a[1]) },
  domino: { ...base, stock: list(tile, 28), hands: pair(list(tile, 28)), line: list(tile, 28), passes: whole(0, 2), message: text, sums: pair(num) },
  tavla: { ...base, points: list(whole(-15, 15), 24, 24), bar: pair(whole(0, 15)), off: pair(whole(0, 15)), dice: list(whole(1, 6), 4), message: text },
};
const NEED = { blackjack: ['player', 'dealer', 'deck'], poker: ['hands', 'deck', 'board', 'paid', 'pot', 'turn'], domino: ['hands', 'stock', 'line', 'turn'], tavla: ['points', 'bar', 'off', 'dice', 'turn'] };
export function accept(type, raw) { // geçerliyse temiz kopya, değilse null
  const shape = Object.hasOwn(SHAPE, type) && SHAPE[type]; if (!shape || !raw || typeof raw !== 'object') return null; const o = {};
  for (const k in shape) if (Object.hasOwn(raw, k)) { if (!shape[k](raw[k])) return null; o[k] = raw[k]; }
  return NEED[type].every(k => k in o) ? o : null;
}

