import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface } from '../render/api.ts';
import { tsl } from '../render/tsl.ts';
import { SMALL_ROUGH, shape } from '../world/buildings/pieces.ts';
import type { Vec3 } from '../../shared/types.ts';

export const steel = 0xb7b8b5,
  brass = 0xe3b460,
  tar = 0x34363a,
  red = 0xb73631,
  wood = 0x996037,
  oak = 0xbb8751,
  paper = 0xe6d5ad,
  yellow = 0xedac35,
  blue = 0x456474;
const paint = new T.MeshStandardNodeMaterial({ vertexColors: true });
const finish = tsl.attribute('finish', 'vec3');
paint.roughnessNode = finish.x;
paint.metalnessNode = finish.y;
paint.emissiveNode = tsl.attribute('color', 'vec3').mul(finish.z);
surface(paint, { porosity: 0.45, dirt: 0.13, puddles: 0 });
const geometry = new Map<string, T.BufferGeometry>();
const unit = {
  cube: new T.BoxGeometry(),
  fracture: new T.IcosahedronGeometry(0.56, 0),
  sphere: new T.SphereGeometry(0.5, 14, 9),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  hoop: new T.TorusGeometry(0.5, 0.085, 5, 16),
};
const stones: T.BufferGeometry[] = [];
const up = new T.Vector3(0, 1, 0);
type Rotation = Vec3 | T.Quaternion;

/** Bake fittings, rivets, and trim into a single indexed draw per moving piece. */
export class Part {
  private pos: number[] = [];
  private norm: number[] = [];
  private col: number[] = [];
  private finish: number[] = [];
  private idx: number[] = [];
  private add(g: T.BufferGeometry, color: number, at: Vec3, size: Vec3, rotation?: Rotation, glow = 0) {
    const q =
      rotation instanceof T.Quaternion
        ? rotation
        : new T.Quaternion().setFromEuler(new T.Euler(...(rotation ?? ([0, 0, 0] as Vec3))));
    const c = new T.Color(color),
      metal = color === steel || color === brass;
    const matrix = new T.Matrix4().compose(new T.Vector3(...at), q, new T.Vector3(...size)),
      normals = new T.Matrix3().getNormalMatrix(matrix);
    const v = new T.Vector3(),
      { position, normal, own } = g.attributes,
      start = this.pos.length / 3;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyNormalMatrix(normals);
      this.norm.push(v.x, v.y, v.z);
      // Where stone broke it has a colour of its own.
      const k = own ? own.getW(i) : 0;
      this.col.push(...([c.r, c.g, c.b] as const).map((v, n) => (k ? v * (1 - k) + own.getComponent(i, n) * k : v)));
      this.finish.push(metal ? 0.36 : color === paper ? 0.91 : 0.68, metal ? 0.86 : 0, glow);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(start + g.index.getX(i));
    else for (let i = 0; i < position.count; i++) this.idx.push(start + i);
  }
  box(c: number, at: Vec3, size: Vec3, r?: Rotation, bevel = 0, glow = 0) {
    if (bevel) this.add(new RoundedBoxGeometry(...size, 1, bevel), c, at, [1, 1, 1], r, glow);
    else this.add(unit.cube, c, at, size, r, glow);
  }
  fragment(c: number, at: Vec3, size: Vec3, r: Rotation) {
    this.add(unit.fracture, c, at, size, r);
  }
  /** The same broken concrete that houses leave behind, thin along its own y. Whoever stands next to it wants a `fine` one. */
  stone(c: number, at: Vec3, size: Vec3, r: Vec3, n: number, fine = false) {
    const v = fine ? n % SMALL_ROUGH : SMALL_ROUGH + (n % 3);
    this.add((stones[v] ??= shape('rough', v).rotateX(-Math.PI / 2)), c, at, size, r);
  }
  /** A mesh of its own, metres, with `own` for the colour of each corner (r, g, b, share). */
  mesh(c: number, g: T.BufferGeometry) {
    this.add(g, c, [0, 0, 0], [1, 1, 1]);
  }
  egg(c: number, at: Vec3, size: Vec3, r?: Rotation, glow = 0) {
    this.add(unit.sphere, c, at, size, r, glow);
  }
  ring(c: number, at: Vec3, w: number, h = w, r?: Rotation) {
    this.add(unit.hoop, c, at, [w, h, w], r);
  }
  rod(c: number, a: Vec3, b: Vec3, d: number, glow = 0) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a)),
      len = v.length();
    this.add(
      unit.rod,
      c,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [d, len, d],
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      glow,
    );
  }
  line(c: number, points: Vec3[], d: number, glow = 0) {
    this.add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), points.length * 3, d / 2, 6),
      c,
      [0, 0, 0],
      [1, 1, 1],
      undefined,
      glow,
    );
  }
  turn(c: number, at: Vec3, profile: [number, number][]) {
    this.add(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        20,
      ),
      c,
      at,
      [1, 1, 1],
    );
  }
  bake() {
    const g = new T.BufferGeometry();
    for (const [k, a] of Object.entries({
      position: this.pos,
      normal: this.norm,
      color: this.col,
      finish: this.finish,
    }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}
export function piece(key: string, draw: (p: Part) => void) {
  let g = geometry.get(key);
  if (!g) {
    const p = new Part();
    draw(p);
    g = p.bake();
    geometry.set(key, g);
  }
  return painted(key, g);
}

/** A single folded mesh with the same finish channels as the other stage pieces. */
export function painted(key: string, g: T.BufferGeometry) {
  const m = new T.Mesh(g, paint);
  m.name = key;
  m.receiveShadow = true;
  m.castShadow = (g.boundingSphere?.radius ?? 0) > 0.19;
  return m;
}
