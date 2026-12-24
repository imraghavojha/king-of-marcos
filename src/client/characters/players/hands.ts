import { FINGERS } from './data.ts';
import { clamp, qblend, qinvmul, qturn, rotate, smooth, type Flat } from './maths.ts';
import type { Pose, Rig } from './skeleton.ts';

// Hands that hold nothing. The resting body has its fingers spread, and fingers that are only bent from there look like a claw. So a shape is written down as
// where each finger points in the palm: how far it is bent at its three joints and how far it leans to the side. The bones do the rest.

/** Degrees: bend at the three joints, lean towards the thumb. Forefinger, middle, ring, little finger. Then the thumb: for each of its three bones how much it points along the hand, towards the forefinger's side and out of the palm. */
interface Shape { bend: [number, number, number, number][]; thumb: [number, number, number][] }
const SHAPES = {
  /** Half closed, each finger a little more than the one before, the thumb beside the forefinger. */
  relaxed: { bend: [[12, 20, 9, -4], [19, 26, 12, -1], [25, 31, 14, 2], [32, 34, 16, 6]], thumb: [[0.84, 0.38, 0.36], [0.96, 0.12, 0.22], [0.98, 0.04, 0.17]] },
  /** Closed without force, the thumb over the forefinger. */
  fist: { bend: [[58, 82, 42, -6], [64, 86, 44, -2], [69, 86, 44, 2], [74, 82, 42, 7]], thumb: [[0.74, 0.34, 0.58], [0.76, -0.12, 0.64], [0.62, -0.56, 0.55]] },
  /** Flat on the ground with weight on it, fingers a little apart. */
  ground: { bend: [[1, 7, 4, 1], [0, 7, 4, 0], [1, 8, 4, -1], [4, 9, 4, -4]], thumb: [[0.74, 0.66, 0.10], [0.86, 0.50, 0.06], [0.91, 0.41, 0.03]] },
  /** Against a wall: pushed back at the knuckles, tips pressing, wider apart. */
  wall: { bend: [[-7, 14, 8, 8], [-8, 15, 8, 1], [-7, 15, 8, -7], [-4, 14, 8, -15]], thumb: [[0.66, 0.74, 0.12], [0.76, 0.64, 0.08], [0.82, 0.57, 0.02]] },
} satisfies Record<string, Shape>;
export type HandShape = keyof typeof SHAPES;

const unit = (v: number[]) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const known = new WeakMap<Rig, Record<'L' | 'R', Record<HandShape, Flat>>>();

/** The turns of the fifteen finger bones for every shape, worked out once for a skeleton. */
export function shapes(rig: Rig) {
  let all = known.get(rig); if (all) return all;
  const at = (b: number) => [rig.rest[b * 3], rig.rest[b * 3 + 1], rig.rest[b * 3 + 2]], minus = (a: number[], b: number[]) => a.map((x, i) => x - b[i]);
  const make = (S: 'L' | 'R', shape: Shape): Flat => {
    const bones = FINGERS[S], sgn = S === 'R' ? 1 : -1, out = new Float32Array(60), abs = [new Float32Array(4), new Float32Array(4), new Float32Array(4)];
    // Along the hand, towards the thumb, out of the palm.
    const along = unit(minus(at(bones[3]), at(S === 'R' ? 16 : 9))), row = minus(at(bones[0]), at(bones[9])), side = unit(row.map((x, i) => x - along[i] * (row[0] * along[0] + row[1] * along[1] + row[2] * along[2]))), palm = cross(side, along).map((x) => x * sgn);
    const mixed = (a: number, b: number, c: number) => unit([0, 1, 2].map((i) => along[i] * a + side[i] * b + palm[i] * c));
    for (let f = 0; f < 5; f++) {
      const chain = [0, 1, 2].map((n) => bones[f * 3 + n]); let bent = 0;
      for (let n = 0; n < 3; n++) {
        const rest = n < 2 ? unit(minus(at(chain[n + 1]), at(chain[n]))) : unit(minus(at(chain[2]), at(chain[1])));
        let to: number[], back: number[];
        if (f < 4) { const [a, b, c, lean] = shape.bend[f]; bent += [a, b, c][n] * Math.PI / 180; const l = Math.tan(lean * Math.PI / 180); to = mixed(Math.cos(bent), l, Math.sin(bent)); back = mixed(Math.sin(bent), 0, -Math.cos(bent)); }
        else { to = mixed(...shape.thumb[n]); back = side; }
        qturn(abs[n], 0, rest as unknown as Flat, (f < 4 ? palm.map((x) => -x) : side) as unknown as Flat, to[0], to[1], to[2], back[0], back[1], back[2]);
        if (n) qinvmul(out, (f * 3 + n) * 4, abs[n - 1], 0, abs[n], 0); else out.set(abs[0], f * 12);
      }
    }
    return out;
  };
  all = Object.fromEntries((['L', 'R'] as const).map((S) => [S, Object.fromEntries(Object.entries(SHAPES).map(([name, s]) => [name, make(S, s)]))])) as Record<'L' | 'R', Record<HandShape, Flat>>;
  known.set(rig, all); return all;
}

/** How much a hand lies on the ground: its height above it, metres, and whether the palm looks down. Lifted for the next pull it closes halfway. */
export function onGround(height: number, turn: Flat, rig: Rig, S: 'L' | 'R') {
  if (height > 0.115) return 0; const h = rig.forward[S], f = rig.fist[S], s = S === 'R' ? 1 : -1; rotate(V, 0, turn, 0, (f[1] * h[2] - f[2] * h[1]) * s, (f[2] * h[0] - f[0] * h[2]) * s, (f[0] * h[1] - f[1] * h[0]) * s); return smooth(0.115, 0.06, height) * smooth(0.35, 0.75, -V[1]);
}
/** For whoever moves the arms after the animator: lays the fingers of a hand flat, 0 to 1, on the ground or against a wall. The hand itself must already be in place. */
export function press(rig: Rig, pose: Pose, S: 'L' | 'R', ground: number, wall: number) { if (Math.max(ground, wall) < 0.01) return; const a = shapes(rig)[S]; FINGERS[S].forEach((b, i) => { if (ground > 0.01) qblend(pose.local, b * 4, pose.local, b * 4, a.ground, i * 4, clamp(ground)); if (wall > 0.01) qblend(pose.local, b * 4, pose.local, b * 4, a.wall, i * 4, clamp(wall)); rig.joint(pose, b); }); }

/**
 * One finger bone of a hand that holds nothing: relaxed, towards a fist, and flat on ground or wall as far as it leans there. `n` counts the fifteen bones,
 * the result goes over `out` with the weight `open`.
 */
export function rest(rig: Rig, S: 'L' | 'R', n: number, out: Flat, open: number, fist: number, ground: number, wall: number) {
  const a = shapes(rig)[S], o = n * 4; qblend(Q, 0, a.relaxed, o, a.fist, o, clamp(fist)); if (ground > 0.01) qblend(Q, 0, Q, 0, a.ground, o, clamp(ground)); if (wall > 0.01) qblend(Q, 0, Q, 0, a.wall, o, clamp(wall)); qblend(out, 0, out, 0, Q, 0, clamp(open));
}
const Q = new Float32Array(4), V = new Float32Array(3);
