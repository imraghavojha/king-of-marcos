// The hand that goes to a wall he passes and to the frame of a door. It leaves the rifle, meets the wall a little ahead of his shoulder,
// slides back along it with him and goes home. He sees the wall coming, so the hand sets off before he is there. What stops him altogether
// is a matter for Touch in stage/film; this one belongs to the body and is there in every scene.
import { clamp, mix, smooth } from '../players/maths.ts';
import type { Blocked } from './walk.ts';

/** Seconds: on the way there, on the way back, and until he does it again: beside a wall he only passes, and at one that pushes him along. */
const THERE = 0.2, BACK = 0.3, AGAIN = 2, PRESSED = 0.55;
/** Metres from the middle of the body to a surface an arm reaches, and how far ahead of him the hand meets it and lets go again. */
const REACH = 0.74, MEETS = 0.38, LEAVES = -0.16;

export class WallHand {
  S: 'L' | 'R' = 'L'; state: 'free' | 'goes' | 'slides' | 'back' = 'free';
  /** 0 to 1: how much of the hand is at the wall. */
  k = 0;
  /** Where it touches: metres along the way he goes, and to the side. In the world: the place, and the way out of the wall. */
  ahead = 0; out = 0; readonly at = new Float32Array(3); readonly normal = new Float32Array(3); readonly way = new Float32Array(3);
  private t = 0; private rest = 0; private asks = 0; private from = 0; private slope = 0; private stuck = false;
  reset() { this.state = 'free'; this.k = 0; this.rest = 0; }
  /** Metres to the side from his middle to the first solid thing, or 9. */
  private side(b: Blocked, x: number, y: number, z: number, rx: number, rz: number, from: number, to: number) {
    for (let d = from; d <= to; d += 0.07) if (b(x + rx * d, y, z + rz * d, 0.03, 0.05)) { let a = d - 0.07, c = d; for (let i = 0; i < 4; i++) { const m = (a + c) / 2; if (b(x + rx * m, y, z + rz * m, 0.03, 0.05)) c = m; else a = m; } return c + 0.03; }
    return 9;
  }
  /** `may`: which hands are free for it. `high`: metres from his feet to where the hand goes. `pressed`: the wall pushes him along. */
  step(dt: number, p: readonly number[], vx: number, vz: number, high: number, blocked: Blocked | undefined, mayL: boolean, mayR: boolean, pressed: boolean) {
    const v = Math.hypot(vx, vz), ux = vx / (v || 1), uz = vz / (v || 1), y = p[1] + high; this.t += dt; this.rest = Math.max(0, this.rest - dt);
    if (this.state === 'free') {
      this.k = 0; if (!blocked || this.rest > 0 || v < 0.7 || !(mayL || mayR) || (this.asks += dt) < 0.05) return; this.asks = 0;
      const on = v * THERE + MEETS, x = p[0] + ux * on, z = p[2] + uz * on; let best = 9, S: 'L' | 'R' = 'L';
      // Nothing may stand on the way itself, or it is a wall he runs into.
      if (blocked(x, y, z, 0.12, 0.1)) return;
      for (const s of ['L', 'R'] as const) { if (s === 'L' ? !mayL : !mayR) continue; const n = s === 'R' ? 1 : -1, d = this.side(blocked, x, y, z, -uz * n, ux * n, 0.2, REACH); if (d < best - 0.03) { best = d; S = s; } }
      if (best > REACH) return; this.S = S; this.state = 'goes'; this.t = 0; this.out = best; this.ahead = MEETS; this.slope = 0; this.stuck = false;
    }
    const n = this.S === 'R' ? 1 : -1, rx = -uz * n, rz = ux * n, free = this.S === 'R' ? mayR : mayL;
    if (this.state !== 'back' && (!free || v < 0.45)) this.leave();
    if (this.state === 'goes') { this.k = clamp(this.t / THERE); if (blocked) { const d = this.side(blocked, p[0] + ux * this.ahead, y, p[2] + uz * this.ahead, rx, rz, 0.13, REACH); if (d < 9) this.out += (d - this.out) * (1 - Math.exp(-30 * dt)); } if (this.k >= 1) { this.state = 'slides'; this.t = 0; } }
    else if (this.state === 'slides') {
      this.k = 1; this.ahead -= (this.stuck ? v : mix(0.45, 0.95, smooth(1, 4, v))) * dt;
      if (blocked) {
        const get = (a: number) => this.side(blocked, p[0] + ux * a, y, p[2] + uz * a, rx, rz, 0.13, REACH + 0.07), d = get(this.ahead);
        // Where the wall ends, at a corner or a door frame, the hand stays on the edge until he is past it.
        if (d > REACH + 0.07) this.stuck = true; else { this.stuck = false; const e = get(this.ahead + 0.1); this.slope += ((e > 1 ? 0 : clamp((e - d) / 0.1, -0.7, 0.7)) - this.slope) * (1 - Math.exp(-20 * dt)); this.out += (d - this.out) * (1 - Math.exp(-30 * dt)); }
      }
      if (this.ahead < LEAVES || (this.stuck && this.ahead < -0.05)) this.leave();
    } else if (this.state === 'back') { this.k = this.from * (1 - clamp(this.t / BACK)); if (this.k <= 0) { this.state = 'free'; this.rest = pressed ? PRESSED : AGAIN; } }
    if (this.state !== 'back') {
      const l = Math.hypot(1, this.slope); this.normal[0] = (-rx + ux * this.slope) / l; this.normal[1] = 0; this.normal[2] = (-rz + uz * this.slope) / l; this.way[0] = ux; this.way[1] = 0; this.way[2] = uz;
    }
    // Coming home it stays beside him.
    const a = this.ahead + (this.stuck ? 0 : 0.14 * smooth(0.5, 0.32, this.out)), out = this.out - (this.state === 'back' ? 0.1 * (1 - this.k) : 0); this.at[0] = p[0] + ux * a + rx * out; this.at[1] = y; this.at[2] = p[2] + uz * a + rz * out;
  }
  private leave() { this.state = 'back'; this.t = 0; this.from = this.k; }
  /** Radians he looks to it, left is positive: as it sets off, and no longer. In a door he looks past the frame into the room instead. */
  looks(door: number) { if (door) return door > 0 ? -0.3 : 0.3; return this.state === 'goes' || (this.state === 'slides' && this.t < 0.12) ? (this.S === 'L' ? 1 : -1) * 0.32 : 0; }
}
