import * as THREE from 'three';
import { heightAt, inPool, POOL_WATER_Y, SEA_Y, BOUNDS } from '../world/layout.js';

const R = 0.28, TALL = 1.75, EYE = 1.65, CELL = 4;

// Çarpışma kutuları: hem duvar hem zemin görevi görür
export class Physics {
  constructor() { this.grid = new Map(); this.dynamic = []; } // dynamic: hareketli kutular (NPC)
  add(c) {
    for (let i = Math.floor(c.x0 / CELL); i <= Math.floor(c.x1 / CELL); i++)
      for (let j = Math.floor(c.z0 / CELL); j <= Math.floor(c.z1 / CELL); j++) {
        const k = i * 1000 + j; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(c);
      }
    return c;
  }
  *near(x, z, r) {
    for (const c of this.dynamic) if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) yield c;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
        const l = this.grid.get(i * 1000 + j); if (!l) continue;
        for (const c of l) if (!c.off && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) yield c;
      }
  }
  blocked(x, y, z, step) { for (const c of this.near(x, z, R)) if (c.y1 > y + step && c.y0 < y + TALL) return true; return false; }
  ground(x, y, z, step) { let g = heightAt(x, z); for (const c of this.near(x, z, R * .8)) if (c.y1 <= y + step && c.y1 > g) g = c.y1; return g; }
}

export class Player {
  constructor(camera, physics) {
    this.cam = camera; this.ph = physics; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.fly = false; this.swim = false; this.eyeY = 0; this.bob = 0; this.keys = new Set();
    this.seat=null; this.dive=0; this.stroke=0;
    camera.rotation.order = 'YXZ';
  }
  teleport(p) { this.seat=null; this.swim=false; this.dive=0; this.keys.clear(); this.pos.set(p.x, p.y, p.z); this.yaw = p.yaw ?? 0; this.pitch = p.pitch ?? 0; this.vel.set(0, 0, 0); this.eyeY = p.y; this.fly = !!p.fly; this.apply(0); }
  sit(seat) {
    this.standing=this.pos.clone();
    this.seat=seat;
    this.pos.set(seat.x,seat.y,seat.z);
    this.yaw=seat.yaw+Math.PI; this.pitch=-.12;
    this.vel.set(0,0,0); this.keys.clear();
    this.apply(0);
  }
  stand() {
    if(!this.seat) return;
    this.pos.copy(this.standing);
    this.seat=null;
    this.keys.clear();
    this.apply(0);
  }
  look(dx, dy) { this.yaw -= dx * .0021; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * .0021)); }
  update(dt) {
    if(this.seat) { this.apply(dt); return; }
    const k = this.keys, has = (...a) => a.some(c => k.has(c)) ? 1 : 0;
    const f = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), s = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft');
    const run = has('ShiftLeft', 'ShiftRight');
    const sp = this.fly ? (run ? 32 : 11) : this.swim ? (run ? 2.6 : 1.7) : (run ? 6.2 : 3.1);
    const len = Math.hypot(f, s) || 1, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    const wx = (-sn * f + cs * s) / len * sp, wz = (-cs * f - sn * s) / len * sp;
    const a = 1 - Math.exp(-dt * 12);
    this.vel.x += (wx - this.vel.x) * a; this.vel.z += (wz - this.vel.z) * a;
    if (this.fly) {
      this.swim=false; this.dive=0;
      const vy = (has('Space') - has('KeyC', 'ControlLeft')) * sp * .7 + Math.sin(this.pitch) * f * sp * .8;
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y = Math.max(-.5, Math.min(90, this.pos.y + vy * dt));
      this.clamp(); this.eyeY = this.pos.y; this.apply(0); return;
    }
    const n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .12));
    const step = this.swim ? 1.65 : .45;
    for (let i = 0; i < n; i++) {
      const nx = this.pos.x + this.vel.x * dt / n, nz = this.pos.z + this.vel.z * dt / n;
      const stuck = this.ph.blocked(this.pos.x, this.pos.y, this.pos.z, step);
      if (stuck || !this.ph.blocked(nx, this.pos.y, this.pos.z, step)) this.pos.x = nx; else this.vel.x = 0;
      if (stuck || !this.ph.blocked(this.pos.x, this.pos.y, nz, step)) this.pos.z = nz; else this.vel.z = 0;
    }
    this.clamp();
    const { x, z } = this.pos, g = this.ph.ground(x, this.pos.y, z, step);
    const wl = inPool(x, z) ? POOL_WATER_Y : heightAt(x, z) < SEA_Y ? SEA_Y : -99;
    this.swim = wl - g > 1.15 && this.pos.y < wl - .4;
    if (this.swim) {
      this.waterY=wl;
      const speed=Math.hypot(this.vel.x,this.vel.z);
      this.stroke+=dt*(1.6+speed*2);
      const depth=has('KeyC','ControlLeft')?Math.min(2.6,wl-g-.12):0;
      this.dive+=(depth-this.dive)*(1-Math.exp(-dt*4));
      const t = wl - 1.39 + Math.sin(this.stroke)*.045;
      this.vel.y = 0; this.pos.y += (Math.max(t, g) - this.pos.y) * (1 - Math.exp(-dt * 5));
    } else {
      this.dive=0;
      const on = this.pos.y <= g + .03;
      if (on && has('Space')) { this.vel.y = 4.4; this.pos.y = g + .04; }
      this.vel.y -= 13 * dt; this.pos.y += this.vel.y * dt;
      if (this.pos.y <= g || (on && this.vel.y <= 0 && this.pos.y - g < .3)) { this.pos.y = g; this.vel.y = 0; }
    }
    this.apply(dt);
  }
  clamp() { this.pos.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, this.pos.x)); this.pos.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, this.pos.z)); }
  apply(dt) {
    // basamaklarda yumuşak geçiş
    this.eyeY += (this.pos.y - this.eyeY) * (dt ? 1 - Math.exp(-dt * 14) : 1);
    if (Math.abs(this.eyeY - this.pos.y) > .8) this.eyeY = this.pos.y;
    const v = Math.hypot(this.vel.x, this.vel.z); if (!this.fly && !this.swim) this.bob += v * dt;
    const height=this.seat?this.seat.height+.78:EYE;
    const sway=this.swim?Math.sin(this.stroke*.5)*Math.min(1,v/2):0;
    const bob=this.swim?0:Math.sin(this.bob*4.2)*.018*Math.min(1,v/3);
    this.cam.position.set(this.pos.x,this.eyeY+height+bob-this.dive,this.pos.z);
    this.cam.rotation.set(this.pitch,this.yaw,sway*.025);
  }
}
