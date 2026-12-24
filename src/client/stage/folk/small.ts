import * as T from 'three/webgpu';
import { surface } from '../../render/api.ts';
import { BONES, type Folk } from './data.ts';
import type { Seen } from './troupe.ts';

/**
 * The version for the XPS renderer (src/client/lean): one ordinary skinned mesh per person, about 2,300 triangles near by and 550 beyond ten
 * metres, coloured per vertex, no pictures. Attributes: position, normal, uv, skinIndex, skinWeight, color (linear, occlusion multiplied in). The skeleton's matrices are
 * filled from the same pose as in the full game.
 */
class Matrices extends T.Skeleton {
  constructor() {
    super(Array.from({ length: BONES }, () => new T.Bone()));
    for (let i = 0; i < BONES; i++) new T.Matrix4().toArray(this.boneMatrices!, i * 16);
  }
  override update() {}
  fill(m: Float32Array) {
    const out = this.boneMatrices!;
    for (let i = 0; i < BONES; i++)
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[i * 16 + c * 4 + r] = m[i * 12 + r * 4 + c];
  }
}
const material = surface(new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.83 }), { porosity: 0.93, puddles: 0 }),
  shapes = new WeakMap<Folk, T.BufferGeometry[]>();
/** Metres at which somebody gets the coarse shape, and how much nearer they must come to get the fine one back. */
const COARSE = 10,
  SLACK = 1;

/** Skin colours at 64 pixels a sheet are enough here. */
export interface Paint {
  skin(sheet: number, u: number, v: number): readonly [number, number, number];
  /** How dense hair is there, 0 to 1. */
  hair(u: number, v: number): number;
}
export async function paint(file: ArrayBuffer, strands: ArrayBuffer): Promise<Paint> {
  const n = 64,
    image = await createImageBitmap(new Blob([file])),
    sheets = Math.round(image.height / image.width),
    g = new OffscreenCanvas(n, n * sheets).getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0, n, n * sheets);
  image.close();
  const d = g.getImageData(0, 0, n, n * sheets).data;
  const w = 256,
    locks = await createImageBitmap(new Blob([strands])),
    h = Math.round((w * locks.height) / locks.width),
    k = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  k.drawImage(locks, 0, 0, w, h);
  locks.close();
  const a = k.getImageData(0, 0, w, h).data,
    at = (x: number, m: number) => Math.min(m - 1, Math.max(0, (x * m) | 0));
  return {
    skin(sheet, u, v) {
      const i = ((sheet * n + at(v, n)) * n + at(u, n)) * 4;
      return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255];
    },
    hair: (u, v) => a[(at(v, h) * w + at(u, w)) * 4 + 3] / 255,
  };
}

function shape(folk: Folk, paint: Paint, level: number): T.BufferGeometry {
  let made = shapes.get(folk);
  if (!made) shapes.set(folk, (made = []));
  let g = made[level];
  if (g) return g;
  const from = folk.body[level].attributes,
    used = new Map<number, number>(),
    index: number[] = [];
  // The third level carries its hair with it. A finer body borrows that hair: cards of single strands need see-through pixels.
  const strand = (v: number) => Math.round(from.extra.getX(v) * 255) === 15,
    borrowed = level > 1 ? [] : Array.from(folk.body[2].index!.array).filter((_, i, all) => strand(all[i - (i % 3)]));
  for (const list of [folk.body[level].index!.array, borrowed]) {
    for (let t = 0; t < list.length; t += 3) {
      const three = [list[t], list[t + 1], list[t + 2]];
      // Without see-through pixels a card of thin strands would be a board in front of the face.
      if (strand(three[0])) {
        const mean = (c: 'getX' | 'getY') => (from.uv[c](three[0]) + from.uv[c](three[1]) + from.uv[c](three[2])) / 3;
        if (paint.hair(mean('getX'), mean('getY')) < 0.55) continue;
      }
      for (const v of three) {
        let i = used.get(v);
        if (i === undefined) used.set(v, (i = used.size));
        index.push(i);
      }
    }
  }
  g = new T.BufferGeometry();
  const copy = (name: string, size: number, normalized: boolean, Kind: typeof Float32Array | typeof Uint8Array) => {
    const out = new Kind(used.size * size),
      a = from[name];
    for (const [v, i] of used) for (let c = 0; c < size; c++) out[i * size + c] = (a.array as Float32Array)[v * a.itemSize + c];
    g!.setAttribute(name, new T.BufferAttribute(out, size, normalized));
  };
  copy('position', 3, false, Float32Array);
  copy('uv', 2, false, Float32Array);
  copy('skinIndex', 4, false, Uint8Array);
  copy('skinWeight', 4, true, Uint8Array);
  const normal = new Float32Array(used.size * 3),
    color = new Float32Array(used.size * 3),
    { tint, extra, uv } = from;
  for (const [v, i] of used) {
    const kind = Math.round(extra.getX(v) * 255),
      own = kind === 13 ? paint.skin(Math.round(extra.getW(v) * 255), uv.getX(v), uv.getY(v)) : null,
      open = 0.35 + 0.65 * tint.getW(v);
    for (let c = 0; c < 3; c++) {
      normal[i * 3 + c] = from.normal.getComponent(v, c);
      // Eyes are dark at this size, hair is a little darker than its colour, cloth has its weave taken off.
      const t = tint.getComponent(v, c) * (own ? own[c] : 1);
      color[i * 3 + c] = Math.pow(t, 2.2) * open * (kind === 15 ? 0.8 : kind === 14 ? 0.5 : 1);
    }
  }
  g.setAttribute('normal', new T.BufferAttribute(normal, 3));
  g.setAttribute('color', new T.BufferAttribute(color, 3));
  g.setIndex(index);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.7);
  made[level] = g;
  return g;
}

/** Keeps one mesh for everybody who is near enough to be seen. */
export class Small {
  private readonly group: T.Object3D;
  private readonly paint: Paint;
  private meshes = new Map<Seen, T.SkinnedMesh>();
  private readonly level: number;
  constructor(group: T.Object3D, paint: Paint, level = 2) {
    this.level = level;
    this.group = group;
    this.paint = paint;
  }
  flush(list: { seen: Seen; far: number }[]) {
    const now = new Set(list.map((x) => x.seen));
    for (const [seen, mesh] of this.meshes)
      if (!now.has(seen)) {
        mesh.removeFromParent();
        this.meshes.delete(seen);
      }
    for (const { seen, far } of list) {
      let mesh = this.meshes.get(seen);
      const coarse = this.level > 1 && far > (mesh?.userData.coarse ? COARSE - SLACK : COARSE),
        g = shape(seen.folk, this.paint, coarse ? 3 : this.level);
      if (!mesh) {
        mesh = new T.SkinnedMesh(g, material);
        mesh.bindMode = T.DetachedBindMode;
        mesh.bind(new Matrices(), new T.Matrix4());
        mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
        mesh.name = 'People small';
        this.meshes.set(seen, mesh);
        this.group.add(mesh);
      }
      mesh.geometry = g;
      mesh.userData.coarse = coarse;
      mesh.castShadow = seen.shade;
      mesh.matrixWorld.copy(seen.world);
      (mesh.skeleton as Matrices).fill(seen.body.matrix);
    }
  }
}
