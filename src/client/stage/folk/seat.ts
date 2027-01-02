import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { SET_ID } from '../../../shared/stage-set.ts';
import { withinVehicle } from '../../../shared/vehicle.ts';
import type { World } from '../../../sim/world.ts';
import type { Snapshot } from '../../../shared/types.ts';

// Whoever sits, sits on something. The missions say where and 'sit', and the clip has its seat 40 cm above its soles. Here the two are brought together:
// what is under the hips, what is under the shoes, and which way of sitting fits between them. Without a seat people sit on the floor.

/** The clip with a chair: from the soles to the underside of the thighs, and how far the shoes stand before the hips. For somebody of the shared size. */
export const CHAIR = 0.4, SHOES = 0.47;
/** From here on there is something to sit on, and from here on it is a chair. */
const LOW = 0.12, MIDDLE = 0.31;
export interface Seat { /** Height of what the shoes stand on. */ floor: number; /** Of what they sit on, above that. */ high: number; way: 'chair' | 'kerb' | 'floor' }

const ray = new T.Raycaster(), ball = new T.Sphere(), from = new T.Vector3(), DOWN = new T.Vector3(0, -1, 0), n = new T.Vector3(), turn = new T.Matrix3();
/** The highest thing of the stage under this point, as it is drawn: the simulation has only a rough box of it, or nothing. */
function drawn(stage: T.Object3D | undefined, x: number, z: number, top: number, low: number): number {
  let best = -Infinity;
  from.set(x, top, z); ray.set(from, DOWN); ray.near = 0; ray.far = top - low;
  for (const one of stage?.children ?? []) {
    if (!one.visible || one.name === 'People' || Math.abs(one.position.x - x) > 4 || Math.abs(one.position.z - z) > 4) continue;
    one.traverseVisible((o) => {
      const m = o as T.Mesh, mat = m.material as T.Material | undefined;
      if (!m.isMesh || !mat || Array.isArray(mat) || (mat.transparent && !mat.depthWrite) || !m.geometry.attributes.position || (m as unknown as T.InstancedMesh).isInstancedMesh || (m as unknown as T.SkinnedMesh).isSkinnedMesh) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      ball.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld);
      // What lies on a lap is no seat.
      if (!(ball.radius > 0.14) || Math.hypot(ball.center.x - x, ball.center.z - z) > ball.radius || ball.center.y - ball.radius > top || ball.center.y + ball.radius < low) return;
      for (const hit of ray.intersectObject(m, false)) { n.copy(hit.face!.normal).applyMatrix3(turn.getNormalMatrix(m.matrixWorld)); if (n.y > 0.6 && hit.point.y > best) best = hit.point.y; }
    });
  }
  return best;
}
/** What there is for somebody whose place is `at` and who looks along `yaw`. Null: leave him as he was put, he rides in something or there is no ground. */
export function seat(world: World, stage: T.Object3D | undefined, cars: Snapshot['vehicles'] | undefined, at: Readonly<Vec3>, yaw: number, tall: number): Seat | null {
  const [x, y, z] = at;
  if (cars?.some((v) => withinVehicle(v, x, z, 0.35) && Math.abs(v.position[1] - y) < 3)) return null;
  const s = Math.sin(yaw), c = Math.cos(yaw), under = (X: number, Z: number, top: number) => Math.max(world.groundHeight(X, Z, top, false, undefined, SET_ID), drawn(stage, X, Z, top, y - 1));
  // The edge of a stool counts as well, a tuft of straw beside him does not.
  let high = under(x, z, y + 0.72); for (const back of [0.1, -0.08]) { const h = under(x + s * back, z + c * back, y + 0.72); if (h > high + MIDDLE) high = h; }
  const feet = SHOES * tall, floor = under(x - s * feet, z - c * feet, Math.max(y, high - 0.2) + 0.1);
  if (!Number.isFinite(floor) || !Number.isFinite(high) || Math.abs(floor - y) > 0.75) return null;
  // Straw and rags give: he sits on the floor in them, and not on the tip of a stalk.
  const up = high - floor < LOW ? 0 : high - floor;
  // Something stands where the shoes would go, or he sits on the edge of a roof: that is for whoever put him there.
  if (up < -0.1 || up > 0.95) return null;
  return { floor, high: Math.max(0, up), way: up < LOW ? 'floor' : up < MIDDLE ? 'kerb' : 'chair' };
}

const CHAIRS = new Set(['sit', 'sitShake', 'sitHold', 'sitDuck', 'sitMouth', 'sitHead', 'write', 'wrap', 'eat']), LOWER = new Set(['kerb', 'despair', 'huddle', 'floor', 'floorHug', 'asleep']);
export const seated = (pose: string) => CHAIRS.has(pose) || LOWER.has(pose);
/** He lies there or is being tipped over, and does nothing any more. Whoever sits goes on sitting, in a bus on a steep bank too. */
export const toppled = (pose: string, pitch: number, roll: number) => Math.abs(pitch) + Math.abs(roll) > 0.35 && !seated(pose);
interface Known { at: Vec3; yaw: number; time: number; looks: number; down: number; seat: Seat | null }
/** Who sits on what. Looked up when somebody sits down or is moved, and now and then again, because a chair can be taken away. */
export class Seats {
  private readonly known = new Map<string, Known>();
  reset() { this.known.clear(); }
  of(key: string) { return this.known.get(key)?.seat ?? null; }
  forget(key: string) { this.known.delete(key); }
  /** Where the soles of this person belong. */
  place(key: string, world: World, stage: T.Object3D | undefined, cars: Snapshot['vehicles'] | undefined, at: Readonly<Vec3>, yaw: number, tall: number, time: number): Vec3 {
    let k = this.known.get(key);
    const moved = !k || Math.hypot(k.at[0] - at[0], k.at[1] - at[1], k.at[2] - at[2]) > 0.03 || Math.abs(k.yaw - yaw) > 0.1;
    if (!k || time < k.time || time - k.time > (k.looks < 3 ? 0.1 : moved ? 0.3 : 2)) {
      const found = seat(world, stage, cars, at, yaw, tall);
      k = { at: [...at], yaw, time, looks: (moved ? 0 : k!.looks) + 1, seat: found, down: found ? found.floor - at[1] : 0 };
      this.known.set(key, k);
    }
    return [at[0], at[1] + k.down, at[2]];
  }
}
