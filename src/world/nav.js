import { inPool, heightAt, SEA_Y } from './layout.js';

// NPC'ler için yürünebilir alan ızgarası (iki kat) ve A* yol bulma.
const S = .25, X0 = -47, Z0 = -10, NX = 421, NZ = 412, N = NX * NZ, STEP = .38, R = .24, TALL = 1.7;
const MAXN = N * 2;

export class Nav {
  constructor(physics, doors) {
    this.ph = physics; this.doors = doors; this.ready = false;
    this.y = new Float32Array(MAXN).fill(NaN);
    this.queue = []; this.head = 0;
    this.g = new Float32Array(MAXN); this.from = new Int32Array(MAXN); this.mark = new Int32Array(MAXN); this.done = new Int32Array(MAXN); this.run = 0;
  }
  x(i) { return X0 + (i % N % NX) * S; }
  z(i) { return Z0 + Math.floor(i % N / NX) * S; }
  cell(x, z) { const a = Math.round((x - X0) / S), b = Math.round((z - Z0) / S); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : b * NX + a; }
  // hücrede y'ye yakın düğüm
  node(c, y, tol = STEP) { if (c < 0) return -1; if (Math.abs(this.y[c] - y) <= tol) return c; return Math.abs(this.y[c + N] - y) <= tol ? c + N : -1; }
  scan(x, y, z) { // zemin kotu ya da NaN (engel); kapılar ve NPC'ler yok sayılır
    let g = heightAt(x, z), hit = false;
    const l = [];
    for (const c of this.ph.near(x, z, R)) if (!this.skip.has(c)) l.push(c);
    for (const c of l) if (c.y1 <= y + STEP && c.y1 > g && x + .19 > c.x0 && x - .19 < c.x1 && z + .19 > c.z0 && z - .19 < c.z1) g = c.y1;
    for (const c of l) if (c.y1 > Math.max(g, y) + STEP && c.y0 < g + TALL) { hit = true; break; }
    return hit || Math.abs(g - y) > STEP ? NaN : g;
  }
  // ızgarayı kare kare kurar (ms bütçeli)
  build(ms = 6) {
    if (this.ready) return true;
    if (!this.skip) { this.skip = new Set([...this.ph.dynamic, ...this.doors.map(d => d.col)]); const c = this.cell(0, -7); this.y[c] = 0; this.queue.push(c); }
    const end = performance.now() + ms;
    while (this.head < this.queue.length) {
      const i = this.queue[this.head++], c = i % N, a = c % NX, b = (c - a) / NX, y = this.y[i];
      for (let k = 0; k < 4; k++) {
        const p = a + (k === 0) - (k === 1), q = b + (k === 2) - (k === 3);
        if (p < 0 || q < 0 || p >= NX || q >= NZ) continue;
        const d = q * NX + p; if (this.node(d, y) >= 0) continue;
        const h = this.scan(X0 + p * S, y, Z0 + q * S); if (Number.isNaN(h)) continue;
        const j = d + (h > 2 ? N : 0); if (!Number.isNaN(this.y[j])) continue;
        this.y[j] = h; this.queue.push(j);
      }
      if (!(this.head & 63) && performance.now() > end) return false;
    }
    this.ready = true; this.queue = null; return true;
  }
  wet(i) { const x = this.x(i), z = this.z(i); return this.y[i] < SEA_Y - .1 && z > 60 || (this.y[i] < -.2 && inPool(x, z)); }
  nearest(x, y, z, reach = 1.8) {
    let best = -1, bd = reach * reach; const n = Math.ceil(reach / S), c = this.cell(x, z); if (c < 0) return -1;
    const a = c % NX, b = (c - a) / NX;
    for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) {
      const p = a + u, q = b + v; if (p < 0 || q < 0 || p >= NX || q >= NZ) continue;
      const i = this.node(q * NX + p, y, .8); if (i < 0) continue;
      const d = (this.x(i) - x) ** 2 + (this.z(i) - z) ** 2; if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  clear(ax, az, ay, bx, bz, by, swim) { // düz çizgi yürünebilir mi ve aynı kata mı varıyor
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .11); let y = ay;
    for (let i = 1; i <= n; i++) { const j = this.node(this.cell(ax + (bx - ax) * i / n, az + (bz - az) * i / n), y); if (j < 0 || (!swim && this.wet(j))) return false; y = this.y[j]; }
    return Math.abs(y - by) < .05;
  }
  // [[x, z], ...] ya da null
  path(ax, ay, az, bx, by, bz) {
    const s = this.nearest(ax, ay, az), t = this.nearest(bx, by, bz); if (s < 0 || t < 0) return null;
    const { g, from, mark, y } = this, run = ++this.run, tx = this.x(t), tz = this.z(t), wetGoal = this.wet(t);
    const h = i => Math.hypot(this.x(i) - tx, this.z(i) - tz) * 1.05 + Math.abs(y[i] - y[t]) * 2;
    const heap = [], cost = [];
    const push = (i, f) => { let k = heap.length; heap.push(i); cost.push(f); while (k) { const p = (k - 1) >> 1; if (cost[p] <= f) break; heap[k] = heap[p]; cost[k] = cost[p]; k = p; } heap[k] = i; cost[k] = f; };
    const pop = () => { const r = heap[0], i = heap.pop(), f = cost.pop(), n = heap.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && cost[c + 1] < cost[c]) c++; if (cost[c] >= f) break; heap[k] = heap[c]; cost[k] = cost[c]; k = c; } heap[k] = i; cost[k] = f; } return r; };
    mark[s] = run; g[s] = 0; from[s] = -1; push(s, h(s)); const { done } = this;
    const nb = new Int32Array(4);
    while (heap.length) {
      const i = pop(); if (i === t) break; if (done[i] === run) continue; done[i] = run;
      const c = i % N, a = c % NX, b = (c - a) / NX;
      for (let k = 0; k < 4; k++) { const p = a + (k === 0) - (k === 1), q = b + (k === 2) - (k === 3); nb[k] = p < 0 || q < 0 || p >= NX || q >= NZ ? -1 : this.node(q * NX + p, y[i]); }
      const edge = nb[0] < 0 || nb[1] < 0 || nb[2] < 0 || nb[3] < 0 ? .7 : 0; // duvar dibinden yürümesin
      const go = (j, d) => { if (j < 0) return; const w = g[i] + d * (1 + edge + (!wetGoal && !this.wet(s) && this.wet(j) ? 9 : 0)); if (mark[j] !== run || w < g[j]) { mark[j] = run; g[j] = w; from[j] = i; push(j, w + h(j)); } };
      for (let k = 0; k < 4; k++) go(nb[k], S);
      for (const u of [0, 1]) for (const v of [2, 3]) if (nb[u] >= 0 && nb[v] >= 0) { const p = a + (u ? -1 : 1), q = b + (v === 3 ? -1 : 1); go(this.node(q * NX + p, y[i]), S * 1.4142); }
    }
    if (mark[t] !== run) return null;
    const pts = []; for (let i = t; i >= 0; i = from[i]) pts.push(i); pts.reverse();
    // gereksiz ara noktaları at
    const out = [[this.x(pts[0]), this.z(pts[0])]]; let k = 0;
    while (k < pts.length - 1) {
      let n = Math.min(pts.length - 1, k + 60);
      while (n > k + 1 && !this.clear(this.x(pts[k]), this.z(pts[k]), y[pts[k]], this.x(pts[n]), this.z(pts[n]), y[pts[n]], wetGoal || this.wet(s))) n = n - k > 8 ? n - 4 : n - 1;
      out.push([this.x(pts[n]), this.z(pts[n])]); k = n;
    }
    return out;
  }
}
