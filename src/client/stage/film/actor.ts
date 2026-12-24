import { B, BONES, FINGERS } from '../../characters/players/data.ts';
import type { Animator } from '../../characters/players/animator.ts';
import type { Rig } from '../../characters/players/skeleton.ts';
import { clamp, mix, qaxis, qblend, qeuler, qinvmul, qmul, qturn, rotate, smooth } from '../../characters/players/maths.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { drift, facing, number, point, type Facing, type Key } from './tracks.ts';

/** Where a hand is: in the scene, or carried along by the head or the chest. `aim` is the way the fingers and the thumb's side point. */
export interface HandKey { at: Vec3; aim: Facing; on?: 'head' | 'chest'; curl?: number; /** Which way the elbow points from the chest: out, up, back. Left out, it hangs. */ elbow?: Vec3 }
/**
 * A performance by a player's own body, in the scene's coordinates (metres, y up from the floor). Hands and feet are solved,
 * so a key says where they are and never how the arm bends.
 */
export interface Performance {
  hips: Key<Vec3>[];
  pelvis: Key<Facing>[];
  chest: Key<Facing>[];
  head: Key<Facing>[];
  /** Eyes in the head, radians: left, up. */
  eyes?: Key<Vec3>[];
  hands: { L: Key<HandKey>[]; R: Key<HandKey>[] };
  /** Ankles. */
  feet: { L: Key<Vec3>[]; R: Key<Vec3>[] };
  toes: Key<Facing>[];
  /** Which way the knees point. */
  knees?: Key<Vec3>[];
  /** Eyelids: 0 open, 1 shut. Left out, he blinks by himself. */
  lids?: Key<number>[];
  effort?: Key<number>[]; pain?: Key<number>[]; relief?: Key<number>[]; shout?: Key<number>[];
  /** 1: this performance. 0: the game's own animation. */
  weight: Key<number>[];
}
/** The scene's frame: where its origin is in the world, and its turn. */
export interface Place { origin: Vec3; yaw: number }

const Q = new Float32Array(4), Q1 = new Float32Array(4), Q2 = new Float32Array(4), Q3 = new Float32Array(4), Q4 = new Float32Array(4), V = new Float32Array(3), W = new Float32Array(3), P = new Float32Array(3);
const NONE = Float32Array.of(0, 0, 0, 1), UPWARD = Float32Array.of(0, 1, 0), SPAN = new Float32Array(3), before = new Float32Array(BONES * 4), rootBefore = new Float32Array(3);
type Side = 'L' | 'R';
const HANGS: Vec3 = [0.42, -0.85, 0.28], BEND = Float32Array.from(HANGS);

export class Actor {
  /** Middle of each closed hand and its turn, in the world, for whatever is held. */
  readonly grip = { L: { at: new Float32Array(3), q: new Float32Array(4) }, R: { at: new Float32Array(3), q: new Float32Array(4) } };
  /** Bones in the scene's frame, for the blanket. */
  readonly joints = new Float32Array(BONES * 3);
  weight = 0;

  play(show: Performance, t: number, place: Place, a: Animator, rig: Rig, stand: Vec3) {
    const { pose } = a, w = (this.weight = number(show.weight, t));
    if (w <= 0) return;
    before.set(pose.local); rootBefore.set(pose.root);
    // From the scene's frame to the frame the body is drawn in.
    const turn = place.yaw - a.yaw, c = Math.cos(-a.yaw), s = Math.sin(-a.yaw), pc = Math.cos(place.yaw), ps = Math.sin(place.yaw);
    qaxis(Q4, 0, 0, 1, 0, turn);
    const into = (p: ArrayLike<number>, out: Float32Array) => {
      const x = place.origin[0] + p[0] * pc + p[2] * ps - stand[0], z = place.origin[2] - p[0] * ps + p[2] * pc - stand[2];
      out[0] = x * c + z * s; out[1] = place.origin[1] + p[1] - stand[1]; out[2] = -x * s + z * c;
    };
    const breath = Math.sin(t * 1.5) * 0.011;

    // ---- trunk
    into(point(show.hips, t), P);
    for (let k = 0; k < 3; k++) pose.root[k] = P[k] - rig.rest[k];
    facing(Q, show.pelvis, t); qmul(Q, 0, Q4, 0, Q, 0); pose.local.set(Q, 0); rig.solve(pose, 0, 1);
    facing(Q1, show.chest, t); qeuler(Q2, 0, drift(t, 1) * 0.012, breath + drift(t, 2) * 0.012, 0); qmul(Q1, 0, Q1, 0, Q2, 0); qmul(Q1, 0, Q4, 0, Q1, 0);
    for (const [bone, share] of [[B.spine1, 0.34], [B.spine2, 0.68], [B.chest, 1]]) { qblend(Q2, 0, Q, 0, Q1, 0, share); rig.joint(pose, bone); rig.place(pose, bone, Q2, 0); rig.joint(pose, bone); }
    facing(Q2, show.head, t); qeuler(Q3, 0, drift(t, 3) * 0.03, drift(t, 4) * 0.02, drift(t, 5) * 0.015); qmul(Q2, 0, Q2, 0, Q3, 0); qmul(Q2, 0, Q4, 0, Q2, 0);
    qblend(Q3, 0, Q1, 0, Q2, 0, 0.45); rig.joint(pose, B.neck); rig.place(pose, B.neck, Q3, 0); rig.joint(pose, B.neck);
    rig.joint(pose, B.head); rig.place(pose, B.head, Q2, 0); rig.joint(pose, B.head);
    const eyes = show.eyes ? point(show.eyes, t) : [0, 0, 0];
    qeuler(pose.local, B.eyeL * 4, eyes[0] + dart(t) * 0.05, eyes[1] + dart(t + 40) * 0.02, 0); pose.local.copyWithin(B.eyeR * 4, B.eyeL * 4, B.eyeL * 4 + 4);

    // ---- legs
    const knees = show.knees ? point(show.knees, t) : null;
    for (const S of ['L', 'R'] as const) {
      const thigh = B[`thigh${S}`], out = S === 'L' ? -1 : 1;
      rig.joint(pose, thigh); into(point(show.feet[S], t), P);
      if (knees) { V.set(knees); rotate(V, 0, Q4, 0, V[0], V[1], V[2]); } else rotate(V, 0, pose.q, 0, out * 0.12, 0.25, -1);
      rig.reach(pose, thigh, thigh + 1, thigh + 2, 'leg', S, P[0], P[1], P[2], V[0], V[1], V[2]);
      facing(Q, show.toes, t); qeuler(Q1, 0, -out * 0.14, 0, 0); qmul(Q, 0, Q, 0, Q1, 0); qmul(Q, 0, Q4, 0, Q, 0);
      rig.place(pose, thigh + 2, Q, 0); rig.joint(pose, thigh + 2); rig.joint(pose, thigh + 3); rig.place(pose, thigh + 3, Q, 0); rig.joint(pose, thigh + 3);
    }

    // ---- arms
    for (const S of ['L', 'R'] as const) this.arm(show.hands[S], t, S, a, rig, into);
    if (w < 1) {
      for (let i = 0; i < BONES * 4; i += 4) qblend(pose.local, i, before, i, pose.local, i, w);
      for (let k = 0; k < 3; k++) pose.root[k] = mix(rootBefore[k], pose.root[k], w);
    }
    rig.solve(pose);

    // ---- face and folds
    const f = a.face, on = (keys: Key<number>[] | undefined, fallback: number) => mix(fallback, keys ? number(keys, t) : 0, w);
    if (show.lids) f[0] = mix(f[0], Math.max(number(show.lids, t), f[0] * 0.9), w);
    f[1] = on(show.effort, f[1]); f[2] = on(show.pain, f[2]); f[3] = on(show.shout, f[3]); f[4] = on(show.relief, f[4]);
    const far = (i: number, j: number) => Math.hypot(pose.p[i * 3] - pose.p[j * 3], pose.p[i * 3 + 1] - pose.p[j * 3 + 1], pose.p[i * 3 + 2] - pose.p[j * 3 + 2]);
    a.folds[0] = clamp((0.472 - (far(B.upperarmL, B.handL) + far(B.upperarmR, B.handR)) / 2) / 0.12); a.folds[3] = 0;
    a.folds[1] = clamp((0.865 - far(B.thighL, B.footL)) / 0.28); a.folds[2] = clamp((0.865 - far(B.thighR, B.footR)) / 0.28);
    [[B.upperarmL, B.forearmL], [B.upperarmR, B.forearmR], [B.thighL, B.calfL], [B.thighR, B.calfR]].forEach(([p, q], i) => { qinvmul(Q, 0, pose.q, p * 4, pose.q, q * 4); a.bends[i] = clamp(Math.acos(clamp(Math.abs(Q[3]), 0, 1)) * 2 / 2.2); });

    // ---- what others need to know: where the hands and the limbs are
    const wc = Math.cos(a.yaw), ws = Math.sin(a.yaw);
    for (const S of ['L', 'R'] as const) {
      const hand = B[`hand${S}`], g = this.grip[S], m = rig.grip[S]; rotate(V, 0, pose.q, hand * 4, m[0], m[1], m[2]);
      const x = pose.p[hand * 3] + V[0], y = pose.p[hand * 3 + 1] + V[1], z = pose.p[hand * 3 + 2] + V[2];
      g.at[0] = stand[0] + x * wc + z * ws; g.at[1] = stand[1] + y; g.at[2] = stand[2] - x * ws + z * wc;
      // The hand's own axes: x to the palm, y to the fingertips, z to the thumb.
      qaxis(Q, 0, 0, 1, 0, a.yaw); qmul(Q, 0, Q, 0, pose.q, hand * 4); g.q.set(Q);
    }
    for (let i = 0; i < 28; i++) {
      const x = pose.p[i * 3], z = pose.p[i * 3 + 2], gx = stand[0] + x * wc + z * ws - place.origin[0], gz = stand[2] - x * ws + z * wc - place.origin[2];
      this.joints[i * 3] = gx * pc - gz * ps; this.joints[i * 3 + 1] = stand[1] + pose.p[i * 3 + 1] - place.origin[1]; this.joints[i * 3 + 2] = gx * ps + gz * pc;
    }
  }

  /** Lays one hand of the game's own animation on something. `at` and `normal` are in the world, `stand` is where the body stands, `k` how far the hand has come. */
  touch(a: Animator, rig: Rig, stand: Vec3, S: Side, at: Vec3, normal: Vec3, along: Vec3, k: number, t: number) {
    const { pose } = a, c = Math.cos(-a.yaw), s = Math.sin(-a.yaw), hand = B[`hand${S}`], sgn = S === 'R' ? 1 : -1, flat = (v: Vec3): Vec3 => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
    const n = flat(normal), f = flat(along), p = flat([at[0] - stand[0], at[1] - stand[1], at[2] - stand[2]]);
    // The palm faces the surface, so the thumb's side follows from the way the fingers point.
    const thumb: Vec3 = [(n[1] * f[2] - n[2] * f[1]) * -sgn, (n[2] * f[0] - n[0] * f[2]) * -sgn, (n[0] * f[1] - n[1] * f[0]) * -sgn];
    qturn(Q1, 0, rig.forward[S], rig.fist[S], f[0] - n[0] * 0.12, f[1] - n[1] * 0.12, f[2] - n[2] * 0.12, ...thumb); qblend(Q, 0, pose.q, hand * 4, Q1, 0, k);
    // The wrist is a hand's length behind the fingertips and a little off the surface. On its way it swings out, not through the body.
    const w = [p[0] - f[0] * 0.1 + n[0] * 0.035, p[1] - f[1] * 0.1 + n[1] * 0.035, p[2] - f[2] * 0.1 + n[2] * 0.035], h = hand * 3; BEND.set(HANGS); const arc = Math.sin(Math.PI * k) * 0.05;
    this.solve(S, a, rig, t, mix(pose.p[h], w[0], k) + n[0] * arc, mix(pose.p[h + 1], w[1], k), mix(pose.p[h + 2], w[2], k) + n[2] * arc, mix(0.7, 0.16, k));
    // The first finger bones have low numbers and hang from the hand too.
    rig.solve(pose, B.fingAL, B.clavR); rig.solve(pose, B.fingAR, B.thighL); rig.solve(pose, 28, BONES);
  }

  /** One key of a hand in body space: wrist to `P`, turn to `out`. */
  private hold(key: HandKey, S: Side, a: Animator, rig: Rig, into: (p: ArrayLike<number>, out: Float32Array) => void, at: Float32Array, out: Float32Array) {
    const { pose } = a; qturn(out, 0, rig.forward[S], rig.fist[S], ...key.aim[0], ...key.aim[1]);
    if (key.on) { const b = B[key.on]; rotate(at, 0, pose.q, b * 4, ...key.at); for (let k = 0; k < 3; k++) at[k] += pose.p[b * 3 + k]; qmul(out, 0, pose.q, b * 4, out, 0); }
    else { into(key.at, at); qmul(out, 0, Q4, 0, out, 0); }
  }
  private arm(keys: Key<HandKey>[], t: number, S: Side, a: Animator, rig: Rig, into: (p: ArrayLike<number>, out: Float32Array) => void) {
    let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
    const one = keys[i], two = keys[i + 1] ?? one, u = one === two ? 0 : smooth(0, 1, (t - one[0]) / (two[0] - one[0]));
    this.hold(one[1], S, a, rig, into, V, Q); this.hold(two[1], S, a, rig, into, W, Q1);
    qblend(Q, 0, Q, 0, Q1, 0, u); const curl = mix(one[1].curl ?? 0.6, two[1].curl ?? 0.6, u);
    const n = S === 'R' ? 9 : 7, e = one[1].elbow ?? HANGS, g = two[1].elbow ?? HANGS; for (let k = 0; k < 3; k++) BEND[k] = mix(e[k], g[k], u);
    this.solve(S, a, rig, t, mix(V[0], W[0], u) + drift(t, n) * 0.0025, mix(V[1], W[1], u) + drift(t, n + 3) * 0.0025, mix(V[2], W[2], u), curl);
  }
  /** Brings a wrist to a point in body space with the hand turned as in `Q`. */
  private solve(S: Side, a: Animator, rig: Rig, t: number, x: number, y: number, z: number, curl: number) {
    const { pose } = a, sgn = S === 'R' ? 1 : -1, clav = B[`clav${S}`], upper = B[`upperarm${S}`], fore = B[`forearm${S}`], hand = B[`hand${S}`];
    // The shoulder blade follows a far reach.
    rig.joint(pose, clav); rig.joint(pose, upper);
    let rx = x - pose.p[upper * 3], ry = y - pose.p[upper * 3 + 1], rz = z - pose.p[upper * 3 + 2]; const far = Math.hypot(rx, ry, rz) || 1, k = smooth(0.32, 0.56, far) * 0.055 + 0.01; rx /= far; ry /= far; rz /= far;
    for (let n = 0; n < 3; n++) SPAN[n] = pose.p[upper * 3 + n] - pose.p[clav * 3 + n];
    qturn(Q1, 0, SPAN, UPWARD, SPAN[0] + rx * k, SPAN[1] + ry * k, SPAN[2] + rz * k, 0, 1, 0); qmul(Q1, 0, Q1, 0, pose.q, clav * 4); rig.place(pose, clav, Q1, 0); rig.joint(pose, clav); rig.joint(pose, upper);
    // Elbows hang down and a little out.
    rotate(V, 0, pose.q, B.chest * 4, sgn * BEND[0], BEND[1], BEND[2]);
    rig.reach(pose, upper, fore, hand, 'arm', S, x, y, z, V[0], V[1], V[2]); rig.place(pose, hand, Q, 0); rig.joint(pose, hand);
    // The turn of the wrist is shared with the forearm, and the top of the upper arm does not twist.
    const along = rig.bone[`fore${S}`]; qinvmul(Q1, 0, pose.q, fore * 4, Q, 0); const d = Q1[0] * along[0] + Q1[1] * along[1] + Q1[2] * along[2], n = Math.hypot(d, Q1[3]) || 1, sign = Q1[3] < 0 ? -1 : 1;
    qaxis(pose.local, B[`twist${S}`] * 4, along[0], along[1], along[2], clamp(2 * Math.atan2((d * sign) / n, (Q1[3] * sign) / n) * 0.75, -1.6, 1.6));
    const up = rig.bone[`upper${S}`], r = upper * 4, spin = pose.local[r] * up[0] + pose.local[r + 1] * up[1] + pose.local[r + 2] * up[2];
    qaxis(Q1, 0, up[0], up[1], up[2], -2 * Math.atan2(spin, pose.local[r + 3])); qmul(pose.local, B[`rootarm${S}`] * 4, pose.local, r, Q1, 0);
    // Fingers, each a little more bent than the one before.
    const f = rig.fist[S], h = rig.forward[S];
    for (let j = 0; j < 15; j++) {
      const bone = FINGERS[S][j] * 4, joint = j % 3, finger = (j / 3) | 0, life = 1 + drift(t, 20 + finger) * 0.08;
      if (finger < 4) qaxis(Q1, 0, f[0] * sgn, f[1] * sgn, f[2] * sgn, (joint === 0 ? 0.3 + finger * 0.07 : joint === 1 ? 0.62 + finger * 0.05 : 0.34) * curl * life);
      else if (joint === 0) qaxis(Q1, 0, h[0], h[1], h[2], -0.35 * sgn * curl); else qaxis(Q1, 0, f[0] * sgn, f[1] * sgn, f[2] * sgn, 0.22 * curl);
      pose.local.set(Q1, bone);
    }
  }
}
/** Eyes jump and then rest. */
function dart(t: number) { const n = Math.floor(t * 1.7), v = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return mix(v(n - 1), v(n), smooth(0, 0.08, t * 1.7 - n)); }
void NONE;
