import { DOOR } from './omenRules.js';
import * as THREE from 'three';
import { M, printMat } from '../core/materials.js';
import { F1, CEIL, ROOF, WING, HOTEL_NAME } from './layout.js';
import { sign } from './casino.js';
import { guestByRoom, playerRooms } from './guests.js';

const T = .2; // duvar kalınlığı
// Açıklıklı duvar. axis 'x': x boyunca uzanır, sabit z=c. ops: [a, b, y0, y1] (y'ler y0'a göre)
function wall(b, mat, axis, a, z, c, y0, h, ops = [], t = T) {
  const seg = (p, q, r, s) => { if (q - p < .001 || s - r < .001) return; axis === 'x' ? b.slab(mat, p, q, y0 + r, y0 + s, c - t / 2, c + t / 2) : b.slab(mat, c - t / 2, c + t / 2, y0 + r, y0 + s, p, q); };
  let cur = a;
  for (const [p, q, r = 0, s = 2.4] of [...ops].sort((m, n) => m[0] - n[0])) { seg(cur, p, 0, h); seg(p, q, 0, r); seg(p, q, s, h); cur = q; }
  seg(cur, z, 0, h);
}
// Doğramalı cam cephe; ops: [a,b,yükseklik] geçişler
function glazing(b, axis, a, z, c, y0, h, step, ops = [], frame = M.bronze) {
  const bx = (m, p, q, r, s, t, solid) => axis === 'x' ? b.slab(m, p, q, y0 + r, y0 + s, c - t / 2, c + t / 2, solid) : b.slab(m, c - t / 2, c + t / 2, y0 + r, y0 + s, p, q, solid);
  let cur = a; const runs = [];
  for (const [p, q, s] of [...ops].sort((m, n) => m[0] - n[0])) { runs.push([cur, p, 0]); runs.push([p, q, s]); cur = q; } runs.push([cur, z, 0]);
  for (const [p, q, r] of runs) {
    if (q - p < .01) continue;
    bx(M.glass, p, q, r, h, .02, true); if (!r) bx(frame, p, q, 0, .06, .09, false); else bx(frame, p, q, r, r + .06, .09, false);
    bx(frame, p, q, h - .07, h, .09, false); if (h > 4) bx(frame, p, q, 3.55, 3.75, .1, false);
    const n = Math.max(1, Math.round((q - p) / step)); for (let i = 0; i <= n; i++) { const x = p + (q - p) * i / n; bx(frame, Math.max(a, x - .03), Math.min(z, x + .03), i === 0 || i === n ? 0 : r, h, .09, false); }
  }
}
// cam korkuluk
function rail(b, axis, a, z, c, y) {
  const bx = (m, p, q, r, s, t, solid) => axis === 'x' ? b.slab(m, p, q, y + r, y + s, c - t / 2, c + t / 2, solid) : b.slab(m, c - t / 2, c + t / 2, y + r, y + s, p, q, solid);
  bx(M.glass, a, z, .05, 1.02, .016, true); bx(M.white, a, z, 1.02, 1.06, .05, false); bx(M.white, a, z, 0, .07, .06, false);
}
const floor = (b, m, x0, x1, z0, z1, y = 0) => b.slab(m, x0, x1, y - (y ? .03 : .3), y, z0, z1);
const deckSlab = (b, x0, x1, z0, z1, y = F1) => b.slab(M.ceiling, x0, x1, y - .4, y - .03, z0, z1);
function roof(b, x0, x1, z0, z1, y = ROOF) {
  b.slab(M.plaster, x0, x1, y - .4, y, z0, z1); b.slab(M.gravel, x0 + .3, x1 - .3, y, y + .04, z0 + .3, z1 - .3, false);
  b.slab(M.plaster, x0, x1, y, y + .45, z0, z0 + .3); b.slab(M.plaster, x0, x1, y, y + .45, z1 - .3, z1); b.slab(M.plaster, x0, x0 + .3, y, y + .45, z0 + .3, z1 - .3); b.slab(M.plaster, x1 - .3, x1, y, y + .45, z0 + .3, z1 - .3);
}

export function createHotel(b) {
  const tables = [];
  function placeGame(type,x,y,z,rotation=0) {
    b.place(type,x,y,z,rotation);
    tables.push({type,x,y,z,rotation});
  }
  const doors = [], areas = [];
  const area = (name, x0, x1, y0, z0, z1, h = 4) => areas.push({ name, x0, x1, y0, y1: y0 + h, z0, z1 });

  /* ============ ODA KANADI ============ */
  const { x0: wx0, x1: wx1, z0: wz0, roomW: W, count: N } = WING;
  for (const f of [0, 1]) {
    const y = f * F1; b.zone('wing' + f);
    if (f) { deckSlab(b, wx0, wx1, wz0, 10); floor(b, M.herringbone, wx0, wx1, 0, 8, y); floor(b, M.deck, wx0, wx1, 8, 10, y); floor(b, M.runner, wx0, wx1, wz0, 0, y); }
    else { floor(b, M.herringbone, wx0, wx1, 0, 8); floor(b, M.paving, wx0, wx1, 8, 10.7); floor(b, M.runner, wx0, wx1, wz0, 0); }
    // koridor
    wall(b, M.plaster, 'x', wx0, wx1, wz0, y, CEIL, [...Array(N)].map((_, i) => [wx0 + i * W + 1.4, wx0 + i * W + 3.1, .9, 2.6]));
    for (let i = 0; i < N; i++) b.slab(M.glass, wx0 + i * W + 1.4, wx0 + i * W + 3.1, y + .9, y + 2.6, wz0 - .01, wz0 + .01);
    wall(b, M.plaster, 'z', wz0 + .1, 0 - .1, wx1, y, CEIL, [[-1.8, -.6, .9, 2.6]]); b.slab(M.glass, wx1 - .01, wx1 + .01, y + .9, y + 2.6, -1.8, -.6);
    wall(b, M.taupeWall, 'x', wx0 + .1, wx1, 0, y, CEIL, [...Array(N)].map((_, i) => [wx0 + i * W + 3.2, wx0 + i * W + 4.1, 0, 2.25]));
    for (let i = 0; i < N; i++) {
      const x = wx0 + i * W, no = (f + 1) * 100 + i + 1;
      b.zone(`oda${f}-${i >> 1}`); b.place('room', x, y, 0); b.zone('wing' + f);
      wall(b, M.plaster, 'z', .1, 8.1, x + W, y, CEIL);
      // cephe: sağ yarısı açık sürme cam
      wall(b, M.plaster, 'x', x + .1, x + W - .1, 8, y, CEIL, [[x + .5, x + 4, 0, 2.75]]);
      b.slab(M.glass, x + .5, x + 2.3, y, y + 2.7, 7.99, 8.01); b.slab(M.glass, x + .75, x + 2.45, y, y + 2.7, 8.045, 8.06, false);
      for (const p of [.5, 2.27, 2.45, 3.96]) b.slab(M.bronze, x + p, x + p + .05, y, y + 2.75, 7.96, 8.07, false); b.slab(M.bronze, x + .5, x + 4, y + 2.69, y + 2.76, 7.96, 8.07, false);
      // kapı + numara
      const num = printMat(128, 128, (g, w, h) => { g.fillStyle = '#3a332d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ecd9ad'; g.font = '500 54px Georgia'; g.textAlign = 'center'; g.fillText(no, w / 2, 83); });
      b.quad(num, .2, .2, x + 3.0, y + 1.6, -.106, Math.PI);
      const guest = guestByRoom.get(no);
      const occupant = playerRooms.has(no) ? 'Odam' : guest?.name;
      if (occupant) {
        const plate = printMat(512, 96, (g,w,h) => {
          g.fillStyle='#3a332d'; g.fillRect(0,0,w,h);
          g.fillStyle='#ecd9ad'; g.font='46px Georgia'; g.textAlign='center';
          g.fillText(occupant,w/2,63,w-24);
        });
        b.quad(plate,.5,.094,x+2.84,y+1.42,-.106,Math.PI);
      }
      doors.push({ x: x + 4.1, y, z: 0, w: .9, h: 2.23, axis: 'x', sign: -1, swing: 1, mat: M.oak, room:no, guestId:guest?.id, label: 'Oda ' + no + (occupant?' · '+occupant:'') });
      if (i % 2) { b.at(x + 1.2, y + 1.9, -.1, Math.PI, () => b.place('wallLamp', 0, 0, 0)); b.lamp(x + 1.2, y + 2.4, -1.1, 0xffd6a2, 6, 8); }
      b.place('spot', x + 2.2, y + CEIL, -1.2); area('Oda ' + no, x, x + W, y, 0, 8);
      // balkon / teras
      const sep = i === N - 1 ? [x, x + W] : [x];
      for (const s of sep) {
        const c = s === wx1 ? s - .15 : s === wx0 ? s + .15 : s;
        if (f) { // odalaryanyana.webp'deki kıvrımlı toprak rengi bölmeler
          const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.9, 0); sh.lineTo(1.9, 1); sh.quadraticCurveTo(1.75, 2.5, .3, 3.6); sh.lineTo(0, 3.6);
          b.geo(M.taupe, new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false, curveSegments: 14 }), c + .08, y, 8.1, 0, -Math.PI / 2); b.collide(c - .08, c + .08, y, y + 2, 8.1, 9.98);
        } else b.slab(M.travertine, c - .18, c + .18, 0, 2.7, 8.1, 10.7);
      }
      if (f) { rail(b, 'x', x + .1, x + W - .1, 9.93, y); b.place('bistro', x + 1.2, y, 9.1); b.place('chair', x + .65, y, 9.1, Math.PI / 2); b.place('chair', x + 1.75, y, 9.1, -Math.PI / 2); }
      else {
        b.place('lounger', x + 1.1, 0, 9.4); b.place('sideTable', x + 1.8, 0, 9);
        // havuza taşan çiçeklik
        b.slab(M.plaster, x + .1, x + 1.5, -1.5, .12, 10.7, 12); b.slab(M.pebble, x + .22, x + 1.38, .12, .14, 10.82, 11.88, false); b.place('banana', x + .75, .13, 11.35, i * 1.7, .95);
        for (const k of [2.75, 3.25]) { b.rod(M.steel, [x + k, -1, 10.78], [x + k, .75, 10.78], .02); b.rod(M.steel, [x + k, .75, 10.78], [x + k, .75, 10.4], .02); b.rod(M.steel, [x + k, .75, 10.4], [x + k, 0, 10.4], .02); } for (const q of [-.9, -.6, -.3]) b.box(M.steel, .5, .03, .08, x + 3, q, 10.78);
      }
    }
    area(`Oda koridoru · ${f + 1}. kat`, wx0, wx1, y, wz0, 0); area(f ? 'Oda balkonları' : 'Oda terasları', wx0, wx1, y, 8, 10.7);
  }
  roof(b, wx0, wx1, wz0 - .2, 10);
  b.at(0, 0, 0, 0, () => { for (let i = 0; i < 9; i++) { b.box(M.white, 1.2, .5, .8, 15 + i * 5, ROOF + .04, 2); } });

  /* ============ LOBİ ============ */
  b.zone('lobby');
  floor(b, M.terrazzo, -4, 12, -10, -5.4); floor(b, M.terrazzo, -12, 12, -5.4, 9); floor(b, M.wcTile, -12, -4, -10, -5.4);
  deckSlab(b, -12, 12, -10, 0); floor(b, M.oak, -4, 12, -10, -5.4, F1); floor(b, M.oak, -12, 12, -5.4, 0, F1); floor(b, M.wcTile, -12, -4, -10, -5.4, F1);
  roof(b, -12.2, 12.2, -10.2, 9.4, ROOF + .5); b.slab(M.plaster, -12.1, 12.1, 7.6, 8.1, -10.1, 9.1);
  // doğu/batı duvarları (iki kat)
  wall(b, M.plaster, 'z', -10.1, 9.1, 12, 0, F1, [[-2.2, -.2, 0, 2.7]]); wall(b, M.plaster, 'z', -10.1, 9.1, 12, F1, CEIL, [[-2.2, -.2, 0, 2.7]]);
  wall(b, M.plaster, 'z', -10.1, 9.1, -12, 0, F1, [[-5, -2, 0, 2.9]]); wall(b, M.plaster, 'z', -10.1, 9.1, -12, F1, CEIL, [[-5, -2, 0, 2.9]]);
  // kuzey giriş
  wall(b, M.travertine, 'x', -11.9, 11.9, -10, 0, F1, [[-2.2, 2.2, 0, 3]]); wall(b, M.plaster, 'x', -11.9, 11.9, -10, F1, CEIL, [[-2.8, 10.5, .5, 2.9]]); glazing(b, 'x', -2.8, 10.5, -10, F1 + .5, 2.4, 1.9);
  b.slab(M.plaster, -5.5, 5.5, 3.3, 3.7, -15.5, -10.1); for (let i = 0; i < 17; i++) b.box(M.oak, 10.6, .08, .1, 0, 3.22, -15.2 + i * .31); for (const x of [-4.6, 4.6]) b.slab(M.travertine, x - .4, x + .4, 0, 3.3, -15.1, -14.3);
  floor(b, M.paving, -5.5, 5.5, -15.5, -10); for (const x of [-3.3, 3.3]) b.place('potOlive', x, 0, -11); b.lamp(0, 2.9, -12.5, 0xffd6a2, 14, 12); for (const x of [-2, 2]) b.place('spot', x, 3.22, -12.5);
  b.quad(sign(HOTEL_NAME, 'HOTEL  •  BEACH  •  CASINO', { bg: '#efe9df', fg: '#6d5a48', glow: .12 }), 3.9, .97, 0, 7.72, -10.23, Math.PI);
  // güney cam cephe (çift kat)
  glazing(b, 'x', -11.9, 11.9, 9, 0, 7.6, 2.4, [[-2.4, 2.4, 3.1]]);
  // merdiven
  const run = .28, n = 22, rise = F1 / n, sx0 = -11.9, sx1 = -9.6;
  for (let i = 0; i < n; i++) { const top = (i + 1) * rise, z1 = n * run - i * run; b.slab(M.oak, sx0, sx1, top - .1, top, z1 - run - .03, z1); b.collide(sx1 - .03, sx1 + .03, top - .1, top + 1, z1 - run, z1); b.rod(M.white, [sx1 + .02, top - .1, z1 - run / 2], [sx1 + .02, top + .95, z1 - run / 2], .008, 6); }
  b.rod(M.oak, [sx1 + .02, .95 + rise, n * run], [sx1 + .02, F1 + .95, 0], .03); b.rod(M.white, [sx1 + .02, -.1, n * run], [sx1 + .02, F1 - .2, 0], .07); b.rod(M.white, [sx0 + .1, -.1, n * run], [sx0 + .1, F1 - .2, 0], .07);
  rail(b, 'x', sx1, 11.9, -.05, F1);
  // merdiven altı: demir kapılı bodrum girişi (kapı kanadı omens.js'te)
  wall(b, M.plaster, 'x', sx0, sx1, DOOR.z, 0, 3.55, [[DOOR.x, DOOR.x + DOOR.w, 0, DOOR.h]]); b.collide(DOOR.x, DOOR.x + DOOR.w, 0, DOOR.h, DOOR.z - .1, DOOR.z + .1);
  for (let i = 0; i < n; i++) { const z1 = n * run - i * run, z0 = Math.max(z1 - run, DOOR.z); if (z1 > z0) b.slab(M.plaster, sx1 - .06, sx1, 0, (i + 1) * rise - .1, z0, z1); }
  b.lamp(10.4, 2.9, 4.4, 0xffdcb0, 7, 6); // kazananlar duvarı
  // resepsiyon
  b.slab(M.travertine, 4.6, 11, 0, 1.08, -6.6, -6.1); b.slab(M.marble, 4.5, 11.1, 1.08, 1.14, -6.8, -5.95); b.slab(M.oak, 4.6, 11, .74, .78, -7.3, -6.6);
  for (let i = 0; i < 62; i++) b.box(M.oak, .05, 3.6, .06, 4.5 + i * .12, 0, -9.85); b.quad(sign(HOTEL_NAME, 'RESEPSİYON', { bg: '#cbbfb1', fg: '#4a3b30', glow: .25 }), 2.8, .7, 7.8, 2.35, -9.78);
  for (const x of [6.2, 9.4]) { b.box(M.screen, .55, .34, .03, x, .95, -6.95); b.box(M.black, .1, .18, .1, x, .78, -6.98); b.place('pendant', x, 2.6, -6.4); } b.lathe(M.ceramic, [[.07, 0], [.12, .1], [.09, .25], [.04, .3]], 7.8, 1.14, -6.4);
  // lobi oturma grubu
  b.slab(M.rug, 1, 8.2, 0, .015, 2, 6.8, false); b.place('sofa', 4.6, .015, 2.8); b.place('armchair', 3.4, .015, 6, Math.PI); b.place('armchair', 5.8, .015, 6, Math.PI); b.place('armchair', 1.8, .015, 4.4, Math.PI / 2); b.place('roundTable', 4.3, .015, 4.4); b.place('roundTable', 5, .015, 4.7);
  b.place('sofa', 10.9, 0, 4.4, -Math.PI / 2); b.place('potIndoor', 10.9, 0, 7.9, 0, 1.3); b.place('potIndoor', 10.9, 0, 1.4, 1, 1.2); b.place('potOlive', -5, 0, 8, 0, 1.2); b.place('potIndoor', -3.2, 0, -9.2, 0, 1.2);
  b.place('pendantBig', 4.3, 5.6, 4.4); b.place('pendantBig', -4, 5.6, 4.4); b.at(11.88, 5.4, 4.4, -Math.PI / 2, () => b.place('baskets', 0, 0, 0, 0, 2.2));
  for (const x of [-10, -6, -2, 2, 6, 10]) { b.place('spot', x, CEIL, -3.6); b.place('spot', x, 7.6, -3.6); } b.lamp(-7, 3, -3.6, 0xffdcb0, 10, 9); b.lamp(2, 3, -4, 0xffdcb0, 10, 9); b.lamp(-6, F1 + 3, -3, 0xffdcb0, 10, 9); b.lamp(6, F1 + 3, -4, 0xffdcb0, 10, 10);
  // üst galeri
  b.place('loveseat', 4, F1, -8.6); b.place('loveseat', 8, F1, -8.6); b.place('roundTable', 6, F1, -7.6); b.place('armchair', 2, F1, -6.6, Math.PI / 2); b.place('potIndoor', 11, F1, -9, 0, 1.2); b.place('potIndoor', -3.2, F1, -9, 2, 1.1);
  // yön tabelaları
  b.quad(sign('GAZİNO'), 1.8, .45, -11.89, 3.25, -3.5, Math.PI / 2); b.quad(sign('YEMEK SALONU', 'DENİZ TERASI & BAR', { size: 88 }), 1.8, .45, -11.89, F1 + 3.23, -3.5, Math.PI / 2);
  b.quad(sign('101 – 110'), 1.3, .33, 11.89, 3, -1.2, -Math.PI / 2); b.quad(sign('201 – 210'), 1.3, .33, 11.89, F1 + 3, -1.2, -Math.PI / 2);
  area('Lobi', -12, 12, 0, -10, 9, 3.9); area('Üst galeri', -12, 12, F1, -10, 0); area('Otel girişi', -8, 8, 0, -30, -10);

  /* WC: her katta 1 erkek + 1 kadın */
  const icon = (fem) => printMat(256, 256, (g, w) => { g.fillStyle = '#3a332d'; g.fillRect(0, 0, w, w); g.fillStyle = '#ecd9ad'; g.beginPath(); g.arc(128, 56, 22, 0, 7); g.fill(); if (fem) { g.beginPath(); g.moveTo(128, 78); g.lineTo(178, 172); g.lineTo(78, 172); g.fill(); g.fillRect(102, 165, 18, 60); g.fillRect(136, 165, 18, 60); } else { g.fillRect(98, 84, 60, 76); g.fillRect(82, 84, 12, 70); g.fillRect(162, 84, 12, 70); g.fillRect(100, 155, 24, 72); g.fillRect(132, 155, 24, 72); } });
  const icons = [icon(false), icon(true)];
  for (const f of [0, 1]) {
    const y = f * F1; b.zone('wc' + f);
    wall(b, M.plaster, 'x', -11.9, -4, -5.4, y, CEIL, [[-9.4, -8.5, 0, 2.25], [-5.4, -4.5, 0, 2.25]]); wall(b, M.plaster, 'z', -9.9, -5.5, -8, y, CEIL); wall(b, M.plaster, 'z', -9.9, -5.5, -4, y, CEIL);
    [0, 1].forEach(k => {
      const x = -11.9 + k * 4, X = x + 3.8; // iç ölçü 3.8 x 4.4
      b.slab(M.sageTile, x, X, y, y + 2.4, -9.9, -9.88, false); b.slab(M.sageTile, x, x + .02, y, y + 1.3, -9.9, -5.5, false); b.slab(M.sageTile, X - .02, X, y, y + 1.3, -9.9, -5.5, false);
      const st = k ? 3 : 2, sw = 3.8 / 3;
      for (let i = 0; i < st; i++) { const a = x + i * sw; b.place('toilet', a + sw / 2, y, -9.5); if (i < st) b.slab(M.oak, a + sw - .03, a + sw, y + .12, y + 2.1, -9.9, -8.3); b.slab(M.oak, a, a + .25, y + .12, y + 2.1, -8.33, -8.3); b.slab(M.oak, a + .27, a + .3, y + .12, y + 2.1, -8.33, -7.6); }
      if (!k) for (const z of [-9.4, -8.6]) b.at(X - .02, y, z, -Math.PI / 2, () => b.place('urinal', 0, 0, 0));
      for (const z of [-7.1, -6.05]) b.at(x + .28, y, z, Math.PI / 2, () => b.place('sink', 0, 0, 0));
      for (const z of [-8.9, -6.8]) b.place('spot', x + 1.9, y + CEIL, z); b.lamp(x + 1.9, y + 3, -7.2, 0xfff0dc, 8, 6);
      b.quad(icons[k], .34, .34, x + 2.1, y + 1.65, -5.29);
      doors.push({ x: x + 2.5, y, z: -5.4, w: .9, h: 2.23, axis: 'x', sign: 1, swing: -1, mat: M.walnut, label: k ? 'Kadın WC' : 'Erkek WC' });
      area(k ? 'Kadın WC' : 'Erkek WC', x, X, y, -10, -5.4);
    });
  }

  /* ============ GAZİNO ============ */
  b.zone('casino');
  floor(b, M.carpet, -40, -12, -10, 12); b.slab(M.taupe, -39.9, -12.1, 3.57, 3.6, -9.9, 11.9, false);
  wall(b, M.taupeWall, 'x', -40.1, -12.1, -10, 0, CEIL); wall(b, M.taupeWall, 'z', -9.9, 12.1, -40, 0, CEIL); wall(b, M.plaster, 'z', 9.1, 12.1, -12, 0, CEIL);
  glazing(b, 'x', -39.9, -12.1, 12, 0, CEIL, 2.2, [[-27.2, -24.8, 2.7]]);
  for (const x of [-32, -21]) for (const z of [-3.6, 5.2]) { b.slab(M.travertine, x - .3, x + .3, 0, CEIL, z - .3, z + .3); }
  for (let i = 0; i < 90; i++) b.box(M.walnut, .06, 3.6, .07, -39.7 + i * .31, 0, -9.86);
  for (const z of [-7, .8, 8.6]) b.slab(M.oak, -39.9, -12.1, 3.42, 3.6, z - .07, z + .07, false); for (const x of [-37, -32, -26.5, -21, -15.5]) b.slab(M.oak, x - .07, x + .07, 3.42, 3.6, -9.9, 11.9, false);
  for (const x of [-35, -26.5, -18]) placeGame('blackjack', x, 0, -7.6);
  // final masası platformu
  b.slab(M.oak, -30.2, -22.8, 0, .16, -1.7, 3.3); b.slab(M.rug, -29.9, -23.1, .16, .175, -1.4, 3, false); placeGame('poker', -26.5, .175, .8); placeGame('poker', -35.8, 0, .8, Math.PI / 2); placeGame('poker', -17.2, 0, 1.4, Math.PI / 2);
  for (const [x, z] of [[-37, 6.6], [-34, 9.4], [-30.4, 6.8], [-37.4, 9.9]].slice(0, 3)) placeGame('domino', x, 0, z);
  for (const [x, z] of [[-22.8, 8.9], [-19, 7.2], [-15.6, 9.2], [-28.6, 9.8]]) placeGame('tavla', x, 0, z, Math.PI / 2);
  [['BLACKJACK', -26.5], ['TEXAS HOLD’EM', -35], ['TURNUVA', -18]].forEach(([t, x], i) => b.quad(sign(t, null, { size: 92 }), 2.6, .65, x, 2.75, -9.8));
  // turnuva kayıt masası
  b.slab(M.walnut, -14.8, -14.2, 0, 1.06, -9.2, -6.2); b.slab(M.marble, -14.95, -14.1, 1.06, 1.12, -9.3, -6.1); b.box(M.screen, .03, .32, .5, -13.95 - .3, 1.2, -7.6); b.quad(sign('KAYIT', 'TURNUVA & ÇİP', { size: 96 }), 1.6, .4, -12.12, 2.6, -7.7, -Math.PI / 2);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) b.cyl([M.chipR, M.chipB, M.chipG, M.chipK][i], .02, .02, .02 + k * .008, -14.5, 1.12, -8.9 + i * .05 + k * .24, 12);
  for (const [x, z] of [[-39.2, -9], [-39.2, 11], [-12.9, 11], [-12.8, -5.6]]) b.place('potIndoor', x, 0, z, x, 1.2);
  for (const x of [-38, -29.5, -23.7, -14]) for (const z of [-4.5, 3.8, 10.2]) b.place('spot', x, CEIL, z);
  for (const [x, z] of [[-38, -4.5], [-14, -3.5], [-30, 4.5], [-22, 4.5]]) b.lamp(x, 3.1, z, 0xffc888, 9, 9);
  area('Gazino', -40, -12, 0, -10, 12, 3.9);

  /* ============ YEMEK SALONU ============ */
  b.zone('dining');
  deckSlab(b, -40, -12, -10, 12.2); floor(b, M.herringbone, -40, -12, -10, 1, F1); floor(b, M.deck, -40, -12, 1, 12.2, F1);
  wall(b, M.plaster, 'x', -40.1, -12.1, -10, F1, CEIL, [-37, -32, -27, -22, -17].map(x => [x, x + 2, 1, 2.8])); for (const x of [-37, -32, -27, -22, -17]) b.slab(M.glass, x, x + 2, F1 + 1, F1 + 2.8, -10.01, -9.99);
  wall(b, M.travertine, 'z', -9.9, 1.1, -40, F1, CEIL); glazing(b, 'x', -39.9, -12.1, 1, F1, CEIL, 2, [[-37.2, -34.8, 2.7], [-27.2, -24.8, 2.7], [-17.2, -14.8, 2.7]]);
  roof(b, -40.2, -12.2, -10.2, 2.2);
  // açık büfe
  b.slab(M.travertine, -36, -18, F1, F1 + .88, -8.9, -8.1); b.slab(M.marble, -36.1, -17.9, F1 + .88, F1 + .93, -9, -8);
  for (let i = 0; i < 11; i++) { const x = -35.2 + i * 1.64, y = F1 + .93; if (i % 3 === 0) b.place('fruitBowl', x, y, -8.5, i, 1.5); else if (i % 3 === 1) { b.cyl(M.steel, .24, .24, .1, x, y, -8.5, 28); b.geo(M.steel, new THREE.SphereGeometry(.24, 24, 10, 0, 7, 0, Math.PI / 2), x, y + .1, -8.5); b.geo(M.brass, new THREE.SphereGeometry(.025, 10, 8), x, y + .36, -8.5); } else for (let k = 0; k < 6; k++) b.cyl(M.ceramic, .14, .1, .012, x, y + k * .014, -8.5, 24); }
  for (let i = 0; i < 6; i++) b.place('pendant', -34.5 + i * 3, F1 + 2.6, -8.5);
  for (const x of [-37.4, -33.4, -29.4, -22.6, -18.6, -14.6]) for (const z of [-5.3, -1.6]) { if (x > -15 && z < -2) continue; b.place('dining4', x, F1, z); b.place('pendant', x, F1 + 2.55, z); }
  b.place('dining8', -26, F1, -4.2, Math.PI / 2);
  for (let i = 0; i < 9; i++) b.slab(M.oak, -39.9, -12.1, F1 + 3.4, F1 + 3.6, -9 + i * 1.15, -8.88 + i * 1.15, false);
  b.at(-39.89, F1 + 2, -4.5, Math.PI / 2, () => b.place('baskets', 0, 0, 0, 0, 1.9)); for (const [x, z] of [[-39.2, .2], [-39.2, -9.2], [-12.9, .2], [-12.9, -9.2]]) b.place('potIndoor', x, F1, z, z, 1.2);
  area('Yemek salonu', -40, -12, F1, -10, 1);

  /* ============ DENİZ TERASI & BAR ============ */
  b.zone('terrace');
  rail(b, 'x', -40, -12, 12.1, F1); rail(b, 'z', 1, 12.1, -39.95, F1); rail(b, 'z', 9.1, 12.1, -12.05, F1);
  const py = F1 + 3.1; for (const x of [-39.3, -32.6, -25.9, -19.2]) b.slab(M.travertine, x - .32, x + .32, F1, py, 11.1, 11.74);
  b.slab(M.plaster, -39.7, -18.8, py, py + .35, 11.1, 11.74, false); for (const x of [-39.3, -32.6, -25.9, -19.2]) b.slab(M.plaster, x - .2, x + .2, py, py + .35, 2, 11.2, false);
  for (let i = 0; i < 68; i++) b.box(M.oak, .07, .12, 9.6, -39.4 + i * .305, py + .35, 6.9);
  // bar: batı ucunda
  b.slab(M.travertine, -36.2, -35.6, F1, F1 + 1.04, 3.4, 9.6); b.slab(M.oak, -36.35, -35.3, F1 + 1.04, F1 + 1.1, 3.2, 9.8); b.slab(M.travertine, -38.6, -36.2, F1, F1 + 1.04, 9.1, 9.6);
  b.slab(M.travertine, -39.7, -39.3, F1, F1 + 2.8, 3.2, 9.8); for (const y of [1, 1.55, 2.1]) { b.slab(M.oak, -39.3, -38.95, F1 + y, F1 + y + .04, 3.4, 9.6, false); for (let i = 0; i < 5; i++) b.at(-39.12, F1 + y + .04, 4.1 + i * 1.2, Math.PI / 2, () => b.place('bottles', 0, 0, 0)); b.slab(M.lampOn, -39.29, -39.27, F1 + y - .02, F1 + y, 3.4, 9.6, false); }
  b.slab(M.oak, -39.3, -38.8, F1, F1 + .9, 3.4, 9.6);
  for (let i = 0; i < 7; i++) b.place('barStool', -34.95, F1, 3.9 + i * .88, -Math.PI / 2); for (let i = 0; i < 6; i++) b.place('goblet', -35.75, F1 + 1.1, 4 + i * .95); for (const z of [4.3, 8.7]) b.place('pendant', -35.7, F1 + 2.45, z); b.lamp(-38, F1 + 2.2, 6.5, 0xffc27a, 10, 7);
  b.quad(sign('MAVİ BAR', null, { glow: .7 }), 2.4, .6, -39.27, F1 + 2.62, 6.5, Math.PI / 2);
  // büyük sofra, begonviller, jakuzi, şezlonglar (yemek.avif)
  b.place('dining8', -28.6, F1, 8); b.place('sofa', -30.5, F1, 3.4); b.place('armchair', -31.4, F1, 5.7, Math.PI); b.place('roundTable', -30.4, F1, 4.6); b.place('dining4', -22.6, F1, 9); b.place('dining4', -22.6, F1, 5);
  for (const x of [-31.6, -26.9, -20.2]) b.place('potBougainvillea', x, F1, 10.7, x); b.place('potOlive', -18.4, F1, 3); b.place('potOlive', -12.9, F1, 8.2, 2); b.place('potBougainvillea', -12.9, F1, 11.2, 1);
  b.at(-16.4, F1, 5, 0, () => { b.lathe(M.ceramic, [[1.0, 0], [1.1, .1], [1.1, .72], [1.02, .74], [.98, .7], [.96, .3], [0, .28]], 0, 0, 0, 48); b.cyl(M.water, .97, .97, .01, 0, .6, 0, 40); b.collide(-1, 1, 0, .74, -1, 1); b.rod(M.steel, [-1.35, 0, 0], [-1.35, 1.05, 0], .02); b.rod(M.steel, [-1.35, 1.05, 0], [-.95, 1.05, 0], .02); b.cyl(M.oak, .24, .24, .04, 1.5, .46, .5, 24); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.rod(M.oak, [1.5 + Math.cos(a) * .15, .46, .5 + Math.sin(a) * .15], [1.5 + Math.cos(a) * .22, 0, .5 + Math.sin(a) * .22], .016); } for (let i = 0; i < 3; i++) b.soft(M.linen, .3, .07, .2, 1.5, .5 + i * .07, .5, .03); });
  for (const x of [-17.4, -15.6, -14]) b.place('lounger', x, F1, 9.9); b.lamp(-26, F1 + 2.7, 7, 0xffcf96, 12, 10); b.lamp(-16, F1 + 2.2, 7, 0xffcf96, 7, 9);
  area('Deniz terası & bar', -40, -12, F1, 1, 12.2);

  /* ============ HAVUZ ÇEVRESİ DÖŞEMELERİ ============ */
  b.zone('decks');
  for (const [x0, x1, z0, z1] of [[-40, -12, 12, 17], [-12, 12, 9, 17], [-12, -8, 17, 31], [-8, 34, 27, 31], [30, 34, 20, 27], [30, 61, 17, 20], [57, 61, 8, 17]]) floor(b, M.paving, x0, x1, z0, z1);
  // havuz basamakları ve su içi şezlong platformu
  for (let i = 0; i < 4; i++) b.slab(M.sageTile, -8 + i * .45, -7.55 + i * .45, -1.5, -.35 - i * .28, 19, 25);
  for (let i = 0; i < 6; i++) { b.place('lounger', -6 + i * 4.2 + 3, 0, 28.9, Math.PI); if (i < 5) b.place('strawUmbrella', -6 + i * 4.2 + 5.1, 0, 28.8); }
  for (const x of [-9, -5.5, 5.5, 9]) b.place('potOlive', x, 0, 10.2, x); for (const x of [-5, 5]) { b.place('sofa', x, 0, 13.2, 0); b.place('roundTable', x, 0, 14.6); }
  for (const x of [-37, -33, -19, -15]) { b.place('bistro', x, 0, 14.2); b.place('chair', x - .6, 0, 14.2, Math.PI / 2); b.place('chair', x + .6, 0, 14.2, -Math.PI / 2); }
  area('Havuz', -12, 61, -3, 9, 31, 6.5); area('Gazino terası', -40, -12, 0, 12, 17, 3.5);
  area('Çim bahçe', -60, 80, -1, 31, 50, 8); area('Kumsal', -90, 110, -3, 50, 73, 8); area('Deniz', -90, 110, -9, 73, 130, 12); area('Bahçe', -90, 110, -3, -60, 50, 8);

  return { doors, areas, tables };
}
