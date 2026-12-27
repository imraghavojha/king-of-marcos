import * as T from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Vec3 } from '../../shared/types.ts';

// The camera looks past thin rails: they do not push it, or it would jump at every post. So they can stand between the lens and the player,
// and a scaffold of them would strike him out. What a moving piece has there is left out of the picture, and only there: beside him the
// same rail goes on. Its shadow stays whole.

type Node = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const { float, modelWorldMatrix, positionWorld, screenCoordinate, smoothstep, step, uniform, vec2, vec4 } = TSL as unknown as Record<string, Node>;
const { normalWorldGeometry } = TSL as unknown as Record<string, Node>;
const lens: { value: T.Vector3 } & Node = uniform(new T.Vector3()), him: { value: T.Vector3 } & Node = uniform(new T.Vector3()), on: { value: number } & Node = uniform(0), near: { value: number } & Node = uniform(0), up: { value: number } & Node = uniform(1), feet: { value: number } & Node = uniform(0);
/** Further away than this no lens follows him: it is a scene, and there a rail in front of him is a rail. */
const FAR = 6;

/** `whole`: for a small thing that lies about or flies past. All of it goes or none: a crate with a round window in it is not a crate. */
export function looksPast(material: T.Material, keepCeiling = false, whole = false) {
  const m = material as T.MeshStandardNodeMaterial;
  if (m.maskNode) return;
  const at: Node = whole ? modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz : positionWorld, way = him.sub(lens), p = at.sub(lens), t = p.dot(way).div(way.dot(way).max(0.01)).clamp(0, 1), off = p.sub(way.mul(t));
  // As wide and high as he looks from there, in how many of his own outlines something is off his middle.
  // One who lies is as wide as the other is high, and half as high.
  const between = (stands: number, lies: number): Node => up.mul(stands - lies).add(lies);
  const outline = vec2(off.xz.length().div(t.mul(between(0.45, 0.95)).add(0.08)), off.y.abs().div(t.mul(between(0.98, 0.5)).add(0.08))).length();
  // What he leans against, and all behind him, stays. What nearly touches the lens would be a beam across the whole picture.
  // Followed on from the lens to where he is, it covers him at this height, from the soles. Below the belt it stays: legs behind the back of a seat are what one sees in any stand,
  // and a hole rubbed into a row of seats is not. Whoever lies has everything of him down there, and the back of the next seat is an arm's length before him: for him that goes too,
  // and only what is no higher than the floor he lies on stays.
  const covers = lens.y.add(p.y.div(t.max(0.05))).sub(feet), belt = smoothstep(1, 0.86, covers).mul(up);
  const shown = smoothstep(0.8, 1.3, outline).max(smoothstep(between(0.86, 0.95), between(0.93, 0.99), t)).max(whole ? 0 : belt).max(step(at.y, feet.add(0.05)).mul(float(1).sub(up))).min(clear(p, at));
  const grain = screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715)).fract().mul(52.9829189).fract();
  // From under the pressed tin a close ceiling is still a ceiling. Fading its
  // underside with the rails would cut a bright disc of sky over the lens.
  const visible = keepCeiling ? shown.max(step(0, p.y).mul(step(0.75, normalWorldGeometry.y.negate()))) : shown;
  m.maskNode = visible.max(float(1).sub(on)).greaterThan(grain.mul(0.98).add(0.01));
  (m as unknown as { maskShadowNode: Node }).maskShadowNode = float(1).greaterThan(0);
  m.needsUpdate = true;
}
/** While something big moves nothing stands within a metre and a half of the lens. Else within one. What he and the lens stand on stays. */
function clear(p: Node, at: Node = positionWorld): Node {
  const gone = near.mul(0.88).add(0.62), whole = near.mul(0.9).add(1), low = step(at.y, feet.add(0.17)), ground = at === positionWorld ? low.max(step(0.75, normalWorldGeometry.y).mul(step(p.y, -0.85))) : low;
  return smoothstep(gone, whole, p.length()).max(ground);
}
/** The same for other things that may fly past or hang before the lens: they go only there. */
export function clearsLens(material: T.Material) {
  const m = material as T.MeshStandardNodeMaterial;
  if (m.maskNode) return;
  const grain = screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715)).fract().mul(52.9829189).fract();
  m.maskNode = clear(positionWorld.sub(lens)).max(float(1).sub(on.mul(near))).greaterThan(grain.mul(0.98).add(0.01));
  (m as unknown as { maskShadowNode: Node }).maskShadowNode = float(1).greaterThan(0);
  m.needsUpdate = true;
}
/** How far the last big movement is over, from 1 to 0. `moves`: something is moving now. */
export function stir(moves: boolean, dt: number) { near.value = moves ? 1 : Math.max(0, near.value - dt / 4); }
/** In every picture, before it is drawn. `at`: the feet of whom the lens follows, or nobody. */
export function look(camera: T.Camera, at: ArrayLike<number> | null, lies = false) {
  up.value += ((lies ? 0 : 1) - up.value) * 0.25;
  lens.value.copy(camera.position);
  if (at) { feet.value = at[1]; him.value.set(at[0], at[1] + 0.35 + 0.6 * up.value, at[2]); }
  on.value = at && thins(camera.position.toArray() as Vec3, [at[0], at[1], at[2]]) ? 1 : 0;
}
/** Whether the lens is one that follows him. */
export const thins = (from: Vec3, at: Vec3) => Math.hypot(from[0] - at[0], from[1] - at[1] - 0.95, from[2] - at[2]) < FAR;
