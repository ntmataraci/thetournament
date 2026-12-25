import * as THREE from 'three';
import { M, printMat } from '../core/materials.js';

// 4.5 x 8 m standart oda. Yerel köken: koridor-duvarı batı köşesi. Kapı (3.2..4.1, z=0), deniz z=8 tarafı.
export function defineRoom(b) {
  const art = printMat(256, 340, (g, w, h) => { g.fillStyle = '#efe7da'; g.fillRect(0, 0, w, h); g.fillStyle = '#d79a72'; g.beginPath(); g.arc(w * .55, h * .36, 58, 0, 7); g.fill(); g.fillStyle = '#8fa9a3'; g.beginPath(); g.moveTo(0, h * .62); g.bezierCurveTo(w * .4, h * .48, w * .6, h * .74, w, h * .58); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#cbb798'; g.beginPath(); g.moveTo(0, h * .8); g.bezierCurveTo(w * .4, h * .7, w * .6, h * .9, w, h * .78); g.lineTo(w, h); g.lineTo(0, h); g.fill(); });
  b.define('room', b => {
    // banyo
    b.slab(M.plaster, 2.28, 2.38, 0, 3.6, .1, 1.45); b.slab(M.plaster, 2.28, 2.38, 0, 3.6, 2.3, 2.8); b.slab(M.plaster, 2.28, 2.38, 2.2, 3.6, 1.45, 2.3);
    b.slab(M.plaster, .1, 2.28, 0, 3.6, 2.7, 2.8);
    b.slab(M.wcTile, .1, 2.28, 0, .02, .1, 2.7); b.slab(M.sageTile, .1, 2.28, 0, 2.4, .1, .12, false); b.slab(M.sageTile, .1, .12, 0, 2.4, .1, 2.7, false);
    b.slab(M.glass, 1.1, 1.115, .02, 2.1, .12, 1.15); b.rod(M.brass, [.3, 2.15, .14], [.3, 2.15, .5], .012); b.cyl(M.brass, .12, .12, .015, .3, 2.13, .5, 24); b.box(M.brass, .12, .12, .03, .3, 1.1, .12);
    b.at(.46, .02, 2.05, Math.PI / 2, () => b.place('toilet', 0, 0, 0)); b.at(1.7, .02, .4, 0, () => b.place('sink', 0, 0, 0));
    b.lamp(1.4, 3, 1.4, 0xffe0b8, 5, 4);
    // gardırop
    b.slab(M.oak, 3.85, 4.4, 0, 2.5, 1.15, 2.6); for (const z of [1.51, 1.875, 2.24]) b.box(M.darkwood, .006, 2.4, .008, 3.847, .05, z); for (const z of [1.45, 1.94]) b.box(M.brass, .02, .3, .015, 3.835, 1, z);
    // yatak
    b.at(.12, 0, 4.15, 0, () => {
      b.box(M.taupeWall, .04, 1.5, 3.1, .02, 0, 0); for (let i = 0; i < 26; i++) b.box(M.oak, .025, 1.5, .05, .05, 0, -1.5 + i * .12);
      b.soft(M.sofa, .1, 1.05, 1.85, .13, .1, 0, .04);
      b.box(M.oak, 2, .22, 1.75, 1.15, .1, 0); b.soft(M.linen, 2, .26, 1.72, 1.16, .32, 0, .08); b.soft(M.linen, 1.35, .1, 1.82, 1.5, .52, 0, .05); b.soft(M.taupe, .55, .05, 1.86, 1.85, .6, 0, .02);
      for (const i of [-1, 1]) { b.soft(M.linen, .42, .16, .72, .42, .57, i * .42, .07, { rz: .35 }); b.soft(M.sage, .3, .12, .45, .62, .6, i * .4, .05, { rz: .5 }); }
      b.collide(.1, 2.18, 0, .6, -.92, .92);
      for (const i of [-1, 1]) { b.box(M.oak, .42, .42, .42, .3, .1, i * 1.2); b.collide(.05, .52, 0, .52, i * 1.2 - .22, i * 1.2 + .22); b.at(.06, 1.35, i * 1.2, Math.PI / 2, () => b.place('wallLamp', 0, 0, 0)); }
      b.lamp(.7, 1.7, 0, 0xffcf96, 5, 5);
    });
    // oturma köşesi
    b.at(.57, 0, 6.55, Math.PI / 2, () => b.place('loveseat', 0, 0, 0)); b.at(.1, 1.95, 6.5, Math.PI / 2, () => b.place('baskets', 0, 0, 0));
    b.slab(M.rug, .5, 2.6, 0, .015, 5.75, 7.4, false); b.place('roundTable', 1.65, .015, 6.55);
    // TV ve konsol
    b.slab(M.taupeWall, 4.36, 4.4, 0, 3.35, 3, 6.2, false); for (let i = 0; i < 9; i++) b.box(M.oak, .03, 3.35, .04, 4.37, 0, 6.3 + i * .09);
    b.slab(M.marble, 3.95, 4.4, .72, .77, 3, 6.2); b.slab(M.white, 4.0, 4.4, .6, .72, 3, 6.2); b.slab(M.walnut, 4, 4.4, 0, .6, 3.05, 3.65); b.slab(M.walnut, 4, 4.4, 0, .6, 5.55, 6.15);
    b.box(M.screen, .04, .72, 1.25, 4.33, 1.25, 4.6); b.place('fruitBowl', 4.18, .77, 5.8); b.place('goblet', 4.15, .77, 3.35); b.place('goblet', 4.25, .77, 3.5); b.lathe(M.bottleG, [[0, 0], [.036, 0], [.036, .19], [.012, .24], [.012, .3], [0, .3]], 4.2, .77, 3.72, 12);
    b.box(M.leather, .4, .1, .4, 3.75, .38, 4.6); b.cyl(M.oak, .02, .02, .38, 3.6, 0, 4.45, 6); b.cyl(M.oak, .02, .02, .38, 3.9, 0, 4.45, 6); b.cyl(M.oak, .02, .02, .38, 3.6, 0, 4.75, 6); b.cyl(M.oak, .02, .02, .38, 3.9, 0, 4.75, 6);
    b.quad(art, .6, .8, 4.392, 1.75, .8, -Math.PI / 2);
    // tavan: alçıpan bant + meşe kirişler
    b.slab(M.ceiling, .1, 4.4, 3.35, 3.6, 2.8, 3.5, false); b.slab(M.ceiling, .1, 4.4, 3.35, 3.6, 7.2, 7.9, false); b.slab(M.ceiling, .1, .6, 3.35, 3.6, 3.5, 7.2, false); b.slab(M.ceiling, 3.9, 4.4, 3.35, 3.6, 3.5, 7.2, false);
    for (let i = 0; i < 6; i++) b.box(M.oak, 3.3, .12, .12, 2.25, 3.44, 3.95 + i * .56);
    for (const [x, z] of [[.35, 4], [.35, 6.6], [4.15, 4], [4.15, 6.6]]) b.place('spot', x, 3.35, z);
    b.place('spot', 3.1, 3.6, 1.3); b.lamp(2.4, 2.9, 5.6, 0xffdcb0, 9, 7); b.lamp(3.1, 3, 1.2, 0xffdcb0, 4, 4);
    // perdeler
    for (const x of [.42, 4.08]) b.place('curtain', x, .05, 7.72); b.place('sheer', .9, .05, 7.78); b.place('sheer', 3.7, .05, 7.8);
    b.slab(M.white, .1, 4.4, 3.05, 3.35, 7.62, 7.66, false);
  });
}
