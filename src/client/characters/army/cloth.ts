// Cloth of somebody whose bones come from the processor: thrown, falling, lying. The same pendulums as in the pose shader (compute.ts, "Cloth bones are pendulums"), without which
// a skirt and a cloak were a stiff board that turned over with his back. Bones 32 to 35: skirt before, behind, left, right. 36 to 38: cloak from the neck down, one on the other.
import { Quaternion, Vector3 } from 'three/webgpu';

const FIRST = 32, MANY = 7, CLOAK = 4, DOWN = new Vector3(0, -1, 0), BACK = new Vector3(0, -1, 0.16).normalize();
/** Way out of his body for each piece of the skirt. */ const OUT = [new Vector3(0, 0, -1), new Vector3(0, 0, 1), new Vector3(-1, 0, 0), new Vector3(1, 0, 0)];
/** How far a skirt may be blown off his legs, and a cloak off his back. Radians. */ const LIFTS = 1.9;
/** A world without wind: the bench of the tests. */ const CALM = [0, 0, 0];
const anchor = new Vector3(), home = new Vector3(), next = new Vector3(), dir = new Vector3(), out = new Vector3(), leg = new Vector3(), axis = new Vector3(), v = new Vector3(), turn = new Quaternion(), NONE = new Quaternion();

export class Cloth {
  private readonly tip = Array.from({ length: MANY }, () => new Vector3()); private readonly speed = Array.from({ length: MANY }, () => new Vector3()); private readonly was = Array.from({ length: MANY }, () => new Vector3()); private readonly starts = new Array<boolean>(MANY).fill(false); private known = false;
  /** He is somebody else: what `Q` says of his cloth is how it hung until now. */
  forget() { this.known = false; }
  /** Turns the cloth bones in `P` and `Q`, which hold the rest of him. `loose`: 0 he stands, 1 he is thrown or lies, and nothing but the belt holds it. */
  step(rest: readonly Vector3[], parents: readonly number[], P: Vector3[], Q: Quaternion[], h: number, dt: number, loose: number, wind: ArrayLike<number> = CALM, floor?: (x: number, z: number, max: number) => number) {
    const fresh = !this.known, steps = fresh ? 1 : Math.min(4, Math.max(1, Math.round(dt * 60))), t = Math.min(dt, 0.07) / steps; this.known = true;
    for (let n = 0; n < steps; n++) for (let i = 0; i < MANY; i++) {
      const b = FIRST + i, a = parents[b], skirt = i < CLOAK, hang = skirt ? DOWN : BACK, down = (skirt ? 0.42 : 0.36) * h, tip = this.tip[i], speed = this.speed[i];
      anchor.subVectors(rest[b], rest[a]).multiplyScalar(h).applyQuaternion(Q[a]).add(P[a]); if (skirt) { this.along(P, Q, loose); home.copy(axis); } else home.copy(hang).applyQuaternion(Q[a]); home.multiplyScalar(down).add(anchor);
// The first picture is the one that was there: as he lay, or as the shader had him. From the second on the cloth moves, and it starts with the speed he has.
      if (fresh || tip.distanceToSquared(anchor) > 4) { tip.copy(hang).applyQuaternion(Q[b]).multiplyScalar(down).add(anchor); this.was[i].copy(anchor); this.starts[i] = true; continue; }
      if (this.starts[i]) { this.starts[i] = false; speed.subVectors(anchor, this.was[i]).divideScalar(dt || 1).clampLength(0, 14); }
      const back = (skirt ? 60 : 26) * (1 - 0.85 * loose), slow = Math.exp(-(skirt ? 4.35 : 2.76) * t);
      // The air holds it back: `wind` is how fast the air goes, a thrown man's cloth trails behind him.
      v.set(wind[0], wind[1], wind[2]).multiplyScalar(skirt ? 0.06 : 0.35); speed.sub(v).multiplyScalar(slow).add(v);
      next.subVectors(home, tip).multiplyScalar(back * t); speed.add(next); speed.y -= 9.8 * t; next.copy(tip).addScaledVector(speed, t);
      dir.subVectors(next, anchor).normalize(); this.clear(i, P, Q, loose); next.copy(anchor).addScaledVector(dir, down);
      if (floor && loose > 0) { const g = floor(next.x, next.z, anchor.y + 0.3) + 0.03; if (next.y < g) { next.y = g; dir.subVectors(next, anchor).normalize(); next.copy(anchor).addScaledVector(dir, down); } }
      speed.subVectors(next, tip).divideScalar(t || 1).clampLength(0, 14); tip.copy(next);
      P[b].copy(anchor); Q[b].setFromUnitVectors(v.copy(hang).applyQuaternion(Q[a]), dir).multiply(Q[a]);
    }
  }
  /** Into `axis`: straight down his body while he stands, with his thighs when he is thrown or lies. */
  private along(P: Vector3[], Q: Quaternion[], loose: number) { axis.copy(DOWN).applyQuaternion(Q[0]).multiplyScalar(1 - 0.65 * loose); for (const k of [20, 24]) axis.addScaledVector(leg.subVectors(P[k + 1], P[k]).normalize(), 0.325 * loose); axis.normalize(); }
  /** Keeps `dir` off his legs, or off his back: outside of them, and not blown over more than LIFTS. */
  private clear(i: number, P: Vector3[], Q: Quaternion[], loose: number) {
    if (i < CLOAK) {
      // The skirt is one piece: its four sides may sag, trail behind him and give way to a knee, but only so far from the way in which his thighs point together. Each for itself it was torn open.
      out.copy(OUT[i]).applyQuaternion(Q[0]); const long = v.copy(DOWN).applyQuaternion(Q[0]), of = (d: Vector3) => Math.atan2(d.dot(out), d.dot(long)), own = i === 2 ? 20 : i === 3 ? 24 : 0;
      let least = -9; for (const k of [20, 24]) if (!own || own === k) least = Math.max(least, of(leg.subVectors(P[k + 1], P[k]))); this.hold(of(dir), Math.max(-0.1, least * 0.6), LIFTS);
      this.along(P, Q, loose); const c = Math.acos(Math.max(-1, Math.min(1, dir.dot(axis)))), most = 0.35 + 0.2 * loose; if (c > most) { turn.setFromUnitVectors(axis, dir); dir.copy(axis).applyQuaternion(turn.slerp(NONE, 1 - most / c)); }
    } else {
      // A cloak lies on his back as it is, bent or not.
      out.set(0, 0, 1).applyQuaternion(Q[i === CLOAK ? 3 : 0]); const long = v.copy(DOWN).applyQuaternion(Q[i === CLOAK ? 3 : 0]); this.hold(Math.atan2(dir.dot(out), dir.dot(long)), -0.03, 0.6 + 1.3 * loose);
    }
  }
  /** Turns `dir` in the plane of `out` and `v`, which is straight down his body, so that its angle lies between the two. What hangs over on the wrong side goes back by the shorter way. */
  private hold(angle: number, from: number, to: number) {
    if (angle >= from && angle <= to) return; const low = Math.min(from, to), over = angle > to ? angle - to : angle + 2 * Math.PI - to, under = angle < low ? low - angle : low - angle + 2 * Math.PI, want = over < under ? to : low;
    const a = dir.dot(out), b = dir.dot(v), r = Math.hypot(a, b); dir.addScaledVector(out, Math.sin(want) * r - a).addScaledVector(v, Math.cos(want) * r - b).normalize();
  }
}
