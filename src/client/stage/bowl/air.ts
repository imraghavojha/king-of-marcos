import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { nits, particleLight, softEdge, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import type { Vec3 } from '../../../shared/types.ts';

const { attribute, uv, vec2, vec3, float, smoothstep, positionLocal, positionWorld, cameraPosition, cameraWorldMatrix, normalWorld } = tsl;

interface Puff { x: number; y: number; z: number; size: number; grow: number; rise: number; dx: number; dz: number; age: number; life: number; alpha: number; tone: number }
/** Dust and smoke that hang in the light: a low bank that never leaves, smoke off the fires, and what hooves throw up. */
export class Air {
  private readonly mesh: T.InstancedMesh; private readonly place: T.InstancedBufferAttribute; private readonly look: T.InstancedBufferAttribute;
  private readonly puffs: Puff[] = []; private readonly most: number; private next = 0; private readonly standing: number;
  constructor(ctx: ClientContext, bank: readonly Vec3[]) {
    this.most = ctx.tier === 'low' ? 60 : 190; this.standing = Math.min(bank.length, ctx.tier === 'low' ? 14 : 46);
    const g = new T.PlaneGeometry(1, 1);
    this.place = new T.InstancedBufferAttribute(new Float32Array(this.most * 4), 4); this.look = new T.InstancedBufferAttribute(new Float32Array(this.most * 4), 4);
    g.setAttribute('puff', this.place); g.setAttribute('look', this.look);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    m.lights = false;
    const at: Node = attribute('puff', 'vec4'), look: Node = attribute('look', 'vec4'), turn: Node = look.y;
    const c: Node = positionLocal.x.mul(turn.cos()).sub(positionLocal.y.mul(turn.sin())), s: Node = positionLocal.x.mul(turn.sin()).add(positionLocal.y.mul(turn.cos()));
    m.positionNode = at.xyz.add(cameraWorldMatrix.element(0).xyz.mul(c.mul(at.w))).add(cameraWorldMatrix.element(1).xyz.mul(s.mul(at.w).mul(look.w)));
    const seed: Node = look.y.mul(0.73), q: Node = uv();
    const a: Node = surfaceNoise(q.mul(0.24).add(vec2(seed, seed.mul(1.7))).add(vec2(frame.time.mul(0.006), 0))), b: Node = surfaceNoise(q.mul(0.62).sub(vec2(seed, frame.time.mul(0.011))));
    const round: Node = q.sub(0.5).length().mul(2), body: Node = smoothstep(1, 0.12, round.add(a.r.sub(0.5).mul(0.95)).add(b.g.sub(0.5).mul(0.5)));
    // Nothing becomes a wall in front of the lens.
    const lens: Node = smoothstep(1.2, 6, cameraPosition.distance(at.xyz).sub(at.w.mul(0.22)));
    m.colorNode = particleLight(vec3(0.62, 0.52, 0.4).mul(look.z).mul(a.g.mul(0.5).add(0.72)), { thickness: 0.3 });
    m.opacityNode = body.mul(look.x).mul(lens).mul(softEdge(1.1));
    this.mesh = new T.InstancedMesh(g, m, this.most); this.mesh.frustumCulled = false; this.mesh.renderOrder = 18; this.mesh.name = 'Arena dust';
    const one = new T.Matrix4(); for (let i = 0; i < this.most; i++) this.mesh.setMatrixAt(i, one);
    ctx.scene.add(this.mesh);
    for (let i = 0; i < this.most; i++) {
      const p = bank[i % Math.max(1, bank.length)], up = i < this.standing;
      this.puffs.push({ x: up ? p[0] : 0, y: up ? p[1] : -900, z: up ? p[2] : 0, size: up ? 7 + ((i * 37) % 60) / 10 : 1, grow: 0, rise: 0, dx: 0.16 + ((i * 13) % 10) / 60, dz: 0.05, age: up ? i : 1, life: up ? Infinity : 0, alpha: up ? 0.13 + ((i * 7) % 10) / 90 : 0, tone: 1 });
    }
    this.next = this.standing;
  }
  puff(p: Partial<Puff> & { x: number; y: number; z: number }) {
    Object.assign(this.puffs[this.next], { size: 1, grow: 1, rise: 0.2, dx: 0.3, dz: 0.1, age: 0, life: 6, alpha: 0.3, tone: 1 }, p);
    this.next = this.next + 1 >= this.most ? this.standing : this.next + 1;
  }
  update(dt: number, middle: Vec3, reach: number) {
    this.puffs.forEach((p, i) => {
      p.age += dt;
      const live = p.age < p.life;
      p.x += p.dx * dt; p.z += p.dz * dt; p.y += p.rise * dt; p.size += p.grow * dt; p.grow *= Math.exp(-0.35 * dt); p.rise *= Math.exp(-0.12 * dt);
      // The bank drifts out of one side and comes back in on the other.
      if (p.life === Infinity && p.x > middle[0] + reach) p.x -= reach * 2;
      const fade = p.life === Infinity ? 1 : Math.min(1, p.age * 2.5) * Math.max(0, 1 - p.age / p.life) ** 1.3;
      this.place.setXYZW(i, p.x, live ? p.y : -900, p.z, live ? p.size : 0);
      this.look.setXYZW(i, p.alpha * fade, i * 2.4 + p.age * 0.02, p.tone, p.life === Infinity ? 0.34 : 0.8);
    });
    this.place.needsUpdate = this.look.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.dispose(); }
}

const DOWN = new T.Vector3(0, -1, 0);
/** The path of a floodlight through dirty air. A shell that is bright where the eye looks along it and torn by drifting dust. */
export class Beam {
  readonly mesh: T.Mesh; private readonly power = tsl.uniform(0) as Node; private readonly axis = tsl.uniform(new T.Vector3(0, -1, 0)) as Node; private readonly long: number; private readonly way = new T.Vector3();
  constructor(ctx: ClientContext, from: Vec3, to: Vec3, near = 3.4, far = 15) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), length = a.distanceTo(b);
    this.long = length;
    const g = new T.CylinderGeometry(near, far, length, 40, 14, true).translate(0, -length / 2, 0);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
    m.lights = false; m.fog = false;
    const down: Node = uv().y.oneMinus(), view: Node = cameraPosition.sub(positionWorld).normalize(), edge: Node = normalWorld.dot(view).abs();
    const p: Node = positionWorld, drift: Node = surfaceNoise(vec2(p.x.add(p.z.mul(0.6)).mul(0.021).add(frame.time.mul(0.004)), p.y.mul(0.034).sub(frame.time.mul(0.006)))).r, fine: Node = surfaceNoise(vec2(p.z.mul(0.06), p.y.mul(0.08).add(frame.time.mul(0.01)))).g;
    m.colorNode = nits(vec3(0.8, 0.9, 1), this.power.mul(smoothstep(0.93, 0.6, this.axis.dot(view).abs())).mul(edge.pow(2.2)).mul(down.add(0.05).pow(-0.55)).mul(smoothstep(0.66, 0.12, down)).mul(smoothstep(0, 0.16, down)).mul(drift.mul(0.9).add(0.2)).mul(fine.mul(0.35).add(0.8)));
    m.opacityNode = softEdge(3).mul(float(0.5));
    this.mesh = new T.Mesh(g, m); this.mesh.renderOrder = 16; this.mesh.name = 'Arena beam'; this.mesh.frustumCulled = false;
    this.mesh.position.copy(a); this.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), b.sub(a).normalize());
    this.axis.value.copy(b).normalize();
    ctx.scene.add(this.mesh);
  }
  /** Turns it to another place, for a lamp that is on its way down. */
  aim(from: Vec3, to: Vec3) { this.way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const l = this.way.length() || 1; this.axis.value.copy(this.way).divideScalar(l); this.mesh.position.set(...from); this.mesh.scale.set(1, l / this.long, 1); this.mesh.quaternion.setFromUnitVectors(DOWN, this.way.divideScalar(l)); }
  set(value: number) { this.power.value = value; this.mesh.visible = value > 0.01; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); }
}
