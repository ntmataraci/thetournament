import { Blackjack } from './cards.js';

// Oyun sonucu hemen bellidir; masada kartlar tek tek görünür. Koltuk 0 oyuncudur, blackjackte son koltuk krupiye.
// seen: ekranda şu an duranlar. hands: koltuk başına kart, up: yüzü açık kart, board: ortadaki kart sayısı
const jack = g => g instanceof Blackjack;
export const seats = g => jack(g) ? [g.player, ...(g.others ?? []).map(o => o.hand), g.dealer] : g.hands;
export const blank = g => ({ hands: seats(g).map(() => 0), up: seats(g).map(() => 0), board: 0 });
// open: blackjackte krupiyenin, pokerde kalanların elleri açıldı
export function full(g, open) {
  const hands = seats(g).map(h => h.length), last = hands.length - 1;
  const up = hands.map((n, i) => i === 0 ? n : jack(g) ? (i < last || open ? n : 1) : open && !g.out?.[i] ? n : 0);
  return { hands, up, board: jack(g) ? 0 : g.board.length };
}
// Sıradaki tek kartı seen'e işler ve hangi koltuğa ne olduğunu döndürür; dağıtılacak kart kalmadıysa null
export function step(g, seen, open) {
  const to = full(g, open), n = to.hands.length, dealer = jack(g) ? n - 1 : -1;
  const deal = i => { const at = seen.hands[i]++; if (i === dealer ? at === 0 || seen.up[i] === at && open && at > 1 : i === 0 || jack(g)) seen.up[i]++; return { seat: i, at }; };
  const few = Math.min(...seen.hands);
  if (few < 2) { // ilk iki kart sırayla: blackjackte önce oyuncu, pokerde dağıtanın solundaki
    const first = jack(g) ? 0 : (g.button + 1) % n;
    for (let k = 0; k < n; k++) if (seen.hands[(first + k) % n] === few) return { ...deal((first + k) % n), first: true };
  }
  for (let i = 0; i < n; i++) if (i !== dealer && seen.hands[i] < to.hands[i]) return deal(i);
  if (seen.board < to.board) return { seat: 'board', at: seen.board++ };
  for (let i = 1; i < n; i++) if (seen.up[i] < Math.min(to.up[i], seen.hands[i])) return { seat: i, at: seen.up[i]++, flip: true };
  return dealer > 0 && seen.hands[dealer] < to.hands[dealer] ? deal(dealer) : null;
}
// Oyunun yalnız dağıtılmış kartlarla görünüşü; asıl oyuna dokunmaz
export function partial(g, seen) {
  const own = value => ({ value, enumerable: true }), cut = seats(g).map((h, i) => h.slice(0, seen.hands[i]));
  return Object.create(g, jack(g)
    ? { player: own(cut[0]), dealer: own(cut.at(-1)), ...(g.others && { others: own(g.others.map((o, i) => ({ ...o, hand: cut[i + 1] }))) }) }
    : { hands: own(cut), board: own(g.board.slice(0, seen.board)) });
}
