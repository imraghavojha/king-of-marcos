import * as T from 'three/webgpu';
import { tsl } from '../render/tsl.ts';

// A room that travels through the town, like the ballroom of mission 5, has no ground, no handrail and no bush in it, whatever it goes over. Ground, masonry and
// plants leave out what lies within its walls. Only a mission that has such a room pays for it: `wanted` is set before the town is built, and everywhere else
// the materials are what they were.

/** From the world into the room, which is then a box from -1 to 1. While there is no room all of it lies outside. In the group of the whole picture: what stands still is drawn from a bundle, and nothing else reaches it there. */
const into = tsl.uniform(new T.Matrix4().makeTranslation(9, 9, 9).multiply(new T.Matrix4().makeScale(0, 0, 0))).setGroup(tsl.renderGroup);
let wanted = false;
/** Its place and its walls, for the trees it runs into. */
export interface Travels { r: ArrayLike<number>; p: ArrayLike<number>; low: readonly number[]; high: readonly number[] }
export const hollow = {
  /** Does this level have a room that travels? */
  prepare(mission: string | undefined) { wanted = mission === '05-still-water'; },
  get wanted() { return wanted; },
  /** The room while it slides over the ground. What stands in its way it knocks down (vegetation/damage.ts). */
  ploughs: null as Travels | null,
  /** Where it is now: turned as `r` (three columns), its origin at `p`, its walls from `low` to `high` in its own metres. Null: nowhere. */
  set(room: Travels | null, slides = false) {
    this.ploughs = slides ? room : null;
    if (!room) { into.value.makeScale(0, 0, 0).setPosition(9, 9, 9); return; }
    const { r, p, low, high } = room, m = new T.Matrix4().set(r[0], r[3], r[6], p[0], r[1], r[4], r[7], p[1], r[2], r[5], r[8], p[2], 0, 0, 0, 1).invert();
    const s = [0, 1, 2].map((i) => 2 / (high[i] - low[i])), o = [0, 1, 2].map((i) => (-(high[i] + low[i]) / 2) * s[i]);
    into.value.copy(new T.Matrix4().set(s[0], 0, 0, o[0], 0, s[1], 0, o[1], 0, 0, s[2], o[2], 0, 0, 0, 1).multiply(m));
  },
};
/** Across the roof and three metres past its edge. The same transform cuts
 * the bank out of the room, so the wash turns and sinks with the roof. */
export function roofWash() {
  const q = into.mul(tsl.vec4(tsl.positionWorld, 1)).xyz;
  const x = q.x.abs().sub(1).mul(11.15), z = q.z.abs().sub(1).mul(6.025);
  const edge = x.max(z), height = q.y.sub(1).mul(1.645);
  const wet = tsl.float(1).sub(height.abs().smoothstep(0.85, 2.6));
  return { over: wet.mul(tsl.float(1).sub(edge.smoothstep(0, 3.2))), rim: wet.mul(tsl.float(1).sub(edge.abs().smoothstep(0, 1.65))) };
}

/** True for what may be drawn. Null when no room of this level travels. */
export const outside = () => {
  if (!wanted) return null;
  const q = into.mul(tsl.vec4(tsl.positionWorld, 1)).xyz.abs();
  return q.x.max(q.y).max(q.z).greaterThan(1);
};
