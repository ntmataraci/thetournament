import * as THREE from 'three';
import { canvasTexture as T, rng, grain } from './textures.js';

const std = (color, rough = 0.85, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });
const shade = (r, base, v) => { const k = (r() - 0.5) * v; return `rgb(${base.map(c => Math.max(0, Math.min(255, c + k * (c / 160)))).join(',')})`; };

// ahşap damarı
function grainLines(g, x, y, w, h, r, along = 'x', a = 0.08) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `rgba(${r() < 0.6 ? '70,40,15' : '255,235,200'},${a * r()})`; g.lineWidth = 0.6 + r() * 1.6; g.beginPath();
    if (along === 'x') { const yy = y + r() * h; g.moveTo(x, yy); g.bezierCurveTo(x + w * .3, yy + r() * 6 - 3, x + w * .6, yy + r() * 6 - 3, x + w, yy); }
    else { const xx = x + r() * w; g.moveTo(xx, y); g.bezierCurveTo(xx + r() * 6 - 3, y + h * .3, xx + r() * 6 - 3, y + h * .6, xx, y + h); }
    g.stroke();
  }
  g.restore();
}
function planks(base, rows, v, gap = 'rgba(40,22,8,.55)') {
  return (g, w, h) => {
    const r = rng(rows * 7 + base[0]), ph = h / rows;
    for (let i = 0; i < rows; i++) {
      const off = r() * w;
      for (const x of [off - w, off]) { g.fillStyle = shade(r, base, v); g.fillRect(x, i * ph, w, ph); }
      grainLines(g, 0, i * ph, w, ph, r);
      g.fillStyle = gap; g.fillRect(0, i * ph, w, 1.5); g.fillRect(off, i * ph, 1.5, ph);
    }
  };
}
// balıksırtı parke: hücre periyodu 2n, dikişsiz döşenir; UV 45° döndürülür
function herringbone(g, S) {
  const n = 5, P = 2 * n, u = S / P, r = rng(5);
  const plank = (x, y, w, h, along) => {
    const c = shade(r, [196, 152, 104], 40), seed = r() * 1e6 | 0;
    for (const ox of [0, -P]) for (const oy of [0, -P]) {
      const X = (x + ox) * u, Y = (y + oy) * u, Wd = w * u, H = h * u;
      if (X + Wd <= 0 || Y + H <= 0) continue;
      g.fillStyle = c; g.fillRect(X, Y, Wd, H); grainLines(g, X, Y, Wd, H, rng(seed), along, .12);
      g.strokeStyle = 'rgba(80,45,15,.4)'; g.lineWidth = 1.5; g.strokeRect(X, Y, Wd, H);
    }
  };
  for (let k = 0; k < P; k++) { plank(k, k, n, 1, 'x'); plank(k, (k + 1) % P, 1, n, 'y'); }
}
function stone(base, v, cols, rows, joint) {
  return (g, w, h) => {
    const r = rng(33); g.fillStyle = joint; g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const off = j % 2 ? cw / 2 : 0;
      const c = shade(r, base, v);
      const seeds = [...Array(26)].map(() => [r(), r(), r(), r()]);
      for (const x of [i * cw + off, i * cw + off - w]) {
        g.fillStyle = c; g.fillRect(x + 1, j * rh + 1, cw - 2, rh - 2);
        for (const [a, b, d, e] of seeds) { g.fillStyle = e > .5 ? `rgba(120,95,60,${d * .13})` : `rgba(255,250,235,${d * .2})`; g.beginPath(); g.ellipse(x + a * cw, (j + b) * rh, 3 + d * cw * .18, 1 + e * 4, 0, 0, 7); g.save(); g.fill(); g.restore(); }
      }
    }
    grain(g, w, h, 12, 4);
  };
}
const noisy = (hex, amt, seed = 1) => (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); grain(g, w, h, amt, seed); };
const weave = (hex, dark) => (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = ((x + y) / 4) % 2 ? dark : 'rgba(255,255,255,.08)'; g.fillRect(x, y, 3, 3); }
  grain(g, w, h, 16, 9);
};
const tiles = (hex, joint, n) => (g, w, h) => { const r = rng(3); g.fillStyle = joint; g.fillRect(0, 0, w, h); const s = w / n; const b = new THREE.Color(hex); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = '#' + b.clone().multiplyScalar(.94 + r() * .1).getHexString(); g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); } grain(g, w, h, 6); };

const map = (draw, w, h, size) => T(w, h, draw, size);
const herr = map((g, w) => herringbone(g, w), 1024, 1024, [1.5, 1.5]); herr.rotation = Math.PI / 4;
const oakV = map((g, w, h) => { g.translate(0, h); g.rotate(-Math.PI / 2); planks([190, 146, 98], 6, 9, 'rgba(90,55,20,.25)')(g, h, w); }, 512, 512, [1.2, 1.2]);
const carpetTex = map((g, w, h) => {
  g.fillStyle = '#4d5a54'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(214,190,140,.32)'; g.lineWidth = 3;
  const s = w / 2;
  for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) for (const k of [.48, .32]) { g.beginPath(); g.arc(i * s + (j % 2 ? s / 2 : 0), j * s, s * k, 0, 7); g.stroke(); }
  grain(g, w, h, 20);
}, 512, 512, [2.2, 2.2]);

export const M = {
  plaster: std('#ffffff', .95, { map: map(noisy('#f5f1ea', 3), 256, 256, [2, 2]) }),
  ceiling: std('#f6f3ee', .95),
  taupe: std('#a99a8a', .9),
  taupeWall: std('#cbbfb1', .92),
  travertine: std('#ffffff', .8, { map: map(stone([214, 197, 168], 34, 3, 4, '#a89a80'), 1024, 1024, [2.4, 2]) }),
  paving: std('#ffffff', .85, { map: map(stone([222, 212, 194], 18, 2, 2, '#b3a78f'), 1024, 1024, [2.4, 2.4]) }),
  terrazzo: std('#fff6e8', .4, { envMapIntensity: .55, map: map((g, w, h) => { const r = rng(8); g.fillStyle = '#e9e2d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#cdbfa9', '#b9a68a', '#f8f4ec', '#a8a29a', '#d9b48f'][r() * 5 | 0]; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(120,100,70,.35)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }, 1024, 1024, [2.4, 2.4]) }),
  herringbone: std('#ffffff', .48, { map: herr }),
  deck: std('#ffffff', .75, { map: map(planks([188, 150, 112], 8, 30), 1024, 512, [2.8, 1.12]) }),
  oak: std('#ffffff', .6, { map: oakV }),
  walnut: std('#8f7058', .55, { map: oakV }),
  darkwood: std('#4a3b30', .6),
  carpet: std('#ffffff', 1, { map: carpetTex }),
  runner: std('#ffffff', 1, { map: map(weave('#b9ab98', 'rgba(90,75,55,.18)'), 256, 256, [.8, .8]) }),
  rug: std('#ffffff', 1, { map: map(weave('#8d8a85', 'rgba(40,40,40,.22)'), 256, 256, [.5, .5]) }),
  wcTile: std('#fff8ee', .35, { envMapIntensity: .6, map: map(tiles('#e6e1d8', '#bdb5a8', 4), 512, 512, [1.6, 1.6]) }),
  sageTile: std('#ffffff', .25, { map: map(tiles('#9fb3a6', '#dcd8cf', 8), 512, 512, [.9, .9]) }),
  gravel: std('#ffffff', 1, { map: map((g, w, h) => { noisy('#b7b2a9', 70)(g, w, h); const r = rng(2); for (let i = 0; i < 4000; i++) { const v = 130 + r() * 90; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(r() * w, r() * h, 3, 3); } }, 512, 512, [2, 2]) }),
  pebble: std('#efeae0', .95),
  marble: std('#ffffff', .2, { map: map((g, w, h) => { const r = rng(12); g.fillStyle = '#f4f1ec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(150,140,128,${r() * .3})`; g.lineWidth = r() * 3; let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) g.lineTo(x += r() * 70, y += r() * 70 - 25); g.stroke(); } }, 512, 512, [1.6, 1.6]) }),
  sofa: std('#ffffff', 1, { map: map(weave('#a3968a', 'rgba(60,45,30,.16)'), 256, 256, [.4, .4]) }),
  linen: std('#ffffff', 1, { map: map(weave('#f2ede4', 'rgba(140,120,90,.10)'), 256, 256, [.4, .4]) }),
  sage: std('#ffffff', 1, { map: map(weave('#a3bcb6', 'rgba(40,70,70,.14)'), 256, 256, [.4, .4]) }),
  terracottaFabric: std('#c98263', 1),
  curtain: std('#b3a496', 1, { side: THREE.DoubleSide }),
  sheer: std('#ffffff', 1, { side: THREE.DoubleSide, transparent: true, opacity: .72 }),
  leather: std('#7a4f35', .5),
  rope: std('#ffffff', .95, { map: map(weave('#c9a877', 'rgba(80,50,20,.35)'), 128, 128, [.16, .16]) }),
  terracotta: std('#c4734b', .85),
  white: std('#fbfaf7', .45),
  ceramic: std('#ffffff', .12),
  black: std('#22211f', .45),
  screen: std('#0b0d10', .12),
  brass: new THREE.MeshStandardMaterial({ color: '#c9a565', roughness: .3, metalness: .9 }),
  steel: new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: .25, metalness: .95 }),
  bronze: new THREE.MeshStandardMaterial({ color: '#8c6f57', roughness: .45, metalness: .5 }),
  mirror: new THREE.MeshStandardMaterial({ color: '#dfe6e8', roughness: .03, metalness: 1 }),
  glass: new THREE.MeshStandardMaterial({ color: '#d4e6e6', roughness: .04, metalness: 0, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
  drink: new THREE.MeshStandardMaterial({ color: '#c26a2e', roughness: .1, transparent: true, opacity: .85 }),
  bottleG: std('#3f6b4f', .12), bottleB: std('#8a4b22', .12), bottleC: std('#c9d8dc', .08),
  lampOn: new THREE.MeshStandardMaterial({ color: '#fff3dd', emissive: '#ffcf8f', emissiveIntensity: 1.4 }),
  felt: std('#2f6d5a', 1), feltBlue: std('#2d5068', 1), feltRed: std('#7f3b35', 1),
  chipR: std('#b8322c', .5), chipB: std('#2b4c8c', .5), chipG: std('#2f7a4a', .5), chipK: std('#1f1f22', .5),
  ivory: std('#f7f1e1', .35),
  fruitR: std('#b3262b', .4), fruitY: std('#ecc53b', .5), fruitG: std('#8fb84a', .5),
  water: new THREE.MeshStandardMaterial({ color: '#7fd0d8', roughness: .05, transparent: true, opacity: .7 }),
};
M.glass.userData.cast = false; M.sheer.userData.cast = false; M.lampOn.userData.cast = false;

// yazı / tablo dokusu üretip malzeme döndürür (0..1 UV yüzeyler için)
export function printMat(w, h, draw, o = {}) {
  const { glow, ...rest } = o;
  const t = T(w, h, draw);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = std('#ffffff', .8, { map: t, ...rest });
  if (glow) { m.emissive.set('#ffffff'); m.emissiveMap = t; m.emissiveIntensity = glow; }
  return m;
}
