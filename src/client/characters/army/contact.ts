import type { Man } from './march.ts';

// Visual contact stays within a fraction of the simulation's collision capsule.
// Camera-local grid, one-metre cells. Each pair is visited only once.
const side = 48;
export class Contact {
  private first = new Int32Array(side * side);
  private next = new Int32Array(3000);
  private list: Man[] = [];
  private x = 0;
  private z = 0;
  begin(x: number, z: number) {
    this.x = Math.floor(x) - 24;
    this.z = Math.floor(z) - 24;
    this.first.fill(-1);
    this.list.length = 0;
  }
  add(m: Man) {
    const p = m.alive ? m.position : m.chest;
    const x = Math.floor(p[0]) - this.x,
      z = Math.floor(p[2]) - this.z;
    if (x < 1 || x >= side - 1 || z < 1 || z >= side - 1) return;
    const cell = x + side * z,
      index = this.list.length;
    this.next[index] = this.first[cell];
    this.first[cell] = index;
    this.list.push(m);
    m.pressX = m.pressZ = m.pass = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        for (let k = this.first[cell + i + j * side]; k >= 0; k = this.next[k]) {
          if (k === index) continue;
          const other = this.list[k];
          if (!other.alive && !m.alive) continue;
          const q = other.alive ? other.position : other.chest;
          let dx = p[0] - q[0],
            dz = p[2] - q[2];
          const d2 = dx * dx + dz * dz;
          if (d2 > 0.81 || Math.abs(p[1] - q[1]) > (m.alive && other.alive ? 0.48 : 1.65)) continue;
          if (!m.alive || !other.alive) {
            const live = m.alive ? m : other;
            const dead = m.alive ? other : m;
            if (d2 < 0.45 && dead.physics && dead.dying && dead.chest[1] > live.position[1] + 0.46) {
              const kick = dead.dying;
              live.pressX += kick.vx * 0.055;
              live.pressZ += kick.vz * 0.055;
              if (live.trip <= 0) live.trip = 0.73;
            } else if (live.speed > 1.05 && d2 < 0.39 && live.trip <= 0) live.trip = 0.76;
            continue;
          }
          if (d2 < 0.00001) {
            dx = m.id < other.id ? -0.01 : 0.01;
            dz = 0;
          }
          const d = Math.sqrt(dx * dx + dz * dz),
            s = 0.29 * (m.outfit.look.girth + other.outfit.look.girth);
          const away = (Math.max(0, s - d) * 0.5) / d;
          m.pressX += dx * away;
          m.pressZ += dz * away;
          other.pressX -= dx * away;
          other.pressZ -= dz * away;
          const avoid = Math.min(0.72, (0.9 - d) * 1.75);
          const right = dx * Math.cos(m.yaw) - dz * Math.sin(m.yaw);
          if (Math.abs(m.pass) < avoid) m.pass = right > 0 ? avoid : -avoid;
          if (Math.abs(other.pass) < avoid) other.pass = right > 0 ? -avoid : avoid;
        }
      }
  }
  finish(dt: number) {
    const damping = Math.min(1, dt * 16);
    for (let i = 0; i < this.list.length; i++) {
      const m = this.list[i];
      if (!m.alive) continue;
      const f = 0.22 / Math.max(0.22, Math.hypot(m.pressX, m.pressZ));
      m.shiftX += (m.pressX * f - m.shiftX) * damping;
      m.shiftZ += (m.pressZ * f - m.shiftZ) * damping;
      m.squeeze += (m.pass - m.squeeze) * damping;
    }
  }
}

/** Damped angular joints, integrated in small steps. Recovery follows the authored pose. */
export class Recoil {
  head = 0;
  neckSpeed = 0;
  shoulder = 0;
  spin = 0;
  knee = 0;
  buckle = 0;
  arm = 0;
  armSpeed = 0;
  side = 1;
  active = 0;
  kick(part: string, impulse: number, side: number, back: number) {
    this.active = 0.73;
    this.side = side < 0 ? -1 : 1;
    const strength = Math.min(1.2, 0.48 + impulse * 0.16);
    this.neckSpeed = Math.sign(back || 1) * strength * (part === 'head' ? 23 : 7);
    this.spin = -this.side * strength * (part === 'arm' ? 16 : part === 'torso' ? 9 : 4);
    this.buckle = strength * (part === 'leg' ? 5.9 : 1.6);
    this.armSpeed = strength * (part === 'arm' ? 16 : 5);
  }
  advance(dt: number) {
    if (this.active <= 0) return;
    this.active -= dt;
    if (this.active <= 0) {
      this.head = this.shoulder = this.knee = this.arm = 0;
      return;
    }
    let left = dt;
    while (left > 0) {
      const h = Math.min(left, 1 / 90);
      left -= h;
      this.neckSpeed -= (this.head * 390 + this.neckSpeed * 22) * h;
      this.head += this.neckSpeed * h;
      this.spin -= (this.shoulder * 133 + this.spin * 14) * h;
      this.shoulder += this.spin * h;
      this.buckle -= (this.knee * 90 + this.buckle * 12) * h;
      this.knee = Math.max(0, this.knee + this.buckle * h);
      this.armSpeed -= (this.arm * 100 + this.armSpeed * 12) * h;
      this.arm += this.armSpeed * h;
    }
  }
}
