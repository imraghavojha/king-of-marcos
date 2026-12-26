import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { tsl, type Node } from '../render/tsl.ts';

const { cameraPosition, float, mix, smoothstep, uniform, vec2 } = tsl;

/**
 * Smoke may frighten but never blind: between the lens and whoever plays there is next to none, so he stays dark and solid. What hangs
 * behind him stays as thick as it is, and so nobody who hides in it comes to light: this is no window.
 */
/** The middle of his body, and how much of it all counts: 0 in a car, in a scene, or before he is there. */
const hero = uniform(new T.Vector4());
/** Share of the smoke that is left before him. Six clouds of .7 over each other then cover a sixth of him. */
const LEFT = .04;
/** Metres beside his middle up to where it is clear, and where it is as thick as ever. Upwards both are 1.7 times as much. */
const WIDE = [.55, 1.35] as const, TALL = 1.7;

/** Once for a pixel: how near its line of sight passes to him, 0 to 1. `ray` leaves the lens and has length 1. */
export const beside = (ray: Node): Node => {
  const to = hero.xyz.sub(cameraPosition).toConst(), far = to.length().max(.3).toConst(), ahead = ray.dot(to.div(far)).toConst();
  // Where it passes him, measured in his own distance.
  const off = ray.mul(far.div(ahead.max(.2))).sub(to).toConst(), away = vec2(off.xz.length(), off.y.div(TALL)).length();
  return smoothstep(WIDE[1], WIDE[0], away).mul(ahead.greaterThan(.2).select(float(1), float(0))).mul(hero.w);
};
/** Share that is left `metres` along such a line. */
export const before = (near: Node, metres: Node): Node => {
  const far = hero.xyz.sub(cameraPosition).length();
  return mix(float(1), float(LEFT), near.mul(smoothstep(far.add(.15), far.sub(.45), metres)));
};
/** For a cloud that is drawn as a picture in the world. */
export const clear = (at: Node): Node => { const to = at.sub(cameraPosition).toConst(), metres = to.length().toConst(); return before(beside(to.div(metres.max(1e-3))), metres); };

/** Every picture, before anything of it is drawn. */
export function clearing(ctx: ClientContext) {
  const me = ctx.local;
  if (!me?.state || me.state.vehicle !== null) { hero.value.w = 0; return; }
  const [x, y, z] = me.position, { stance } = me.state;
  hero.value.set(x, y + (stance === 'downed' || stance === 'dead' || stance === 'slide' ? .4 : stance === 'crouch' ? .7 : 1), z, 1);
}
