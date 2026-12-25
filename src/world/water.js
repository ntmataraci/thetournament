import * as THREE from 'three';
import { POOLS, POOL_WATER_Y, POOL_FLOOR_Y, SEA_Y, shoreZ } from './layout.js';

// Ortak GLSL gürültü ve analitik türev yardımcıları (döngüsüz, hızlı)
const GLSL_NOISE = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// 2B değer gürültüsü
float valueNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Değer + analitik gradyan (x: değer, yz: d/dx, d/dy)
vec3 dNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  float k1 = b - a;
  float k2 = c - a;
  float k3 = a - b - c + d;
  float val = a + k1 * u.x + k2 * u.y + k3 * u.x * u.y;
  vec2 grad = du * vec2(k1 + k3 * u.y, k2 + k3 * u.x);
  return vec3(val, grad);
}
`;

// Kıyıya yakın sık, açık denizde seyrek ızgara geometrisi
function buildSeaGeometry(quality) {
  const nx = quality === 'low' ? 64 : quality === 'medium' ? 100 : 140;
  const nz = quality === 'low' ? 44 : quality === 'medium' ? 64 : 90;
  const verts = (nx + 1) * (nz + 1);
  const positions = new Float32Array(verts * 3);
  const normals = new Float32Array(verts * 3);
  const indices = new Uint32Array(nx * nz * 6);

  let p = 0;
  for (let iz = 0; iz <= nz; iz++) {
    const v = iz / nz;
    // Kıyıdan açığa doğru kübik artış (~1580 m menzil)
    const zOffset = -8.0 + 1580.0 * (0.035 * v + 0.965 * v * v * v);
    for (let ix = 0; ix <= nx; ix++) {
      const u = (ix / nx) * 2.0 - 1.0;
      const au = Math.abs(u);
      const x = 5.0 + 1550.0 * Math.sign(u) * (0.14 * au + 0.86 * Math.pow(au, 2.5));
      const z = shoreZ(x) + zOffset;
      positions[p] = x;
      positions[p + 1] = SEA_Y;
      positions[p + 2] = z;
      normals[p] = 0.0;
      normals[p + 1] = 1.0;
      normals[p + 2] = 0.0;
      p += 3;
    }
  }

  let k = 0;
  const stride = nx + 1;
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iz * stride + ix;
      const b = (iz + 1) * stride + ix;
      const c = (iz + 1) * stride + ix + 1;
      const d = iz * stride + ix + 1;
      // +Y yönüne bakan üçgen sarımı
      indices[k++] = a;
      indices[k++] = b;
      indices[k++] = c;
      indices[k++] = a;
      indices[k++] = c;
      indices[k++] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// L biçimli havuzun çakışmasız ve T-birleşimsiz 4 dikdörtgen parçası
function getPoolRects() {
  const [pA, pB] = POOLS;
  return [
    { x0: pA.x0, x1: pB.x1, z0: pA.z0, z1: pA.z1 },
    { x0: pB.x1, x1: pA.x1, z0: pA.z0, z1: pA.z1 },
    { x0: pB.x0, x1: pA.x0, z0: pB.z0, z1: pB.z1 },
    { x0: pA.x0, x1: pB.x1, z0: pB.z0, z1: pB.z1 },
  ];
}

// Havuz su yüzeyi geometrisi (L birleşimi, dikişsiz)
function buildPoolWaterGeometry() {
  const rects = getPoolRects();
  const pos = [];
  const norm = [];
  const idx = [];
  let baseVert = 0;

  for (const r of rects) {
    const sx = Math.max(2, Math.round((r.x1 - r.x0) / 1.5));
    const sz = Math.max(2, Math.round((r.z1 - r.z0) / 1.5));
    for (let iz = 0; iz <= sz; iz++) {
      const z = r.z0 + (r.z1 - r.z0) * (iz / sz);
      for (let ix = 0; ix <= sx; ix++) {
        const x = r.x0 + (r.x1 - r.x0) * (ix / sx);
        pos.push(x, POOL_WATER_Y, z);
        norm.push(0.0, 1.0, 0.0);
      }
    }
    const stride = sx + 1;
    for (let iz = 0; iz < sz; iz++) {
      for (let ix = 0; ix < sx; ix++) {
        const a = baseVert + iz * stride + ix;
        const b = baseVert + (iz + 1) * stride + ix;
        const c = baseVert + (iz + 1) * stride + ix + 1;
        const d = baseVert + iz * stride + ix + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    baseVert += (sx + 1) * (sz + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// Havuz çanağı: taban (POOL_FLOOR_Y) + yalnızca dış sınır duvarları (y=0'a kadar, içe dönük)
function buildPoolBasinGeometry() {
  const [pA, pB] = POOLS;
  const rects = getPoolRects();
  const pos = [];
  const norm = [];
  const tileUV = [];
  const idx = [];
  let vCount = 0;

  // Taban dörtgenleri (+Y yönüne bakan)
  for (const r of rects) {
    pos.push(
      r.x0, POOL_FLOOR_Y, r.z0,
      r.x0, POOL_FLOOR_Y, r.z1,
      r.x1, POOL_FLOOR_Y, r.z1,
      r.x1, POOL_FLOOR_Y, r.z0
    );
    for (let i = 0; i < 4; i++) norm.push(0.0, 1.0, 0.0);
    tileUV.push(r.x0, r.z0, r.x0, r.z1, r.x1, r.z1, r.x1, r.z0);
    idx.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
    vCount += 4;
  }

  // L birleşiminin dış çevresi (saat yönü XZ; iç normal (-dz, 0, dx))
  const poly = [
    [pA.x0, pA.z0],
    [pA.x1, pA.z0],
    [pA.x1, pA.z1],
    [pB.x1, pA.z1],
    [pB.x1, pB.z1],
    [pB.x0, pB.z1],
    [pB.x0, pB.z0],
    [pA.x0, pB.z0],
  ];

  const wallTopY = 0.0;
  let perimU = 0.0;

  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const nx = -dz / len;
    const nz = dx / len;

    pos.push(
      ax, POOL_FLOOR_Y, az,
      bx, POOL_FLOOR_Y, bz,
      bx, wallTopY, bz,
      ax, wallTopY, az
    );
    for (let j = 0; j < 4; j++) norm.push(nx, 0.0, nz);
    tileUV.push(
      perimU, POOL_FLOOR_Y,
      perimU + len, POOL_FLOOR_Y,
      perimU + len, wallTopY,
      perimU, wallTopY
    );
    // İçe bakan üçgen sarımı
    idx.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
    vCount += 4;
    perimU += len;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('aTileUV', new THREE.Float32BufferAttribute(tileUV, 2));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// --- DENİZ GÖLGELENDİRİCİLERİ ---

const SEA_VERT = /* glsl */ `
uniform float uTime;
varying vec3 vWorldPos;
varying float vWaveH;
varying vec2 vSwellGrad;
#include <fog_pars_vertex>

float shoreZ(float x) {
  float dx = x - 5.0;
  return 72.0 + 70.0 * (1.0 - exp(-(0.0035 * dx * dx) / 70.0));
}

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float d = wp.z - shoreZ(wp.x);
  float dist = length(wp.xz);
  // Kıyıda ve çok uzakta dalga yüksekliğini yumuşakça sönümle
  float waveMask = smoothstep(0.25, 16.0, d) * (1.0 - smoothstep(450.0, 1450.0, dist));

  // 3 yönlü hafif Akdeniz soluğanı
  float ph1 = wp.x * 0.075 + wp.z * 0.145 - uTime * 0.95;
  float ph2 = -wp.x * 0.11 + wp.z * 0.18 - uTime * 1.25;
  float ph3 = wp.x * 0.045 - wp.z * 0.085 - uTime * 0.65;

  float h = (sin(ph1) * 0.075 + sin(ph2) * 0.045 + sin(ph3) * 0.04) * waveMask;
  vec2 grad = (
    cos(ph1) * 0.075 * vec2(0.075, 0.145) +
    cos(ph2) * 0.045 * vec2(-0.11, 0.18) +
    cos(ph3) * 0.04 * vec2(0.045, -0.085)
  ) * waveMask;

  // Kumsal altındaki kenarı hafifçe aşağı çek (z-çakışması önlemi)
  float underBeach = -0.03 * smoothstep(0.0, -3.0, d);
  wp.y += h + underBeach;

  vWorldPos = wp.xyz;
  vWaveH = h;
  vSwellGrad = grad;

  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const SWIM_WAKE = /* glsl */ `
uniform vec3 uWake[3];
float wake(vec2 p) {
  float light = 0.0;
  for(int i=0;i<3;i++) {
    float age = uTime-uWake[i].z;
    if(age<1.35) {
      float d = length(p-uWake[i].xy) - .08 - .69*age;
      float ring = 1.0-smoothstep(.0,.035+age*.025,abs(d));
      light += ring*(1.0-smoothstep(.0,1.35,age));
    }
  }
  return min(light,1.0);
}
`;

const SEA_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform float uNight;
varying vec3 vWorldPos;
varying float vWaveH;
varying vec2 vSwellGrad;
#include <fog_pars_fragment>
${GLSL_NOISE}
${SWIM_WAKE}

float shoreZ(float x) {
  float dx = x - 5.0;
  return 72.0 + 70.0 * (1.0 - exp(-(0.0035 * dx * dx) / 70.0));
}

void main() {
  float d = vWorldPos.z - shoreZ(vWorldPos.x);
  if (d <= -0.05) discard;

  float depth = 7.0 * (1.0 - exp(-max(d, 0.0) / 28.0));
  vec3 viewVec = cameraPosition - vWorldPos;
  float dist = length(viewVec);
  vec3 V = viewVec / max(dist, 0.0001);

  // Mesafeye göre sönümlenen 4 katmanlı prosedürel normal (döngüsüz, tekrarsız)
  vec2 xz = vWorldPos.xz;
  float w1 = 1.0 - smoothstep(140.0, 950.0, dist);
  float w2 = 1.0 - smoothstep(55.0, 420.0, dist);
  float w3 = 1.0 - smoothstep(22.0, 160.0, dist);
  float w4 = 1.0 - smoothstep(8.0, 60.0, dist);

  mat2 rot1 = mat2(0.84, 0.54, -0.54, 0.84);
  mat2 rot2 = mat2(-0.58, 0.81, -0.81, -0.58);
  mat2 rot3 = mat2(0.32, -0.95, 0.95, 0.32);

  vec2 nGrad = vSwellGrad * 1.4;
  if (w1 > 0.001) {
    vec3 g1 = dNoise2(xz * 0.19 + vec2(uTime * 0.22, -uTime * 0.31));
    nGrad += g1.yz * (0.095 * w1);
  }
  if (w2 > 0.001) {
    vec2 p2 = rot1 * xz * 0.44 + vec2(-uTime * 0.38, uTime * 0.27);
    vec3 g2 = dNoise2(p2);
    nGrad += (transpose(rot1) * g2.yz) * (0.075 * w2);
  }
  if (w3 > 0.001) {
    vec2 p3 = rot2 * xz * 1.08 + vec2(uTime * 0.56, uTime * 0.49);
    vec3 g3 = dNoise2(p3);
    nGrad += (transpose(rot2) * g3.yz) * (0.055 * w3);
  }
  if (w4 > 0.001) {
    vec2 p4 = rot3 * xz * 2.45 + vec2(-uTime * 0.82, -uTime * 0.64);
    vec3 g4 = dNoise2(p4);
    nGrad += (transpose(rot3) * g4.yz) * (0.036 * w4);
  }

  // Çok sığ kıyıda dalga eğimini yumuşat
  nGrad *= mix(0.35, 1.0, smoothstep(0.0, 2.5, d));
  vec3 N = normalize(vec3(-nGrad.x, 1.0, -nGrad.y));

  // Derinliğe göre Akdeniz su renkleri (doğrusal RGB)
  vec3 colShallow = vec3(0.16, 0.95, 0.86);
  vec3 colEmerald = vec3(0.012, 0.50, 0.50);
  vec3 colDeep    = vec3(0.004, 0.085, 0.24);

  float tMid  = smoothstep(0.15, 2.2, depth);
  float tDeep = smoothstep(1.8, 6.2, depth);
  vec3 waterAlbedo = mix(colShallow, colEmerald, tMid);
  waterAlbedo = mix(waterAlbedo, colDeep, tDeep);

  // Ortam ve güneş aydınlatması
  float sunElev = clamp(uSunDir.y, 0.0, 1.0);
  vec3 sunLight = uSunColor * uSunIntensity;
  vec3 skyAmbient = mix(uHorizon, uZenith, 0.45) * 0.55 + vec3(0.015, 0.025, 0.045) * uNight;
  float ndl = max(dot(N, uSunDir), 0.0);
  vec3 waterBody = waterAlbedo * (skyAmbient + sunLight * (0.28 + 0.52 * ndl));

  // İnce yüzey altı ışık saçılımı (subsurface)
  float sssView = pow(clamp(dot(V, -uSunDir + N * 0.45), 0.0, 1.0), 3.0);
  float sssMask = (0.35 + clamp(vWaveH * 3.5, 0.0, 0.65)) * mix(1.0, 0.35, tDeep);
  vec3 sssCol = vec3(0.04, 0.52, 0.46) * sssView * sssMask * sunLight * (1.0 - uNight * 0.85) * 0.55;
  waterBody += sssCol;

  // Fresnel gökyüzü yansıması
  float ndv = max(dot(N, V), 0.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  float skyT = pow(clamp(R.y, 0.0, 1.0), 0.52);
  vec3 skyRefl = mix(uHorizon, uZenith, skyT);
  float sunHalo = pow(max(dot(R, uSunDir), 0.0), 14.0) * 0.28 * (1.0 - uNight * 0.7);
  skyRefl += uSunColor * uSunIntensity * sunHalo;

  // Güneş / ay parıltısı (glitter)
  vec3 H = normalize(uSunDir + V);
  float ndh = max(dot(N, H), 0.0);
  float glitterFade = 1.0 - smoothstep(250.0, 1300.0, dist) * 0.6;
  float specBroad = pow(ndh, 56.0) * 0.22;
  float specSharp = pow(ndh, 420.0) * 3.4 * glitterFade;
  float nightSpec = mix(1.0, 0.45, uNight);
  vec3 specular = sunLight * (specBroad + specSharp) * nightSpec * smoothstep(-0.02, 0.08, uSunDir.y);

  // Kıyı köpük şeritleri (yalnızca kıyıya yakın 2 oktav gürültü)
  float foam = 0.0;
  if (d < 9.5) {
    float fn1 = valueNoise2(vec2(xz.x * 0.42 + uTime * 0.08, d * 0.75 - uTime * 0.32));
    float fn2 = valueNoise2(vec2(xz.x * 1.15 - uTime * 0.14, d * 1.65 + uTime * 0.22));
    float fNoise = fn1 * 0.65 + fn2 * 0.35;

    // İleri geri yıkayan dalga fazları
    float wash1 = sin(uTime * 1.15 + xz.x * 0.045 + fNoise * 2.4) * 0.5 + 0.5;
    float wash2 = sin(uTime * 0.78 - xz.x * 0.032 + fNoise * 2.1 + 1.9) * 0.5 + 0.5;

    float line1Pos = 0.35 + wash1 * 1.25;
    float line1 = 1.0 - smoothstep(0.0, 0.75, abs(d - line1Pos));
    line1 *= smoothstep(0.28, 0.72, fNoise + (1.0 - d * 0.25) * 0.25);

    float line2Pos = 1.85 + wash2 * 2.35;
    float line2 = 1.0 - smoothstep(0.0, 1.05, abs(d - line2Pos));
    line2 *= smoothstep(0.38, 0.78, fNoise) * 0.65;

    float edgeFoam = (1.0 - smoothstep(0.0, 0.85, d)) * smoothstep(0.22, 0.68, fNoise);
    foam = clamp((line1 + line2 + edgeFoam * 0.85) * smoothstep(0.0, 0.22, d), 0.0, 1.0);
  }

  vec3 foamColor = vec3(0.86, 0.90, 0.92) * (skyAmbient * 1.25 + sunLight * (0.35 + 0.55 * sunElev));
  vec3 color = mix(waterBody, skyRefl, clamp(fresnel * 0.92, 0.0, 0.95)) + specular;
  color = mix(color, foamColor, foam * 0.85);

  // Kıyı kenarında düşük alfa (kum görünür), derinlikle artar
  float edgeAlpha = smoothstep(0.0, 0.75, d);
  float depthAlpha = mix(0.14, 0.96, 1.0 - exp(-depth * 0.58));
  float alpha = clamp(mix(edgeAlpha * depthAlpha, 0.97, fresnel * 0.55 * edgeAlpha) + foam * 0.75, 0.0, 0.98);

  float ripple = wake(vWorldPos.xz);
  color += vec3(.24,.44,.48)*ripple;
  alpha = mix(alpha,.92,ripple);
  gl_FragColor = vec4(color, alpha);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// --- HAVUZ SU YÜZEYİ GÖLGELENDİRİCİLERİ ---

const POOL_WATER_VERT = /* glsl */ `
varying vec3 vWorldPos;
#include <fog_pars_vertex>

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const POOL_WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform float uNight;
varying vec3 vWorldPos;
#include <fog_pars_fragment>
${GLSL_NOISE}
${SWIM_WAKE}

void main() {
  vec3 viewVec = cameraPosition - vWorldPos;
  float dist = length(viewVec);
  vec3 V = viewVec / max(dist, 0.0001);

  // Küçük havuz dalgacıkları (en fazla 4 oktav, mesafeyle sönümlenir)
  vec2 xz = vWorldPos.xz;
  float w1 = 1.0 - smoothstep(45.0, 180.0, dist);
  float w2 = 1.0 - smoothstep(25.0, 110.0, dist);
  float w3 = 1.0 - smoothstep(10.0, 55.0, dist);

  mat2 r1 = mat2(0.80, 0.60, -0.60, 0.80);
  mat2 r2 = mat2(-0.45, 0.89, -0.89, -0.45);

  vec2 grad = vec2(0.0);
  if (w1 > 0.001) {
    vec3 g1 = dNoise2(xz * 1.15 + vec2(uTime * 0.55, uTime * 0.35));
    grad += g1.yz * (0.042 * w1);
  }
  if (w2 > 0.001) {
    vec3 g2 = dNoise2(r1 * xz * 2.35 + vec2(-uTime * 0.72, uTime * 0.58));
    grad += (transpose(r1) * g2.yz) * (0.032 * w2);
  }
  if (w3 > 0.001) {
    vec3 g3 = dNoise2(r2 * xz * 4.40 + vec2(uTime * 0.95, -uTime * 0.84));
    grad += (transpose(r2) * g3.yz) * (0.022 * w3);
  }

  vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));

  // Parlak turkuaz havuz rengi (doğrusal RGB)
  vec3 sunLight = uSunColor * uSunIntensity;
  vec3 skyAmb = mix(uHorizon, uZenith, 0.5) * 0.65;
  vec3 poolTint = vec3(0.045, 0.52, 0.64) * (skyAmb + sunLight * 0.55);

  // Gece yumuşak sualtı parıltısı
  float rippleGlow = 0.85 + 0.3 * clamp(length(grad) * 8.0, 0.0, 1.0);
  vec3 nightGlow = vec3(0.035, 0.42, 0.56) * uNight * rippleGlow;

  // Fresnel yansıması
  float ndv = max(dot(N, V), 0.0);
  float fresnel = 0.025 + 0.975 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 skyRefl = mix(uHorizon, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.5));

  // Güneş pırıltısı
  vec3 H = normalize(uSunDir + V);
  float ndh = max(dot(N, H), 0.0);
  float spec = pow(ndh, 48.0) * 0.22 + pow(ndh, 360.0) * 3.8 * (1.0 - smoothstep(60.0, 220.0, dist) * 0.6);
  vec3 sparkle = sunLight * spec * mix(1.0, 0.35, uNight) * smoothstep(-0.02, 0.08, uSunDir.y);

  vec3 color = mix(poolTint + nightGlow, skyRefl, clamp(fresnel * 0.88, 0.0, 0.9)) + sparkle;
  float alpha = clamp(mix(0.30, 0.86, fresnel) + uNight * 0.10, 0.28, 0.90);

  float ripple = wake(vWorldPos.xz);
  color += vec3(.24,.44,.48)*ripple;
  alpha = mix(alpha,.92,ripple);
  gl_FragColor = vec4(color, alpha);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// --- HAVUZ ÇANAĞI (MOZAİK + KOSTİKLER) GÖLGELENDİRİCİLERİ ---

const POOL_BASIN_VERT = /* glsl */ `
attribute vec2 aTileUV;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vTileUV;
#include <fog_pars_vertex>

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vTileUV = aTileUV;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const POOL_BASIN_FRAG = /* glsl */ `
uniform float uTime;
uniform float uPoolWaterY;
uniform float uPoolFloorY;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform float uNight;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vTileUV;
#include <fog_pars_fragment>
${GLSL_NOISE}

void main() {
  vec3 N = normalize(vWorldNormal);

  // Küçük açık mavi mozaik karo deseni (~12 cm)
  vec2 tileCoord = vTileUV / 0.12;
  vec2 tileId = floor(tileCoord);
  vec2 tileF = fract(tileCoord);

  // Uzakta titreşimi önleyen fwidth tabanlı derz çizgisi
  vec2 fw = max(fwidth(tileCoord), vec2(0.002));
  vec2 edge = min(tileF, 1.0 - tileF);
  float groutMask = smoothstep(0.055 - fw.x, 0.055 + fw.x, edge.x)
                  * smoothstep(0.055 - fw.y, 0.055 + fw.y, edge.y);

  // Karo başına hafif ton çeşitliliği (doğrusal RGB)
  float rnd = hash21(tileId);
  vec3 tileA = vec3(0.14, 0.56, 0.78);
  vec3 tileB = vec3(0.24, 0.68, 0.86);
  vec3 tileC = vec3(0.36, 0.78, 0.90);
  vec3 tileCol = rnd < 0.5
    ? mix(tileA, tileB, rnd * 2.0)
    : mix(tileB, tileC, (rnd - 0.5) * 2.0);
  vec3 groutCol = vec3(0.60, 0.76, 0.84);
  vec3 baseCol = mix(groutCol, tileCol, groutMask);

  // Su altı derinliği ve ıslak/kuru çizgisi
  float subDepth = uPoolWaterY - vWorldPos.y;
  float submerged = smoothstep(-0.02, 0.04, subDepth);
  float depthNorm = clamp(subDepth / max(uPoolWaterY - uPoolFloorY, 0.1), 0.0, 1.0);

  // Su altı turkuaz soğurma tonu
  vec3 underTint = mix(vec3(1.0), vec3(0.58, 0.90, 0.96), submerged * (0.45 + 0.55 * depthNorm));
  baseCol *= underTint;

  // Güneş ve gökyüzü aydınlatması
  float ndl = max(dot(N, uSunDir), 0.0);
  vec3 sunLight = uSunColor * uSunIntensity;
  vec3 skyAmb = mix(uHorizon, uZenith, 0.5) * 0.55 + vec3(0.015, 0.03, 0.045) * uNight;
  vec3 lit = baseCol * (skyAmb * 0.85 + sunLight * (0.22 + 0.78 * ndl));

  // Hareketli kostikler (yalnızca su altında, 4 oktav gürültü)
  if (submerged > 0.001) {
    vec2 sunShift = uSunDir.xz / max(uSunDir.y, 0.35) * max(subDepth, 0.0);
    vec2 cp = (vWorldPos.xz + sunShift) * 1.45 + vec2(vWorldPos.y * 0.45);

    float c1 = 1.0 - abs(2.0 * valueNoise2(cp + vec2(uTime * 0.42, uTime * 0.31)) - 1.0);
    float c2 = 1.0 - abs(2.0 * valueNoise2(cp * 1.32 + vec2(-uTime * 0.36, uTime * 0.48) + 7.3) - 1.0);
    float c3 = 1.0 - abs(2.0 * valueNoise2(cp * 1.85 + vec2(uTime * 0.52, -uTime * 0.39) + 19.1) - 1.0);
    float c4 = 1.0 - abs(2.0 * valueNoise2(cp * 2.25 + vec2(-uTime * 0.44, -uTime * 0.51) + 31.7) - 1.0);

    float caustic = pow(c1 * c2, 2.4) * 1.35 + pow(c3 * c4, 2.6) * 0.95;
    float sunFactor = (0.25 + 0.75 * ndl) * smoothstep(-0.02, 0.12, uSunDir.y);
    float causticStrength = submerged * (1.0 - uNight * 0.88) * sunFactor;
    lit += vec3(0.32, 0.85, 0.96) * caustic * sunLight * causticStrength * 0.72;

    // Gece havuz içi duvar lambası etkisi ve yumuşak sualtı parıltısı
    float lampWave = 0.72 + 0.28 * sin(vTileUV.x * 0.75);
    float nightGlow = uNight * submerged * (0.45 + 0.55 * lampWave);
    lit += baseCol * vec3(0.18, 0.95, 1.15) * nightGlow * 0.75;
    lit += vec3(0.05, 0.32, 0.40) * caustic * uNight * submerged * 0.25;
  }

  gl_FragColor = vec4(lit, 1.0);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// Ortak ortam uniform şablonu
function makeEnvUniforms(extra = {}) {
  return THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0.0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() },
      uSunColor: { value: new THREE.Color(1.0, 0.96, 0.88) },
      uSunIntensity: { value: 2.2 },
      uZenith: { value: new THREE.Color(0.08, 0.28, 0.68) },
      uHorizon: { value: new THREE.Color(0.45, 0.68, 0.86) },
      uNight: { value: 0.0 },
      ...extra,
    },
  ]);
}

export function createWater(scene, { quality = 'high' } = {}) {
  const group = new THREE.Group();
  group.name = 'water';

  const wake=Array.from({length:3},()=>new THREE.Vector3(0,0,-10));
  let stroke=-1, nextRipple=0;
  // 1. Deniz
  const seaMat = new THREE.ShaderMaterial({
    uniforms: makeEnvUniforms(),
    vertexShader: SEA_VERT,
    fragmentShader: SEA_FRAG,
    side: THREE.DoubleSide, forceSinglePass:true,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
  const seaMesh = new THREE.Mesh(buildSeaGeometry(quality), seaMat);
  seaMesh.name = 'sea';
  seaMesh.castShadow = false;
  seaMesh.receiveShadow = false;
  seaMesh.renderOrder = 1;
  group.add(seaMesh);

  // 2. Havuz çanağı (taban + dış duvarlar, içe bakan)
  const poolBasinMat = new THREE.ShaderMaterial({
    uniforms: makeEnvUniforms({
      uPoolWaterY: { value: POOL_WATER_Y },
      uPoolFloorY: { value: POOL_FLOOR_Y },
    }),
    vertexShader: POOL_BASIN_VERT,
    fragmentShader: POOL_BASIN_FRAG,
    transparent: false,
    depthWrite: true,
    fog: true,
  });
  const poolBasinMesh = new THREE.Mesh(buildPoolBasinGeometry(), poolBasinMat);
  poolBasinMesh.name = 'poolBasin';
  poolBasinMesh.castShadow = false;
  poolBasinMesh.receiveShadow = false;
  group.add(poolBasinMesh);

  // 3. Havuz su yüzeyi
  const poolWaterMat = new THREE.ShaderMaterial({
    uniforms: makeEnvUniforms(),
    vertexShader: POOL_WATER_VERT,
    fragmentShader: POOL_WATER_FRAG,
    side: THREE.DoubleSide, forceSinglePass:true,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
  const poolWaterMesh = new THREE.Mesh(buildPoolWaterGeometry(), poolWaterMat);
  poolWaterMesh.name = 'poolWater';
  poolWaterMesh.castShadow = false;
  poolWaterMesh.receiveShadow = false;
  poolWaterMesh.renderOrder = 1;
  group.add(poolWaterMesh);

  scene.add(group);

  for(const mat of [seaMat,poolWaterMat]) mat.uniforms.uWake={value:wake};
  const materials = [seaMat, poolBasinMat, poolWaterMat];
  let accumTime = 0.0;

  function setEnvironment(env) {
    if (!env) return;
    for (const mat of materials) {
      const u = mat.uniforms;
      if (env.sunDir) u.uSunDir.value.copy(env.sunDir).normalize();
      if (env.sunColor) u.uSunColor.value.copy(env.sunColor);
      if (env.sunIntensity !== undefined) u.uSunIntensity.value = env.sunIntensity;
      if (env.zenith) u.uZenith.value.copy(env.zenith);
      if (env.horizon) u.uHorizon.value.copy(env.horizon);
      if (env.night !== undefined) u.uNight.value = env.night;
    }
  }

  function update(dt, elapsed, player) {
    const t = Number.isFinite(elapsed) ? elapsed : (accumTime += dt || 0.0);
    const beat=Math.floor(player.stroke/Math.PI);
    if(player.swim && player.dive<.3 && Math.hypot(player.vel.x,player.vel.z)>.35 && beat!==stroke) {
      stroke=beat;
      const side=beat%2 ? .32 : -.32, c=Math.cos(player.yaw), s=Math.sin(player.yaw);
      wake[nextRipple].set(player.pos.x+c*side-s*.7,player.pos.z-s*side-c*.7,t);
      nextRipple=(nextRipple+1)%wake.length;
    }
    for (const mat of materials) {
      mat.uniforms.uTime.value = t;
    }
  }

  return { update, setEnvironment, group };
}
