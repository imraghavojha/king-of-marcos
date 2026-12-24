import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { nits, render, type LocalLight } from '../../render/api.ts';
import { tsl } from '../../render/tsl.ts';

const at = new T.Matrix4(), size = new T.Vector3(), place = new T.Vector3(), still = new T.Quaternion();
/** Men with lanterns too far off to see: rows of warm points in the fog that sway with the step, and stop all at once. */
export class Lanterns {
  private readonly mesh: T.InstancedMesh; private readonly lights: LocalLight[]; private walked = 0; private speed = 1; private readonly count: number; private from: Vec3; private to: Vec3; private rows: number;
  constructor(ctx: ClientContext, from: Vec3, to: Vec3, count: number, rows = 3) {
    this.from = from; this.to = to; this.rows = rows; this.count = count;
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    // A small flame with a wide glow, as wet air makes it.
    const r = tsl.uv().sub(0.5).length().mul(2); m.colorNode = nits(0xffa448, 5200).mul(tsl.smoothstep(0.16, 0.02, r).mul(9).add(tsl.smoothstep(1, 0, r).pow(3).mul(0.34)));
    m.userData.lean = { kind: 'glow', color: 0xffa448, glow: 5200 };
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, count); this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.mesh.name = 'Lanterns'; ctx.scene.add(this.mesh);
    this.lights = Array.from({ length: 3 }, () => render.lights.add({ position: [0, -999, 0], color: 0xffa04a, candela: 0, radius: 16, shadow: false }));
  }
  update(t: number, dt: number, ctx: ClientContext, marching: boolean, shown: boolean) {
    this.mesh.visible = shown; if (!shown) { for (const l of this.lights) l.candela = 0; return; }
    // Everybody halts within one step.
    this.speed += ((marching ? 1 : 0) - this.speed) * (1 - Math.exp(-dt * (marching ? 1.5 : 9))); this.walked += dt * this.speed * 1.15;
    const [ax, ay, az] = this.from, dx = this.to[0] - ax, dy = this.to[1] - ay, dz = this.to[2] - az, length = Math.hypot(dx, dz), ux = dx / length, uz = dz / length, files = Math.ceil(this.count / this.rows);
    for (let i = 0; i < this.count; i++) {
      const row = i % this.rows, file = (i / this.rows) | 0, seed = Math.sin(i * 91.7) * 0.5 + 0.5, gap = length / files, s = (file * gap + this.walked + seed * 0.7) % length, k = s / length, off = (row - (this.rows - 1) / 2) * 1.7 + (seed - 0.5) * 0.5, step = this.walked * 4.4 + i * 1.9;
      place.set(ax + dx * k - uz * off + Math.sin(step) * 0.05, ay + dy * k + 1.25 + Math.abs(Math.sin(step)) * 0.07 * this.speed, az + dz * k + ux * off);
      const far = place.distanceTo(ctx.camera.position), flicker = 0.92 + 0.08 * Math.sin(t * 13 + i * 5); size.setScalar(Math.max(0.55, far * 0.016) * flicker); this.mesh.setMatrixAt(i, at.compose(place, ctx.camera.quaternion, size));
      if (file % Math.max(1, (files / 3) | 0) === 1 && row === 0) { const l = this.lights[Math.min(2, (file / Math.max(1, (files / 3) | 0)) | 0)]; l.position.copy(place); l.candela = 90; }
    }
    void still; this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); for (const l of this.lights) l.remove(); }
}
