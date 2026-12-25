// The hand that goes to a wall he passes and to the frame of a door. It leaves the rifle, meets the wall a little ahead of his shoulder,
// stays on that one spot while he passes and goes home. He sees the wall coming, so the hand sets off before he is there. What stops him altogether
// is a matter for Touch in stage/film; this one belongs to the body and is there in every scene.
import { clamp, mix, smooth } from '../players/maths.ts';
import type { Blocked } from './walk.ts';

/** Seconds: on the way there, on the way back, and until he does it again: beside a wall he only passes, and at one that pushes him along. On the wall it stays half a second and a little. */
const THERE = 0.25, BACK = 0.2, AGAIN = 2, PRESSED = 1.3;
/** Seconds the palm lies on one spot at most. It never slips along: when the arm is at its end it lets go, at a jog after a little more than a quarter of a second. */
const HOLDS = 0.42;
/** Metres from the middle of the body to a surface an arm reaches, and how far ahead of him the hand meets it and lets go again. */
const REACH = 0.74, MEETS = 0.5, LEAVES = -0.44;

export class WallHand {
  S: 'L' | 'R' = 'L'; state: 'free' | 'goes' | 'slides' | 'back' = 'free';
  /** 0 to 1: how much of the hand is at the wall. */
  k = 0;
  /** Where it touches: metres along the way he goes, and to the side. In the world: the place, and the way out of the wall. */
  ahead = 0; out = 0; readonly at = new Float32Array(3); readonly normal = new Float32Array(3); readonly way = new Float32Array(3);
  /** A wall on his right could be touched, but that hand holds the gun. */
  asksR = false;
  /** Radians the wall is turned against his way, more than 0 only where he comes to it slantwise; and in the world the way along it and the way into it. */
  private off = 0; private readonly along = new Float32Array(4);
  private lies(ux: number, uz: number, n: number, off: number) { const c = Math.cos(off), s = Math.sin(off), rx = -uz * n, rz = ux * n, a = this.along; a[0] = ux * c - rx * s; a[1] = uz * c - rz * s; a[2] = rx * c + ux * s; a[3] = rz * c + uz * s; }
  private t = 0; private rest = 0; private asks = 0; private from = 0; private slope = 0; private stuck = false;
  reset() { this.asksR = false; this.state = 'free'; this.k = 0; this.rest = 0; }
  /** Metres to the side from his middle to the first solid thing, or 9. */
  private side(b: Blocked, x: number, y: number, z: number, rx: number, rz: number, from: number, to: number) {
    for (let d = from; d <= to; d += 0.07) if (b(x + rx * d, y, z + rz * d, 0.03, 0.05)) { let a = d - 0.07, c = d; for (let i = 0; i < 4; i++) { const m = (a + c) / 2; if (b(x + rx * m, y, z + rz * m, 0.03, 0.05)) c = m; else a = m; } return c + 0.03; }
    return 9;
  }
  /** `may`: which hands are free for it. `high`: metres from his feet to where the hand goes. `pressed`: the wall pushes him along. `bare`: a wall one puts a hand on, no pane and no window frame. */
  step(dt: number, p: readonly number[], vx: number, vz: number, high: number, blocked: Blocked | undefined, mayL: boolean, mayR: boolean, pressed: boolean, holdsR = false, bare: (x: number, y: number, z: number) => boolean = () => true) {
    const v = Math.hypot(vx, vz), ux = vx / (v || 1), uz = vz / (v || 1), y = p[1] + high; this.t += dt; this.rest = Math.max(0, this.rest - dt);
    if (this.state === 'free') {
      this.k = 0; if (!blocked || this.rest > 0 || v < 0.7 || !(mayL || mayR || holdsR)) { this.asksR = false; return; } if ((this.asks += dt) < 0.05) return; this.asks = 0; const early = holdsR && !mayR; this.asksR = false;
      const on = v * (THERE + (early ? 0.1 : 0)) + MEETS, x = p[0] + ux * on, z = p[2] + uz * on; let best = 9, S: 'L' | 'R' = 'L';
      // Something stands on the way itself: a wall he runs into, or one he comes to slantwise. To that one the hand goes too, square to the wall.
      this.off = 0; if (pressed || blocked(x, y, z, 0.2, 0.1) || blocked(x + ux * 0.5, y, z + uz * 0.5, 0.2, 0.1)) {
        for (const s of ['L', 'R'] as const) { if (s === 'L' ? !mayL : !mayR && !early) continue; const n = s === 'R' ? 1 : -1; for (const o of [0.01, 0.35, 0.7, 1.05]) { this.lies(ux, uz, n, o); const [ax, az, rx, rz] = this.along, d = this.side(blocked, p[0] + ux * v * THERE + ax * MEETS, y, p[2] + uz * v * THERE + az * MEETS, rx, rz, 0.13, REACH); if (d < best - 0.03) { best = d; S = s; this.off = o; } } }
        if (this.off > 0.9) return; if (best <= REACH) { const n = S === 'R' ? 1 : -1; this.lies(ux, uz, n, this.off); }
      } else for (const s of ['L', 'R'] as const) { if (s === 'L' ? !mayL : !mayR && !early) continue; const n = s === 'R' ? 1 : -1, d = this.side(blocked, x, y, z, -uz * n, ux * n, 0.2, REACH); if (d < best - 0.03) { best = d; S = s; } }
      if (best > REACH) return;
      // Not on the edge of a frame, nor at the end of a wall: a hand's breadth before and behind the place it is the same wall.
      if (this.off === 0 && !pressed) { const n = S === 'R' ? 1 : -1; for (const d of [-0.2, 0.2]) if (Math.abs(this.side(blocked, x + ux * d, y, z + uz * d, -uz * n, ux * n, 0.13, REACH + 0.1) - best) > 0.05) return; }
      { const n = S === 'R' ? 1 : -1; if (!bare(x - uz * n * best, y, z + ux * n * best)) { this.rest = 0.3; return; } }
      if (S === 'R' && early) { this.asksR = true; return; } this.S = S; this.asksR = S === 'R'; this.state = 'goes'; this.t = 0; this.out = best; this.ahead = MEETS; this.slope = 0; this.stuck = false;
    }
    const n = this.S === 'R' ? 1 : -1, free = this.S === 'R' ? mayR : mayL;
    if (this.off > 0 && v > 0.45) {
      // He comes at the wall slantwise and is then pushed along it: the wall stays where it is, he turns.
      let o = clamp(Math.atan2((uz * this.along[0] - ux * this.along[1]) * n, ux * this.along[0] + uz * this.along[1]), 0.01, 1.15);
      if (blocked && this.state !== 'back') { const at = (q: number) => { this.lies(ux, uz, n, q); return this.side(blocked, p[0] + this.along[0] * this.ahead, y, p[2] + this.along[1] * this.ahead, this.along[2], this.along[3], 0.13, REACH + 0.1); }, d = at(o), a = at(o + 0.12), b = o > 0.12 ? at(o - 0.12) : 9; if (Math.min(a, b) < d - 0.004) o += a < b ? 0.08 : -0.08; }
      this.off = clamp(o, 0.01, 1.15);
    }
    this.lies(ux, uz, n, this.off); const [ax, az, rx, rz] = this.along;
    if (this.state !== 'back' && (!free || v < 0.45)) this.leave();
    if (this.state === 'goes') { this.k = clamp(this.t / THERE); if (blocked) { const d = this.side(blocked, p[0] + ax * this.ahead, y, p[2] + az * this.ahead, rx, rz, 0.13, REACH); if (d < 9) this.out += (d - this.out) * (1 - Math.exp(-30 * dt)); /* The wall ended or he turned away from it: no palm is held up to nothing. The place is where he will be when the hand is there. */ else { const on = this.ahead + v * Math.max(0, THERE - this.t); if (this.side(blocked, p[0] + ax * on, y, p[2] + az * on, rx, rz, 0.13, REACH + 0.07) === 9) this.leave(); } } if (this.k >= 1 && this.state === 'goes') { this.state = 'slides'; this.t = 0; } }
    else if (this.state === 'slides') {
      this.k = 1; this.ahead -= v * dt;
      if (blocked) {
        const get = (a: number) => this.side(blocked, p[0] + ax * a, y, p[2] + az * a, rx, rz, 0.13, REACH + 0.07), d = get(this.ahead);
        // Where the wall ends, at a corner or a door frame, the hand stays on the edge until he is past it.
        if (d > REACH + 0.07) this.stuck = true; else { this.stuck = false; const e = get(this.ahead + 0.1); this.slope += ((e > 1 ? 0 : clamp((e - d) / 0.1, -0.7, 0.7)) - this.slope) * (1 - Math.exp(-20 * dt)); this.out += (d - this.out) * (1 - Math.exp(-30 * dt)); }
      }
      if (this.ahead < LEAVES || this.t > HOLDS || this.stuck) this.leave();
    } else if (this.state === 'back') { this.k = this.from * (1 - clamp(this.t / BACK)); if (this.k <= 0) { this.state = 'free'; this.rest = pressed ? PRESSED : AGAIN; } }
    if (this.state !== 'back') {
      const l = Math.hypot(1, this.slope); this.normal[0] = (-rx + ax * this.slope) / l; this.normal[1] = 0; this.normal[2] = (-rz + az * this.slope) / l; this.way[0] = ax; this.way[1] = 0; this.way[2] = az;
    }
    // Coming home it stays beside him.
    const a = this.ahead + (this.stuck ? 0 : 0.14 * smooth(0.5, 0.32, this.out)), out = this.out - (this.state === 'back' ? 0.1 * (1 - this.k) : 0); this.at[0] = p[0] + ax * a + rx * out; this.at[1] = y; this.at[2] = p[2] + az * a + rz * out;
  }
  private leave() { this.asksR = false; this.state = 'back'; this.t = 0; this.from = this.k; }
  /** Radians he looks to it, left is positive: as it sets off, and no longer. In a door he looks past the frame into the room instead. */
  looks(door: number) { if (door) return door > 0 ? -0.3 : 0.3; return this.state === 'goes' || (this.state === 'slides' && this.t < 0.12) ? (this.S === 'L' ? 1 : -1) * 0.32 : 0; }
}
