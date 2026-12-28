import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from '../render/api.ts';
import { tsl, type Node } from '../render/tsl.ts';
import { GONE, LIVE, readRows } from './material.ts';
import type { Pool } from './pool.ts';

const { uniform, Fn, If, Discard, attribute, cross, dot, float, mix, normalLocal, positionGeometry, positionPrevious, smoothstep, uv, varying, vec3, vec4 } = tsl;

function shaft(): THREE.BufferGeometry {
  const parts: [THREE.BufferGeometry, number][] = [[new THREE.CylinderGeometry(0.0055, 0.0055, 0.62, 5).translate(0, 0.29, 0), 0x6a4a2e], [new THREE.BoxGeometry(0.044, 0.12, 0.002).translate(0, 0.53, 0), 0x9d917a], [new THREE.BoxGeometry(0.002, 0.12, 0.044).translate(0, 0.53, 0), 0x57231d]];
  for (const [g, hex] of parts) { const c = new THREE.Color(hex), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]), 3)); }
  return mergeGeometries(parts.map(([g]) => g))!;
}

/** Holes and arrows that ride along on whatever part they hit. The oldest go first. */
class Riders {
  readonly mesh: THREE.Mesh; next = 0; count = 0; private readonly at: THREE.InstancedBufferAttribute; private readonly way: THREE.InstancedBufferAttribute; private readonly most: number;
  constructor(away: Node, shape: THREE.BufferGeometry, pool: Pool, live: boolean, most: number, kind: 'hole' | 'arrow') {
    this.most = most; const g = new THREE.InstancedBufferGeometry(); g.index = shape.index; for (const [k, a] of Object.entries(shape.attributes)) g.setAttribute(k, a);
    // Place in the car's frame and row, then direction, and part plus size.
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); this.way = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); g.setAttribute('spot', this.at); g.setAttribute('way', this.way); g.instanceCount = 0;
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: kind === 'arrow', side: THREE.DoubleSide, roughness: 0.85 }), spot: Node = attribute('spot', 'vec4'), way: Node = attribute('way', 'vec4'), row = spot.w.round().toInt(), part = way.w.floor().toInt();
    const seed: Node = varying(spot.x.mul(91.7).add(spot.z.mul(37.1)).add(spot.y.mul(17.3)), 'kmHole');
    const read = readRows(pool.texture, pool.buffer);
    const node = Fn((builder: Node) => {
      const n = way.xyz.normalize().toConst(), side = cross(n, n.y.abs().greaterThan(0.9).select(vec3(1, 0, 0), vec3(0, 1, 0))).normalize().toConst(), up = cross(side, n).toConst(), size = way.w.fract().toConst();
      const p = positionGeometry.toConst(), local = kind === 'hole' ? spot.xyz.add(side.mul(p.x).add(up.mul(p.y)).mul(size)).add(n.mul(0.004)) : spot.xyz.add(side.mul(p.x)).add(n.mul(p.y)).add(up.mul(p.z));
      const q = vec4(local, 1).toConst(), base = live ? part.mul(LIVE.stride).add(LIVE.parts).toConst() : float(5).toInt(), at = (k: number): Node => read(base.add(k), row);
      const a = at(0).toConst(), b = at(1).toConst(), c = at(2).toConst(), out = vec3(dot(a, q), dot(b, q), dot(c, q)).toVar();
      if (live) { If(at(6).x.greaterThanEqual(GONE), () => { out.assign(vec3(0, -9999, 0)); }); if (builder.needsPreviousData?.()) positionPrevious.assign(vec3(dot(at(3), q), dot(at(4), q), dot(at(5), q))); }
      If(away.equal(spot.w.round()), () => { out.assign(vec3(0, -9999, 0)); });
      const m3 = kind === 'hole' ? n : up; normalLocal.assign(vec3(dot(a.xyz, m3), dot(b.xyz, m3), dot(c.xyz, m3)).normalize());
      return out;
    })();
    if (live) node.isMoving = true;
    m.positionNode = node; m.userData.lean = { kind, rows: pool.texture, live };
    if (kind === 'hole') {
      const q: Node = uv().sub(0.5).mul(2), turn: Node = q.y.atan(q.x), ragged: Node = turn.mul(3).add(seed).sin().mul(0.07).add(turn.mul(8).add(seed.mul(3)).sin().mul(0.045)).add(turn.mul(17).add(seed.mul(5)).sin().mul(0.035)), far: Node = q.length().add(ragged);
      // A black hole, bent bright metal round it, then flaked paint down to primer.
      m.colorNode = Fn(() => { Discard(far.greaterThan(0.95)); return vec4(mix(vec3(0.004), mix(vec3(0.42), vec3(0.075, 0.068, 0.062), smoothstep(0.42, 0.62, far)), smoothstep(0.3, 0.38, far)), 1); })();
      m.metalnessNode = smoothstep(0.32, 0.4, far).mul(smoothstep(0.7, 0.5, far)); m.roughnessNode = float(0.45); m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3;
    }
    surface(m, { sheltered: true, puddles: 0 });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.visible = false; this.mesh.name = kind === 'hole' ? 'Bullet holes' : 'Stuck arrows';
  }
  add(row: number, part: number, at: THREE.Vector3, way: THREE.Vector3, size: number): void {
    const i = this.next; this.next = (i + 1) % this.most; this.count = Math.max(this.count, i + 1);
    this.at.setXYZW(i, at.x, at.y, at.z, row); this.way.setXYZW(i, way.x, way.y, way.z, part + Math.min(0.95, size)); this.touch();
  }
  touch(): void { this.at.needsUpdate = this.way.needsUpdate = true; (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.count; this.mesh.visible = this.count > 0; }
  /** Hands the marks of one row to another set, or drops them. */
  move(row: number, to: Riders | null, other: number): void {
    const v = new THREE.Vector3(), w = new THREE.Vector3(); let any = false;
    for (let i = 0; i < this.count; i++) if (this.at.getW(i) === row) { const part = this.way.getW(i); if (to) to.add(other, Math.floor(part), v.fromBufferAttribute(this.at, i), w.fromBufferAttribute(this.way, i), part % 1); this.at.setXYZW(i, 0, -9999, 0, -1); any = true; }
    if (any) this.touch();
  }
  clear(): void { this.count = this.next = 0; this.touch(); }
}

export class Marks {
  readonly holes: Riders; readonly arrows: Riders;
  /** The row that has gone away before the lens, and its holes with it. */
  readonly away = uniform(-1) as { value: number };
  constructor(pool: Pool, live: boolean, low: boolean) {
    this.holes = new Riders(this.away, new THREE.PlaneGeometry(1, 1), pool, live, low ? 160 : 480, 'hole'); this.arrows = new Riders(this.away, shaft(), pool, live, low ? 60 : 180, 'arrow');
    pool.group.add(this.holes.mesh, this.arrows.mesh);
  }
  move(row: number, to: Marks | null, other = -1): void { this.holes.move(row, to?.holes ?? null, other); this.arrows.move(row, to?.arrows ?? null, other); }
  clear(): void { this.holes.clear(); this.arrows.clear(); }
}
