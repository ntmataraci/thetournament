import './cashier.css';
import { money, count, START_CASH } from '../core/wallet.js';

const CHIPS = [[5, '#b8322c'], [25, '#2b4c8c'], [100, '#2f7a4a'], [500, '#1f1f22']];
// Gazinodaki kayıt masasının müşteri tarafı
const DESK = { x: -14.95, z0: -9.3, z1: -6.1, reach: 1.25 };

export function createCashier(wallet, audio, onExit, onReset) {
  const purse = document.createElement('div'); purse.id = 'purse';
  const panel = document.createElement('section'); panel.id = 'cashier'; panel.hidden = true;
  document.body.append(purse, panel);
  let note = '';
  const row = (act, limit) => CHIPS.map(([v, c]) => `<button class="chip" style="--c:${c}" data-act="${act}" data-n="${v}" aria-label="${v} çip ${act === 'buy' ? 'al' : 'bozdur'}" ${v > limit ? 'disabled' : ''}>${v}</button>`).join('') +
    `<button class="all" data-act="${act}" data-n="${limit}" ${limit > 0 ? '' : 'disabled'}>Hepsi</button>`;
  function render() {
    const f = document.activeElement, keep = panel.contains(f) ? [f.dataset.act, [...panel.querySelectorAll('button')].indexOf(f)] : null;
    panel.innerHTML = `<article role="dialog" aria-label="Kasa">
      <header><h2>Kasa</h2><button data-act="exit">Ayrıl · E</button></header>
      <div class="sum"><div><span>Paran</span><strong>${money(wallet.cash)}</strong></div><div><span>Çiplerin</span><strong>${wallet.chips.toLocaleString('tr-TR')}</strong></div></div>
      <h3>Çip al</h3><div class="chips">${row('buy', wallet.cash)}</div>
      <h3>Çip bozdur</h3><div class="chips">${row('sell', wallet.chips)}</div>
      <footer>${note || '1 çip = 1 $. Blackjack ve Texas Hold’em masalarında çiple oynanır.'}</footer></article>`;
    if (keep) panel.querySelectorAll('button')[keep[1]]?.focus();
  }
  wallet.onChange(() => { purse.innerHTML = `<b>${money(wallet.cash)}</b><b>${count(wallet.chips)}</b>`; if (!panel.hidden) render(); });
  function leave() { panel.hidden = true; onExit(); }
  panel.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.act === 'exit') return leave();
    const n = Number(b.dataset.n), buy = b.dataset.act === 'buy';
    note = buy ? `${count(n)} aldın.` : `${count(n)} bozdurdun, ${money(n)} aldın.`;
    if (buy ? wallet.buy(n) : wallet.sell(n)) audio.tableSound('chips');
  };

  // Menüdeki "yeni oyun": para bitince ya da baştan başlamak istenince
  const fresh = document.createElement('button'); fresh.id = 'newgame'; let sure = false;
  const idle = () => { sure = false; fresh.textContent = `Yeni oyun (${money(START_CASH)} ile başla)`; }; idle();
  fresh.onclick = () => { if (!sure) { sure = true; fresh.textContent = 'Emin misin? Paran, çiplerin ve gün sıfırlanır. Onaylamak için tekrar tıkla.'; return; } wallet.reset(); onReset?.(); location.reload(); };
  fresh.onblur = idle; document.getElementById('play').after(fresh);

  return {
    get active() { return !panel.hidden; },
    near: p => Math.abs(p.y) < .6 && p.x < DESK.x + .1 && Math.hypot(DESK.x - p.x, p.z - Math.max(DESK.z0, Math.min(DESK.z1, p.z))) < DESK.reach,
    hint: 'E · Kasa: çip al / bozdur',
    enter() { note = ''; panel.hidden = false; render(); },
    leave,
  };
}
