import * as THREE from 'three';

// Yüzenlerin mayosu: aynı modelin kumaşı boyanır. Erkekte yüzücü tişörtü + deniz şortu, kadında şortlu tek parça mayo; ayaklar çıplak.
// [ana renk, şerit rengi]
export const SUITS = {
  'bar-misafiri': ['#0f7f8c', '#f4efe2'],
  'guest-102': ['#1f3f74', '#f2c14b'], 'guest-104': ['#d2502f', '#f4efe2'], 'guest-109': ['#7a3fb0', '#f3b8d0'],
  'guest-201': ['#1d7a56', '#f4efe2'], 'guest-202': ['#d93f45', '#fff3dc'], 'guest-208': ['#22314f', '#9fd0c8'],
};
export const isSwim = act => act === 'pool' || act === 'sea';
// Zemin kattaki WC'lerde üst değiştirilir
export const changingRoom = def => ({ x: def.model === 'man' ? -9 : -5, y: 0, z: -6.7 });

// malzemeye mayo seçeneği ekler; dönen fonksiyon giydirir/çıkarır
export function swimwear(body, def) {
  const suit = SUITS[def.id]; if (!suit) return () => {};
  const mat = body.getObjectByProperty('isSkinnedMesh', true).material, on = { value: 0 }, prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  const u = { suitOn: on, suitA: { value: new THREE.Color(suit[0]) }, suitB: { value: new THREE.Color(suit[1]) }, suitMan: { value: def.model === 'man' ? 1 : 0 } };
  mat.customProgramCacheKey = () => 'mayo' + (def.model ? 'g' : 's') + key;
  mat.onBeforeCompile = function (s, r) {
    prev.call(this, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 suitP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsuitP = position;');
    s.fragmentShader = 'varying vec3 suitP; uniform float suitOn, suitMan; uniform vec3 suitA, suitB;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (suitOn > .5) {
        vec3 t = texture2D(map, vMapUv).rgb; float h = suitP.y, w = abs(suitP.x), l = dot(t, vec3(.3, .55, .15));
        bool cloth = t.r < t.b * 1.85 + .018 && t.r < t.g * 1.6 + .015, a = false, b = false; vec3 c = t;
        if (suitMan > .5) {
          a = h > .87 && h < 1.51 && cloth && w < .35 && (h > .95 || t.b > t.r * .84);
          b = h > .46 && h < .95 && w < .25 && !a && (h > .55 || t.r < t.b * 2.25);
          if (a) { c = mix(suitA, suitB, step(abs(h - 1.2), .035)) * clamp(.62 + l * 14., .6, 1.1); }
          if (b) { c = mix(suitA * .8, suitB, step(abs(suitP.z), .022) * step(.12, w)) * clamp(.6 + l * 1.7, .6, 1.12); }
        } else {
          a = (h > .74 && h < 1.2 && w < .22) || (h >= 1.2 && h < 1.38 && cloth && l > .08 && w < .22);
          if (a) c = mix(suitA, suitB, step(.115 - .05 * smoothstep(.95, 1.1, h) + .045 * smoothstep(1.1, 1.25, h), w) * step(h, 1.24) * step(.8, h)) * clamp(.72 + l * .7, .7, 1.12);
          if (h < .2 && cloth) c = vec3(.21, .078, .04) * clamp(.55 + l * .75, .5, 1.15);
        }
        diffuseColor.rgb = c;
      }`);
  };
  const hat = body.getObjectByName('headwear');
  return v => { on.value = v ? 1 : 0; if (hat) hat.visible = !v; };
}
