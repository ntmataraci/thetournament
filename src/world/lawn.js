import { courtCenter } from '../games/tennis.js';
import { holes, cup } from '../games/golf.js';
import * as T from 'three';
import { M, printMat } from '../core/materials.js';
import { canvasTexture, rng, grain } from '../core/textures.js';
import { LAWN_Y as ground } from './layout.js';

const half = Math.PI / 2;
const sides = [-1, 1];
const solid = { solid: true };
const ball = new T.IcosahedronGeometry(1, 0);

function label(text, flag = false) {
  return printMat(flag ? 192 : 768, 160, (g, w, h) => {
    g.fillStyle = flag ? '#ba563c' : '#264940';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#dcc195';
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#fff5df';
    g.font = flag ? 'bold 122px sans-serif' : 'bold 88px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h * .53, w * .9);
  });
}

const barSign = label('BAHÇE BARI');
const golfSign = label('MİNİ GOLF');
const flags = Array.from({ length: 6 }, (_, i) => label(String(i + 1), true));

// Saçak uçlarında düzensiz saman demetleri
const straw = new T.MeshStandardMaterial({
  side: T.DoubleSide, alphaTest: .5, roughness: 1,
  map: canvasTexture(512, 256, (g, w) => {
    const r = rng(72);
    g.fillStyle = '#99663b';
    g.fillRect(0, 0, w, 213);
    for (let i = 0; i < 700; i++) {
      const x = r() * w;
      g.strokeStyle = ['#dda864', '#b8864d', '#ebc78e', '#996537', '#c69860'][i % 5];
      g.lineWidth = 1 + 3 * r();
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + r() * 14 - 7, 209 + r() * 47);
      g.stroke();
    }
    grain(g, w, 256, 24);
  }),
});

function roofSide(b) {
  b.box(M.oak, 5.16, .17, .14, .07, 2.67, 2.58);
  b.rod(M.walnut, [0, 2.79, 2.58], [0, 4.24, 0], .075);
  for (let i = 0; i < 5; i++) {
    const edge = 3.48 - i * .69;
    const y = 2.87 + .32 * i;
    const slope = new T.PlaneGeometry();
    const p = slope.attributes.position;
    const uv = slope.attributes.uv;
    for (let k = 0; k < 4; k++) {
      const top = k < 2;
      const z = top ? Math.max(0, edge - .84) : edge;
      const x = k % 2 ? z : -z;
      p.setXYZ(k, x, top ? y + .33 : y, z);
      uv.setXY(k, x / 1.4, top ? 1 : .17);
    }
    slope.computeVertexNormals();
    b.geo(straw, slope);
    const fringe = new T.PlaneGeometry(edge * 2, .26);
    for (let k = 0; k < 4; k++) fringe.attributes.uv.setX(k, k % 2 * edge * 2);
    b.geo(straw, fringe, 0, y - .126, edge);
  }
}

function counter(b, width) {
  b.box(M.oak, width - .1, 1, .51, 0, 0, 0);
  b.box(M.travertine, width, .09, .68, 0, 1, 0, solid);
  b.collide(-width / 2, width / 2, 0, 1, -.27, .27);
  for (let x = .12; x < width - .08; x += .14)
    b.box(M.oak, .045, .88, .045, x - width / 2, .1, .27);
  const end = width / 2 - .12;
  b.rod(M.brass, [-end, .22, .39], [end, .22, .39], .022);
  for (const s of sides) b.rod(M.brass, [s * end, .22, .25], [s * end, .22, .39], .018);
}

function bar(b) {
  b.box(M.deck, 7.6, .12, 7.6, 0, ground, 0, solid);
  for (let i = 0; i < 4; i++) b.at(0, .08, 0, i * half, () => {
    b.place('lawnEave', 0, 0, 0);
    b.box(M.oak, .17, 2.67, .17, 2.58, 0, 2.58, solid);
    b.box(M.brass, .19, .16, .19, 2.58, 0, 2.58);
    if (i === 1) {
      for (const s of sides) b.place('lawnReturn', s * .96, 0, 1.77);
    } else {
      b.place(i === 3 ? 'lawnShort' : 'lawnLong', 0, 0, 1.77);
      for (const x of [-1, 0, 1]) b.place('barStool', x, 0, 2.53, Math.PI);
    }
  });
  // Kuzey tezgâhının üzerinde iki katlı raf
  for (const s of sides) b.box(M.brass, .04, .98, .04, s * 1.17, 1.17, -1.78);
  for (const y of [1.56, 2]) {
    b.box(M.oak, 2.48, .05, .31, 0, y, -1.78);
    b.place('bottles', -.55, y + .05, -1.78);
    for (let i = 0; i < 6; i++) b.place('goblet', .16 + i * .16, y + .05, -1.78);
  }
  b.place('fruitBowl', .9, 1.17, 1.76);
  for (const x of [-1.25, 1.25]) {
    b.box(M.oak, .09, .1, 5.1, x, 3.19, 0);
    b.place('pendant', x, 2.26, 1.45);
    b.place('lawnCafe', x * 2, ground, 5.65);
  }
  b.box(M.oak, 2, .48, .07, 0, 2.28, 2.58);
  b.quad(barSign, 1.9, .4, 0, 2.52, 2.625);
  b.place('potBougainvillea', -3.28, .08, 3.27, 0, .74);
  b.place('potOlive', 3.27, .08, -3.28);
}

function lane(b, bend) {
  b.box(M.felt, 2.2, .07, 7, 0, ground, 0, solid);
  b.box(M.plaster, .12, .19, 7, -1.16, ground, 0, solid);
  b.box(M.plaster, 2.44, .19, .12, 0, ground, 3.56, solid);
  if (bend) {
    b.box(M.felt, 2.5, .07, 2.2, 2.35, ground, -2.4, solid);
    b.box(M.plaster, .12, .19, 2.2, 3.66, ground, -2.4, solid);
    b.box(M.plaster, 2.62, .19, .12, 2.41, ground, -1.24, solid);
  }
  const extra = bend ? 2.5 : 0;
  const start = bend ? -1.18 : -3.5;
  b.slab(M.plaster, 1.1, 1.22, ground, .15, start, 3.5);
  b.box(M.plaster, 2.44 + extra, .19, .12, extra / 2, ground, -3.56, solid);
  b.box(M.sage, .84, .014, .58, 0, .03, 2.72);

}

function pin(b) {
  b.cyl(M.screen, .095, .095, .01, 0, .03, 0, 20);
  b.cyl(M.ivory, .012, .012, 1.06, 0, .04, 0, 7);
  b.cyl(M.brass, .022, .022, .04, 0, 1.1, 0, 8);
  b.box(M.terracotta, .32, .26, .012, .17, .81, 0);
}

function mill(b) {
  for (const s of sides) b.box(M.plaster, .28, .45, .74, s * .39, .03, 0, solid);
  b.cyl(M.plaster, .37, .64, 1.24, 0, .48, 0, 12, solid);
  b.cyl(M.terracotta, .03, .53, .47, 0, 1.72, 0, 12);
  for (let i = 0; i < 4; i++) {
    const a = i * half + .58;
    b.box(M.walnut, .04, 1, .04, -.5 * Math.sin(a), .89 + .5 * Math.cos(a), .78, { rz: a });
    b.box(M.linen, .19, .69, .035, -.65 * Math.sin(a), 1.045 + .65 * Math.cos(a), .82, { rz: a });
  }
  b.rod(M.brass, [0, 1.39, .35], [0, 1.39, .91], .085, 10);
}

function obstacles(b, hole) {
  if (hole === 3) {
    // Kavisli tümseğin çarpışması kısa dilimlerle izlenir
    const hump = new T.PlaneGeometry(1.65, 2.4, 1, 12).rotateX(-half);
    const p = hump.attributes.position;
    const height = z => .03 + .32 * Math.cos(z * Math.PI / 2.4) ** 2;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getZ(i)));
    hump.computeVertexNormals();
    b.geo(M.felt, hump);
    for (let i = 0; i < 12; i++) {
      const z = -1.1 + .2 * i;
      b.collide(-.825, .825, .03, height(z), z - .1, z + .1);
      for (const s of sides) b.box(M.oak, .07, height(z), .2, s * .85, .03, z);
    }
  }
  if (hole === 4) mill(b);
  if (hole === 5) {
    for (const s of sides) b.box(M.travertine, .23, .38, 1.2, s * .565, .03, 0);
    for (let i = -4; i <= 4; i++) {
      const a = i * Math.PI / 9;
      const depth = i % 2 ? 1.22 : 1.24;
      b.box(M.travertine, .2, .23, depth, .565 * Math.sin(a), .295 + .565 * Math.cos(a), 0, { rz: -a });
    }
    b.collide(-.68, .68, .03, 1.1, -.6, .6);
  }
  if (hole === 6) {
    for (const s of sides) {
      const x = s * .55;
      b.geo(M.pebble, new T.CircleGeometry(1, 24), x, .04, s, -half, 0, 0, [.52, 1.05, 1]);
      b.geo(s > 0 ? M.water : M.rope, new T.CircleGeometry(1, 24), x, .05, s, -half, 0, 0, [.47, .99, 1]);
    }
  }
}

function golf(b) {
  b.box(M.travertine, 18.8, .045, 1.65, -36, ground, 38, solid);
  for (const s of sides) {
    for (const x of [-40.5, -34]) b.box(M.gravel, 1.23, .045, 8.3, x, ground, 38 + s * 5, solid);
    for (const x of [-43, -37, -31]) b.place('hedge', x, ground, 38 + s * 9.4, 0, .72);
    for (const z of [32, 34, 42, 44]) b.place('hedge', -36 + s * 9.4, ground, z, half, .8);
  }
  // Başlangıçlar orta yürüyüş yoluna bakar

  holes.forEach(([x, z], i) => b.at(x, 0, z, i < 3 ? 0 : Math.PI, () => {
    if (i === 1) lane(b, true);
    else b.place('lawnLane', 0, 0, 0);
    obstacles(b, i + 1);
    const [cx,cz]=cup(i);
    b.at(cx, 0, cz, .35, () => {
      b.place('lawnPin', 0, 0, 0);
      for (const s of sides) b.quad(flags[i], .32, .26, .17, .94, s * .014, s > 0 ? 0 : Math.PI);
    });
  }));
  b.at(-27.8, ground, 36, half, () => {
    b.box(M.oak, 1.65, .16, .52, 0, 0, 0);
    for (const s of sides) b.box(M.oak, .07, 1.92, .09, s * .77, 0, -.12);
    b.box(M.walnut, 1.53, .07, .15, 0, .82, -.1);
    b.box(M.oak, 1.85, .46, .1, 0, 1.43, -.05);
    b.quad(golfSign, 1.76, .37, 0, 1.66, .01);
    b.collide(-.82, .82, 0, 1.92, -.26, .26);
    [M.chipR, M.chipB, M.fruitY, M.white, M.terracotta, M.chipG].forEach((mat, i) => {
      const x = (i - 2.5) * .23;
      b.place('lawnPutter', x, .16, 0);
      b.geo(mat, ball, x, .203, .16, 0, 0, 0, .045);
    });
  });
}

// Kort çizgileri dış kenardan ölçülür
const court = printMat(2048, 1120, (g, w, h) => {
  g.fillStyle = '#688773';
  g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2);
  g.scale(w / 29.6, h / 16.1);
  g.fillStyle = '#527c97';
  g.fillRect(-11.885, -5.485, 23.77, 10.97);
  g.fillStyle = '#fffefa';
  for (const s of sides) {
    for (const z of [5.46, 4.09]) g.fillRect(-11.885, s * z - .025, 23.77, .05);
    g.fillRect(s * 11.86 - .025, -5.485, .05, 10.97);
    g.fillRect(s * 6.375 - .025, -4.115, .05, 8.23);
    g.fillRect(s * 11.785 - .05, -.025, .1, .05);
  }
  g.fillRect(-6.4, -.025, 12.8, .05);
  grain(g, w, h, 8, 32);
});

function grid(color, thickness) {
  return new T.MeshStandardMaterial({
    color, side: T.DoubleSide, alphaTest: .5, transparent: false,
    map: canvasTexture(128, 128, g => {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 128; i += 32) {
        g.fillRect(i, 0, thickness, 128);
        g.fillRect(0, i, 128, thickness);
      }
    }),
  });
}

const netting = grid('#252f31', 4);
const fence = grid('#384a43', 3);
const optic = new T.MeshStandardMaterial({ color: '#dae65e' });

function meshPanel(b, material, width, height, pitch) {
  const panel = new T.PlaneGeometry(width, height);
  const uv = panel.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * width / pitch, uv.getY(i) * height / pitch);
  b.geo(material, panel, 0, height / 2, 0);
}

function net(b) {
  const span = 6.399;
  for (const s of sides) b.cyl(M.black, .043, .043, 1.07, 0, 0, s * span, 10, solid);
  for (const band of [true, false]) {
    const strip = new T.PlaneGeometry(2 * span, 1, 32, 1);
    const p = strip.attributes.position;
    const uv = strip.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const top = .914 + .156 * (x / span) ** 2;
      const y = p.getY(i) > 0 ? top - (band ? 0 : .055) : (band ? top - .055 : .012);
      p.setY(i, y);
      uv.setXY(i, x / .18, y / .18);
    }
    if (band) {
      for (const s of sides) b.geo(M.white, strip, .008 * s, 0, 0, 0, s * half);
      for (let i = 0; i < 32; i++)
        b.rod(M.white, [0, p.getY(i), p.getX(i)], [0, p.getY(i + 1), p.getX(i + 1)], .009, 5);
    } else b.geo(netting, strip, 0, 0, 0, 0, half);
  }
  b.box(M.white, .025, .914, .045, 0, 0, 0);
  b.collide(-.035, .035, 0, 1.07, -span, span);
}

function bench(b) {
  for(const x of [-.7,0,.7]) b.seat(.45,x);
  for (const s of sides) {
    b.box(M.plaster, .16, .4, .48, s * .78, 0, 0);
    b.box(M.bronze, .045, .48, .045, s * .78, .4, -.245);
  }
  for (let i = 0; i < 4; i++) b.box(M.oak, 2.2, .05, .11, 0, .4, i * .13 - .195);
  for (const y of [.57, .74]) b.box(M.oak, 2.2, .13, .035, 0, y, -.21);
  b.collide(-1.1, 1.1, 0, .88, -.27, .25);
}

function racquet(b) {
  b.geo(M.feltBlue, new T.TorusGeometry(1, .06, 5, 22), .15, 0, 0, half, 0, 0, [.18, .136, .16]);
  for (const s of sides) b.rod(M.ivory, [-.16, 0, 0], [0, 0, s * .078], .009, 6);
  b.rod(M.black, [-.36, 0, 0], [-.145, 0, 0], .017, 8);
  for (let i = -5; i <= 5; i++) {
    const t = i / 6, d = Math.sqrt(1 - t * t);
    b.rod(M.white, [.15 - .18 * d, 0, .136 * t], [.15 + .18 * d, 0, .136 * t], .0018, 4);
    b.rod(M.white, [.15 + .18 * t, 0, -.136 * d], [.15 + .18 * t, 0, .136 * d], .0018, 4);
  }
}

function sidelines(b) {
  for (const s of sides) b.place('lawnBench', s * 3, 0, 7.19, Math.PI);
  for (const s of sides) b.place('lawnRacquet', 3 + s * .48, .47, 7.16, s * half + half);
  b.at(1.47, 0, 7.15, 0, () => {
    for (const s of sides) for (const t of sides)
      b.rod(M.black, [.22 * s, 0, .18 * t], [.22 * s, .76, .18 * t], .014);
    b.box(M.black, .45, .03, .37, 0, .51, 0);
    for (let i = 0; i < 5; i++) {
      const y = .55 + i * .05;
      for (const s of sides) {
        b.box(M.steel, .45, .009, .009, 0, y, .18 * s);
        b.box(M.steel, .009, .009, .36, s * .22, y, 0);
      }
    }
    for (let i = 0; i < 3; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++)
      b.place('lawnBall', j * .076 + (i % 2) * .022, .574 + i * .067, k * .07);
    b.collide(-.23, .23, 0, .76, -.19, .19);
  });
  // Hakem merdiveni
  for (const s of sides) for (const t of sides)
    b.rod(M.white, [s * .35, 0, 7.18 + t * .48], [s * .35, 1.75, 7.18 + t * .25], .032);
  for (let i = 1; i <= 6; i++) b.box(M.oak, .68, .045, .1, 0, i * .26, 7.66 - i * .034);
  b.box(M.oak, .78, .08, .63, 0, 1.69, 7.18);
  b.box(M.feltBlue, .64, .07, .48, 0, 1.77, 7.18);
  b.box(M.feltBlue, .64, .52, .07, 0, 1.82, 7.42);
  b.collide(-.39, .39, 0, 2.34, 6.67, 7.69);
}

function tennis(b) {
  b.box(M.taupe, 29.6, .06, 16.1, 0, ground, 0, solid);
  b.quad(court, 29.6, 16.1, 0, .03, 0, 0, -half);
  b.at(0, .03, 0, 0, () => {
    net(b);
    sidelines(b);
    for (const s of sides) {
      b.place('lawnFence', s * 14.65, 0, 0, half);
      for (const t of sides) b.place('lawnFlood', s * 11, 0, t * 7.72, t > 0 ? Math.PI : 0);
      const gap = s < 0 ? .84 : 0;
      for (const t of sides) {
        const length = 14.65 - gap;
        for (const h of [.38, 1.07])
          b.box(M.black, length, .035, .035, t * (gap + length / 2), h, s * 7.95);
        for (let i = 0; i < 6; i++) {
          if (!gap && !i && t < 0) continue;
          b.place('lawnRailPost', t * (gap + i * length / 6), 0, s * 7.95);
        }
        b.collide(t < 0 ? -14.65 : gap, t < 0 ? -gap : 14.65, 0, 1.1, s * 7.95 - .03, s * 7.95 + .03);
      }
    }
  });
}

function lights(b, a, end, count, sag) {
  let prev = a;
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    const point = a.map((v, k) => v + (end[k] - v) * t);
    point[1] -= sag * 4 * t * (1 - t);
    b.rod(M.darkwood, prev, point, .009, 5);
    if (i < count) b.place('lawnBulb', ...point);
    prev = point;
  }
}

function speaker(b) {
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    b.rod(M.black, [0, .46, 0], [.34 * Math.cos(a), 0, .34 * Math.sin(a)], .023);
  }
  b.cyl(M.black, .026, .03, 1.25, 0, 0, 0, 8);
  b.box(M.black, .47, .76, .4, 0, 1.25, 0);
  for (const [y, r] of [[1.49, .17], [1.84, .088]]) {
    b.rod(M.screen, [0, y, .2], [0, y, .22], r, 16);
    b.rod(M.black, [0, y, .22], [0, y, .236], r * .43, 12);
  }
  b.collide(-.26, .26, 0, 2.01, -.25, .25);
}

function performance(b) {
  b.box(M.deck, 7, .49, 4.5, 0, ground, 0, solid);
  b.slab(M.oak, -2, 2, ground, .125, 2.71, 3.17);
  b.slab(M.oak, -2, 2, ground, .29, 2.25, 2.71);
  for (const s of sides) {
    for (const t of sides) b.box(M.plaster, .14, 3.15, .14, s * 3.35, .45, t * 2.1, solid);
    b.place('lawnPA', s * 2.74, .45, 1.62, s * .15);
    b.place('lawnMonitor', s * 1.27, .45, 1.91, -s * .16);
    b.place('potBougainvillea', s * 2.72, .45, -1.38, 0, .75);
    b.lamp(s * 1.85, 3.05, .44, 0xffd59e, 10, 9);
  }
  b.box(M.plaster, 7.24, .16, 4.74, 0, 3.6, 0);
  for (const y of [.64, 3.27]) b.box(M.walnut, 6.6, .09, .07, 0, y, -2.15);
  for (let i = -20; i <= 20; i++) b.box(M.oak, .121, 3.15, .075, i * .16, .45, -2.08);
  b.collide(-3.3, 3.3, .45, 3.6, -2.2, -2);
  lights(b, [-3.35, 3.54, -1.98], [3.35, 3.54, -1.98], 16, .54);
  for (const x of [-2.4, -.8, .8, 2.4]) b.place('spot', x, 3.6, 1.38);

  // Mikrofon ve mafsallı kol
  b.at(0, .45, 1.55, 0, () => {
    b.cyl(M.black, .17, .19, .04, 0, 0, 0, 18);
    b.cyl(M.black, .014, .018, 1.31, 0, .04, 0, 8);
    b.cyl(M.steel, .024, .024, .055, 0, .87, 0, 8);
    b.rod(M.black, [-.04, 1.35, 0], [.04, 1.35, 0], .04);
    b.rod(M.black, [0, 1.25, .16], [0, 1.55, -.32], .012);
    b.rod(M.black, [0, 1.51, -.24], [0, 1.59, -.43], .028, 10);
    b.geo(M.steel, new T.SphereGeometry(.046, 12, 8), 0, 1.6, -.46);
    b.geo(M.black, new T.TorusGeometry(.046, .004, 4, 12), 0, 1.6, -.46, .4);
  });
  b.place('barStool', -1.22, .45, -1.54);
  for (const s of sides) b.box(M.oak, .085, .88, .61, -1.22 + s * .78, .45, -.83);
  b.box(M.oak, 1.9, .08, .68, -1.22, 1.33, -.83);
  b.collide(-2.17, -.27, .45, 1.52, -1.17, -.49);
  b.box(M.black, 1.58, .11, .43, -1.22, 1.41, -.83);
  for (let i = 0; i < 35; i++) {
    const x = -1.9 + i * .04;
    b.box(M.ivory, .037, .025, .22, x, 1.52, -.935);
    if (![2, 6].includes(i % 7)) b.box(M.black, .022, .025, .13, x + .02, 1.545, -.885);
  }
}

function stage(b) {
  b.at(-20, 0, 40, half, () => performance(b));
  b.at(-12.5, 0, 40, 0, () => {
    b.box(M.herringbone, 8, .07, 8, 0, ground, 0, solid);
    for (const s of sides) {
      for (const t of sides) b.place('lawnPole', s * 4.08, ground, t * 4.08);
      lights(b, [-4.08, 3.86, s * 4.08], [4.08, 3.86, s * 4.08], 14, .4);
      lights(b, [s * 4.08, 3.86, -4.08], [s * 4.08, 3.86, 4.08], 14, .4);
      b.lamp(0, 3.34, s * 2.8, 0xffdcac, 10, 9);
      b.place('lawnCafe', .45, ground, s * 5.67);
      b.place('lawnCafe', 6.28, ground, s * 2.28, half);
    }
    lights(b, [-4.08, 3.86, -4.08], [4.08, 3.86, 4.08], 19, .47);
  });
}

export function defineLawn(b) {
  b.define('lawnCafe', q => {
    q.place('bistro', 0, 0, 0);
    for (const s of sides) q.place('chair', s * .68, 0, 0, -s * half);
  });
  b.define('lawnEave', roofSide);
  b.define('lawnLong', q => counter(q, 4.22));
  b.define('lawnShort', q => counter(q, 2.86));
  b.define('lawnReturn', q => counter(q, .92));
  b.define('lawnLane', q => lane(q, false));
  b.define('lawnPin', pin);
  b.define('lawnPutter', q => {
    q.box(M.steel, .15, .04, .04, .035, 0, 0);
    q.cyl(M.steel, .009, .009, .76, 0, .04, 0, 6);
    q.cyl(M.leather, .018, .018, .22, 0, .8, 0, 7);
  });
  b.define('lawnBench', bench);
  b.define('lawnRacquet', racquet);
  b.define('lawnBall', q => q.geo(optic, new T.SphereGeometry(.034, 7, 5)));
  b.define('lawnFence', q => {
    meshPanel(q, fence, 15.9, 3, .32);
    for (let i = -3; i <= 3; i++) q.box(M.black, .07, 3, .07, i * 2.65, 0, 0);
    q.box(M.black, 15.9, .05, .05, 0, 2.94, 0);
    q.collide(-7.99, 7.99, 0, 3, -.035, .035);
  });
  b.define('lawnRailPost', q => q.box(M.black, .08, 1.1, .08, 0, 0, 0, solid));
  b.define('lawnFlood', q => {
    q.cyl(M.black, .052, .085, 5.4, 0, 0, 0, 10, solid);
    q.box(M.black, .86, .16, .49, 0, 5.29, .24);
    q.box(M.lampOn, .77, .03, .36, 0, 5.26, .27);
    q.lamp(0, 5.12, .42, 0xffe1b6, 12, 12);
  });
  b.define('lawnPA', speaker);
  b.define('lawnMonitor', q => {
    const wedge = new T.BoxGeometry(.7, .34, .45);
    const p = wedge.attributes.position;
    for (let i = 0; i < p.count; i++)
      if (p.getZ(i) < 0 && p.getY(i) > 0) p.setY(i, -.09);
    wedge.computeVertexNormals();
    q.geo(M.black, wedge, 0, .17, 0);
    q.box(M.screen, .62, .015, .41, 0, .215, 0, { rx: -.524 });
    q.collide(-.35, .35, 0, .34, -.225, .225);
  });
  b.define('lawnPole', q => q.cyl(M.bronze, .035, .05, 3.94, 0, 0, 0, 8, solid));
  b.define('lawnBulb', q => {
    q.cyl(M.black, .021, .021, .055, 0, -.055, 0, 6);
    q.geo(M.lampOn, ball, 0, -.09, 0, 0, 0, 0, .052);
  });
}

export function createLawn(b) {
  b.zone('garden-bar');
  b.at(9.5, 0, 38.5, 0, () => bar(b));
  b.zone('garden-golf');
  golf(b);
  b.zone('garden-tennis');
  b.at(courtCenter[0], 0, courtCenter[1], 0, () => tennis(b));
  b.zone('garden-stage');
  stage(b);
  b.zone('main');

  return [
    { name: 'Bahçe barı', x0: 4, x1: 15, z0: 34, z1: 46 },
    { name: 'Mini golf', x0: -46, x1: -26, z0: 28, z1: 48 },
    { name: 'Tenis kortu', x0: 26, x1: 56, z0: 32, z1: 48.5 },
    { name: 'Gösteri sahnesi', x0: -23, x1: -4, z0: 33, z1: 47 },
  ].map(area => ({ ...area, y0: -1, y1: 6 }));
}
