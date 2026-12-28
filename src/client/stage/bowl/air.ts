import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { particleLight, sceneDistance, softEdge, surfaceNoise } from '../../render/api.ts';
import { pixelNoise } from '../../render/gpu.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import type { Vec3 } from '../../../shared/types.ts';

const { Fn, attribute, uv, vec2, vec3, float, smoothstep, positionLocal, positionView, positionWorld, cameraPosition, cameraWorldMatrix } = tsl;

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
    m.lights = false; m.userData.lean = { skip: true };
    const at: Node = attribute('puff', 'vec4'), look: Node = attribute('look', 'vec4'), turn: Node = look.y;
    const c: Node = positionLocal.x.mul(turn.cos()).sub(positionLocal.y.mul(turn.sin())), s: Node = positionLocal.x.mul(turn.sin()).add(positionLocal.y.mul(turn.cos()));
    m.positionNode = at.xyz.add(cameraWorldMatrix.element(0).xyz.mul(c.mul(at.w))).add(cameraWorldMatrix.element(1).xyz.mul(s.mul(at.w).mul(look.w)));
    const seed: Node = look.y.mul(0.73), q: Node = uv();
    const a: Node = surfaceNoise(q.mul(0.24).add(vec2(seed, seed.mul(1.7))).add(vec2(frame.time.mul(0.006), 0))), b: Node = surfaceNoise(q.mul(0.62).sub(vec2(seed, frame.time.mul(0.011))));
    const round: Node = q.sub(0.5).length().mul(2), body: Node = smoothstep(1, 0.12, round.add(a.r.sub(0.5).mul(0.95)).add(b.g.sub(0.5).mul(0.5)));
    // Nothing becomes a wall in front of the lens.
    const lens: Node = smoothstep(1.2, 6, cameraPosition.distance(at.xyz).sub(at.w.mul(0.22)));
    m.colorNode = particleLight(vec3(0.62, 0.52, 0.4).mul(look.z).mul(a.g.mul(0.5).add(0.72)), { thickness: 0.3 });
    // Noise may push a wisp as far as the edge of its plane. A nearby flash must never show that edge.
    m.opacityNode = body.mul(smoothstep(1, 0.72, round)).mul(look.x).mul(lens).mul(softEdge(1.1));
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
/** The most a shaft gains from an open eye. Under the two masts the exposure is 0.12 to 0.2, by firelight 0.3 to 2.8. This is well
 * below both, chosen by eye, so the shaft looks the same in either. The renderer adds the lamp's own light in the air to it. */
const FLOODLIT = 0.02;
/**
 * The path of a floodlight through dirty air. Not a surface but a volume: for every pixel it asks how much of the shaft the eye
 * looks through, thick in the middle and nothing at the rim, so it has no wall and no end from anywhere, not even from inside.
 * The mesh is only the space in which that question is asked. We draw its far side, which is there wherever the camera is.
 */
export class Beam {
  readonly mesh: T.Mesh; private readonly power = tsl.uniform(0) as Node;
  private readonly from = tsl.uniform(new T.Vector3()) as Node; private readonly axis = tsl.uniform(new T.Vector3(0, -1, 0)) as Node; private readonly reach = tsl.uniform(1) as Node;
  private readonly long: number; private readonly way = new T.Vector3();
  constructor(ctx: ClientContext, from: Vec3, to: Vec3, near = 3.4, far = 15) {
    this.long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const g = new T.CylinderGeometry(near, far, this.long, 40, 1).translate(0, -this.long / 2, 0);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, blending: T.AdditiveBlending });
    m.lights = false; m.fog = false;
    m.colorNode = this.look(near, far, ctx.tier === 'low' ? 5 : 10);
    this.mesh = new T.Mesh(g, m); this.mesh.renderOrder = 16; this.mesh.name = 'Arena beam'; this.mesh.frustumCulled = false; m.userData.lean = { kind: 'beam', opacity: near, glow: 0 };
    ctx.scene.add(this.mesh);
    this.aim(from, to);
  }
  private look(near: number, far: number, steps: number): Node {
    return Fn(() => {
      const ray: Node = positionWorld.sub(cameraPosition).toConst(), out: Node = ray.length().toConst(), dir: Node = ray.div(out).toConst();
      const o: Node = cameraPosition.sub(this.from).toConst(), os: Node = o.dot(this.axis).toConst(), ds: Node = dir.dot(this.axis).toConst(), k: Node = float(far - near).div(this.reach).toConst();
      // Where the line of sight comes in through the side of the cone. Looking steeply up it, it comes in through the open end.
      const r0: Node = k.mul(os).add(near).toConst(), a0: Node = float(1).sub(ds.mul(ds).mul(k.mul(k).add(1))).toConst(), a: Node = a0.abs().lessThan(1e-4).select(1e-4, a0).toConst();
      const b: Node = o.dot(dir).sub(os.mul(ds)).sub(k.mul(ds).mul(r0)).toConst(), c: Node = o.dot(o).sub(os.mul(os)).sub(r0.mul(r0)).toConst(), disc: Node = b.mul(b).sub(a.mul(c)).toConst();
      const side: Node = disc.lessThan(0).or(a.lessThan(0).and(ds.lessThan(0))).select(0, b.negate().sub(disc.max(0).sqrt()).div(a));
      const flat: Node = ds.abs().lessThan(1e-4).select(1e-4, ds).toConst(), ends: Node = os.negate().div(flat).min(this.reach.sub(os).div(flat));
      const start: Node = side.max(ends).clamp(0, out).toConst();
      // Whatever stands in it cuts it short.
      const wall: Node = sceneDistance().mul(out).div(positionView.z.negate().max(0.01)), stop: Node = out.min(wall).max(start).toConst(), part: Node = stop.sub(start).div(steps).toConst();
      const sum: Node = float(0).toVar(), skip: Node = pixelNoise().toConst();
      for (let i = 0; i < steps; i++) {
        const at: Node = o.add(dir.mul(start.add(part.mul(skip.add(i))))).toConst(), s: Node = at.dot(this.axis).toConst(), r: Node = k.mul(s).add(near).max(0.1).toConst();
        const rim: Node = at.dot(at).sub(s.mul(s)).max(0).div(r.mul(r)).oneMinus().max(0), u: Node = s.div(this.reach).clamp().toConst(), wide: Node = float(near).div(r);
        const dust: Node = surfaceNoise(vec2(at.x.add(at.z.mul(0.6)).mul(0.019).add(frame.time.mul(0.004)), at.y.mul(0.03).sub(frame.time.mul(0.006)).add(at.z.mul(0.008)))).r;
        sum.addAssign(rim.mul(rim).mul(wide.mul(wide)).mul(smoothstep(0, 0.09, u)).mul(u.oneMinus().pow(1.6)).mul(dust.mul(1.1).add(0.3)));
      }
      // An eye that has opened for firelight would make a white wedge of it. So it gains nothing beyond the exposure it was made for.
      const seen: Node = sum.mul(part).mul(this.power).mul(0.2).mul(frame.exposure.min(FLOODLIT)).toConst();
      return vec3(0.8, 0.9, 1).mul(seen).div(seen.mul(2).add(1));
    })();
  }
  /** Turns it to another place, for a lamp that is on its way down. */
  aim(from: Vec3, to: Vec3) {
    this.way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const l = this.way.length() || 1;
    this.way.divideScalar(l); this.from.value.set(...from); this.axis.value.copy(this.way); this.reach.value = l;
    this.mesh.position.set(...from); this.mesh.scale.set(1, l / this.long, 1); this.mesh.quaternion.setFromUnitVectors(DOWN, this.way);
  }
  set(value: number) { this.power.value = value; (this.mesh.material as T.Material).userData.lean.glow = value; this.mesh.visible = value > 0.01; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); }
}
