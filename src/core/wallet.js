// Oyuncunun parası. 1 çip = 1 $. Tarayıcıda saklanır, sayfa yenilenince kaybolmaz.
export const STAKE = 50;
export const START_CASH = 1000;
const KEY = 'cuzdan';
const valid = n => Number.isFinite(n) && n >= 0;

export function createWallet(store = globalThis.localStorage) {
  let cash = START_CASH, chips = 0;
  const listeners = new Set(), results = new Set();
  try { const s = JSON.parse(store.getItem(KEY)); if (s && valid(s.cash) && valid(s.chips)) ({ cash, chips } = s); } catch { /* bozuk kayıt: baştan başla */ }
  const save = () => { store.setItem(KEY, JSON.stringify({ cash, chips })); listeners.forEach(f => f()); };
  return {
    get cash() { return cash; },
    get chips() { return chips; },
    // guest: karşıdaki misafirin kimliği; sonuç onun turnuva parasına da işlenir.
    // Kimlik listesi verilirse herkes aynı parayı yatırır, kazanan ortadakinin hepsini alır
    wager(guest = null) {
      if (cash < STAKE) return null;
      cash -= STAKE;
      save();
      return this.resume(guest);
    },
    // parası daha önce yatırılmış, kayıttan dönen bahis
    resume(guest = null) {
      let result = null; const table = Array.isArray(guest) ? guest : null, prize = STAKE * (table?.length || 1);
      return {
        get active() { return result === null; },
        get label() {
          if (result === null) return table ? 'Kazanan +' + money(prize) : 'İddia · ' + money(STAKE);
          return result === 0 ? money(STAKE) + ' iade' : (result > 0 ? '+' + money(prize) : '−' + money(STAKE));
        },
        finish(outcome, winner = null) { // winner: ben kaybettiysem kazanan misafir
          if (result !== null || !Number.isFinite(outcome)) return;
          result = Math.sign(outcome);
          cash += result > 0 ? STAKE + prize : STAKE * (1 + result);
          if (table && result) for (const id of table) results.forEach(f => f(id, result < 0 && id === winner ? prize : -STAKE));
          else if (guest !== null && result) results.forEach(f => f(guest, -STAKE * result));
          save();
        }
      };
    },
    buy(n) { if (!(n > 0) || n > cash) return false; cash -= n; chips += n; save(); return true; },
    sell(n) { if (!(n > 0) || n > chips) return false; chips -= n; cash += n; save(); return true; },
    // masada kazanılan / yatırılan çip
    change(n) { if (!n) return; chips = Math.max(0, chips + n); save(); },
    reset() { cash = START_CASH; chips = 0; save(); },
    onResult(f) { results.add(f); }, // f(misafir, misafirin kazancı)
    onChange(f) { listeners.add(f); f(); },
  };
}
export const money = n => n.toLocaleString('tr-TR') + ' $';
export const count = n => n.toLocaleString('tr-TR') + ' çip';
