import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { PlantMaterial, T, shared, type Node, fall } from './materials.ts';

const { Fn, attribute, cameraViewMatrix, cos, cross, float, fract, max, mix, normalize, positionGeometry, select, sin, smoothstep, texture, varyingProperty, vec2, vec3, vec4 } = T;
/** Which row of the litter sheet a species drops. */
const ROW: Record<string, number> = { liveoak: 0, redoak: 1, pecan: 2, elm: 2, cypress: 3, crepe: 2, juniper: 3 };

/** Loose leaves, bark chips, bullet scars, dust and flames that belong to plants. All pooled, no allocation while running. */
export class Particles {
  readonly solid: THREE.Mesh; readonly glow: THREE.Mesh;
  private cold = true;
  private readonly count: number; private next = 0; private live = 0;
  private readonly a: THREE.InstancedBufferAttribute; private readonly b: THREE.InstancedBufferAttribute; private readonly c: THREE.InstancedBufferAttribute;
  private readonly velocity: Float32Array; private readonly life: Float32Array; private readonly floor: Float32Array;
  private readonly fa: THREE.InstancedBufferAttribute; private readonly fb: THREE.InstancedBufferAttribute; private fnext = 0; private readonly flife: Float32Array; private fires = 0;
  private readonly ground: (x: number, z: number) => number;

  constructor(count: number, litter: THREE.Texture, layer: number, ground: (x: number, z: number) => number) {
    this.count = count; this.ground = ground; const quad = new THREE.PlaneGeometry(1, 1);
    const make = (n: number, names: string[]) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.instanceCount = n; const out = names.map((name) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, q); return q; }); return { g, out }; };
    const s = make(count, ['spot', 'turn', 'look']); [this.a, this.b, this.c] = s.out; this.velocity = new Float32Array(count * 3); this.life = new Float32Array(count); this.floor = new Float32Array(count);
    // spot: position, size. turn: axis, angle. look: kind (0 leaf, 1 chip, 2 scar), sheet column, sheet row, shade
    const m: Node = new PlantMaterial(), vn = varyingProperty('vec3', 'vBitNormal'), vl = varyingProperty('vec4', 'vBitLook'), vu = varyingProperty('vec2', 'vBitUv');
    m.positionNode = Fn(() => {
      const spot = attribute('spot', 'vec4'), turn = attribute('turn', 'vec4'), look = attribute('look', 'vec4'), p = positionGeometry.xyz.mul(vec3(select(look.x.equal(1), 0.35, 1), 1, 1)).mul(spot.w), k = turn.xyz, co = cos(turn.w), si = sin(turn.w);
      const r = (q: Node) => q.mul(co).add(cross(k, q).mul(si)).add(k.mul(T.dot(k, q)).mul(float(1).sub(co))); vn.assign(r(vec3(0, 0, 1))); vl.assign(look); vu.assign(positionGeometry.xy.add(0.5)); return r(p).add(spot.xyz);
    })();
    const cell = vec2(vl.y.add(vu.x).div(4), float(1).sub(vl.z.add(vu.y).div(4))), t = texture(litter, cell).depth(layer), chip = vec3(0.46, 0.33, 0.20), away = vu.sub(0.5).length(), ring = fract(sin(T.atan(vu.y.sub(0.5), vu.x.sub(0.5)).mul(7).add(vl.w.mul(30))).mul(0.5)).mul(0.22).add(0.28);
    m.maskNode = select(vl.x.lessThan(0.5), t.a.greaterThan(0.4), select(vl.x.lessThan(1.5), true, away.lessThan(ring)));
    m.colorNode = vec4(select(vl.x.lessThan(0.5), t.rgb, chip.mul(select(vl.x.lessThan(1.5), 1, smoothstep(0, 0.2, away).mul(0.75).add(0.25)))).mul(vl.w).mul(float(1).sub(shared.wet.mul(0.35))), 1);
    m.normalNode = normalize(cameraViewMatrix.mul(vec4(vn, 0)).xyz); m.through = select(vl.x.lessThan(0.5), 0.5, 0);
    this.solid = new THREE.Mesh(s.g, m); this.solid.frustumCulled = false; this.solid.receiveShadow = true;

    const f = make(96, ['spot', 'look']); [this.fa, this.fb] = f.out; this.flife = new Float32Array(96);
    const fm: Node = new THREE.MeshBasicNodeMaterial(); fm.transparent = true; fm.depthWrite = false; fm.blending = THREE.CustomBlending; fm.blendSrc = THREE.OneFactor; fm.blendDst = THREE.OneMinusSrcAlphaFactor; fm.premultipliedAlpha = true;
    const fl = varyingProperty('vec4', 'vFlameLook'), fu = varyingProperty('vec2', 'vFlameUv');
    fm.positionNode = Fn(() => { const spot = attribute('spot', 'vec4'), q = positionGeometry.xy.mul(spot.w).mul(vec2(0.75, 1.5)), right = vec3(cameraViewMatrix[0].x, cameraViewMatrix[1].x, cameraViewMatrix[2].x); fl.assign(attribute('look', 'vec4')); fu.assign(positionGeometry.xy.add(0.5)); return spot.xyz.add(right.mul(q.x)).add(vec3(0, q.y.add(spot.w.mul(0.5)), 0)); })();
    // look: kind (0 flame, 1 dust or smoke), age 0..1, seed
    const swirl = T.mx_noise_float(vec3(fu.x.mul(3).add(fl.z.mul(9)), fu.y.mul(2.2).sub(shared.clock.mul(2.4)), fl.z.mul(31))), body = float(1).sub(fu.x.sub(0.5).abs().mul(2.4).add(fu.y.mul(0.9))).add(swirl.mul(0.55)), heat = smoothstep(0.0, 0.7, body).mul(smoothstep(0, 0.12, fl.y)).mul(fall(0.55, 1, fl.y));
    const puff = fall(0.1, 0.5, fu.sub(0.5).length().add(swirl.mul(0.12))).mul(smoothstep(0, 0.1, fl.y)).mul(fall(0.3, 1, fl.y)).mul(0.28), flame = mix(vec3(2.6, 0.42, 0.04), vec3(6, 3.0, 0.7), heat).mul(heat);
    fm.colorNode = vec4(select(fl.x.lessThan(0.5), flame, vec3(0.22, 0.19, 0.15).mul(puff)), select(fl.x.lessThan(0.5), heat.mul(0.35), puff)); this.glow = new THREE.Mesh(f.g, fm); this.glow.frustumCulled = false; this.glow.renderOrder = 30; this.solid.visible = this.glow.visible = false;
  }

  private spawn(p: Vec3, size: number, kind: number, column: number, row: number, v: Vec3, life: number, shade = 0.75 + Math.random() * 0.4): number {
    const i = this.next; this.next = (i + 1) % this.count; const o = i * 4; this.a.array.set([p[0], p[1], p[2], size], o); const t = Math.random() * 6.28, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z); this.b.array.set([Math.cos(t) * r, z, Math.sin(t) * r, Math.random() * 6.28], o); this.c.array.set([kind, column, row, shade], o);
    this.velocity.set(v, i * 3); this.life[i] = life; this.floor[i] = this.ground(p[0], p[2]) + 0.015; this.live = Math.max(this.live, 1); return i;
  }
  leaves(p: Vec3, spread: number, n: number, species: string | null): void { const row = species ? ROW[species] ?? 0 : 0; for (let k = 0; k < n; k++) this.spawn([p[0] + (Math.random() - 0.5) * 2 * spread, p[1] + (Math.random() - 0.5) * spread, p[2] + (Math.random() - 0.5) * 2 * spread], 0.06 + Math.random() * 0.05, 0, (Math.random() * 4) | 0, row, [Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5], 60 + Math.random() * 60); }
  chips(p: Vec3, n: Vec3, count: number, spread: number): void { for (let k = 0; k < count; k++) { const s = 1.5 + Math.random() * 4; this.spawn([p[0] + (Math.random() - 0.5) * spread, p[1] + (Math.random() - 0.5) * spread, p[2] + (Math.random() - 0.5) * spread], 0.018 + Math.random() * 0.045, 1, 0, 0, [(n[0] + (Math.random() - 0.5) * 1.2) * s, (n[1] + Math.random() * 0.8) * s, (n[2] + (Math.random() - 0.5) * 1.2) * s], 40); } }
  scar(p: Vec3, n: Vec3, size: number): void { const i = this.spawn([p[0] + n[0] * 0.012, p[1] + n[1] * 0.012, p[2] + n[2] * 0.012], size * 2, 2, 0, 0, [0, 0, 0], 1e9, 0.9 + Math.random() * 0.2); const axis = new THREE.Vector3(0, 0, 1).cross(new THREE.Vector3(...n)); const l = axis.length(), angle = Math.atan2(l, n[2]); if (l > 1e-4) axis.divideScalar(l); else axis.set(0, 1, 0); this.b.array.set([axis.x, axis.y, axis.z, angle], i * 4); }
  private soft(p: Vec3, size: number, kind: number): void { const i = this.fnext; this.fnext = (i + 1) % 96; this.fa.array.set([p[0], p[1], p[2], size], i * 4); this.fb.array.set([kind, 0.001, Math.random(), 0], i * 4); this.flife[i] = kind ? 2.4 : 0.9 + Math.random() * 0.6; this.fires = 1; }
  flame(p: Vec3, size: number): void { this.soft(p, size, 0); if (Math.random() < 0.3) this.soft([p[0], p[1] + size, p[2]], size * 2, 1); }
  dust(p: Vec3, size: number): void { this.soft(p, size, 1); }

  reset(): void {
    this.live = this.fires = this.next = this.fnext = 0;
    this.life.fill(0); this.flife.fill(0);
    this.a.array.fill(0); this.fa.array.fill(0);
    this.a.needsUpdate = this.fa.needsUpdate = true;
  }

  update(dt: number, wind: Vec3): void {
    if (this.fires) {
      this.fires = 0; for (let i = 0; i < 96; i++) if (this.flife[i] > 0) { const o = i * 4, age = (this.fb.array[o + 1] += dt / this.flife[i]), smoke = this.fb.array[o] > 0; if (age >= 1) { this.flife[i] = 0; this.fa.array[o + 3] = 0; } else { this.fa.array[o] += wind[0] * dt * 0.4; this.fa.array[o + 2] += wind[2] * dt * 0.4; this.fa.array[o + 1] += dt * (smoke ? 0.6 : 0.9); if (smoke) this.fa.array[o + 3] += dt * 1.2; this.fires = 1; } } this.fa.needsUpdate = this.fb.needsUpdate = true;
    }
    // The first leaf used to compile a new pipeline during play. Empty
    // instances have zero size, so both pools can visit the title frame.
    const warm = this.cold;
    this.cold = false;
    this.glow.visible = warm || this.fires > 0;
    if (!this.live) { this.solid.visible = warm; return; }
    this.live = 0; let moving = false;
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue; this.live = 1; const o = i * 4, q = i * 3, kind = this.c.array[o]; if (kind === 2) continue; this.life[i] -= dt; if (this.life[i] <= 0) { this.a.array[o + 3] = 0; moving = true; continue; }
      if (this.a.array[o + 1] <= this.floor[i]) continue; moving = true; const v = this.velocity;
      if (kind === 0) { const f = Math.sin(this.life[i] * 5 + i); v[0] += (wind[0] * 0.8 + f * 0.7 - v[0]) * dt * 1.6; v[2] += (wind[2] * 0.8 + Math.cos(this.life[i] * 4 + i) * 0.7 - v[2]) * dt * 1.6; v[1] += (-1.1 + f * 0.5 - v[1]) * dt * 2.5; } else v[1] -= 9.81 * dt;
      for (let a = 0; a < 3; a++) this.a.array[o + a] += v[q + a] * dt; this.b.array[o + 3] += dt * (kind ? 14 : 3.2);
      if (this.a.array[o + 1] < this.floor[i]) { this.a.array[o + 1] = this.floor[i]; const t = Math.random() * 6.28; this.b.array.set([Math.cos(t), 0, Math.sin(t), 1.57 + (Math.random() - 0.5) * 0.5], o); }
    }
    this.solid.visible = this.live > 0; if (moving || this.live) this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
  }
}
void max;
