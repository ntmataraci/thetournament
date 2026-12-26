// Dünyanın ölçüleri. Birim: metre. +X doğu, +Y yukarı, +Z güney (DENİZ yönü).
export const HOTEL_NAME = 'MAVİ KOY';

export const F1 = 4;        // üst kat zemin kotu
export const CEIL = 3.6;    // kat içi tavan yüksekliği
export const ROOF = 8;      // çatı üst kotu

export const WING = { x0: 12, x1: 57, z0: -2.4, z1: 8, roomW: 4.5, count: 10 }; // oda kanadı
export const LOBBY = { x0: -12, x1: 12, z0: -10, z1: 9 };
export const WEST = { x0: -40, x1: -12, z0: -10, z1: 12, dinZ: 1 };              // altta gazino, üstte yemek + teras

// L biçimli havuz: iki dikdörtgenin birleşimi
export const POOLS = [
  { x0: 12, x1: 57, z0: 10.7, z1: 17 },
  { x0: -8, x1: 30, z0: 17, z1: 27 },
];
export const POOL_WATER_Y = -0.12;
export const POOL_FLOOR_Y = -1.5;
export const SEA_Y = -1.0;
export const LAWN_Y = -0.04;

export const inPool = (x, z, pad = 0) =>
  POOLS.some(p => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad);

const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Kıyı çizgisinin z değeri (koy: yanlarda kara denize uzanır). z > shoreZ(x) => deniz
export const shoreZ = x => 72 + 70 * (1 - Math.exp(-(0.0035 * (x - 5) * (x - 5)) / 70));

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise2 = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x, y, oct = 5) => {
  let s = 0, a = 0.5;
  for (let i = 0; i < oct; i++) { s += a * noise2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; }
  return s;
};

// Havuz çukuru hariç doğal arazi kotu
export const landHeight = (x, z) => {
  const d = z - shoreZ(x);
  let h;
  if (d > 0) h = SEA_Y - 7 * (1 - Math.exp(-d / 28));
  else h = SEA_Y + (LAWN_Y - SEA_Y) * sstep(0, 22, -d);
  const r = Math.hypot(x - 5, z - 10);
  const hills = sstep(120, 420, r) * sstep(0, 150, -d);
  if (hills > 0) {
    const ridge = 1 - Math.abs(2 * fbm(x * 0.0045, z * 0.0045) - 1);
    h += hills * (10 + 74 * ridge * ridge);
  }
  // koyun karşısındaki tepeler
  const g = 95 * Math.exp(-(((x + 430) / 210) ** 2 + ((z - 470) / 120) ** 2))
          + 75 * Math.exp(-(((x - 540) / 220) ** 2 + ((z - 520) / 110) ** 2));
  if (g > 1) h = Math.max(h, g * (0.55 + 0.9 * fbm(x * 0.012, z * 0.012)) - 10);
  return h;
};

// Oyuncunun fizik zemini (havuz çukuru dahil)
export const heightAt = (x, z) => inPool(x, z) ? POOL_FLOOR_Y : landHeight(x, z);

// Oyuncunun yürüyebileceği sınır
export const BOUNDS = { x0: -90, x1: 110, z0: -60, z1: 125 };

// Gezinme menüsü noktaları (yaw: 0 kuzeye, Math.PI denize bakar)
export const PLACES = [
  { name: 'Otel girişi', x: 0, y: 0, z: -26, yaw: Math.PI },
  { name: 'Lobi', x: 2, y: 0, z: -7, yaw: Math.PI },
  { name: 'Bilardo', x: -6.85, y: 0, z: .48, yaw: 0, pitch: -.37 },
  { name: 'Gazino', x: -14, y: 0, z: -2.5, yaw: Math.PI / 2 + 0.25 },
  { name: 'Yemek salonu', x: -14, y: F1, z: -3.5, yaw: Math.PI / 2 + 0.2 },
  { name: 'Deniz terası & bar', x: -15, y: F1, z: 3.4, yaw: Math.PI / 2 + 0.6 },
  { name: 'Oda 105', x: 33, y: 0, z: 2.9, yaw: Math.PI - 0.22 },
  { name: 'Oda 206', x: 37.5, y: F1, z: 2.9, yaw: Math.PI - 0.22 },
  { name: 'Havuz', x: -10, y: 0, z: 29, yaw: -Math.PI / 3.2 },
  { name: 'Çim bahçe', x: 14, y: 0, z: 31, yaw: Math.PI - 0.3 },
  { name: 'Bahçe barı', x: 1.2, y: 0, z: 44, yaw: -Math.PI / 2 + .35 },
  { name: 'Gösteri sahnesi', x: -3, y: 0, z: 44.5, yaw: Math.PI / 2 - .25 },
  { name: 'Mini golf', x: -25, y: 0, z: 46, yaw: Math.PI / 2 - .5 },
  { name: 'Tenis kortu', x: 41, y: 0, z: 30.8, yaw: Math.PI },
  { name: 'Parasailing', x: 37.1, y: -.5, z: 84, yaw: Math.PI },
  { name: 'Kumsal', x: 0, y: -0.5, z: 66, yaw: 0.35 },
];
