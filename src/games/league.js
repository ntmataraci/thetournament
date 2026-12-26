import * as THREE from 'three';
import './league.css';
import { money, STAKE } from '../core/wallet.js';
import { createField, rank, left, END, settleTies } from '../core/standings.js';

const KEY = 'turnuva', TOP = 5, nf = n => n.toLocaleString('tr-TR');
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };

// Gazinonun batı duvarındaki pano, L tuşuyla açılan liste ve hafta sonundaki sonuç ekranı
export function createLeague({ scene, patch, wallet, clock, guests, onFinish, onContinue, onNew, onEnding = (all, done) => done(), onRound, onFinal, friends = () => [] }) {
  const save = load();
  if (!Number.isInteger(save.seed)) save.seed = 1 + Math.floor(Math.random() * 2 ** 31);
  const store = () => localStorage.setItem(KEY, JSON.stringify(save)); store();
  if (!Array.isArray(save.deals)) save.deals = [];
  const field = createField(guests, save.seed, save.deals);
  let playingEnd = false, remote = null, seen = -1, before = null; // remote: arkadaşın odasındayken onun sıralaması
  const addDeal = (id, gain) => { if (save.final || clock.minutes >= END) return; save.deals.push([id, clock.minutes, gain]); store(); dirty = true; };
  wallet.onResult((id, gain) => { if (remote) remote.deal(id, gain); else addDeal(id, gain); });

  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .45 }); patch?.(mat);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), mat); board.position.set(-39.87, 1.9, 1.5); board.rotation.y = Math.PI / 2; board.name = 'liderlik'; scene.add(board);

  const panel = document.createElement('section'); panel.id = 'league'; panel.hidden = true; panel.setAttribute('aria-label', 'Liderlik tablosu');
  const end = document.createElement('section'); end.id = 'final'; end.hidden = true;
  document.body.append(panel, end);

  const rows = () => remote ? rank(remote.rows, wallet) : save.final ?? rank(field(clock.minutes), wallet, friends());
  const shown = all => { const top = all.slice(0, TOP), me = all.find(r => r.id === 'player'); return me.place > TOP ? [...top, me] : top; };
  const table = list => `<table><thead><tr><th></th><th>İsim</th><th>Para</th><th>Çip</th><th>Toplam</th></tr></thead><tbody>${list.map(r => `<tr class="${r.id === 'player' ? 'me' : ''}${r.place > TOP ? ' out' : ''}"><td>${r.place}</td><td>${esc(r.name)}</td><td>${money(r.cash)}</td><td>${nf(r.chips)}</td><td>${money(r.total)}</td></tr>`).join('')}</tbody></table>`;

  function draw(list, note) {
    const w = 1024, h = 512, cols = [70, 128, 610, 760, 952];
    g.fillStyle = '#26221f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a565'; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, h - 24);
    g.textBaseline = 'middle'; g.fillStyle = '#ecd9ad'; g.textAlign = 'left'; g.font = '500 42px Georgia'; g.fillText('Liderlik tablosu', 50, 58);
    g.textAlign = 'right'; g.font = '400 24px Segoe UI'; g.fillText(note, w - 50, 60);
    g.font = '400 20px Segoe UI'; g.fillStyle = '#c9b48a'; ['Para', 'Çip', 'Toplam'].forEach((t, i) => g.fillText(t, cols[i + 2], 112));
    list.forEach((r, i) => {
      const y = 156 + i * 58 + (r.place > TOP ? 12 : 0), me = r.id === 'player';
      if (me) { g.fillStyle = '#c9a565'; g.fillRect(30, y - 26, w - 60, 52); }
      g.fillStyle = me ? '#26221f' : i ? '#f3ead8' : '#f2c867';
      g.textAlign = 'center'; g.font = '600 28px Segoe UI'; g.fillText(r.place, cols[0], y); g.textAlign = 'left'; g.font = '600 30px Segoe UI'; g.fillText(r.name, cols[1], y);
      g.textAlign = 'right'; g.font = '400 26px Segoe UI'; g.fillText(money(r.cash), cols[2], y); g.fillText(nf(r.chips), cols[3], y); g.font = '600 30px Segoe UI'; g.fillText(money(r.total), cols[4], y);
    });
    tex.needsUpdate = true;
  }

  let key = '', at = -1, dirty = true;
  wallet.onChange(() => { dirty = true; });
  function refresh() {
    const m = Math.floor(clock.minutes); if (m === at && !dirty) return; at = m; dirty = false;
    const all = rows(), list = shown(all), note = save.final && !remote ? 'Son sıralama' : 'Bitişe ' + left(clock.minutes), k = JSON.stringify([list, note]);
    if (k === key) return; key = k; draw(list, note);
    panel.innerHTML = `<header><h2>Liderlik tablosu</h2><span>${note}</span></header>${table(list)}<footer>Pazar 21:00’de birinci olan kazanır. Süren maçların bahsi bitişte iade edilir. L ile kapat.</footer>`;
  }
  function finale(all = save.final) {
    const me = all.find(r => r.id === 'player'), won = me.place === 1;
    end.innerHTML = `<article role="dialog" aria-modal="true" aria-label="Turnuva bitti"><h2>${won ? 'Turnuvayı kazandın!' : 'Turnuva bitti'}</h2>
      <p>${won ? `Haftayı ${money(me.total)} ile birinci bitirdin.` : `Kazanan ${esc(all[0].name)}, ${money(all[0].total)} ile. Sen ${me.place}. oldun.`}</p>${table(shown(all))}
      <div>${remote ? '' : '<button data-act="new">Yeni oyun</button>'}<button data-act="stay">Otelde gezmeye devam et</button></div></article>`;
    end.hidden = false; end.querySelector('button').focus();
  }
  end.onclick = e => { const a = e.target.closest('button')?.dataset.act; if (a === 'new') onNew(); else if (a === 'stay') { end.hidden = true; onContinue(); } };

  refresh();
  return {
    get shown() { return !panel.hidden; },
    get over() { return !end.hidden; },
    get rows() { return rows(); },
    canPay: id => remote ? (remote.rows.find(g => g.id === id)?.total ?? 0) >= STAKE : !!save.final || (field(clock.minutes).find(g => g.id === id)?.total ?? 0) >= STAKE,
    toggle() { panel.hidden = !panel.hidden; },
    addDeal, deal: (id, gain) => remote ? remote.deal(id, gain) : addDeal(id, gain), // masadaki çip kazancı
    // Odaya girince sahibinin sıralaması görünür; kendi haftan olduğu gibi bekler
    follow(rows, deal) { remote = { rows, deal }; dirty = true; },
    release() { remote = null; dirty = true; },
    finish(all) { if (!remote) return; onFinish(); remote.rows = all; panel.hidden = true; const list = settleTies(rows()); onEnding(list, () => finale(list)); },
    update() {
      const h = Math.floor(clock.minutes / 60);
      if (!remote && !save.final) { // saat başı misafirlerin eli: kim kazandı, kim kaybetti
        const now = field(clock.minutes); if (h === seen + 1 && before) onRound?.(now.map((g, i) => [g.id, g.total - before[i]])); if (h !== seen || dirty) before = now.map(g => g.total); seen = h;
      } else before = null;
      if (remote) { refresh(); return; }
      if (!save.final && clock.minutes >= END) { onFinish(); save.final = rank(field(END), wallet, friends()); store(); dirty = true; panel.hidden = true; onFinal?.(save.final); }
      if (save.final && !save.ended && !playingEnd) { playingEnd = true; onFinish(); onEnding(save.final, () => { playingEnd = false; save.ended = true; store(); finale(); }); }
      refresh();
    },
    get done() { return !!save.final; },
    reset() { localStorage.removeItem(KEY); },
  };
}
