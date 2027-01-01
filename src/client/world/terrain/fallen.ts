import { type Material, type Mesh, Quaternion, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { Batch } from './batch.ts';

/** By the kind in props.bin: how high it is, and how far its middle lies over the ground when it lies. Only those that break (POSTS in shared/trunks.ts). */
const LIES: Readonly<Record<number, readonly [high: number, lift: number]>> = { 2: [8, 0.17], 3: [0.83, 0.17], 4: [3.9, 0.12], 5: [4.95, 0.27], 6: [1.4, 0.17] };
/** Half a bus and a hand's breadth, from the line on which whatever hit it goes on. */
const CLEAR = 1.5;
const UP = new Vector3(0, 1, 0), axis = new Vector3(), dir = new Vector3(), fall = new Quaternion();
/** What knocked it over, in the moment in which that was seen first. */
export interface Hit { toward: number; x: number; z: number }

/**
 * A post that a car has run into, so many seconds later: its foot is kicked forwards and out of the way, as a street lamp on its breakaway bolts does it, and the rest comes down beside the lane.
 * The rules only say that it has no body any more (`felled`), so it must never lie where the car drives on. Its arm, its sign or its plate turns until it lies flat and does not stick in the ground.
 */
export function fallen(data: Float32Array, p: number, hit: Hit, age: number, ground: (x: number, z: number, near: number) => number, turn: Quaternion, foot: Vector3): boolean {
  const [x, y, z, u, v, kind] = data.subarray(p, p + 6), [high, lift] = LIES[kind] ?? [0, 0];
  if (!high) return true;
  const dx = Math.sin(hit.toward), dz = Math.cos(hit.toward), off = (x - hit.x) * -dz + (z - hit.z) * dx, side = off < 0 ? -1 : 1, sx = -dz * side, sz = dx * side;
  const l = Math.hypot(0.9, 0.4), fx = (sx * 0.9 + dx * 0.4) / l, fz = (sz * 0.9 + dz * 0.4) / l;
  const out = Math.max(0.3, CLEAR - Math.abs(off)), X = x + sx * out + dx * 0.9, Z = z + sz * out + dz * 0.9, low = ground(X, Z, y), far = ground(X + fx * high, Z + fz * high, low);
  const lasts = 0.35 + 0.08 * high, t = Math.min(1, age / lasts), slid = 1 - (1 - Math.min(1, age / 0.3)) ** 2, over = t ** 1.8;
  dir.set(fx * high, far - low, fz * high).normalize(); axis.crossVectors(UP, dir).normalize();
  // The arm of the lamp points along (v, -u). It ends across the fall, whichever way is shorter.
  let twist = Math.atan2(-fz, fx) - Math.atan2(v, -u); twist -= Math.round(twist / Math.PI) * Math.PI;
  turn.setFromAxisAngle(UP, twist * over).premultiply(fall.setFromAxisAngle(axis, Math.acos(Math.max(-1, Math.min(1, dir.y))) * over));
  foot.set(x + (X - x) * slid, y + (low + lift - y) * slid, z + (Z - z) * slid);
  return t >= 1 && age >= 0.3;
}
const falls = (kind: number): boolean => kind in LIES;

/** The posts that cars have knocked over, by their place in the list. Each is a mesh of its own from then on, in either renderer. */
export class Fallen {
  private readonly down = new Map<number, { mesh: Mesh; hit: Hit; age: number; rests: boolean }>();
  private readonly props: Float32Array; private readonly material: Material; private readonly plain: boolean;
  constructor(props: Float32Array, material: Material, plain = false) { this.props = props; this.material = material; this.plain = plain; }
  has(p: number): boolean { return this.down.has(p); }
  /** Shows what the rules have laid down, and lets go of what a checkpoint puts up again. Gives back whose place among the standing ones has changed. */
  update(ctx: ClientContext, dt: number): number[] {
    const world = ctx.level?.world, trees = world?.trees?.trees, list = ctx.snapshot?.felled ?? [], { props, down } = this, moved: number[] = [];
    if (!world || trees === undefined || !list.length && !down.size) return moved;
    const wanted = new Map<number, number>();
    for (let k = 0; k < list.length; k += 2) { const p = (list[k] - trees) * 8; if (p >= 0 && falls(props[p + 5])) wanted.set(p, list[k + 1] / 100); }
    for (const [p, o] of down) if (!wanted.has(p)) { o.mesh.removeFromParent(); o.mesh.geometry.dispose(); down.delete(p); moved.push(p); }
    for (const [p, toward] of wanted) {
      if (down.has(p)) continue;
      const at = [props[p], props[p + 1], props[p + 2]], batch = new Batch(); batch.props(props, p, 'post');
      for (let i = 0; i < batch.pos.length; i++) batch.pos[i] -= at[i % 3];
      const mesh = batch.mesh(this.material, this.plain); mesh.name = 'Fallen post';
      // Nobody near it: it has been lying there for a while.
      let near = 7, x = at[0], z = at[2];
      for (const v of ctx.snapshot!.vehicles) { const d = Math.hypot(v.position[0] - at[0], v.position[2] - at[2]); if (d < near) { near = d; x = v.position[0]; z = v.position[2]; } }
      down.set(p, { mesh, hit: { toward, x, z }, age: near < 7 ? 0 : 9, rests: false }); ctx.scene.add(mesh); moved.push(p);
    }
    for (const [p, o] of down) if (!o.rests) { o.age += dt; o.rests = fallen(props, p, o.hit, o.age, (x, z, y) => world.groundHeight(x, z, y + 0.8, true), o.mesh.quaternion, o.mesh.position); }
    return moved;
  }
}
