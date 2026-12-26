export const X = -6.85, Z = -1.45, A = 1.42, B = .71, R = .03075;
const step = 1 / 240;

export class Carom {
  constructor() { this.reset(); }
  reset() {
    this.balls = [[-.71, .18], [-.71, 0], [.71, 0]].map(([x,z]) => ({ x,z,vx:0,vz:0 }));
    this.score = this.shots = this.hits = this.time = 0;
    this.moving = false;
    this.side = this.follow = 0;
  }
  shoot(angle, power, side = 0, follow = 0) {
    if (this.moving) return;
    this.knock?.('isteka', power);
    const ball = this.balls[0], speed = .35 + 4.65 * Math.min(1, Math.max(0, power));
    ball.vx = speed * Math.cos(angle);
    ball.vz = speed * Math.sin(angle);
    this.side = speed * side * .22;
    this.follow = follow * .38;
    this.shots++;
    this.hits = this.time = 0;
    this.moving = true;
  }
  update(dt) {
    if (!this.moving) return;
    this.time += dt;
    while (this.moving && this.time >= step) {
      this.time -= step;
      this.side *= 1 - .65 * step;
      this.follow *= 1 - .9 * step;
      for (const p of this.balls) {
        p.x += p.vx * step;
        p.z += p.vz * step;
        const speed = Math.hypot(p.vx,p.vz);
        if (speed) {
          const drag = Math.max(0, 1 - .36 * step / speed);
          p.vx *= drag;
          p.vz *= drag;
        }
      }
      // Resolve simultaneous contacts against cushions and adjacent balls.
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < 3; i++) {
          const p = this.balls[i];
          for (let j = i + 1; j < 3; j++) {
            const q = this.balls[j], dx = q.x-p.x, dz = q.z-p.z;
            const d = Math.hypot(dx,dz);
            if (d >= 2*R || !d) continue;
            const nx = dx/d, nz = dz/d, overlap = R-d/2;
            p.x -= nx*overlap; p.z -= nz*overlap;
            q.x += nx*overlap; q.z += nz*overlap;
            const impulse = .98*((p.vx-q.vx)*nx + (p.vz-q.vz)*nz);
            if (impulse <= 0) continue;
            this.knock?.('top', impulse / 3);
            p.vx -= impulse*nx; p.vz -= impulse*nz;
            q.vx += impulse*nx; q.vz += impulse*nz;
            if (i === 0) {
              // Transfer residual top/back spin along the contact normal.
              p.vx += impulse * this.follow * nx;
              p.vz += impulse * this.follow * nz;
              this.follow = 0;
              this.hits |= j;
            }
          }
          if (Math.abs(p.x) > A-R) {
            p.x = Math.sign(p.x)*(A-R);
            if (p.x*p.vx > 0) {
              this.knock?.('bant', Math.abs(p.vx) / 4);
              if (i === 0) p.vz += this.railSpin(p.vx);
              p.vx *= -.84;
            }
          }
          if (Math.abs(p.z) > B-R) {
            p.z = Math.sign(p.z)*(B-R);
            if (p.z*p.vz > 0) {
              this.knock?.('bant', Math.abs(p.vz) / 4);
              if (i === 0) p.vx -= this.railSpin(p.vz);
              p.vz *= -.84;
            }
          }
        }
      }
      this.moving = this.balls.some(p => p.vx || p.vz);
      if (!this.moving && this.hits === 3) this.score++;
    }
  }
  railSpin(normalSpeed) {
    const kick = Math.sign(normalSpeed * this.side) * Math.min(Math.abs(this.side), Math.abs(normalSpeed)*.35);
    this.side *= .45;
    this.follow = 0;
    return kick;
  }
}
