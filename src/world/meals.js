import * as THREE from 'three';
import { M } from '../core/materials.js';
import { F1 } from './layout.js';
import { TABLES } from './seats.js';

const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const dome = r => new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);

function egg(b, x, y, z) { b.cyl(M.ivory, .034, .04, .005, x, y, z, 14); b.geo(M.fruitY, dome(.015), x, y + .004, z); }
function simit(b, x, y, z, s = 1) { b.geo(M.rope, new THREE.TorusGeometry(.045 * s, .015 * s, 7, 18), x, y + .014 * s, z, Math.PI / 2); }
function fish(b, x, y, z) { b.geo(M.leather, ball(.05, 2), x, y + .013, z, 0, .35, 0, [1.35, .28, .55]); for (const i of [-1, 0, 1]) b.box(M.darkwood, .004, .002, .034, x + i * .026, y + .0265, z, { ry: .6 }); }

export function defineMeals(b) {
  // köken: tabağın üstü
  b.define('kahvaltiTabagi', b => {
    egg(b, -.035, 0, -.03);
    for (let i = 0; i < 3; i++) b.cyl(M.fruitR, .02, .02, .006, .035 + i * .013, .001 + i * .003, -.045 + i * .025, 12);
    for (let i = 0; i < 3; i++) b.cyl(M.fruitG, .017, .017, .005, .03 - i * .017, .001 + i * .003, .05 + i * .006, 12);
    b.box(M.ivory, .045, .018, .03, -.05, 0, .035, { ry: .4 });
    for (const [x, z] of [[0, .012], [.014, .004], [.006, -.012]]) b.geo(M.black, ball(.008), x, .008, z);
  });
  b.define('cay', b => { b.cyl(M.ceramic, .042, .034, .007, 0, 0, 0, 18); b.lathe(M.drink, [[0, .008], [.02, .01], [.023, .03], [.018, .048], [.024, .078], [0, .078]], 0, 0, 0, 14); });
  b.define('simit', b => simit(b, 0, 0, 0));
  b.define('aksamTabagi', b => {
    fish(b, -.012, 0, .035);
    b.geo(M.ivory, dome(.036), -.045, 0, -.04, 0, 0, 0, [1, .75, 1]);
    for (const [x, z, r] of [[.04, -.035, .021], [.062, -.012, .017], [.03, -.06, .017], [.06, -.05, .015]]) b.geo(M.fruitG, ball(r, 0), x, r * .7, z);
    b.geo(M.fruitR, ball(.011), .047, .024, -.03); b.geo(M.fruitR, ball(.01), .034, .022, -.05);
    b.geo(M.fruitY, dome(.017), .062, 0, .03);
  });
  b.define('sarap', b => b.lathe(M.fruitR, [[0, .078], [.008, .08], [.03, .103], [.033, .125], [0, .125]], 0, 0, 0, 14)); // kadehin içi

  const tray = (b, fill) => { b.soft(M.steel, .62, .035, .42, 0, 0, 0, .012); fill(b); };
  b.define('bufeYumurta', b => tray(b, b => { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) egg(b, -.22 + i * .11, .035, -.12 + j * .12); }));
  b.define('bufeSimit', b => tray(b, b => { for (let k = 0; k < 2; k++) for (let i = 0; i < 4 - k; i++) for (let j = 0; j < 2; j++) simit(b, -.21 + k * .07 + i * .14, .035 + k * .035, -.08 + j * .16, 1.3); }));
  b.define('bufePeynir', b => tray(b, b => { for (let i = 0; i < 6; i++) b.box(M.ivory, .06, .035, .045, -.22 + i * .088, .035, -.1, { ry: i * .3 }); for (let i = 0; i < 7; i++) b.cyl(M.fruitR, .027, .027, .009, -.22 + i * .073, .035, .02, 12); for (let i = 0; i < 7; i++) b.cyl(M.fruitG, .023, .023, .009, -.22 + i * .073, .035, .11, 12); }));
  b.define('bufeBalik', b => tray(b, b => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) fish(b, -.21 + i * .14, .035, -.09 + j * .17); for (let i = 0; i < 4; i++) b.geo(M.fruitY, dome(.02), -.14 + i * .1, .035, 0); }));
  b.define('bufePilav', b => tray(b, b => { b.geo(M.ivory, dome(.24), 0, .035, 0, 0, 0, 0, [1.1, .4, .75]); for (let i = 0; i < 9; i++) b.geo(M.fruitG, ball(.012, 0), Math.cos(i * 2.4) * .13, .1, Math.sin(i * 2.4) * .08); }));
  b.define('bufeSalata', b => tray(b, b => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26); b.geo(i % 5 === 0 ? M.fruitR : M.fruitG, ball(i % 5 === 0 ? .024 : .042, 0), Math.cos(a) * r * .24, .06 + (1 - r) * .05, Math.sin(a) * r * .15); } }));
}

export function placeMeals(b) {
  const plates = fn => { for (const [x, z, ry, xs, pz] of TABLES) b.at(x, F1, z, ry, () => { for (const i of xs) for (const j of [-1, 1]) fn(i, j, pz, pz === .3 ? .76 : .75); }); };
  const buffet = list => { for (let i = 0; i < 10; i++) b.place(list[i % list.length], -34.38 + i * 1.64, F1 + .93, -8.5); };
  b.zone('meal-breakfast');
  plates((i, j, pz, top) => { b.place('kahvaltiTabagi', i, .77, j * pz, j > 0 ? 0 : Math.PI); b.place('cay', i - .15, top, j * .11); b.place('simit', i + .02, top, j * .09); });
  buffet(['bufeYumurta', 'bufeSimit', 'bufePeynir']);
  b.zone('meal-dinner');
  plates((i, j, pz, top) => { b.place('aksamTabagi', i, .77, j * pz, j > 0 ? 0 : Math.PI); b.place('sarap', i + .15, top, j * (xsz(pz))); });
  buffet(['bufeBalik', 'bufePilav', 'bufeSalata']);
  b.zone('main');
}
const xsz = pz => pz === .3 ? .14 : .12; // kadehin masadaki z'si

// Saate göre doğru öğünü göster
export function createMeals(scene) {
  const parts = scene.children.filter(o => o.name.startsWith('meal-')).map(o => ({ o, id: o.name.slice(5).split(':')[0] }));
  const mid = new THREE.Vector3(-26, F1 + 1, -5);
  return { update(meal, eye) { const close = mid.distanceToSquared(eye) < 45 * 45; for (const p of parts) p.o.visible = close && meal?.id === p.id; } };
}
