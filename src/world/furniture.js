import * as THREE from 'three';
import { M, printMat } from '../core/materials.js';
import { rng } from '../core/textures.js';

// Hepsinin ön yüzü +Z (oturan kişi +Z'ye bakar)
const legs = (b, m, w, d, h, r = .022, y = 0) => { for (const i of [-1, 1]) for (const j of [-1, 1]) b.cyl(m, r, r * .8, h, i * w, y, j * d, 8); };

// kumaş dalgalı perde
function curtainGeo(w, h, waves, amp) {
  const g = new THREE.PlaneGeometry(w, h, waves * 6, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + .5) * waves * Math.PI * 2) * amp);
  g.computeVertexNormals(); return g;
}
const basketMat = i => printMat(256, 256, (g, w) => {
  const r = rng(i * 31 + 2), c = w / 2; g.fillStyle = '#c99e62'; g.fillRect(0, 0, w, w);
  const n = [8, 12, 6, 10, 9][i % 5];
  for (let ring = 12; ring > 0; ring--) for (let k = 0; k < n * 6; k++) {
    const a = k / (n * 6) * Math.PI * 2, on = [(k % 6) < ring / 2.4, (ring % 4) < 2 && k % 6 < 4, Math.abs(k % 6 - 3) * 2 < ring % 7, ring % 3 === 0, (k + ring) % 6 < 2][i % 5];
    g.fillStyle = on ? '#38241a' : (r() > .5 ? '#c99e62' : '#bd9054'); g.beginPath(); g.moveTo(c, c); g.arc(c, c, ring * c / 12, a, a + Math.PI * 2 / (n * 6) + .01); g.fill();
  }
  g.strokeStyle = 'rgba(60,35,15,.4)'; g.lineWidth = 1; for (let k = 1; k < 24; k++) { g.beginPath(); g.arc(c, c, k * c / 24, 0, 7); g.stroke(); }
});

export function defineFurniture(b) {
  const baskets = [0, 1, 2, 3, 4].map(basketMat);
  b.define('baskets', b => [[0, 0, .3], [-.42, .38, .21], [.42, .5, .17], [.05, -.42, .17], [.5, -.12, .25]].forEach(([x, y, r], i) => {
    const g = new THREE.CircleGeometry(r, 28); b.geo(baskets[i], g, x, y, .05);
    b.geo(M.rope, new THREE.TorusGeometry(r, .018, 6, 28), x, y, .045);
  }));
  b.define('curtain', b => b.geo(M.curtain, curtainGeo(.62, 3, 5, .055), 0, 1.5, 0));
  b.define('sheer', b => b.geo(M.sheer, curtainGeo(.4, 3, 4, .04), 0, 1.5, 0));

  b.define('chair', b => { b.seat(.475); // meşe, hasır oturak
    legs(b, M.oak, .2, .2, .44); b.box(M.rope, .44, .045, .44, 0, .43, 0);
    for (const i of [-1, 1]) b.box(M.oak, .035, .42, .035, i * .2, .44, -.2, { rx: -.08 });
    for (const y of [.62, .78]) b.box(M.oak, .4, .07, .022, 0, y, -.215);
    b.collide(-.22, .22, 0, .8, -.22, .22);
  });
  b.define('armchair', b => { b.seat(.46);
    b.soft(M.sage, .62, .16, .6, 0, .3, .02, .06); b.soft(M.sage, .62, .5, .14, 0, .42, -.27, .06, { rx: -.18 });
    for (const i of [-1, 1]) { b.rod(M.oak, [i * .36, 0, .28], [i * .36, .58, .24], .02); b.rod(M.oak, [i * .36, 0, -.34], [i * .36, .6, -.24], .02); b.box(M.oak, .05, .03, .6, i * .36, .58, 0); }
    b.box(M.oak, .7, .04, .04, 0, .28, .26); b.box(M.oak, .7, .04, .04, 0, .28, -.26);
    b.collide(-.38, .38, 0, .8, -.36, .32);
  });
  b.define('sofa', b => { for(const x of [-.5,.5]) b.seat(.55,x,.08); // 2.2 m
    b.soft(M.sofa, 2.2, .3, .92, 0, .1, 0, .06); for (const i of [-1, 1]) { b.soft(M.sofa, .98, .17, .72, i * .5, .38, .08, .07); b.soft(M.sofa, .98, .46, .2, i * .5, .46, -.32, .09, { rx: -.14 }); b.soft(M.sofa, .16, .5, .92, i * 1.06, .12, 0, .06); }
    b.soft(M.sage, .42, .42, .13, -.72, .54, -.12, .06, { rx: -.3, ry: .2 }); b.soft(M.linen, .4, .4, .13, .74, .54, -.12, .06, { rx: -.3, ry: -.25 });
    legs(b, M.oak, 1, .38, .1); b.collide(-1.12, 1.12, 0, .8, -.46, .46);
  });
  b.define('loveseat', b => { for(const x of [-.37,.37]) b.seat(.55,x,.07);
    b.soft(M.sofa, 1.7, .3, .85, 0, .1, 0, .06); for (const i of [-1, 1]) { b.soft(M.sofa, .74, .17, .66, i * .37, .38, .07, .07); b.soft(M.sofa, .74, .42, .18, i * .37, .46, -.3, .08, { rx: -.14 }); b.soft(M.sofa, .13, .46, .85, i * .8, .12, 0, .05); }
    b.soft(M.sage, .4, .4, .12, -.5, .53, -.1, .06, { rx: -.3, ry: .2 }); b.soft(M.linen, .4, .3, .12, .48, .53, -.1, .06, { rx: -.3 });
    b.collide(-.86, .86, 0, .8, -.42, .42);
  });
  b.define('roundTable', b => { // sehpa: cam + meşe
    b.geo(M.oak, new THREE.TorusGeometry(.4, .03, 8, 36), 0, .4, 0, Math.PI / 2); b.cyl(M.glass, .39, .39, .012, 0, .4, 0, 32);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; b.rod(M.oak, [Math.cos(a) * .36, .4, Math.sin(a) * .36], [Math.cos(a) * .3, 0, Math.sin(a) * .3], .022); }
    b.collide(-.38, .38, 0, .42, -.38, .38);
  });
  b.define('bistro', b => { b.cyl(M.white, .32, .32, .03, 0, .7, 0, 28); b.cyl(M.bronze, .03, .03, .7, 0, 0, 0, 10); b.cyl(M.bronze, .2, .22, .02, 0, 0, 0, 24); b.collide(-.3, .3, 0, .73, -.3, .3); });
  const plate = (b, x, z) => { b.cyl(M.ceramic, .13, .09, .018, x, .752, z, 24); b.box(M.steel, .012, .004, .17, x + .17, .752, z); b.box(M.steel, .016, .004, .17, x - .17, .752, z); };
  const goblet = (b, x, y, z) => b.lathe(M.glass, [[.03, 0], [.004, .006], [.004, .07], [.032, .1], [.036, .14], [.028, .18]], x, y, z, 14);
  b.define('goblet', b => goblet(b, 0, 0, 0));
  b.define('dining4', b => {
    b.box(M.oak, 1.3, .05, .9, 0, .7, 0); b.box(M.oak, .7, .7, .1, 0, 0, 0); b.box(M.oak, .9, .04, .5, 0, 0, 0); b.collide(-.65, .65, 0, .75, -.45, .45);
    for (const i of [-.33, .33]) for (const j of [-1, 1]) { b.at(i, 0, j * .62, j > 0 ? Math.PI : 0, () => b.place('chair', 0, 0, 0)); plate(b, i, j * .27); goblet(b, i + .15, .75, j * .12); }
    b.cyl(M.terracotta, .05, .035, .08, 0, .75, 0, 14); b.geo(M.fruitG, new THREE.IcosahedronGeometry(.07, 1), 0, .87, 0);
  });
  b.define('dining8', b => {
    b.box(M.oak, 2.8, .07, 1, 0, .69, 0); for (const i of [-1, 1]) b.box(M.oak, .16, .69, .7, i * .95, 0, 0); b.collide(-1.4, 1.4, 0, .76, -.5, .5);
    for (const i of [-1.02, -.34, .34, 1.02]) for (const j of [-1, 1]) { b.at(i, 0, j * .68, j > 0 ? Math.PI : 0, () => b.place('chair', 0, 0, 0)); plate(b, i, j * .3); goblet(b, i + .15, .76, j * .14); }
    b.place('fruitBowl', 0, .76, 0);
  });
  b.define('fruitBowl', b => { b.lathe(M.ceramic, [[.05, 0], [.12, .03], [.17, .09], [.165, .09], [.11, .035], [0, .02]], 0, 0, 0); [[0, .08, 0, 'G'], [.07, .08, .04, 'R'], [-.07, .08, .03, 'Y'], [.01, .08, -.08, 'R'], [0, .15, .01, 'G']].forEach(([x, y, z, c]) => b.geo(M['fruit' + c], new THREE.IcosahedronGeometry(.045, 2), x, y, z)); });
  b.define('barStool', b => { b.seat(.79); b.soft(M.leather, .4, .09, .38, 0, .7, 0, .04); b.soft(M.leather, .4, .24, .06, 0, .78, -.17, .03); b.cyl(M.brass, .022, .022, .7, 0, 0, 0, 10); b.cyl(M.brass, .2, .21, .02, 0, 0, 0, 24); b.geo(M.brass, new THREE.TorusGeometry(.16, .01, 6, 24), 0, .28, 0, Math.PI / 2); b.collide(-.2, .2, 0, .8, -.2, .2); });
  b.define('gameChair', b => { b.seat(.52); b.soft(M.leather, .5, .12, .48, 0, .4, 0, .05); b.soft(M.leather, .5, .46, .09, 0, .5, -.23, .04, { rx: -.1 }); legs(b, M.walnut, .19, .18, .42, .02); b.collide(-.25, .25, 0, .8, -.27, .24); });

  // aydınlatma
  b.define('pendant', b => { b.cyl(M.black, .006, .006, 1, 0, 0, 0, 6); b.lathe(M.rope, [[.05, 0], [.17, -.06], [.27, -.2], [.3, -.32], [.29, -.32], [.25, -.2], [.15, -.07], [.04, -.01]], 0, 0, 0); b.geo(M.lampOn, new THREE.SphereGeometry(.07, 14, 10), 0, -.2, 0); b.lamp(0, -.45, 0, 0xffcf96, 9, 8); });
  b.define('pendantBig', b => { b.cyl(M.black, .008, .008, 2, 0, 0, 0, 6); for (let i = 0; i < 3; i++) b.geo(M.rope, new THREE.TorusGeometry([.9, .65, .4][i], .045, 8, 48), 0, [-.0, -.35, -.65][i], 0, Math.PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.rod(M.rope, [Math.cos(a) * .9, 0, Math.sin(a) * .9], [Math.cos(a) * .4, -.65, Math.sin(a) * .4], .008, 5); } b.geo(M.lampOn, new THREE.SphereGeometry(.2, 20, 14), 0, -.35, 0); b.lamp(0, -1.1, 0, 0xffcf96, 26, 15); });
  b.define('spot', b => { b.cyl(M.white, .06, .06, .012, 0, -.012, 0, 18); b.cyl(M.lampOn, .042, .042, .014, 0, -.015, 0, 18); });
  b.define('wallLamp', b => { b.box(M.black, .05, .16, .03, 0, -.08, .015); b.rod(M.black, [0, .04, .03], [0, .1, .12], .008); b.geo(M.lampOn, new THREE.SphereGeometry(.055, 14, 10), 0, .06, .13); });
  b.define('gameLamp', b => { b.cyl(M.brass, .008, .008, 1.1, 0, .1, 0, 6); b.lathe(M.darkwood, [[.03, .12], [.12, .1], [.4, 0], [.39, 0], [.11, .085]], 0, 0, 0, 30); b.cyl(M.lampOn, .3, .3, .01, 0, .012, 0, 24); b.lamp(0, -.2, 0, 0xffd19a, 11, 7); });

  b.define('bottles', b => { const r = rng(4); for (let i = 0; i < 9; i++) { const m = [M.bottleG, M.bottleB, M.bottleC, M.drink][r() * 4 | 0], h = .8 + r() * .35; b.at(i * .115 - .46, 0, r() * .05, 0, () => b.lathe(m, [[0, 0], [.036, .003], [.036, .17], [.013, .22], [.013, .29], [0, .29]], 0, 0, 0, 12), h); } });

  // WC
  b.define('toilet', b => { b.soft(M.ceramic, .37, .34, .52, 0, .06, .08, .12); b.soft(M.ceramic, .38, .04, .5, 0, .4, .08, .02); b.box(M.ceramic, .4, .42, .16, 0, .4, -.25); b.box(M.steel, .1, .02, .05, 0, .82, -.25); b.collide(-.2, .2, 0, .8, -.33, .34); });
  b.define('sink', b => { b.box(M.oak, .95, .28, .48, 0, .5, 0); b.box(M.marble, 1, .04, .52, 0, .78, 0); b.lathe(M.ceramic, [[.06, 0], [.16, .04], [.2, .13], [.185, .13], [.14, .05], [0, .03]], 0, .82, 0); b.rod(M.brass, [0, .82, -.2], [0, 1.08, -.2], .013); b.rod(M.brass, [0, 1.08, -.2], [0, 1.06, -.05], .011); b.geo(M.mirror, new THREE.CircleGeometry(.36, 40), 0, 1.6, -.235); b.geo(M.brass, new THREE.TorusGeometry(.36, .012, 8, 40), 0, 1.6, -.235); b.collide(-.5, .5, 0, .85, -.26, .26); });
  b.define('urinal', b => { b.soft(M.ceramic, .34, .6, .3, 0, .5, .15, .1); b.soft(M.black, .2, .3, .02, 0, .68, .295, .01); b.box(M.steel, .05, .12, .04, 0, 1.18, .02); b.collide(-.17, .17, 0, 1.2, 0, .3); });
}
