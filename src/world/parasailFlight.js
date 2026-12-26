import * as THREE from 'three';
import { SEA_Y, shoreZ } from './layout.js';

// Kumsaldaki iskeleden kalkan paraşüt turu. Tekne kapalı bir rotada döner, uçan kişi halatın ucunda onu izler.
export const PIER = { x: 37.1, z0: 67.4, z1: 90, y: -.5 }, OPEN = 8, CLOSE = 19;
export const END = new THREE.Vector3(PIER.x, PIER.y, PIER.z1 - 1), HOME = [PIER.x + 1.5, 97];
export const COURSE = new THREE.CatmullRomCurve3([HOME, [70, 122], [98, 160], [66, 204], [0, 212], [-62, 192], [-78, 152], [-34, 124], [6, 106]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
COURSE.arcLengthDivisions = 600; export const LAP = COURSE.getLength();
export const CRUISE = 9.5, STERN = 3.3; const ROPE = 62, TOP = 47;
const { PI, sin, min, max } = Math;
export const soft = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const isOpen = hour => hour >= OPEN && hour < CLOSE;
export const nearPier = ({ pos: p, fly, swim, seat }) => !fly && !swim && !seat && Math.abs(p.y - PIER.y) < .5 && Math.hypot(p.x - END.x, p.z - END.z) < 2.6;
// Denizin yüksekliği; water.js'teki dalga gölgelendiricisiyle aynı formül
export function seaAt(x, z, t) {
  return SEA_Y + soft(.25, 16, z - shoreZ(x)) * (sin(x * .075 + z * .145 - t * .95) * .075 + sin(-x * .11 + z * .18 - t * 1.25) * .045 + sin(x * .045 - z * .085 - t * .65) * .04);
}

// Uçuşun hesabı (görüntüden bağımsız)
export class Flight {
  constructor() { this.s = this.v = this.t = this.side = this.drift = 0; this.trim = .7; this.pos = END.clone(); this.dir = new THREE.Vector3(); this.boat = new THREE.Vector3(); this.done = false; this.aim(); }
  get left() { return LAP - this.s; }
  aim() { COURSE.getPointAt(min(1, this.s / LAP), this.boat); COURSE.getTangentAt(min(1, this.s / LAP), this.dir); }
  update(dt, { up = 0, right = 0 } = {}) {
    if (this.done || !dt) return; this.t += dt;
    const want = this.t < 1.5 ? 0 : min(CRUISE, Math.sqrt(2 * 1.1 * max(0, this.left)) + .3);
    this.v += Math.max(-4 * dt, min(1.6 * dt, want - this.v)); this.s = min(LAP, this.s + this.v * dt); this.aim();
    const k = soft(3, 19, this.t) * soft(8, 150, this.left);
    this.trim = min(1, max(0, this.trim + up * dt * .28));
    this.drift += (right * 8 - this.side * .55 - this.drift * .9) * dt; this.side += this.drift * dt;
    const rope = mix(7, ROPE, k), high = mix(0, TOP, this.trim) * k, back = STERN + Math.sqrt(max(4, rope * rope - high * high));
    const d = COURSE.getTangentAt(max(0, this.s - back * .45) / LAP), q = soft(1.8, 8, this.t) * soft(2, 34, this.left), side = this.side * k;
    const goal = new THREE.Vector3(this.boat.x - d.x * back - d.z * side, SEA_Y + .1 + high, this.boat.z - d.z * back + d.x * side); // sağ = (-dz, dx)
    goal.lerpVectors(END, goal, q); if (q > 0 && q < 1) goal.y = max(goal.y, PIER.y + .15 * sin(q * PI));
    this.pos.lerp(goal, 1 - Math.exp(-dt * mix(6, 2.2, k)));
    this.wet = k > .5 && this.pos.y < SEA_Y + .55;
    if (this.left < .4) { this.done = true; this.pos.copy(END); }
  }
}

