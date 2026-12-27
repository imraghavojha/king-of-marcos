import { HANG, OFF, hands as REACH } from '../../../shared/stunts.ts';
import type { StuntKind } from '../../../shared/stunts.ts';
import type { ClimbPlane } from './climb-plane.ts';
import { B, BONES } from './data.ts';
import { clamp, ease, mix, qaxis, qblend, qeuler, qmul, qturn, rotate, smooth, type Flat } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';

// Bodies that hang, climb, squeeze through and are swept away. No clips: hands and feet hold real places on the wall, and the body hangs
// between them with its weight. Everything is in the body's frame: feet at 0, the wall in front at -OFF, the lip at HANG above.

type Side = 'L' | 'R';
const SIDES = ['L', 'R'] as const, q = new Float32Array(4), r = new Float32Array(4), v = new Float32Array(3);
/** Where a hand or a foot holds, along the wall and up, and where it is going. */
interface Hold { x: number; y: number; fx: number; fy: number; tx: number; ty: number; t: number; took: number; wait: number }
const newHold = (): Hold => ({ x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, took: 0.3, wait: 0 });
export interface StuntFrame {
  plane?: ClimbPlane;
  /** Signed distance to the lip in the player's z direction. */
  edge?: number;
  /** climb: the bar he braces himself against, both ends in the body's frame, and metres per second at which the floor carries him forwards. See `rail` in shared/course.ts. */ rail?: Flat; rush?: number; /** Which of the four he is: no two brace themselves alike. */ who?: number;
  /** Swept down a river: metres the water stands above his feet. 0 everywhere else. */ deep: number;
  /** swept: how the line carries him, see `as` in shared/course.ts. */ as?: 'rungs' | 'aloft';
  kind: StuntKind; /** Seconds in this state, and share of it that is over (0 when it has no end). */ time: number; part: number;
  /** Speed along the wall to his right, and upwards, metres per second. */ side: number; rise: number;
  /** One hand has a gun in it and is not free. */ armed: boolean; /** How much the lip rises per metre to his right. */ slope: number; /** 0 to 1: how far the free hand has gone to the pistol. */ out: number; /** Metres he went to his right along the lip since the last frame. */ shift: number; /** climb: how far the top still is above his feet. */ top: number; /** held, grip, lift: how far the one below has been pulled up, 0 to 1. */ up: number; /** Where he looks, from the body: left and up. */ look: number; lift: number;
}

/** Metres the middle of his two hands can be behind or ahead of him on the lip before they come along. */
const BEHIND = 0.45;
export class Stunts {
  /** Hands and wrists in the body frame, for the arm solver: a place, a turn, how closed the fist is, and where the elbow points. */
  readonly hands: Record<Side, { p: Flat; q: Flat; fist: number; /** How flat it lies against a wall. */ wall: number; on: number; pole: Flat }> = { L: { p: new Float32Array(3), q: new Float32Array(4), fist: 0, wall: 0, on: 0, pole: new Float32Array(3) }, R: { p: new Float32Array(3), q: new Float32Array(4), fist: 0, wall: 0, on: 0, pole: new Float32Array(3) } };
  /** Does this hand carry him right now? For the measuring tool. */
  holds(S: Side) { return this.hands[S].on > 0.99 && this.grips[S].t >= 1 && this.age > 0.35; }
  private age = 0;
  /** 0 to 1, how hard he works. For the face and the breath. */
  effort = 0;
  private readonly grips = { L: newHold(), R: newHold() }; private readonly toes = { L: newHold(), R: newHold() };
  private swing = 0; private swingV = 0; private twist = 0; private twistV = 0; private pull = 0; private last: Side = 'L'; private kind = ''; private search = 0; /** What the animator calls it when it uses hooked() or hauled() itself. */ note(kind: string) { if (kind !== this.kind) { this.begin(kind as StuntKind); } }

  begin(kind: StuntKind) {
    this.age = 0; for (const S of SIDES) { const h = this.hands[S], s = S === 'L' ? -1 : 1; h.on = 0; h.pole[0] = s * 0.75; h.pole[1] = -0.6; h.pole[2] = 0.3; }
    if (this.kind === '' || this.kind === 'leap') { this.swingV = kind === 'hang' ? 2.6 : 0; this.twistV = 0.8; }
    if (kind === 'hang' && this.kind !== 'pull') for (const S of SIDES) { const s = S === 'L' ? -1 : 1, g = this.grips[S], f = this.toes[S]; g.x = g.tx = s * 0.21; g.y = g.ty = 0; g.t = 1; f.x = f.tx = s * 0.11; f.y = f.ty = 0.12; f.t = 1; f.wait = 0.25 + (S === 'L' ? 0 : 0.2); }
    if (kind !== this.kind) this.hands.L.wall = this.hands.R.wall = 0; this.kind = kind;
  }
  end() { this.kind = ''; this.beam[3] = 0; }

  /** Moves the holds along: one hand after the other, and feet that scrape for something to stand on. */
  private walk(f: StuntFrame, dt: number) {
    const { grips, toes } = this, moving = Math.abs(f.side) > 0.08;
    for (const S of SIDES) for (const h of [grips[S], toes[S]]) { h.x -= f.shift; h.fx -= f.shift; h.tx -= f.shift; if (h.t < 1) { h.t = Math.min(1, h.t + dt / h.took); const u = smooth(0, 1, h.t); h.x = mix(h.fx, h.tx, u); h.y = mix(h.fy, h.ty, u); } else { h.x = h.tx; h.y = h.ty; } }
    // Between his hands hangs his body. Whoever is taken along faster than his hands go has them with him, both together (tests/characters/hang-moved.test.ts).
    const mid = (grips.L.x + grips.R.x) / 2, back = clamp(mid, -BEHIND, BEHIND) - mid; if (back) for (const S of SIDES) { const g = grips[S]; g.x += back; g.fx += back; g.tx += back; }
    if (moving) {
      const way = Math.sign(f.side), first: Side = way > 0 ? 'R' : 'L', order: Side[] = [first, first === 'L' ? 'R' : 'L'];
      if (!f.armed && grips.L.t >= 1 && grips.R.t >= 1) {
        const next = this.last === order[0] ? order[1] : order[0], s = next === 'L' ? -1 : 1, g = grips[next], want = s * 0.21 + way * 0.17;
        if ((want - g.x) * way > 0.12) { g.fx = g.x; g.fy = g.y; g.tx = want; g.ty = 0; g.t = 0; g.took = clamp(0.30 / (0.4 + Math.abs(f.side)), 0.16, 0.36); this.last = next; }
      }
    }
    this.search += dt;
    const lag = (S: Side) => Math.abs(toes[S].x - (S === 'L' ? -0.11 : 0.11)), feet: Side[] = lag('R') > lag('L') ? ['R', 'L'] : ['L', 'R'];
    for (const S of feet) {
      const h = toes[S], o = toes[S === 'L' ? 'R' : 'L'], s = S === 'L' ? -1 : 1, home = s * 0.11 + clamp(f.side * 0.12, -0.12, 0.12); h.wait -= dt * (moving ? 2.2 : 1);
      // A foot that has slipped or fallen behind looks for the next place. Now and then it does so for no reason but tiredness.
      if (h.t >= 1 && o.t >= 1 && (h.wait < 0 || Math.abs(h.x - home) > 0.2)) { h.fx = h.x; h.fy = h.y; h.tx = home + (Math.random() - 0.5) * 0.09; h.ty = 0.05 + Math.random() * 0.17 + (S === 'R' ? 0.06 : 0); h.t = 0; h.took = moving ? 0.17 : 0.3; h.wait = 1.4 + Math.random() * 3.2; }
    }
  }

  /** Hanging from the lip. The hips are pulled down and swing; the spine bows; the legs work against the wall. */
  hang(rig: Rig, pose: Pose, f: StuntFrame, dt: number) {
    this.age += dt; this.walk(f, dt); const w = 24;
    this.swingV += (-this.swing * w - this.swingV * 2.4) * dt; this.swing += this.swingV * dt; this.twistV += ((f.armed ? clamp((f.look > 0.7 ? f.look - Math.PI * 2 : f.look) * 0.55, -1.7, 0.2) : 0) * w - this.twist * w - this.twistV * 6) * dt; this.twist += this.twistV * dt;
    const hard = clamp(Math.abs(f.side) * 0.8 + (f.armed ? 0.5 : 0)); this.pull = ease(this.pull, 0.25 + hard * 0.4 + 0.1 * Math.sin(this.search * 1.9), 6, dt); this.effort = 0.35 + hard * 0.5;
    const mid = f.armed ? this.grips.L.x + 0.05 : (this.grips.L.x + this.grips.R.x) / 2;
    pose.root[0] = mid * 0.75 + Math.sin(this.search * 1.3) * 0.006; pose.root[1] = -0.055 + this.pull * 0.075; pose.root[2] = this.swing * 0.12 + 0.05 + 0.05 * clamp(Math.abs(this.twist));
    // Shoulders hang from the hands, hips swing below them.
    qeuler(q, 0, this.twist * 0.75, -0.10 - this.swing * 0.35, -mid * 0.5); pose.local.set(q, 0); qeuler(r, 0, this.twist * 0.2, 0.08 + this.swing * 0.15, mid * 0.3);
    for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4);
    rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) { const g = this.grips[S], up = g.t < 1 ? Math.sin(Math.PI * g.t) * 0.07 : 0; this.lay(rig, S, g.x, HANG + g.y + up + f.slope * g.x, -OFF, up > 0.01 ? 0.35 : 0.85); this.hands[S].on = S === 'R' ? 1 - f.out : 1; }
    this.weigh(rig, pose, dt, this.grips.L.t >= 1 || f.out > 0.5, this.grips.R.t >= 1 && f.out < 0.5, 0.985 - this.pull * 0.05);
    for (const S of SIDES) {
      const h = this.toes[S], s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, off = h.t < 1 ? Math.sin(Math.PI * h.t) * 0.09 : 0, free = clamp(Math.abs(this.swing) * 1.5);
      rig.joint(pose, foot - 2); rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, mix(h.x, s * 0.1, free), h.y + 0.05, -OFF + 0.17 + off + free * 0.1, s * 1 + this.twist * -0.5, 0.25, -0.45);
      // The ball of the foot presses on the wall, heel lower than the toe.
      qeuler(q, 0, -s * 0.2, 0.55 - off * 3, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
    }
  }

  /** His height is not a number but what his arms leave him: the body sinks until the arm that carries is stretched. A hand that lets go drops him a little. */
  private weigh(rig: Rig, pose: Pose, dt: number, left: boolean, right: boolean, stretch: number) {
    let want = -9; const L = (rig.length.upperL + rig.length.foreL) * stretch;
    for (const S of SIDES) { if (S === 'L' ? !left : !right) continue; const h = this.hands[S].p, u = S === 'L' ? B.upperarmL : B.upperarmR; for (let i = u - 1; i <= u; i++) rig.joint(pose, i); const x = h[0] - pose.p[u * 3], z = h[2] - pose.p[u * 3 + 2], flat = Math.min(L * L * 0.96, x * x + z * z); want = Math.max(want, h[1] - Math.sqrt(L * L - flat) - pose.p[u * 3 + 1] - 0.045); }
    if (want < -8) want = this.sunk - 0.05; this.sunk = this.age < 0.1 ? want : ease(this.sunk, want, want < this.sunk ? 9 : 16, dt); pose.root[1] += this.sunk; rig.solve(pose, 0, B.chest + 1);
  }
  private sunk = 0;

  /** Up and over: chin to the lip, elbow over it, chest down on it, one knee up, then the other foot. `part` runs 0 to 1. */
  pullUp(rig: Rig, pose: Pose, f: StuntFrame, high: number) {
    const u = f.part, heave = smooth(0, 0.42, u), over = smooth(0.38, 0.78, u), up = smooth(0.62, 1, u); this.effort = 1 - up * 0.6; this.swing *= 0.9;
    // `high` is how far the lip still is above his feet, `deep` how far in front of him. The simulation lifts him; the body only shows how.
    // He bends over the lip while his arms still draw him up, and straightens when the lift goes on. In the rest between the two heaves his body
    // stands still: any bend that began there took his hips 0.2 m and his head 0.4 m down again, below the edge.
    const bent = smooth(0.16, 0.5, u) * (1 - smooth(0.54, 1, u));
    const deep = f.edge ?? mix(-OFF, 0.5, smooth(0.45, 1, u)); pose.root[0] = Math.sin(u * Math.PI) * 0.05; pose.root[1] = -0.06 * (1 - heave) - 0.24 * bent; pose.root[2] = -0.10 * Math.sin(Math.PI * clamp(u * 1.4));
    const fold = -0.1 - 0.62 * bent; qeuler(q, 0, 0.16 * Math.sin(Math.PI * u), fold * 0.8, -0.12 * Math.sin(Math.PI * u * 2)); pose.local.set(q, 0); qeuler(r, 0, 0, fold * 0.22 + 0.1 * heave * (1 - over), 0); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, lead = S === 'R';
      // Push from a fixed spot, replant the trailing foot higher, then
      // bring the knee over before the sole bears his weight on the deck.
      const plant = lead ? 1.5 : mix(1.72, 1.06, smooth(0.09, 0.32, u));
      const step = lead ? smooth(0.39, 0.8, u) : smooth(0.66, 0.97, u);
      const y = high + mix(-plant, 0.09, step) + Math.sin(Math.PI * step) * (lead ? 0.14 : 0.10);
      const z = deep + mix(0.16, lead ? -0.29 : -0.12, smooth(0.68, 1, step));
      rig.joint(pose, foot - 2); rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, s * (0.11 + step * 0.03), y, z, s * (0.35 + 0.3 * Math.sin(Math.PI * step)), 0.3 + 0.9 * Math.sin(Math.PI * step), -1); qeuler(q, 0, -s * 0.12, mix(0.55, 0, step), 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      this.lay(rig, S, s * mix(0.21, 0.25, over), high, deep - 0.01, mix(0.85, 0.05, over)); this.hands[S].wall = over; this.hands[S].on = 1 - smooth(0.72, 0.95, u);
      if (f.kind === 'lift' && S === 'L') { const h = this.hands.L, [my, mz] = meet(u); qturn(h.q, 0, rig.forward.L, rig.fist.L, 0.02, mix(1, 0.15, over), mix(-0.05, -1, over), -0.6, 0, -0.8); h.p[0] = -0.02; h.p[1] = high + my; h.p[2] = deep - 0.02 + mz; h.fist = 0.6; h.on = 1 - smooth(0.61, 0.76, u); }
    }
  }

  /** From lip to lip: a push with both feet, a stretched body, arms that reach early and open hands. */
  leap(rig: Rig, pose: Pose, f: StuntFrame) {
    const u = f.part, reach = smooth(0.25, 0.8, u), coil = smooth(0.22, 0, u); this.effort = 0.9; this.swingV = 2.8; this.swing = -0.25;
    pose.root[0] = 0; pose.root[1] = -0.22 * coil; pose.root[2] = 0; qeuler(q, 0, clamp(f.side * 0.12, -0.5, 0.5), 0.25 * reach - 0.4 * coil, clamp(-f.side * 0.08, -0.35, 0.35)); pose.local.set(q, 0); qeuler(r, 0, 0, 0.12 * reach - 0.18 * coil, 0); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, trail = S === 'L' ? 0.16 : -0.02; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, s * 0.12, 0.22 + trail + coil * 0.2, mix(-OFF + 0.16, 0.28 + trail, smooth(0, 0.4, u)) - smooth(0.7, 1, u) * 0.4, s * 0.3, 0.2, -1); qeuler(q, 0, 0, mix(0.5, -0.7, smooth(0, 0.35, u)), 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      this.lay(rig, S, s * 0.2, mix(1.35, HANG + 0.03, reach), mix(-0.25, -OFF, reach), mix(0.5, 0.1, reach)); this.hands[S].on = 1;
    }
  }

  /** Hand over hand up a wall, a pipe or rubble: opposite hand and foot move together, and the hips go from side to side over the foot that carries. */
  climb(rig: Rig, pose: Pose, f: StuntFrame, dt: number) {
    if (f.rail) { this.brace(rig, pose, f, dt); return; }
    if (f.plane) { this.scramble(rig, pose, f, f.plane); return; }
    this.pull += f.rise * dt / 0.62; const beat = this.pull * Math.PI * 2, going = clamp(Math.abs(f.rise) / 0.4), sway = Math.sin(beat) * going; this.effort = 0.35 + going * 0.4 + (f.armed ? 0.2 : 0);
    pose.root[0] = sway * 0.05; pose.root[1] = 0.02 * Math.cos(beat * 2) * going; pose.root[2] = 0.02; qeuler(q, 0, sway * 0.12 + (f.armed ? 0.5 : 0), -0.05, sway * 0.08); pose.local.set(q, 0); qeuler(r, 0, -sway * 0.05, 0.02, -sway * 0.06); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      // A limb holds its place on the wall for more than half of the beat and then goes quickly to the next one.
      const s = S === 'L' ? -1 : 1, at = (o: number) => { const t = this.pull + o - Math.floor(this.pull + o), go = smooth(0.62, 1, t); return [mix(0.31 - t / 0.62 * 0.31, 0.31, go) - 0.155, Math.sin(Math.PI * clamp((t - 0.62) / 0.38))] as const; };
      const [fy, fl] = at(S === 'L' ? 0 : 0.5), [hy, hl] = at(S === 'L' ? 0.5 : 0), foot = S === 'L' ? B.footL : B.footR;
      rig.joint(pose, foot - 2); rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, s * 0.15, 0.34 + fy * going, -OFF + 0.15 + fl * 0.07 * going, s * 0.75, 0.45, -0.8); qeuler(q, 0, -s * 0.35, 0.3, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      const want = 1.66 + (S === 'L' ? 0.08 : -0.04) + hy * going, over = smooth(-0.05, 0.25, want - f.top); this.lay(rig, S, s * 0.22, Math.min(want, f.top + 0.02 + hl * 0.05), -OFF - 0.01 + hl * 0.08 * going * (1 - over) - over * 0.16, mix(0.75 - hl * 0.5, 0.05, over)); this.hands[S].pole[1] = mix(-0.6, 0.5, over * smooth(1.5, 1.1, f.top)); this.hands[S].on = S === 'R' ? 1 - f.out : 1;
    }
  }

  /** Work in the plane of the climb. +y runs uphill, +z away from the surface. Contact is
   * indexed by distance, so a pause, a reversal or motion of the whole piece can't advance a hand. */
  private scramble(rig: Rig, pose: Pose, f: StuntFrame, plane: ClimbPlane) {
    const { rotation, distance, gap } = plane, stride = 0.72, phase = distance / stride;
    const moving = smooth(0, 0.35, Math.abs(f.rise)), beat = 2 * Math.PI * phase, sway = Math.sin(beat) * moving;
    this.effort = 0.35 + moving * 0.4 + (f.armed ? 0.2 : 0);
    rotate(v, 0, rotation, 0, 0.045 * sway + 0.009 * Math.sin(f.time * 2), 0.77 + 0.02 * moving * Math.cos(2 * beat), 0.225 - gap);
    for (let i = 0; i < 3; i++) pose.root[i] = v[i] - rig.rest[i];
    qeuler(q, 0, sway * 0.13, -0.09, sway * 0.06); qmul(pose.local, 0, rotation, 0, q, 0);
    qeuler(q, 0, -sway * 0.075, 0.045, -sway * 0.04);
    for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(q, b * 4);
    rig.solve(pose, 0, B.chest + 1);

    // Diagonal pairs share a beat. Remain planted for 56%, then move to the next hold.
    for (const S of SIDES) {
      const sign = S === 'L' ? -1 : 1, t = phase + (S === 'L' ? 0 : 0.5), u = t - Math.floor(t);
      const step = smooth(0.56, 1, u), lift = Math.sin(Math.PI * step) * moving;
      const dy = stride * (0.28 - u + step), dx = plane.lateral(dy);
      const foot = B[`foot${S}`], other = S === 'L' ? 'R' : 'L', hand = this.hands[other];
      rotate(v, 0, rotation, 0, dx + sign * 0.205, 0.265 + dy, 0.0723 + lift * 0.024 - gap);
      rotate(r, 0, rotation, 0, sign, 0.32, -0.22);
      rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, v[0], v[1], v[2], r[0], r[1], r[2]);
      // Turn the toes out while keeping heel and ball on the same plane.
      qaxis(r, 0, 0, 0, 1, -sign * 1.1); qaxis(q, 0, 1, 0, 0, Math.PI / 2); qmul(q, 0, r, 0, q, 0);
      qmul(r, 0, rotation, 0, q, 0); rig.place(pose, foot, r, 0); rig.joint(pose, foot);
      qeuler(pose.local, (foot + 1) * 4, 0, 0, 0); rig.joint(pose, foot + 1);

      // Fingers uphill, open palm against the surface. Solve for the wrist behind that palm.
      qturn(q, 0, rig.forward[other], rig.fist[other], -sign * 0.16, 1, 0, sign, 0, 0);
      qmul(hand.q, 0, rotation, 0, q, 0);
      rotate(hand.p, 0, rotation, 0, dx - sign * 0.26, 1.46 + dy, lift * 0.024 - gap);
      const grip = rig.grip[other]; rotate(v, 0, hand.q, 0, grip[0], grip[1], grip[2]);
      for (let i = 0; i < 3; i++) hand.p[i] -= v[i];
      rotate(hand.pole, 0, rotation, 0, -sign * 0.8, -0.55, 0.35);
      hand.wall = 1; hand.fist = 0; hand.on = other === 'R' ? 1 - f.out : 1;
    }
  }

  private low = 0;
  /**
   * On a floor that runs away with him, at a rail. In his back: both hands behind him on it, hips against it. Beside him: that hand on it, the other arm out for balance. As low as his shin:
   * down on his haunches with the hand in the mesh. The faster it goes the lower he gets, chest forward, chin up, and each of them begins at another moment and stops at another depth.
   */
  private brace(rig: Rig, pose: Pose, f: StuntFrame, dt: number) {
    this.age += dt; this.search += dt; const b = f.rail!, who = (f.who ?? 0) & 3, t = this.search + who * 1.7, begins = [0.6, 2.2, 1.3, 2.9][who], much = [1, 0.7, 0.85, 1.1][who];
    this.low = ease(this.low, clamp(((f.rush ?? 0) - begins) / 3.6) * much, 5, dt); const k = this.low, dx = b[3] - b[0], dz = b[5] - b[2], long = Math.hypot(dx, dz) || 1, X = dx / long, Z = dz / long, off = -b[0] * Z + b[2] * X, nx = -Z * off, nz = X * off;
    const shin = b[1] < 0.75, behind = !shin && nz > Math.abs(nx) * 0.8, side = nx < 0 ? -1 : 1, shake = Math.sin(t * 13) * 0.006 * k; this.effort = 0.35 + k * 0.6;
    const drop = shin ? 0.40 + 0.12 * k : (behind ? 0.10 : 0.07) + 0.02 * who + 0.24 * k;
    pose.root[0] = Math.sin(t * 1.1) * 0.02 * (1 - k) + shake + (shin ? side * 0.08 : 0); pose.root[1] = -drop + Math.sin(t * 1.9) * 0.008; pose.root[2] = behind ? Math.min(0.16, nz - 0.2) : 0.06 + 0.06 * k;
    // Hips back, chest forward and up again from there: he looks at what comes.
    qeuler(q, 0, behind ? (who & 1 ? 0.12 : -0.10) : -side * 0.10, -0.10 - 0.22 * k - (shin ? 0.12 : 0), behind ? 0 : side * 0.07); pose.local.set(q, 0); qeuler(r, 0, behind ? 0 : -side * 0.05, 0.02 - 0.05 * k + Math.sin(t * 1.9) * 0.006, 0); for (const n of [B.spine1, B.spine2, B.chest]) pose.local.set(r, n * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, leads = behind ? (S === 'L') === !(who & 1) : s !== side, wide = 0.13 + 0.07 * k + (shin ? 0.04 : 0), z = leads ? -0.20 - 0.10 * k : 0.16 + 0.08 * k, heel = shin && !leads ? 0.07 : 0; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, s * wide, 0.09 + heel, z, s * 0.45, 0.3, -1); qeuler(q, 0, -s * 0.25, heel ? -0.45 : 0, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      const h = this.hands[S], holds = behind || s === side; h.wall = 0; h.pole[0] = s * 0.8; h.pole[1] = -0.4; h.pole[2] = behind ? 0.7 : 0.4;
      if (holds) {
        // The place on the bar that lies best for this arm, and never beyond its end.
        const want = behind ? s * (0.30 + 0.05 * who) * Math.sign(X || 1) : (-0.12 - 0.05 * who) * Math.sign(Z || 1), u = clamp(want - (b[0] * X + b[2] * Z), 0.05, long - 0.05) + (b[0] * X + b[2] * Z), x = nx + X * u, y = b[1] + (b[4] - b[1]) * clamp((u - (b[0] * X + b[2] * Z)) / long), z_ = nz + Z * u;
        // Palm on top. Fingers over it and down on the far side.
        const ox = nx / (Math.abs(off) || 1), oz = nz / (Math.abs(off) || 1); qturn(h.q, 0, rig.forward[S], rig.fist[S], ox * 0.8, 0.45, oz * 0.8, s * oz, 0, -s * ox);
        rotate(v, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); h.p[0] = x - v[0]; h.p[1] = y - v[1]; h.p[2] = z_ - v[2]; h.fist = 0.85;
      } else {
        // The free arm: loose at first, then out and up before what comes.
        const up = smooth(0.35, 1, k), low = shin ? 0.2 : 0; rotate(v, 0, pose.q, B.chest * 4, s * mix(0.30, 0.20, up), mix(-0.34 + low, 0.16, up) + Math.sin(t * 2.3) * 0.015, mix(-0.20, -0.34, up)); for (let n = 0; n < 3; n++) h.p[n] = pose.p[B.chest * 3 + n] + v[n];
        qturn(h.q, 0, rig.forward[S], rig.fist[S], -s * 0.35 * up, mix(-0.35, 0.85, up), mix(-0.9, -0.35, up), -s * mix(0.9, 0.8, up), mix(0.1, 0.1, up), 0); h.fist = 0.12;
      }
      h.on = S === 'R' ? 1 - f.out : 1;
    }
  }

  /** Sideways through a gap, chest to the wall: belly in, head turned the way he goes, palms feeling along ahead of him. */
  private squeeze(rig: Rig, pose: Pose, f: StuntFrame, metres: number, way: number) {
    const t = metres / 0.42 - Math.floor(metres / 0.42), open = t < 0.5 ? smooth(0, 0.5, t) : 1 - smooth(0.5, 1, t), breath = Math.sin(f.time * 2.1); this.effort = 0.45;
    pose.root[0] = way * (0.02 + open * 0.03); pose.root[1] = -0.05 - open * 0.03; pose.root[2] = 0.02; qeuler(q, 0, -way * 0.22, 0.03, -way * 0.05 * open); pose.local.set(q, 0); qeuler(r, 0, way * 0.04, 0.03 + breath * 0.006, way * 0.02); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, lead = s === way, foot = S === 'L' ? B.footL : B.footR, moves = lead ? t < 0.5 : t >= 0.5, up = moves ? Math.sin(Math.PI * ((t * 2) % 1)) * 0.05 : 0; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, way * (lead ? 0.12 + open * 0.17 : -0.13 + (1 - open) * 0.05), 0.085 + up, 0.03, s * 0.45, 0.1, -1); qeuler(q, 0, lead ? -way * 0.7 : -way * 0.1, 0, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      const h = this.hands[S]; qturn(h.q, 0, rig.forward[S], rig.fist[S], way * (lead ? 0.5 : -0.15), 0.85, -0.25, -s * 0.85, 0.3, 0); rotate(v, 0, pose.q, B.chest * 4, s * 0.1 + way * (lead ? 0.26 + open * 0.12 : -0.1 + open * 0.05), lead ? 0.02 : -0.12, -0.24); for (let k = 0; k < 3; k++) h.p[k] = pose.p[B.chest * 3 + k] + v[k]; h.fist = 0; h.wall = 1; h.on = 1; h.pole[1] = -1;
    }
  }

  /** Carried off by water or a crowd: he turns over and over, never the same way twice, arms and legs thrown out and drawn in again. */
  tumble(rig: Rig, pose: Pose, f: StuntFrame) {
    const t = f.time, n = (a: number, b: number) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 0.57 + b * 2.1) * 0.4; this.effort = 1; const roll = t * 4.1 + n(1.3, 0) * 0.7, tuck = 0.5 + 0.5 * n(3.1, 1);
    pose.root[0] = n(2.3, 2) * 0.12; pose.root[1] = -0.55 + n(2.9, 0) * 0.16; pose.root[2] = 0; qeuler(q, 0, n(1.7, 3) * 0.7 + t * 0.35, -1.25 + n(2.1, 4) * 0.45, n(1.9, 1) * 0.25); qaxis(r, 0, 0, 1, 0, roll); qmul(q, 0, q, 0, r, 0); pose.local.set(q, 0); qeuler(r, 0, n(2.7, 1) * 0.12, -0.24 * tuck + 0.1, n(2.2, 5) * 0.12); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, o = S === 'L' ? 0 : 2.4, thigh = S === 'L' ? B.thighL : B.thighR, foot = thigh + 2; qeuler(q, 0, s * 0.15, 0.5 * tuck + n(4.3, o) * 0.6, s * -0.12); pose.local.set(q, thigh * 4); qeuler(q, 0, 0, -0.35 - 0.6 * tuck - 0.3 * n(4.9, o + 1), 0); pose.local.set(q, (thigh + 1) * 4); qeuler(q, 0, 0, -0.3, 0); pose.local.set(q, foot * 4); rig.solve(pose, thigh, foot + 2);
      // Arms go up over the head to guard it, and out to catch at things.
      rotate(v, 0, pose.q, B.chest * 4, s * (0.34 + 0.14 * n(3.7, o)), 0.34 + 0.26 * n(3.3, o + 2), -0.24 + 0.2 * n(4.1, o)); for (let k = 0; k < 3; k++) this.hands[S].p[k] = pose.p[B.chest * 3 + k] + v[k]; qmul(this.hands[S].q, 0, pose.q, B.chest * 4, OUT[S], 0); this.hands[S].fist = 0.25; this.hands[S].on = 1;
    }
  }

  /** The beam he holds on to in the water, in the body's frame: height, how far behind him, how much it leans, and how much it is there. The stage draws it, carry.ts. */
  readonly beam = new Float32Array(4);
  private readonly over = { local: new Float32Array(BONES * 4), root: new Float32Array(3), L: new Float32Array(7), R: new Float32Array(7) };
  /**
   * Carried down a river: the blow turns him over, and then he comes up with both arms over a beam. Head, shoulders and arms are out of the water, the
   * legs trail. Every few seconds it closes over him, he comes up with his head thrown back, and now and then one hand is torn off and claws for it again.
   */
  private borne(rig: Rig, pose: Pose, f: StuntFrame) {
    const t = f.time, k = smooth(0.7, 1.25, t), o = this.over; if (k < 1) this.tumble(rig, pose, f); this.beam[3] = k; if (k === 0) return;
    if (k < 1) { o.local.set(pose.local); o.root.set(pose.root); for (const S of SIDES) { o[S].set(this.hands[S].p); o[S].set(this.hands[S].q, 3); } }
    const n = (a: number, b: number) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 0.57 + b * 2.1) * 0.4, c = (t / 3.3 + 0.62) % 1, sunk = smooth(0, 0.1, c) * (1 - smooth(0.2, 0.32, c)), gasp = smooth(0.2, 0.3, c) * (1 - smooth(0.45, 0.75, c)), h = Math.max(0.75, f.deep); this.effort = 1;
    pose.root[0] = n(1.9, 2) * 0.05; pose.root[1] = 0; pose.root[2] = 0; qeuler(q, 0, n(1.1, 3) * 0.2, -0.5 - 0.3 * sunk + 0.12 * gasp + n(2.3, 1) * 0.07, n(1.6, 4) * 0.2); pose.local.set(q, 0);
    qeuler(r, 0, n(1.3, 1) * 0.05, 0.05 + 0.06 * gasp - 0.06 * sunk, n(1.7, 5) * 0.05); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4);
    // He looks for the bank, for the others, and at what comes behind him.
    const looks = n(0.9, 0.4) * 0.75; qeuler(r, 0, looks * 0.5, 0.14 + 0.24 * gasp - 0.3 * sunk, 0); pose.local.set(r, B.neck * 4); pose.local.set(r, B.head * 4);
    rig.solve(pose, 0, B.chest + 1); pose.root[1] = h - 0.06 - 0.36 * sunk + 0.07 * gasp + n(2.6, 0) * 0.04 - pose.p[B.chest * 3 + 1]; rig.solve(pose, 0, B.chest + 1);
    this.beam[0] = h - 0.03 - 0.13 * sunk + n(2.2, 1) * 0.03; this.beam[1] = pose.p[B.chest * 3 + 2] - 0.4; this.beam[2] = n(1.5, 2) * 0.13;
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, phase = S === 'L' ? 0 : 2.6, thigh = S === 'L' ? B.thighL : B.thighR, w = ((t + (S === 'L' ? 1.1 : 3.4)) / 5.3) % 1, torn = smooth(0, 0.06, w) * (1 - smooth(0.16, 0.25, w)), hand = this.hands[S];
      qeuler(q, 0, s * 0.1, 0.1 + n(4.7, phase) * 0.45, s * -0.1); pose.local.set(q, thigh * 4); qeuler(q, 0, 0, -0.45 - 0.35 * n(4.9, phase + 1), 0); pose.local.set(q, (thigh + 1) * 4); qeuler(q, 0, 0, -0.6, 0); pose.local.set(q, (thigh + 2) * 4); rig.solve(pose, thigh, thigh + 4);
      // Palm down over the far side of the beam. Torn off it, it goes up and out.
      qturn(hand.q, 0, rig.forward[S], rig.fist[S], -s * 0.35, mix(-0.35, 0.7, torn), -0.85, -s * 0.9, 0, 0.35);
      hand.p[0] = mix(s * 0.25, s * 0.5, torn) + pose.root[0]; hand.p[1] = this.beam[0] + s * 0.25 * Math.sin(-this.beam[2]) + mix(0.12, 0.52, torn); hand.p[2] = this.beam[1] + mix(-0.03, -0.12, torn); hand.fist = mix(0.55, 0.05, torn); hand.on = 1; hand.pole[0] = s; hand.pole[1] = 0.15; hand.pole[2] = 0.35;
    }
    if (k === 1) return;
    for (let b = 0; b < BONES; b++) qblend(pose.local, b * 4, o.local, b * 4, pose.local, b * 4, k);
    for (let i = 0; i < 3; i++) pose.root[i] = mix(o.root[i], pose.root[i], k); rig.solve(pose, 0, B.toeR + 1);
    for (const S of SIDES) { const hand = this.hands[S]; for (let i = 0; i < 3; i++) hand.p[i] = mix(o[S][i], hand.p[i], k); qblend(hand.q, 0, o[S], 3, hand.q, 0, k); }
  }

  /**
   * On the hands of a running crowd, on his back, feet first: head and shoulders are the highest of him, one arm goes up and out for something to hold,
   * the other holds on to whoever is below. They pass him on: he rocks, and every few seconds a hand gives way under him and the next one catches him.
   */
  private aloft(rig: Rig, pose: Pose, f: StuntFrame) {
    const t = f.time, n = (a: number, b: number) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 0.57 + b * 2.1) * 0.4, up = smooth(0, 0.7, t); this.effort = 0.85;
    const c = (t / 2.9 + 0.35) % 1, sinks = smooth(0, 0.09, c) * (1 - smooth(0.14, 0.34, c)), roll = n(1.5, 1) * 0.3 + sinks * 0.35;
    pose.root[0] = n(1.7, 2) * 0.07; pose.root[1] = -0.46 * up - 0.5 * (1 - up) + n(5.3, 0) * 0.035 - sinks * 0.2; pose.root[2] = 0.1; qeuler(q, 0, n(0.8, 3) * 0.22, 0.98 + n(2.1, 4) * 0.08 + sinks * 0.14, 0); qaxis(r, 0, 0, 1, 0, roll); qmul(q, 0, q, 0, r, 0); pose.local.set(q, 0);
    qeuler(r, 0, n(1.3, 1) * 0.05, -0.1 + n(1.9, 5) * 0.03, n(1.6, 2) * 0.05); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4);
    // He keeps his head up and looks for the way out, and for whoever has him by the leg.
    qeuler(r, 0, n(0.9, 0.4) * 0.35, -0.22 + n(1.1, 2) * 0.1, 0); pose.local.set(r, B.neck * 4); pose.local.set(r, B.head * 4); rig.solve(pose, 0, B.head + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, o = S === 'L' ? 0 : 2.4, thigh = S === 'L' ? B.thighL : B.thighR, h = this.hands[S];
      qeuler(q, 0, s * 0.12, 0.42 + n(3.3, o) * 0.34, s * -0.16); pose.local.set(q, thigh * 4); qeuler(q, 0, 0, -0.75 - 0.4 * n(3.9, o + 1), 0); pose.local.set(q, (thigh + 1) * 4); qeuler(q, 0, 0, -0.35, 0); pose.local.set(q, (thigh + 2) * 4); rig.solve(pose, thigh, thigh + 4);
      // The right one up and open. The left one across him, at the wrist of the hand that has him by the coat.
      if (S === 'R') { rotate(v, 0, pose.q, B.chest * 4, 0.24 + 0.1 * n(2.3, 1), 0.3 + 0.1 * n(2.9, 3), -0.5 + 0.06 * n(3.1, 0)); qmul(h.q, 0, pose.q, B.chest * 4, OUT[S], 0); h.fist = 0.12 + 0.12 * n(2.7, 1); }
      else { rotate(v, 0, pose.q, B.chest * 4, -0.3 - 0.06 * sinks, -0.06 + 0.05 * n(2.1, 2), -0.16 - 0.2 * sinks); qmul(h.q, 0, pose.q, B.chest * 4, OUT[S], 0); h.fist = 0.7; }
      for (let k = 0; k < 3; k++) h.p[k] = pose.p[B.chest * 3 + k] + v[k]; h.on = 1; h.pole[0] = s; h.pole[1] = -0.3; h.pole[2] = 0.2;
    }
  }

  /** By one wrist from somebody's hand: the arm is a rope, the body turns under it, and the feet kick for the wall and miss. */
  dangle(rig: Rig, pose: Pose, f: StuntFrame, dt: number, /** The lip above his feet: less when he stands on something. */ lip: number) {
    this.age += dt; const [my, mz] = meet(0), high = (lip || HANG + REACH.ARM) + my;
    const w = 15; this.swingV += (-this.swing * w - this.swingV * 0.9) * dt; this.swing += this.swingV * dt; this.twistV += ((f.armed ? clamp(f.look, -1.2, 0.3) : 0.2) * 13 - this.twist * 13 - this.twistV * 2.6) * dt; this.twist += this.twistV * dt; this.search += dt; this.effort = 0.9; const kick = Math.sin(this.search * 5.1) * Math.exp(-(((this.search % 3.4) - 0.8) ** 2) * 2.2);
    pose.root[0] = 0.13 + this.swing * 0.16; pose.root[1] = -0.03; pose.root[2] = 0; qeuler(q, 0, this.twist, -0.03 + kick * 0.05, 0.16 + this.swing * 0.35); pose.local.set(q, 0); qeuler(r, 0, 0, 0.03, -0.07); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) { const s = S === 'L' ? -1 : 1, thigh = S === 'L' ? B.thighL : B.thighR, foot = thigh + 2; qeuler(q, 0, 0, 0.12 + s * 0.12 + kick * s * 0.55, -this.swing * 0.2); pose.local.set(q, thigh * 4); qeuler(q, 0, 0, -0.32 - s * 0.1 - Math.abs(kick) * 0.6, 0); pose.local.set(q, (thigh + 1) * 4); qeuler(q, 0, 0, -0.55, 0); pose.local.set(q, foot * 4); rig.solve(pose, thigh, foot + 2); }
    // Hand round wrist, both ways: his own fingers close on the other's forearm.
    const h = this.hands.L; qturn(h.q, 0, rig.forward.L, rig.fist.L, 0.02, 1, -0.05, -0.6, 0, -0.8); h.p[0] = -0.02; h.p[1] = high; h.p[2] = -OFF + mz; h.fist = 0.6; h.on = 1; h.pole[0] = -0.6; h.pole[2] = 0.2; this.weigh(rig, pose, dt, true, false, 0.985); this.legs(rig, pose, B.thighL, B.toeR + 1); this.hands.R.on = 0;
  }
  private legs(rig: Rig, pose: Pose, from: number, to: number) { rig.solve(pose, from, to); }

  /** The one who holds: flat on his front with his shoulders over the edge, one arm down, the other hand pressed on the floor. When it is time he
   *  gets his knees under him and leans back with his whole weight, and the other one comes up in front of him. `load` 0 to 1 is how hard it pulls. */
  grip(rig: Rig, pose: Pose, f: StuntFrame, load: number) {
    const u = f.up, rise = smooth(0.04, 0.72, u), shake = Math.sin(f.time * 23) * 0.004 * load * (1 - rise), [my, mz] = meet(u); this.effort = 0.7 + load * 0.3;
    // His feet already retreat with the simulation. His hips rock back
    // over the planted heel, then unload when the other man's knee lands.
    const edge = f.edge ?? -0.35, back = Math.max(0, -edge - 0.35), strain = Math.sin(Math.PI * rise);
    pose.root[0] = shake; pose.root[1] = mix(-0.80, -0.42, rise) + shake;
    pose.root[2] = mix(0.20, 0.05, rise) + 0.05 * strain; qeuler(q, 0, 0.1 * (1 - rise), mix(-1.47, 0.18, rise) + 0.11 * strain, 0); pose.local.set(q, 0); qeuler(r, 0, 0, mix(0.08, -0.16, rise), 0.03); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, thigh = S === 'L' ? B.thighL : B.thighR, foot = thigh + 2;
      // Flat out behind him, then one knee down and the other foot braced towards the edge.
      rig.joint(pose, thigh); rig.reach(pose, thigh, thigh + 1, foot, 'leg', S, s * mix(0.2, 0.17, rise), S === 'R' ? 0.09 : 0.1, S === 'R' ? 0.92 - back - 0.35 * rise : 1.07 - back + 0.36 * smooth(0.55, 0.86, u), s * mix(1, 0.5, rise), S === 'R' ? 0.8 * rise : -0.4, -0.3 - 0.7 * rise);
      qeuler(q, 0, -s * mix(0.5, 0.15, rise), S === 'R' ? mix(-1.2, 0.12, rise) : -1.1, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
    }
    const l = this.hands.L; qturn(l.q, 0, rig.forward.L, rig.fist.L, 0, mix(-1, -0.25, rise), mix(-0.1, -1, rise), 0.5, 0, -0.85); l.p[0] = -0.02; l.p[1] = my; l.p[2] = edge - mz; l.fist = 0.75; l.on = 1 - smooth(0.61, 0.76, u); l.pole[0] = -1; l.pole[1] = 0.2 - rise * 0.8; l.pole[2] = 0.2;
    // The other hand on the floor, and then on the friend's pack.
    const o = this.hands.R; qturn(o.q, 0, rig.forward.R, rig.fist.R, -0.3, mix(-0.12, -0.1, rise), -0.95, -0.95, 0, 0.3); o.p[0] = mix(0.32, 0.16, rise); o.p[1] = mix(0.05, my + 0.12, rise); o.p[2] = mix(-0.02, edge - mz - 0.02, rise); o.fist = 0.05 + rise * 0.5; o.on = 1 - f.out; o.pole[0] = 1; o.pole[1] = -0.3; o.pole[2] = 0.3;
  }

  /** The pose for whatever holds him. `high` is how far the lip still is above his feet, `metres` how far he has gone along his line. */
  show(kind: StuntKind, rig: Rig, pose: Pose, f: StuntFrame, dt: number, high: number, metres: number) {
    if (kind !== this.kind) this.begin(kind);
    if (kind === 'hang') this.hang(rig, pose, f, dt); else if (kind === 'pull' || kind === 'lift') this.pullUp(rig, pose, f, high); else if (kind === 'leap') this.leap(rig, pose, f); else if (kind === 'climb') this.climb(rig, pose, f, dt);
    else if (kind === 'squeeze') this.squeeze(rig, pose, f, metres, f.side < -0.05 ? -1 : 1); else if (kind === 'borne') this.tumble(rig, pose, f); else if (kind === 'swept') { if (f.as === 'rungs') this.climb(rig, pose, f, dt); else if (f.as === 'aloft') this.aloft(rig, pose, f); else if (f.deep > 0) this.borne(rig, pose, f); else this.tumble(rig, pose, f); } else if (kind === 'held') this.dangle(rig, pose, f, dt, high); else if (kind === 'grip') this.grip(rig, pose, f, clamp(f.time / 0.5));
  }

  private give = 0; private stumble = { L: 0, R: 0.5 }; private slack = 0;
  /** A tug at the rope with everything he has. */
  tug() { this.give = 1; }
  /** On a hookman's rope: he leans back against it, heels in the ground, and is dragged on all the same, a stumbling step at a time. `pull` is his speed towards the man. */
  hooked(rig: Rig, pose: Pose, f: StuntFrame, dt: number, pull: number) {
    this.age += dt; this.give = Math.max(0, this.give - dt * 3.2); this.slack = ease(this.slack, pull > 0.3 ? 1 : 0.35, 7, dt); const g = Math.sin(Math.PI * Math.min(1, this.give)), hard = this.slack, shake = Math.sin(this.age * 21) * 0.008 * hard; this.effort = 0.75 + g * 0.25;
    pose.root[0] = shake; pose.root[1] = -0.17 * hard - g * 0.05; pose.root[2] = 0.22 * hard + g * 0.10; qeuler(q, 0, 0.12 * Math.sin(this.age * 1.7), 0.30 * hard + g * 0.16, shake * 3); pose.local.set(q, 0); qeuler(r, 0, 0, -0.05 * hard - g * 0.05, 0); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      // The heels plough the ground. Now and then one foot is torn loose and stamps down again further ahead.
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, t = (this.stumble[S] = (this.stumble[S] + dt * (0.25 + pull * 0.42)) % 1), go = smooth(0.7, 1, t), z = mix(-0.40 + 0.34 * Math.min(1, t / 0.7), -0.40, go) * (0.55 + hard * 0.45), up = Math.sin(Math.PI * clamp((t - 0.7) / 0.3)) * 0.10; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, s * 0.17, 0.095 + up, z, s * 0.35, 0.3, -1); qeuler(q, 0, -s * 0.18, 0.24 * hard, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      // Fists round the rope in front of his chest, one behind the other.
      const h = this.hands[S], far = S === 'L' ? -0.44 : -0.29; qturn(h.q, 0, rig.forward[S], rig.fist[S], s * -0.75, 0.25, -0.6, 0, 0.35, S === 'L' ? -1 : -1); rotate(v, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); h.p[0] = shake - v[0]; h.p[1] = 1.2 - 0.05 * hard - v[1]; h.p[2] = far + g * 0.12 - v[2]; h.fist = 0.85; h.on = S === 'R' ? 1 - f.out : 1; h.pole[0] = s * 0.8; h.pole[1] = -0.6; h.pole[2] = 0.3;
    }
  }
  /** Dragged along on his back by the collar, head first: heels trail, one hand holds the arm that holds him, the other has the pistol. */
  hauled(rig: Rig, pose: Pose, f: StuntFrame, dt: number, pace: number) {
    this.age += dt; const bump = Math.sin(this.age * 9) * 0.012 * clamp(pace), roll = Math.sin(this.age * 2.3) * 0.07 * clamp(pace); this.effort = 0.55;
    pose.root[0] = 0; pose.root[1] = -0.835 + bump; pose.root[2] = 0.05; qeuler(q, 0, roll, 1.12, 0); pose.local.set(q, 0); qeuler(r, 0, 0, -0.13 - f.out * 0.05, 0); for (const b of [B.spine1, B.spine2, B.chest]) pose.local.set(r, b * 4); rig.solve(pose, 0, B.chest + 1);
    for (const S of SIDES) {
      const s = S === 'L' ? -1 : 1, foot = S === 'L' ? B.footL : B.footR, kick = S === 'R' ? Math.max(0, Math.sin(this.age * 1.9)) ** 3 * clamp(pace) : 0; rig.joint(pose, foot - 2);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, s * 0.15 + roll * 0.3, 0.09, -0.80 + kick * 0.24, s * 0.4, 1, -0.2); qeuler(q, 0, -s * 0.4, 0.95 - kick * 0.7, 0); rig.place(pose, foot, q, 0); rig.joint(pose, foot); rig.joint(pose, foot + 1);
      const h = this.hands[S]; if (S === 'L') { qturn(h.q, 0, rig.forward.L, rig.fist.L, 0.1, 0.8, 0.6, -1, 0, 0); rotate(v, 0, pose.q, B.chest * 4, -0.04, 0.17, -0.20); } else { qturn(h.q, 0, rig.forward.R, rig.fist.R, 0.5, -0.2, 0.85, 1, 0, 0); rotate(v, 0, pose.q, B.chest * 4, 0.05, -0.16, -0.17); }
      for (let k = 0; k < 3; k++) h.p[k] = pose.p[B.chest * 3 + k] + v[k]; h.fist = S === 'L' ? 0.5 : 0.1; h.on = S === 'R' ? 1 - f.out : 1; h.pole[0] = s; h.pole[1] = 0.1; h.pole[2] = 0;
    }
  }
  /** The hand that pulls somebody by the collar, which is at x, y, z in the body frame. */
  collar(rig: Rig, S: Side, x: number, y: number, z: number) { const h = this.hands[S], s = S === 'L' ? -1 : 1; qturn(h.q, 0, rig.forward[S], rig.fist[S], -s * 0.15, -0.85, -0.45, -s, 0, 0.1); rotate(v, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); h.p[0] = x - v[0]; h.p[1] = y - v[1]; h.p[2] = z - v[2]; h.fist = 0.95; h.pole[0] = s * 0.8; h.pole[1] = 0.1; h.pole[2] = 0.7; }

  /** Open hands on their way to a lip that is not reached yet. */
  reachFor(rig: Rig, S: Side, high: number, deep: number) { this.lay(rig, S, (S === 'L' ? -1 : 1) * 0.2, high, deep, 0.1); const p = this.hands[S].pole; p[0] = (S === 'L' ? -1 : 1) * 0.7; p[1] = -0.7; p[2] = 0; }

  /** A hand over an edge: palm on top, fingers down behind, wrist below. */
  private lay(rig: Rig, S: Side, x: number, y: number, z: number, fist: number) {
    const h = this.hands[S], s = S === 'L' ? -1 : 1; qturn(h.q, 0, rig.forward[S], rig.fist[S], 0, 0.72, -0.7, -s, 0, 0);
    // The middle of the fist lies on the lip; the wrist follows from it.
    rotate(v, 0, h.q, 0, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); h.p[0] = x - v[0]; h.p[1] = y - v[1]; h.p[2] = z - 0.02 - v[2]; h.fist = fist;
  }
}
/** Where the two hands meet: below the lip, and out from the wall. The one above lies 0.35 m behind the lip. */
const meet = (up: number): [y: number, out: number] => [mix(-0.36, 0.74, smooth(0, 0.79, up)), mix(0.12, -0.73, smooth(0.18, 0.92, up))];
/** A hand spread out from the chest, thumb up. */
const OUT: Record<Side, Flat> = { L: new Float32Array([0, 0, 0, 1]), R: new Float32Array([0, 0, 0, 1]) };
