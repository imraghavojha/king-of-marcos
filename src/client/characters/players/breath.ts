import * as THREE from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { particleLight, softEdge } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Body } from './index.ts';

const { uv, attribute, smoothstep, float, min, vec3, mx_noise_float, positionWorld, cameraPosition } = tsl;
const COUNT = 36, LIFE = 1.05;
const UP: Vec3 = [0, 1, 0], from: Vec3 = [0, 0, 0];
const at = new THREE.Vector3(), ahead = new THREE.Vector3(), matrix = new THREE.Matrix4(), size = new THREE.Vector3();

/** Breath that shows on cold mornings and nights. One small pool for everyone. */
export class Breath {
  private cold = true;
  private mesh: THREE.InstancedMesh | null = null; private ages = new Float32Array(COUNT).fill(LIFE); private places = Array.from({ length: COUNT }, () => new THREE.Vector3()); private drift = Array.from({ length: COUNT }, () => new THREE.Vector3()); private strength = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1); private next = 0; private camera: THREE.Camera | null = null;

  init(ctx: ClientContext) {
    const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('strength', this.strength);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), r: Node = uv().sub(0.5).length().mul(2), torn: Node = mx_noise_float(positionWorld.mul(26)).mul(0.5).add(0.6);
    // Breath is only seen by the light it scatters: without any it is not a grey ball but nothing.
    const lit: Node = particleLight(vec3(0.8, 0.82, 0.85), { thickness: 0.3 }), shows: Node = smoothstep(0.015, 0.30, lit.dot(vec3(0.21, 0.72, 0.07)));
    // Beside a lamp it is no lamp itself: a veil lets one see what is behind it, it does not outshine it.
    m.colorNode = lit.mul(min(1, float(0.3).div(lit.dot(vec3(0.21, 0.72, 0.07)).max(0.001)))); m.opacityNode = shows.mul(smoothstep(1, 0.1, r)).mul(torn).mul(attribute('strength', 'float')).mul(softEdge(0.12)).mul(smoothstep(0.5, 1.6, positionWorld.sub(cameraPosition).length()).mul(0.85).add(0.15)); // close to the lens it would hide the face it belongs to
    this.mesh = new THREE.InstancedMesh(g, m, COUNT); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false; this.mesh.name = 'breath'; ctx.scene.add(this.mesh); this.camera = ctx.camera;
  }
  add(dt: number, body: Body, ctx: ClientContext) {
    const { hour, snow, weather } = ctx.environment, cold = hour < 9.5 || hour > 18.5 || snow > 0.1 || weather === 'lightSnow'; if (!body.exhales(dt, at) || !cold || body.shown.state.vehicle !== null) return;
    // Under a roof it is warm enough. Asked once a breath, at his mouth.
    if (ctx.world.raycast(at.toArray(from) as Vec3, UP, 14)) return;
    // Three soft puffs, one behind the other, make a cloud that holds up from any side.
    const s = body.shown;
    for (let n = 0; n < 3; n++) {
      const i = this.next++ % COUNT, wide = (Math.random() - 0.5) * 0.16; this.ages[i] = -n * 0.1; this.places[i].copy(at);
      ahead.set(-Math.sin(s.yaw + wide), 0.1 + n * 0.06, -Math.cos(s.yaw + wide)); this.drift[i].copy(ahead).multiplyScalar(0.62 - n * 0.14).add(size.fromArray(s.state.velocity).multiplyScalar(0.8));
    }
  }
  update(dt: number) {
    const mesh = this.mesh; if (!mesh || !this.camera) return; let any = false;
    for (let i = 0; i < COUNT; i++) {
      const t = (this.ages[i] += dt) / LIFE; if (t < 0) { any = true; this.strength.array[i] = 0; continue; }
      if (t < 1) { any = true; this.drift[i].multiplyScalar(Math.exp(-1.7 * dt)); this.places[i].addScaledVector(this.drift[i], dt); this.places[i].y += dt * 0.05; }
      this.strength.array[i] = t < 1 ? 0.17 * Math.min(1, t * 9) * (1 - t) ** 1.6 : 0; const k = t < 1 ? 0.04 + 0.2 * Math.sqrt(t) : 0; mesh.setMatrixAt(i, matrix.compose(this.places[i], this.camera.quaternion, size.setScalar(k)));
    }
    // The empty pool has zero-size quads. Visit its shader once before play.
    mesh.visible = any || this.cold; this.cold = false;
    if (mesh.visible) { mesh.instanceMatrix.needsUpdate = true; this.strength.needsUpdate = true; }
  }
}
