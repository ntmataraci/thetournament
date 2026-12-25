import * as THREE from 'three';
import { M, printMat } from '../core/materials.js';
import { HOTEL_NAME } from './layout.js';

const feltPrint = (bg, draw, w = 1024, h = 512) => printMat(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#e9d9ae'; g.textAlign = 'center'; draw(g, w, h); }, { roughness: 1 });
const chipCols = ['chipR', 'chipB', 'chipG', 'chipK'];
const chips = (b, x, y, z, n, c) => { b.cyl(M[chipCols[c]], .02, .02, n * .0045, x, y, z, 14); b.cyl(M.ivory, .013, .013, .0008, x, y + n * .0045, z, 12); };
const card = (b, x, y, z, ry = 0) => b.box(M.ivory, .063, .001, .088, x, y, z, { ry });
const around = (b, name, n, rx, rz, a0, a1) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (n > 1 ? i / (n - 1) : 0); b.place(name, Math.sin(a) * rx, 0, Math.cos(a) * rz, Math.atan2(Math.sin(a) * rx, Math.cos(a) * rz) + Math.PI); } };

// başlangıç tavla dizilişi: hane -> [adet, renk]
import { TAVLA_START } from '../games/tavla.js';

export function defineCasino(b) {
  // BLACKJACK: krupiye -Z tarafında, oyuncular +Z yayında
  const bj = feltPrint('#2f6d5a', (g, w, h) => {
    g.save(); g.translate(w / 2, 0); g.font = '600 46px Georgia';
    const arc = (txt, r, size, sp) => { g.font = `600 ${size}px Georgia`; [...txt].forEach((c, i) => { const a = (i - (txt.length - 1) / 2) * sp; g.save(); g.rotate(-a); g.translate(0, r); g.fillText(c, 0, 0); g.restore(); }); };
    arc('BLACKJACK  3 : 2', 235, 50, .125); arc('KRUPİYE 17’DE DURUR', 290, 24, .062);
    g.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = (i - 2) * .55; g.save(); g.rotate(-a); g.strokeRect(-34, 345, 68, 92); g.restore(); } g.restore();
  });
  b.define('blackjack', b => {
    const R = 1.15, half = new THREE.CircleGeometry(R, 40, Math.PI, Math.PI);
    b.geo(bj, half, 0, .802, 0, -Math.PI / 2);   // yarım daire +Z'ye
    b.geo(M.walnut, new THREE.CylinderGeometry(R, R * .92, .1, 40, 1, false, -Math.PI / 2, Math.PI), 0, .75, 0);
    b.geo(M.leather, new THREE.TorusGeometry(R, .055, 10, 40, Math.PI), 0, .79, 0, Math.PI / 2); b.box(M.walnut, 2.4, .12, .1, 0, .7, -.05);
    b.box(M.darkwood, .5, .7, .4, 0, 0, .35); b.box(M.brass, .8, .03, .6, 0, 0, .35);
    b.box(M.black, .62, .03, .16, 0, .8, .14); for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) chips(b, -.26 + i * .074, .825, .1 + k * .042, 3, i % 4);
    b.box(M.darkwood, .12, .1, .24, -.75, .8, .2, { ry: .4 });
    for (let i = 0; i < 5; i++) { const a = (i - 2) * .55; card(b, Math.sin(a) * .87, .803, Math.cos(a) * .87, a); card(b, Math.sin(a) * .87 + .03, .805, Math.cos(a) * .87 - .03, a); chips(b, Math.sin(a) * .7, .803, Math.cos(a) * .7, 4 + i, i % 4); }
    around(b, 'barStool', 5, 1.55, 1.55, -1.15, 1.15);
    b.collide(-1.15, 1.15, 0, .85, -.1, .7); b.collide(-.8, .8, 0, .85, .7, 1.1);
    b.place('gameLamp', 0, 2.35, .45);
  });
  // TEXAS HOLD'EM: 8 oyuncu + krupiye (-Z)
  const pk = feltPrint('#2d5068', (g, w, h) => { g.lineWidth = 5; const s = 300; g.beginPath(); g.arc(w / 2 - s / 2 - 60, h / 2, 170, Math.PI / 2, Math.PI * 1.5); g.arc(w / 2 + s / 2 + 60, h / 2, 170, -Math.PI / 2, Math.PI / 2); g.closePath(); g.stroke(); g.font = '600 54px Georgia'; g.fillText('TEXAS HOLD’EM', w / 2, h * .72); for (let i = 0; i < 5; i++) g.strokeRect(w / 2 - 182 + i * 76, h * .36, 60, 84); });
  const stadium = (l, r) => { const s = new THREE.Shape(); s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5); s.closePath(); return s; };
  b.define('poker', b => {
    const g = new THREE.ShapeGeometry(stadium(.72, .6), 24), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.64 + .5, p.getY(i) / 1.32 + .5);
    b.geo(pk, g, 0, .772, 0, -Math.PI / 2);
    const rim = stadium(.72, .74); rim.holes.push(new THREE.Path(stadium(.72, .59).getPoints(24)));
    b.geo(M.leather, new THREE.ExtrudeGeometry(rim, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 24 }), 0, .75, 0, -Math.PI / 2);
    b.geo(M.walnut, new THREE.ExtrudeGeometry(stadium(.72, .68), { depth: .09, bevelEnabled: false, curveSegments: 24 }), 0, .67, 0, -Math.PI / 2);
    for (const i of [-1, 1]) { b.cyl(M.darkwood, .16, .24, .67, i * .7, 0, 0, 24); b.cyl(M.brass, .26, .28, .03, i * .7, 0, 0, 24); }
    for (let i = 0; i < 3; i++) card(b, -.36 + i * .2, .774, -.1);
    b.cyl(M.ivory, .028, .028, .006, .5, .774, .3, 18); [[0, .1, 9, 0], [.05, .12, 6, 1], [-.05, .13, 4, 3], [.02, .16, 3, 2]].forEach(([x, z, n, c]) => chips(b, x, .774, z + .02, n, c));
    for (let i = 0; i < 8; i++) { const a = -2.45 + i * .7, x = Math.sin(a) * 1.08, z = Math.cos(a) * .47; card(b, x, .774, z, a); card(b, x + .03, .776, z + .01, a + .15); chips(b, x * .9 + .09, .774, z * .9, 5 + i % 4, i % 4); chips(b, x * .9 + .14, .774, z * .9, 3 + i % 3, (i + 1) % 4); }
    around(b, 'gameChair', 8, 1.8, 1.08, -2.45, 2.45);
    b.collide(-1.4, 1.4, 0, .82, -.7, .7); b.place('gameLamp', -.6, 2.3, 0); b.place('gameLamp', .6, 2.3, 0);
  });
  // DOMİNO
  const pip = printMat(128, 256, (g, w, h) => { g.fillStyle = '#f7f1e1'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.fillRect(14, h / 2 - 3, w - 28, 6); for (const [x, y] of [[.25, .1], [.75, .1], [.5, .25], [.25, .4], [.75, .4], [.25, .62], [.75, .88]]) { g.beginPath(); g.arc(x * w, y * h, 11, 0, 7); g.fill(); } });
  b.define('domino', b => {
    b.box(M.walnut, 1, .05, 1, 0, .71, 0); b.box(M.feltRed, .86, .006, .86, 0, .758, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(M.walnut, .06, .71, .06, i * .44, 0, j * .44); b.collide(-.5, .5, 0, .76, -.5, .5);
    const tile = (x, z, ry) => { b.box(M.ivory, .024, .008, .048, x, .764, z, { ry }); b.at(x, .7725, z, ry, () => b.quad(pip, .023, .047, 0, 0, 0, 0, -Math.PI / 2)); };
    for (let i = 0; i < 7; i++) tile(-.15 + i * .05, 0, Math.PI / 2); for (let i = 0; i < 3; i++) tile(.187, .037 + i * .05, 0);
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, k * Math.PI / 2, () => { for (let i = 0; i < 6; i++) { b.box(M.ivory, .024, .048, .008, -.075 + i * .03, .764, .34); } b.place('gameChair', 0, 0, .78, Math.PI); });
    b.place('gameLamp', 0, 2.35, 0);
  });
  // TAVLA
  const tv = printMat(1024, 880, (g, w, h) => {
    g.fillStyle = '#b98852'; g.fillRect(0, 0, w, h); const pw = (w - 64) / 12;
    for (let i = 0; i < 12; i++) { const x = i * pw + (i > 5 ? 64 : 0); g.fillStyle = i % 2 ? '#4a2c1a' : '#ead3a6'; g.beginPath(); g.moveTo(x + 3, 0); g.lineTo(x + pw - 3, 0); g.lineTo(x + pw / 2, h * .42); g.fill(); g.fillStyle = i % 2 ? '#ead3a6' : '#4a2c1a'; g.beginPath(); g.moveTo(x + 3, h); g.lineTo(x + pw - 3, h); g.lineTo(x + pw / 2, h * .58); g.fill(); }
    g.fillStyle = '#6b4226'; g.fillRect(w / 2 - 32, 0, 64, h);
  });
  b.define('tavla', b => {
    b.box(M.walnut, .8, .05, .8, 0, .69, 0); b.cyl(M.walnut, .06, .09, .69, 0, 0, 0, 16); b.cyl(M.darkwood, .28, .3, .04, 0, 0, 0, 28); b.collide(-.4, .4, 0, .75, -.4, .4);
    const W = .58, D = .5, y = .755; b.box(M.darkwood, W + .05, .015, D + .05, 0, .74, 0); b.quad(tv, W, D, 0, y + .001, 0, 0, -Math.PI / 2);
    for (const i of [-1, 1]) { b.box(M.darkwood, .025, .045, D + .05, i * (W / 2 + .012), .74, 0); b.box(M.darkwood, W + .05, .045, .025, 0, .74, i * (D / 2 + .012)); }
    const bar = W * 64 / 1024, pw = (W - bar) / 12;
    for (const [k, [n, c]] of Object.entries(TAVLA_START)) { const i = +k, bottom = i < 12, col = bottom ? 11 - i : i - 12, x = -W / 2 + pw * (col + .5) + (col > 5 ? bar : 0); for (let q = 0; q < n; q++) b.cyl(c ? M.black : M.ivory, .019, .019, .009, x, y + .002, (bottom ? 1 : -1) * (D / 2 - .021 - q * .0395), 18); }
    b.box(M.ivory, .014, .014, .014, .12, y + .002, .02, { ry: .5 }); b.box(M.ivory, .014, .014, .014, .15, y + .002, -.02, { ry: 1.1 });
    b.place('gameChair', 0, 0, .74, Math.PI); b.place('gameChair', 0, 0, -.74, 0); b.place('gameLamp', 0, 2.35, 0);
  });
}

export const sign = (txt, sub, o = {}) => printMat(1024, 256, (g, w, h) => {
  g.fillStyle = o.bg ?? '#3a332d'; g.fillRect(0, 0, w, h); g.fillStyle = o.fg ?? '#ecd9ad'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `500 ${o.size ?? 104}px Georgia`; g.letterSpacing = '14px'; g.fillText(txt, w / 2, sub ? h * .42 : h * .53); if (sub) { g.font = '400 36px Segoe UI'; g.letterSpacing = '8px'; g.fillText(sub, w / 2, h * .8); }
}, { glow: o.glow ?? .35 });
