import * as T from 'three/webgpu';
import type { SoldierView } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { piece } from './kit.ts';
import { models } from './props.ts';

/**
 * Whoever sits, sits as on a bench: his hips are 0.49 m over the ground under them. In a hall there is a bench. In a field there was nothing,
 * and a camp of three hundred sat in the air. So everybody who has nothing under him gets a box of his own, and it stays where it is after he
 * has got up, until nobody sees it any more. It is narrower than he is, so the engine, which knows nothing of it, lets nobody walk through more
 * of it than of him.
 */
const SITS = 1, EATS = 2, /** The pose of the stands, and it sits as well. Under a roof there are seats the world does not know of. In the open there is nothing: 111 men along the road of mission 3 sat on air. */ WATCHES = 6, MOST = 220, NEAR = 70, FORGETS = 90, /** Shares of the crate of the stage: 0.52 by 0.38 by 0.37 m. */ SIZE = [0.6, 0.8, 0.62] as const;
export interface Seat { x: number; y: number; z: number; yaw: number; /** There is a bench here, or he sits on something else. */ none: boolean; /** Somebody sits on it. */ taken?: boolean; /** 0 under him, 1 pushed back behind him: nobody gets up through his box. */ back: number; /** Height of its lid, as it is drawn. */ top?: number }
/** Metres it goes back, and seconds that takes. */
const BACK = 0.52, PUSHES = 0.3;
const seats = new Map<number, Seat>();

/** He sits on a box of his own: then he does nothing there for which he would have to get up from it or lie down in it. */
export function boxed(id: number, x: number, z: number): boolean {
  const s = seats.get(id);
  return !!s && !s.none && Math.hypot(s.x - x, s.z - z) < 0.3;
}

/** Height of the lid of his own box, and nothing while there is none: he sits on it, not in it (army/seated.ts). */
export function lid(id: number, x: number, z: number): number | undefined {
  return boxed(id, x, z) ? seats.get(id)!.top : undefined;
}

/** Nothing solid under his hips, and his feet on the ground. */
export function bare(world: Pick<World, 'groundHeight' | 'blocked'>, x: number, y: number, z: number): boolean {
  return Math.abs(world.groundHeight(x, z, y + 0.3) - y) < 0.12 && !world.blocked!(x, y + 0.14, z, 0.2, 0.3);
}

/** Who gets one now, and whose is forgotten. `taken`: a thing of the mission already stands there. */
export function place(v: SoldierView, world: Pick<World, 'groundHeight' | 'blocked'>, eye: readonly number[], sees: (x: number, y: number, z: number) => boolean, taken: (x: number, z: number) => boolean) {
  for (const [id, s] of seats) { const far = Math.hypot(s.x - eye[0], s.z - eye[2]); if (far > FORGETS || (s.none && far > 5) || (!sees(s.x, s.y, s.z) && !v.id.includes(id))) seats.delete(id); }
  for (const s of seats.values()) s.taken = false;
  for (let i = 0; i < v.count; i++) {
    const pose = v.pose?.[i];
    if ((pose !== SITS && pose !== EATS && pose !== WATCHES) || v.flags[i] & 8 || v.engine?.[i]) continue;
    const x = v.x[i], y = v.y[i], z = v.z[i], was = seats.get(v.id[i]);
    if (was && Math.hypot(was.x - x, was.z - z) < 0.25) { was.taken = true; continue; }
    if (Math.hypot(x - eye[0], z - eye[2]) > NEAR || seats.size >= MOST) continue;
    if (pose === WATCHES && world.groundHeight(x, z) > y + 1.8) continue;
    seats.set(v.id[i], { x, y, z, yaw: v.yaw[i], taken: true, back: 0, none: !bare(world, x, y, z) || taken(x, z) });
  }
  return seats;
}

export class Boxes {
  private mesh?: T.InstancedMesh;
  private readonly m = new T.Matrix4();
  private readonly q = new T.Quaternion();
  private readonly at = new T.Vector3();
  private readonly size = new T.Vector3();
  private readonly ball = new T.Sphere(undefined, 0.6);
  private readonly cone = new T.Frustum();
  update(dt: number, scene: T.Scene, camera: T.Camera, v: SoldierView, world: World, taken: (x: number, z: number) => boolean) {
    this.cone.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    const all = place(v, world, camera.position.toArray(), (x, y, z) => { this.ball.center.set(x, y + 0.2, z); return this.cone.intersectsSphere(this.ball); }, taken);
    if (!this.mesh) {
      if (!all.size) return;
      const one = piece('crate', models.crate);
      this.mesh = new T.InstancedMesh(one.geometry, one.material as T.Material, MOST);
      this.mesh.name = 'Boxes to sit on'; one.geometry.computeBoundingBox();
      this.mesh.frustumCulled = false;
      this.mesh.castShadow = this.mesh.receiveShadow = true;
      scene.add(this.mesh);
    }
    let n = 0;
    for (const [id, s] of all) if (!s.none) {
      const k = 1 + ((id % 5) - 2) * 0.02;
      s.back = Math.min(1, Math.max(0, s.back + (s.taken ? -dt : dt) / PUSHES));
      const off = BACK * s.back * (2 - s.back), x = s.x + Math.sin(s.yaw) * off, z = s.z + Math.cos(s.yaw) * off;
      const floor = world.groundHeight(x, z, s.y + 0.3);
      // The floor it stood on has gone, and it goes with it: six of them hung in the sky over the fallen house of mission 9.
      if (floor < s.y - 0.6 && world.groundHeight(s.x, s.z, s.y + 0.3) < s.y - 0.6) { all.delete(id); continue; }
      s.top = floor - 0.01 + this.mesh.geometry.boundingBox!.max.y * SIZE[1];
      this.mesh.setMatrixAt(n++, this.m.compose(this.at.set(x, floor - 0.01, z), this.q.setFromAxisAngle(T.Object3D.DEFAULT_UP, s.yaw + (((id * 7) % 5) - 2) * 0.12), this.size.set(SIZE[0] * k, SIZE[1], SIZE[2] * k)));
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  reset() { seats.clear(); if (this.mesh) this.mesh.visible = false; }
}
