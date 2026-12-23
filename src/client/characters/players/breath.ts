import * as THREE from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { particleLight, softEdge } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import type { Body } from './index.ts';

const { uv, attribute, smoothstep, vec3, mx_noise_float, positionWorld } = tsl;
const COUNT = 16, LIFE = 1.5;
const at = new THREE.Vector3(), ahead = new THREE.Vector3(), matrix = new THREE.Matrix4(), size = new THREE.Vector3();

/** Breath that shows on cold mornings and nights. One small pool for everyone. */
export class Breath {
  private mesh: THREE.InstancedMesh | null = null; private ages = new Float32Array(COUNT).fill(LIFE); private places = Array.from({ length: COUNT }, () => new THREE.Vector3()); private drift = Array.from({ length: COUNT }, () => new THREE.Vector3()); private strength = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1); private next = 0; private camera: THREE.Camera | null = null;

  init(ctx: ClientContext) {
    const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('strength', this.strength);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), r: Node = uv().sub(0.5).length().mul(2), torn: Node = mx_noise_float(positionWorld.mul(26)).mul(0.5).add(0.6);
    m.colorNode = particleLight(vec3(0.8, 0.82, 0.85), { thickness: 0.3 }); m.opacityNode = smoothstep(1, 0.1, r).mul(torn).mul(attribute('strength', 'float')).mul(softEdge(0.12));
    this.mesh = new THREE.InstancedMesh(g, m, COUNT); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false; this.mesh.name = 'breath'; ctx.scene.add(this.mesh); this.camera = ctx.camera;
  }
  add(dt: number, body: Body, ctx: ClientContext) {
    const { hour, snow, weather } = ctx.environment, cold = hour < 9.5 || hour > 18.5 || snow > 0.1 || weather === 'lightSnow'; if (!body.exhales(dt, at) || !cold) return;
    const i = this.next++ % COUNT, s = body.shown; this.ages[i] = 0; this.places[i].copy(at); ahead.set(-Math.sin(s.yaw), 0.12, -Math.cos(s.yaw)); this.drift[i].copy(ahead).multiplyScalar(0.42).add(size.fromArray(s.state.velocity).multiplyScalar(0.55));
  }
  update(dt: number) {
    const mesh = this.mesh; if (!mesh || !this.camera) return; let any = false;
    for (let i = 0; i < COUNT; i++) {
      const t = (this.ages[i] += dt) / LIFE; if (t < 1) { any = true; this.drift[i].multiplyScalar(Math.exp(-2.6 * dt)); this.places[i].addScaledVector(this.drift[i], dt); this.places[i].y += dt * 0.05; }
      this.strength.array[i] = t < 1 ? 0.3 * Math.min(1, t * 9) * (1 - t) ** 1.6 : 0; const k = t < 1 ? 0.05 + 0.30 * Math.sqrt(t) : 0; mesh.setMatrixAt(i, matrix.compose(this.places[i], this.camera.quaternion, size.setScalar(k)));
    }
    mesh.visible = any; if (any) { mesh.instanceMatrix.needsUpdate = true; this.strength.needsUpdate = true; }
  }
}
