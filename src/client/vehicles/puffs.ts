import * as THREE from 'three/webgpu';
import { environment, nits, particleLight, softEdge, surfaceNoise } from '../render/api.ts';
import { tsl, type Node } from '../render/tsl.ts';

const { Fn, attribute, cameraViewMatrix, mix, positionGeometry, positionView, select, smoothstep, uv, varying, vec3 } = tsl;

export interface Puff { at: THREE.Vector3; velocity: THREE.Vector3; size: number; grow: number; life: number; color: number; alpha: number; /** Rises on its own, m/s². */ lift?: number; /** Lies on the water. */ flat?: boolean; /** Glows. */ fire?: boolean }

/** Lets the combat module draw a fire here this frame. False when it is not there, and the puffs have to do. */
export type Blaze = (at: THREE.Vector3, size: number, seed: number) => boolean;

/** Exhaust, steam, engine smoke, dust, spray and wash. One draw call. */
export class Puffs {
  readonly mesh: THREE.Mesh; private readonly most: number; private next = 0; private alive = 0;
  private readonly place: THREE.InstancedBufferAttribute; private readonly tint: THREE.InstancedBufferAttribute; private readonly kind: THREE.InstancedBufferAttribute;
  private readonly slots: { at: THREE.Vector3; v: THREE.Vector3; age: number; life: number; size: number; grow: number; lift: number; alpha: number }[]; private readonly c = new THREE.Color();
  constructor(low: boolean) {
    this.most = low ? 110 : 320; const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; for (const [k, a] of Object.entries(quad.attributes)) g.setAttribute(k, a);
    const make = (name: string): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.most * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.place = make('place'); this.tint = make('tint'); this.kind = make('kind'); g.instanceCount = this.most;
    const place: Node = attribute('place', 'vec4'), tint: Node = varying(attribute('tint', 'vec4'), 'kmPuffTint'), kind: Node = varying(attribute('kind', 'vec4'), 'kmPuffKind'), raw: Node = attribute('kind', 'vec4');
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    m.positionNode = Fn(() => {
      const a = raw.x.mul(6.283).toConst(), p = positionGeometry.xy.mul(place.w), q = vec3(p.x.mul(a.cos()).sub(p.y.mul(a.sin())), p.x.mul(a.sin()).add(p.y.mul(a.cos())), 0).toConst();
      const right = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
      return place.xyz.add(select(raw.y.greaterThan(0.5), vec3(q.x, 0, q.y), right.mul(q.x).add(up.mul(q.y))));
    })();
    const at: Node = uv().sub(0.5).mul(2), noise: Node = surfaceNoise(uv().mul(0.23).add(kind.x.mul(7)).add(environment.time.mul(0.012)));
    const hot: Node = nits(mix(vec3(1, 0.2, 0.02), vec3(1, 0.62, 0.22), noise.r), 26000);
    m.colorNode = mix(particleLight(tint.rgb, { thickness: 0.55 }), hot, kind.z);
    m.opacityNode = smoothstep(1, 0.15, at.length().add(noise.r.sub(0.5).mul(0.9))).mul(smoothstep(0.15, 0.65, noise.g.add(0.25))).mul(tint.a)
      // Nobody looks through a wall of smoke because he stands beside a broken car.
      .mul(select(kind.y.greaterThan(0.5), 1, softEdge(0.35).mul(smoothstep(0.9, 6, positionView.z.negate()))));
    m.userData.lean = { kind: 'puff' }; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false; this.mesh.name = 'Vehicle smoke';
    this.slots = Array.from({ length: this.most }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), age: 1, life: 0, size: 0, grow: 0, lift: 0, alpha: 0 }));
  }
  add(p: Puff): void {
    const i = this.next, s = this.slots[i]; this.next = (i + 1) % this.most;
    s.at.copy(p.at); s.v.copy(p.velocity); s.age = 0; s.life = p.life; s.size = p.size; s.grow = p.grow; s.lift = p.lift ?? 0; s.alpha = p.alpha;
    this.c.setHex(p.color); this.tint.setXYZW(i, this.c.r, this.c.g, this.c.b, 0); this.kind.setXYZW(i, Math.random(), p.flat ? 1 : 0, p.fire ? 1 : 0, 0); this.kind.needsUpdate = true;
  }
  update(dt: number, wind: readonly number[]): void {
    let alive = 0;
    this.slots.forEach((s, i) => {
      if (s.age >= s.life) { if (this.place.getW(i)) this.place.setW(i, 0); return; }
      s.age += dt; const t = Math.min(1, s.age / s.life), drag = Math.exp(-dt * 1.6), flat = this.kind.getY(i) > 0.5; alive++;
      s.v.multiplyScalar(drag); s.v.y += s.lift * dt; if (!flat) { s.v.x += wind[0] * 0.25 * dt; s.v.z += wind[2] * 0.25 * dt; } s.at.addScaledVector(s.v, dt);
      this.place.setXYZW(i, s.at.x, s.at.y, s.at.z, s.size + s.grow * Math.sqrt(t)); this.tint.setW(i, s.alpha * Math.min(1, t * 8) * (1 - t) ** 1.3);
    });
    if (alive || this.alive) this.place.needsUpdate = this.tint.needsUpdate = true;
    this.alive = alive; this.mesh.visible = alive > 0;
  }
  clear(): void { for (const s of this.slots) s.age = s.life; }
}
