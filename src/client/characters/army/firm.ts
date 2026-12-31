// The poses of the pack against the ground they are made for. Whoever keyed them saw a man and no floor: a squat on both heels had its knees
// 15 cm in the ground, a man who had fallen on his side one thigh 35 cm, and everybody who kneels his toes 5 cm. In the game that was a man
// cut in half by the snow, on every ground, near and far. Once at load every picture of every clip is put on the floor: his trunk comes up,
// and an arm or a leg that is still too low turns up at its own joint. A picture that is right already is not touched.
import type { Clip, MotionData } from './data.ts';
import { clamp, qaxis, qblend, qinvmul, qmul, qmulinv, rotate, smooth } from '../players/maths.ts';

/** Here part of him is lower than what he stands on, and shall be: he hangs from an edge, sits on one, or climbs. */
const OVER = new Set(['life_ledge', 'life_ledge_b', 'life_upLedge', 'climb']);
/** Half as thick as he is there, in metres: from the joint to his clothes on the floor. */
const TRUNK: readonly (readonly [joint: number, thick: number])[] = [[0, .1], [1, .1], [3, .11], [5, .085], [20, .08], [24, .08], [7, .06], [14, .06]];
export const KNEE = .055, ANKLE = .05, TOE = .006, ELBOW = .045, WRIST = .03;
/** From the joint of the toes to the tip of the shoe. */
export const TIP = .075;
/** Less than this nobody sees, and a sole that gives by it stands better than one that floats. */
const SLACK = .012;
const JOINTS = 28, WORDS = 64;

const still = Float32Array.of(0, 0, 0, 1);
const done = new WeakSet<Uint32Array>();
const way = new Float32Array(3), p = new Float32Array(3 * JOINTS), G = new Float32Array(4 * JOINTS), L = new Float32Array(4 * JOINTS), was = new Float32Array(4 * JOINTS), q = new Float32Array(4);

export function settleClips(data: Pick<MotionData, 'frames' | 'clips' | 'skeletons'>) {
  const { frames } = data;
  if (done.has(frames)) return;
  done.add(frames);
  const { parents, rest } = data.skeletons[0], raw = new Int16Array(frames.buffer, frames.byteOffset, frames.length * 2), real = new Float32Array(frames.buffer, frames.byteOffset, frames.length);
  const solve = (from = 0) => {
    for (let i = from; i < JOINTS; i++) {
      const a = parents[i];
      if (a < 0) { for (let k = 0; k < 4; k++) G[k] = L[k]; continue; }
      qmul(G, 4 * i, G, 4 * a, L, 4 * i);
      rotate(p, 3 * i, G, 4 * a, rest[3 * i] - rest[3 * a], rest[3 * i + 1] - rest[3 * a + 1], rest[3 * i + 2] - rest[3 * a + 2]);
      for (let k = 0; k < 3; k++) p[3 * i + k] += p[3 * a + k];
    }
  };
  const long = (a: number, b: number) => Math.hypot(rest[3 * b] - rest[3 * a], rest[3 * b + 1] - rest[3 * a + 1], rest[3 * b + 2] - rest[3 * a + 2]);
  /** Turns the bone from joint a to joint b up until b is `by` higher, about a level axis through a. What hangs on b keeps the way it lies in the world. */
  const raise = (a: number, b: number, by: number) => {
    const x = p[3 * b] - p[3 * a], y = p[3 * b + 1] - p[3 * a + 1], z = p[3 * b + 2] - p[3 * a + 2], flat = Math.hypot(x, z), l = Math.hypot(flat, y);
    if (!by || flat < .01) return;
    const up = Math.asin(clamp((y + by) / l, -.999, .999)) - Math.asin(clamp(y / l, -.999, .999));
    qaxis(q, 0, -z / flat, 0, x / flat, up);
    qmul(G, 4 * a, q, 0, G, 4 * a);
    qinvmul(L, 4 * a, G, 4 * parents[a], G, 4 * a);
    // `b` as it lay before.
    qinvmul(L, 4 * b, G, 4 * a, G, 4 * b);
    solve(b);
  };
  /** The ankle straight up by `by`: the knee bends for it. */
  const fold = (hip: number, by: number) => {
    const knee = hip + 1, foot = hip + 2, l1 = long(hip, knee), l2 = long(knee, foot);
    const x = p[3 * foot] - p[3 * hip], y = p[3 * foot + 1] - p[3 * hip + 1] + by, z = p[3 * foot + 2] - p[3 * hip + 2], d = Math.min(l1 + l2 - .001, Math.hypot(x, y, z)) || 1;
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    let kx = p[3 * knee] - p[3 * hip], ky = p[3 * knee + 1] - p[3 * hip + 1], kz = p[3 * knee + 2] - p[3 * hip + 2];
    const on = (kx * x + ky * y + kz * z) / (d * d); kx -= x * on; ky -= y * on; kz -= z * on;
    const n = Math.hypot(kx, ky, kz); if (n < 1e-4) return;
    const X = p[3 * hip] + x / d * along + kx / n * out, Y = p[3 * hip + 1] + y / d * along + ky / n * out, Z = p[3 * hip + 2] + z / d * along + kz / n * out;
    point(hip, knee, X, Y, Z); point(knee, foot, p[3 * hip] + x, p[3 * hip + 1] + y, p[3 * hip + 2] + z);
  };
  /** The bone a to b points at a place, and b lies on as before. */
  const point = (a: number, b: number, X: number, Y: number, Z: number) => {
    let x = p[3 * b] - p[3 * a], y = p[3 * b + 1] - p[3 * a + 1], z = p[3 * b + 2] - p[3 * a + 2]; X -= p[3 * a]; Y -= p[3 * a + 1]; Z -= p[3 * a + 2];
    const l = Math.hypot(x, y, z) * Math.hypot(X, Y, Z); if (l < 1e-6) return;
    q[0] = (y * Z - z * Y) / l; q[1] = (z * X - x * Z) / l; q[2] = (x * Y - y * X) / l; q[3] = 1 + (x * X + y * Y + z * Z) / l;
    const n = 1 / Math.hypot(q[0], q[1], q[2], q[3]); for (let k = 0; k < 4; k++) q[k] *= n;
    qmul(G, 4 * a, q, 0, G, 4 * a); qinvmul(L, 4 * a, G, 4 * parents[a], G, 4 * a); qinvmul(L, 4 * b, G, 4 * a, G, 4 * b); solve(b);
  };
  /** Who kneels on his toes had them straight down in the ground. They bend at their joint, until they lie on it. */
  const curl = (toe: number) => {
    rotate(way, 0, G, 4 * toe, 0, 0, -1);
    const flat = Math.hypot(way[0], way[2]), under = TOE - p[3 * toe + 1] - TIP * way[1]; if (under <= SLACK || flat < .05) return false;
    const up = Math.asin(clamp((TOE - p[3 * toe + 1]) / TIP, -.9, .3)) - Math.asin(clamp(way[1], -.999, .999)); if (up <= 0) return false;
    qaxis(q, 0, -way[2] / flat, 0, way[0] / flat, up * smooth(SLACK, 2 * SLACK, under));
    qmul(G, 4 * toe, q, 0, G, 4 * toe); qinvmul(L, 4 * toe, G, 4 * parents[toe], G, 4 * toe);
    return true;
  };
  /** By how much joint i is too low. Nothing for the first centimetre, all of it from the second on. */
  const low = (i: number, thick: number) => { const d = thick - p[3 * i + 1]; return d <= SLACK ? 0 : d * smooth(SLACK, 2 * SLACK, d); };

  /** Picture n of a clip into L, was, p and G. Returns where it is. */
  const load = (clip: Clip, n: number) => {
    const at = (clip.start + n) * WORDS;
    for (let i = 0; i < JOINTS; i++) for (let k = 0; k < 4; k++) L[4 * i + k] = raw[at * 2 + 4 * i + k] / 32767;
    for (let i = 0; i < JOINTS; i++) { const o = 4 * i, l = 1 / (Math.hypot(L[o], L[o + 1], L[o + 2], L[o + 3]) || 1); for (let k = 0; k < 4; k++) L[o + k] *= l; }
    was.set(L);
    for (let k = 0; k < 3; k++) p[k] = real[at + 60 + k] + rest[k];
    solve();
    return at;
  };
  /** The first picture of a fall in which an arm or a leg is in the floor. */
  const begins = (clip: Clip) => {
    for (let n = 0; n < clip.count; n++) { load(clip, n); if (low(21, KNEE) || low(25, KNEE) || low(8, ELBOW) || low(15, ELBOW) || low(9, WRIST) || low(16, WRIST)) return n; }
    return clip.count - 1;
  };
  const last = new Float32Array(4 * JOINTS), here = new Float32Array(4);
  /** How far joint i has to go up. Where his trunk was lifted by `up`, what lay well goes back down to its old height. */
  const goes = (i: number, thick: number, up: number) => low(i, thick) || (up ? -Math.min(up, Math.max(0, p[3 * i + 1] - thick)) : 0);
  for (const clip of data.clips) {
    if (clip.skeleton || clip.layer === 'arms' || OVER.has(clip.name)) continue;
    // While he falls a thigh turns over, and the shortest way out of the floor is now on this side of it, now on the other. So a fall
    // takes the correction of its last picture, by degrees from where he first needs one.
    const falls = clip.anim === 'death' || clip.anim === 'knockdown'; let first = 0;
    for (let turn = falls ? -1 : 0; turn < clip.count; turn++) {
      const n = turn < 0 ? clip.count - 1 : turn, part = falls && turn >= 0 ? smooth(first - 4, first + (clip.count - 1 - first) * .6, n) : 0;
      const at = load(clip, n);
      let up = 0;
      for (const [i, thick] of TRUNK) up = Math.max(up, low(i, thick));
      if (up) { p[1] += up; solve(); }
      let moved = up > 0;
      if (falls && turn >= 0) {
        if (part) for (let i = 4 * 7; i < 4 * JOINTS; i += 4) {
          if (Math.abs(last[i + 3]) > .99999) continue;
          moved = true; qblend(here, 0, still, 0, last, i, part); qmul(L, i, here, 0, L, i);
        }
      } else for (const hip of [20, 24]) {
        // Twice, for a higher ankle bends the knee anew.
        for (let k = 0; k < 2; k++) {
          const knee = k ? low(hip + 1, KNEE) : goes(hip + 1, KNEE, up);
          if (knee) {
            const a = 3 * (hip + 2), x = p[a], y = Math.max(ANKLE, p[a + 1] - (k ? 0 : up)), z = p[a + 2];
            raise(hip, hip + 1, knee); point(hip + 1, hip + 2, x, y, z); moved = true;
          }
          const foot = Math.max(low(hip + 2, ANKLE), low(hip + 3, TOE)); if (!foot) continue;
          moved = true;
          // A shin that lies turns up at the knee. One that stands is drawn up.
          const a = 3 * (hip + 1), b = a + 3, lies = smooth(.3, .6, Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]) / long(hip + 1, hip + 2));
          if (lies) raise(hip + 1, hip + 2, foot * lies);
          if (lies < 1) fold(hip, foot * (1 - lies));
        }
      }
      if (!falls || turn < 0) for (const toe of [23, 27]) if (curl(toe)) moved = true;
      if (!falls || turn < 0) for (const arm of [7, 14]) {
        const elbow = goes(arm + 1, ELBOW, up); if (elbow) { raise(arm, arm + 1, elbow); moved = true; }
        const wrist = low(arm + 2, WRIST) || (elbow < 0 ? goes(arm + 2, WRIST, up + elbow) : 0); if (wrist) { raise(arm + 1, arm + 2, wrist); moved = true; }
      }
      if (turn < 0) {
        for (let i = 0; i < 4 * JOINTS; i += 4) qmulinv(last, i, L, i, was, i);
        // From which picture on he needs it: the first in which a knee or a hand of his is in the floor.
        first = begins(clip);
        continue;
      }
      if (!moved) continue;
      if (up) real[at + 61] += up;
      for (let i = 0; i < JOINTS; i++) {
        const o = 4 * i; if (L[o] === was[o] && L[o + 1] === was[o + 1] && L[o + 2] === was[o + 2] && L[o + 3] === was[o + 3]) continue;
        const l = 32767 / (Math.hypot(L[o], L[o + 1], L[o + 2], L[o + 3]) || 1); for (let k = 0; k < 4; k++) raw[at * 2 + o + k] = Math.round(L[o + k] * l);
      }
    }
  }
}
