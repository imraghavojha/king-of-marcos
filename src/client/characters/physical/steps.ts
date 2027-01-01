// Keeping one's feet. The weight is a stick on a point (linear inverted pendulum); the point is where the feet press on the ground and can only be
// inside of them. Where the weight will come to rest is the capture point, place + speed / W (Pratt, Carff, Drakunov, Goswami 2006). As long as that
// is over the feet he sways; when it leaves them, a foot goes to where it will be when that foot lands. How soon, how fast and how far are from
// studies of people who were pushed and from frames of the references: docs/references/physical-bodies.md.
import type { Ground } from './ground.ts';

export interface Foot {
  /** On the ground: middle of the sole, height of the floor there, and where it points. */
  x: number; y: number; z: number; yaw: number;
  planted: boolean;
  /** 0 to 1 on its way from `f` to `t`. */
  at: number; took: number; high: number; fx: number; fy: number; fz: number; fyaw: number; tx: number; ty: number; tz: number; tyaw: number;
  /** Shown: the sole now, and how far the heel is up, radians. */
  sx: number; sy: number; sz: number; syaw: number; heel: number;
  /** Where the animation has it. */
  hx: number; hz: number; hy: number; hyaw: number; up: boolean;
  /** He cannot put weight on it: 0 to 1. */
  bad: number;
}
const newFoot = (): Foot => ({ x: 0, y: 0, z: 0, yaw: 0, planted: true, at: 1, took: 0.3, high: 0.1, fx: 0, fy: 0, fz: 0, fyaw: 0, tx: 0, ty: 0, tz: 0, tyaw: 0, sx: 0, sy: 0, sz: 0, syaw: 0, heel: 0, hx: 0, hz: 0, hy: 0, hyaw: 0, up: false, bad: 0 });

/** Metres from the line between the feet to the edge that still carries. */
const EDGE = 0.075;
/** Seconds from a push to the foot leaving the ground, for somebody who did not expect it. */
export const REACT = 0.16;
const LONGEST = 0.82;
/** A drop beyond a step down is an edge. The simulation decides when he falls. */
export const STEP_DOWN = 0.55;
/** So many metres behind his weight a foot can no longer hold him. */
const LEAP = 0.5;
/** A push this fast, m/s, ends the quiet way home of a foot. */
const SHAKES = 0.8;
/** Seconds in which neither foot stands. */
const BOTH = 0;
/** Metres a second with which a foot comes down that was in the air when he stopped walking. */
const SETS = 1.6;
/** How little he likes to lift the foot that he needs to stand on: the one nearer to where his weight will be. */
const LOAD = 1;
const turn = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };

export class Steps {
  readonly feet = [newFoot(), newFoot()];
  /** Where the feet press. */
  px = 0; pz = 0;
  /** Metres by which the capture point is outside of the feet, and steps since the last push. */
  out = 0; count = 0;
  /** 0 to 1: how much he fights. */
  alarm = 0;
  /** A step that met something too high for it. The body stumbles over it. */
  tripped = false;
  /** Metres more that he puts up with before he steps, once it has gone quiet. */
  patience = 0;
  /** The game has him on his feet: no shoe goes down a hole. */ private holds = false;
  /** Which foot he favours this time when both would do. */
  private side = 0; private wait = 0; private homing = false;
  size = 1;
  /** The game has caught him: no foot comes down further than so many metres from the place where he will come to rest. */
  within = 9; private wx = 0; private wz = 0;

  /** From the places the animation has the feet in. */
  begin(size: number) {
    this.size = size; this.count = 0; this.alarm = 0; this.wait = 0; this.out = 0; this.tripped = this.homing = false;
    for (const f of this.feet) { f.x = f.sx = f.hx; f.z = f.sz = f.hz; f.y = f.sy = f.hy; f.yaw = f.syaw = f.hyaw; f.at = 1; f.heel = 0; f.bad = 0; f.planted = !f.up; }
    if (!this.feet[0].planted && !this.feet[1].planted) this.feet[0].planted = this.feet[1].planted = true;
    // A foot in the air when it begins finishes its step under him.
    for (const f of this.feet) if (!f.planted) this.go(f, f.hx, f.hz, f.hyaw, 0.2, 0.03, null, f.hy + 1);
  }
  /** The harder the push the sooner the foot: the leg is dragged along before he has thought of it. */
  startle(speed = 1, chance = 0.5) { if (this.homing && speed > SHAKES) { this.homing = false; for (const f of this.feet) if (f.at < 1) f.took = Math.max(0.16, f.took * 0.55); } /* a foot on its quiet way home is needed at once: else he waits for it while the game takes him along */ if (this.out < 0.02) this.wait = Math.max(0.05, REACT - Math.max(0, speed - 1.2) * 0.04 + (chance - 0.5) * 0.07); this.side = chance < 0.5 ? 0.09 : -0.09; }
  get moving() { return this.feet[0].at < 1 || this.feet[1].at < 1; }

  /** The foot that was in the air comes down where he will be, so much further on, instead of standing there at once. */
  lands(i: number, ahead: number, aside: number, yaw: number, ground: Ground, floor: number) { const f = this.feet[i]; this.beside(i, f.sx + ahead, f.sz + aside, yaw, 1); this.go(f, this.ax, this.az, yaw, 0.17, 0.04, ground, floor + 0.5); }
  private go(f: Foot, x: number, z: number, yaw: number, took: number, high: number, ground: Ground | null, max: number) {
    f.fx = f.sx; f.fy = f.sy; f.fz = f.sz; f.fyaw = f.syaw; f.tx = x; f.tz = z; f.tyaw = yaw; f.took = took; f.high = high; f.at = 0; f.planted = false;
    f.ty = ground ? ground.floor(x, z, max) : f.y; if (f.ty > max + 1) f.ty = f.y; // a cliff: its top is no place for a foot
  }

  /**
   * x z vx vz: the weight. rx rz rvx rvz: where the game has him and how that moves. Returns nothing; read px, pz for the force and the feet for the legs.
   * `keen` 0 to 1 is how much of himself he still has; `short` the share by which his steps miss, `most` metres the longest of them.
   */
  step(h: number, W: number, x: number, z: number, vx: number, vz: number, rx: number, rz: number, rvx: number, rvz: number, yaw: number, floor: number, keen: number, ground: Ground, short = 0, most = 9, stance?: { x: number; z: number; falls: boolean }) {
    this.most = most; this.holds = !stance?.falls;
    const [L, R] = this.feet, cx = x + vx / W, cz = z + vz / W, wx = rx + rvx / W, wz = rz + rvz / W; this.wx = wx; this.wz = wz;
    this.wait = Math.max(0, this.wait - h); this.tripped = false;
    for (const f of this.feet) {
      if (!stance?.falls) {
        const x = stance?.x ?? rx, z = stance?.z ?? rz;
        if (f.at < 1) {
          // A piece can break after take-off. Check again before putting weight on it.
          if (f.ty < floor - STEP_DOWN || (f.at + h / f.took >= 1 && ground.floor(f.tx, f.tz, floor + 0.6) < floor - STEP_DOWN)) this.shorten(f, x, z, ground, floor);
        } else if (f.planted && f.y < floor - STEP_DOWN) {
          // Coming out of a run, one shoe may already be beyond the lip.
          this.go(f, f.sx, f.sz, f.syaw, 0.16, 0.04, ground, floor + 0.5);
          this.shorten(f, x, z, ground, floor);
        }
      }
      if (f.at < 1) this.swing(f, h, ground, floor);
    }
    // It counts as standing from that moment, so it has to get there, and the other one waits for it. Else he hangs in the air between two steps.
    for (const f of this.feet) if (f.planted && f.sy > f.y) { f.sy = Math.max(f.y, f.sy - SETS * h); if (f.sy > f.y + 0.02) this.wait = Math.max(this.wait, 2 * h); }
    // Where he would like to press: beyond the capture point, seen from where he wants to be, which sends him back.
    let qx = cx + (cx - wx) * 0.55, qz = cz + (cz - wz) * 0.55;
    const both = L.planted && R.planted || this.homing && this.moving; if (L.planted && R.planted) this.homing = false;
    // In a leap neither stands. Then it is the one that comes down first.
    const bears = L.planted ? L : R.planted ? R : L.at > R.at ? L : R;
    if (!L.planted) { L.x = L.sx; L.z = L.sz; } if (!R.planted) { R.x = R.sx; R.z = R.sz; }
    if (both) {
      const lx = R.x - L.x, lz = R.z - L.z, d2 = lx * lx + lz * lz || 1e-6; let u = ((qx - L.x) * lx + (qz - L.z) * lz) / d2; const lo = L.bad * 0.75, hi = 1 - R.bad * 0.75; u = Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), u));
      this.edge(L.x + lx * u, L.z + lz * u, qx, qz);
    } else if (bears.planted) this.edge(bears.x, bears.z, qx, qz); else this.edge(bears.tx, bears.tz, qx, qz);
    // How far the capture point is outside of what carries him.
    let ox: number, oz: number;
    if (both) { const lx = R.x - L.x, lz = R.z - L.z, d2 = lx * lx + lz * lz || 1e-6, u = Math.max(0, Math.min(1, ((cx - L.x) * lx + (cz - L.z) * lz) / d2)); ox = cx - L.x - lx * u; oz = cz - L.z - lz * u; }
    else { ox = cx - (bears.planted ? bears.x : bears.tx); oz = cz - (bears.planted ? bears.z : bears.tz); }
    const far = Math.hypot(ox, oz); this.out = Math.max(0, far - EDGE);
    this.alarm += (Math.min(1, this.out * 3.2) - this.alarm) * Math.min(1, h * (this.out * 3.2 > this.alarm ? 14 : 2.6));
    // A foot in the air still looks for a better place, until shortly before it comes down.
    if (this.moving && !this.homing) for (let i = 0; i < 2; i++) { const f = this.feet[i]; if (f.at >= 0.62 || f.at < 0.08) continue; const left = f.took * (1 - f.at), grow = Math.exp(W * left) * (1 - short), l = far || 1; this.beside(i, this.px + (cx - this.px) * grow + ox / l * 0.05, this.pz + (cz - this.pz) * grow + oz / l * 0.05, yaw, keen); const k = Math.min(1, h * 9); f.tx += (this.ax - f.tx) * k; f.tz += (this.az - f.tz) * k; f.ty = ground.floor(f.tx, f.tz, floor + 0.5); }
    // Thrown forward faster than one leg can follow the other: the foot behind him leaves before the one in front is down. Else he would sink into a split.
    if (this.moving && !this.homing && (L.planted || R.planted)) {
      const i = L.planted ? 0 : 1, f = this.feet[i], o = this.feet[1 - i], v = Math.hypot(vx, vz) || 1, gone = ((x - f.x) * vx + (z - f.z) * vz) / v;
      if (v > 1.2 && gone > LEAP * this.size && o.took * (1 - o.at) < BOTH) { const took = Math.max(0.16, o.took * (1 - o.at) + 0.13), go = Math.min(0.55, v * 0.15); this.beside(i, o.tx + vx / v * go, o.tz + vz / v * go, yaw, keen); this.go(f, this.ax, this.az, f.yaw + turn(yaw - f.yaw) * 0.8, took, 0.1, ground, floor + 0.5); this.count++; }
    }
    if (this.moving || this.wait > 0) return;
    const speed = Math.hypot(vx - rvx, vz - rvz), dx = ox / (far || 1), dz = oz / (far || 1);
    if (this.out > 0.015 + this.patience) {
      // The foot that lands furthest along the way without crossing the other leg.
      const took = (0.30 - 0.12 * Math.min(1, this.out * 2)) * (1.25 - 0.25 * keen), grow = Math.exp(W * took) * (1 - short), rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
      let tx = this.px + (cx - this.px) * grow + dx * 0.05, tz = this.pz + (cz - this.pz) * grow + dz * 0.05;
      let best = this.feet[0], score = -1e9;
      for (let i = 0; i < 2; i++) {
        const f = this.feet[i], o = this.feet[1 - i], side = i ? 1 : -1, across = ((tx - o.x) * rightX + (tz - o.z) * rightZ) * side, behind = (o.x - f.x) * dx + (o.z - f.z) * dz;
        const s = Math.max(-0.15, Math.min(0.12, across)) * 2.6 + Math.max(-0.6, Math.min(0.6, behind)) - o.bad * 0.35 + side * this.side + LOAD * (Math.hypot(cx - f.x, cz - f.z) - Math.hypot(cx - o.x, cz - o.z)); if (s > score) { score = s; best = f; }
      }
      const i = best === L ? 0 : 1; this.beside(i, tx, tz, yaw, keen);
      this.go(best, this.ax, this.az, best.yaw + turn(yaw - best.yaw) * 0.8, took, (0.06 + 0.07 * Math.min(1, this.along)) * (1 - 0.7 * best.bad), ground, floor + 0.5); this.count++;
    } else if (speed < 0.3 && Math.hypot(cx - wx, cz - wz) < 0.16) {
      // Quiet again: the feet go home, one after the other.
      let f = L, far_ = 0; for (const g of this.feet) { const d = Math.hypot(g.hx - g.x, g.hz - g.z) + Math.abs(turn(g.hyaw - g.yaw)) * 0.18; if (d > far_) { far_ = d; f = g; } }
      if (far_ > 0.07) { this.homing = true; this.go(f, f.hx, f.hz, f.hyaw, 0.30 + Math.min(0.12, far_ * 0.3), 0.045 + far_ * 0.06, ground, floor + 0.5); }
    }
  }
  /** The place for foot `i` nearest to a wish: beside the other foot, never on it, and no further than a leg goes. When the way leads across, it passes in front or behind. */
  private ax = 0; private az = 0; private along = 0; private most = 9;
  private beside(i: number, tx: number, tz: number, yaw: number, keen: number) {
    const f = this.feet[i], o = this.feet[1 - i], side = i ? 1 : -1, rightX = Math.cos(yaw), rightZ = -Math.sin(yaw), across = ((tx - o.x) * rightX + (tz - o.z) * rightZ) * side;
    if (across < 0.13) { const along = (tx - o.x) * -Math.sin(yaw) + (tz - o.z) * -Math.cos(yaw); if (Math.abs(along) > 0.16 || across > -0.05) { tx += rightX * side * (0.13 - across) * 0.85; tz += rightZ * side * (0.13 - across) * 0.85; } else { const w = along < 0 ? -0.2 : 0.2; tx += -Math.sin(yaw) * w; tz += -Math.cos(yaw) * w; } }
    const l = this.along = Math.hypot(tx - o.x, tz - o.z), most = Math.min(this.most, LONGEST) * this.size * (1 - 0.45 * f.bad) * (0.6 + 0.4 * keen); if (l > most) { tx = o.x + (tx - o.x) * most / l; tz = o.z + (tz - o.z) * most / l; }
    const d = Math.hypot(tx - this.wx, tz - this.wz); if (d > this.within) { tx = this.wx + (tx - this.wx) * this.within / d; tz = this.wz + (tz - this.wz) * this.within / d; } this.ax = tx; this.az = tz;
  }
  /** On the way to rest: feet are where the animation wants them. */
  get home() { let d = 0; for (const f of this.feet) d = Math.max(d, f.at < 1 ? 1 : Math.hypot(f.hx - f.x, f.hz - f.z)); return d < 0.08; }

  private edge(mx: number, mz: number, qx: number, qz: number) { const x = qx - mx, z = qz - mz, l = Math.hypot(x, z), k = l > EDGE ? EDGE / l : 1; this.px = mx + x * k; this.pz = mz + z * k; }

  /** See Feet.goesWith: `at` says how far the floor moved at a place. */
  goesWith(at: (x: number, y: number, z: number) => ArrayLike<number>) { for (const f of this.feet) { const d = at(f.sx, f.sy, f.sz); f.x += d[0]; f.y += d[1]; f.z += d[2]; f.fx += d[0]; f.fy += d[1]; f.fz += d[2]; f.tx += d[0]; f.ty += d[1]; f.tz += d[2]; f.sx += d[0]; f.sy += d[1]; f.sz += d[2]; } }
  /** Shorten the stride towards his support until there is a real tread under it. */
  private shorten(f: Foot, x: number, z: number, ground: Ground, floor: number) {
    for (let i = 1; i <= 6; i++) {
      const tx = f.tx + (x - f.tx) * i / 6, tz = f.tz + (z - f.tz) * i / 6;
      const y = ground.floor(tx, tz, floor + 0.5);
      if (y < floor - STEP_DOWN || y > floor + 0.5) continue;
      f.tx = tx; f.tz = tz; f.ty = y;
      return;
    }
    // His own place is over the hole as well: the game holds him at the lip by the breadth of his feet. Then the nearest floor there is, and without any the height at which he stands.
    f.tx = x; f.tz = z; f.ty = floor;
    for (let i = 1; i <= 3; i++) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, tx = x + Math.sin(a) * i * 0.11, tz = z + Math.cos(a) * i * 0.11, y = ground.floor(tx, tz, floor + 0.5);
      if (y >= floor - STEP_DOWN && y <= floor + 0.5) { f.tx = tx; f.tz = tz; f.ty = y; return; }
    }
  }
  private swing(f: Foot, h: number, ground: Ground, floor: number) {
    f.at = Math.min(1, f.at + h / f.took); const t = f.at, u = t * t * (3 - 2 * t);
    f.sx = f.fx + (f.tx - f.fx) * u; f.sz = f.fz + (f.tz - f.fz) * u; f.syaw = f.fyaw + turn(f.tyaw - f.fyaw) * u;
    // Up early, down late: the toe has to come over whatever is in between.
    const under = ground.floor(f.sx, f.sz, floor + 0.6), base = f.fy + (f.ty - f.fy) * u; let y = base + f.high * Math.sin(Math.PI * Math.pow(t, 0.8));
    if (under > y - 0.005) {
      if (under - y > 0.07 && t < 0.85) { this.tripped = true; f.tx = f.sx; f.tz = f.sz; f.ty = Math.min(under, f.ty); f.at = Math.max(f.at, 0.85); }
      y = Math.max(y, Math.min(under, y + 0.07));
    }
    f.sy = y; f.heel = 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.3)) * (1 - t) * Math.min(1, Math.hypot(f.tx - f.fx, f.tz - f.fz) * 2.5);
    if (f.at >= 1) { f.planted = true; f.x = f.sx = f.tx; f.z = f.sz = f.tz; const on = ground.floor(f.tx, f.tz, floor + 0.6); f.y = f.sy = on > floor + 1.6 || (this.holds && on < floor - STEP_DOWN) ? f.ty : on; f.yaw = f.syaw = f.tyaw; f.heel = 0; }
  }
}
