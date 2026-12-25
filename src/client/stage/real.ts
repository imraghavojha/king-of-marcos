import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { render, surface } from '../render/api.ts';
import { tsl, type Node } from '../render/tsl.ts';
import type { AssetStore, ClientContext } from '../core/context.ts';
import type { models } from './props.ts';

/**
 * The small things of props.ts that have a real model, made by tools/models/things: same name, size and origin. All of them share one
 * file, one material and two pictures. As long as the file is missing, or a thing is not in it, the drawn one of props.ts stands there.
 */
export const REAL: readonly (keyof typeof models)[] = ['rockets', 'lamp', 'post', 'rope', 'crate', 'ledger', 'cover', 'paper', 'bucket', 'parcel', 'quill'];
export const FILE = 'things/things.glb';
/** Metres at which the second and the third step take over, for a thing of size 1. Low is content with the coarser ones sooner. */
const STEPS = [4.5, 13], LOW = [1.8, 7];

const shapes = new Map<string, T.BufferGeometry[]>();
let material: T.MeshStandardNodeMaterial | null = null, steps = STEPS;

/** One thing: a mesh for each step, one of them to be seen. */
export class Real extends T.Group {
  private shown = 0;
  /** `away` in metres, divided by the size of the thing. A step only changes once it is clearly passed, so nothing flickers between two. */
  near(away: number) {
    const now = this.shown;
    let next = 0;
    while (next < 2 && away > steps[next] * (next < now ? 0.92 : 1.05)) next++;
    if (next !== now) this.show(next);
  }
  show(step: number) {
    this.shown = step;
    this.children.forEach((mesh, i) => (mesh.visible = i === step));
  }
}
/** Null: there is none, take the drawn one. */
export function real(name: string): Real | null {
  const all = material && shapes.get(name);
  if (!all) return null;
  const group = new Real();
  for (const g of all) {
    const mesh = new T.Mesh(g, material!);
    mesh.name = name;
    mesh.receiveShadow = true;
    // The same rule as in kit.ts.
    mesh.castShadow = all[0].boundingSphere!.radius > 0.19;
    group.add(mesh);
  }
  group.name = name;
  group.show(0);
  return group;
}

function look(colour: T.Texture, data: T.Texture) {
  const m = new T.MeshStandardNodeMaterial({ vertexColors: true });
  m.name = 'things';
  // The lean renderer reads these: colour, corners and `finish`.
  m.map = colour;
  const { attribute, normalMap, smoothstep, texture, uv, vec3 } = tsl, finish: Node = attribute('finish', 'vec3'), d: Node = texture(data, uv()), slope: Node = d.xy.mul(2).sub(1);
  m.normalNode = normalMap(vec3(d.xy, slope.dot(slope).oneMinus().max(0.01).sqrt().mul(0.5).add(0.5)));
  m.roughnessNode = d.z;
  // Rust and dirt on metal are rough, and no metal.
  m.metalnessNode = finish.y.mul(smoothstep(0.76, 0.52, d.z));
  return surface(m, { porosity: 0.5, puddles: 0 });
}
async function halved(t: T.Texture) {
  const from = t.image as ImageBitmap;
  t.image = await createImageBitmap(from, { resizeWidth: from.width / 2, resizeHeight: from.height / 2, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  from.close?.();
  t.needsUpdate = true;
}
/** Geometry by name and step out of the opened file. Things with a step missing are left out. */
export function sort(scene: T.Object3D): Map<string, T.BufferGeometry[]> {
  const found = new Map<string, T.BufferGeometry[]>();
  for (const name of REAL) {
    const all = [0, 1, 2].map((k) => (scene.getObjectByName(`${name}_${k}`) as T.Mesh | undefined)?.geometry);
    if (!all.every((g) => g)) continue;
    for (const g of all as T.BufferGeometry[]) {
      // glTF only allows names of one's own with a line in front.
      g.setAttribute('finish', g.getAttribute('_finish'));
      g.deleteAttribute('_finish');
      g.computeBoundingSphere();
    }
    found.set(name, all as T.BufferGeometry[]);
  }
  return found;
}
/** Once for all missions. Never fails: without the file everything looks as it did. */
export async function loadReal({ assets, tier }: Pick<ClientContext, 'tier'> & { assets: AssetStore }) {
  steps = tier === 'low' ? LOW : STEPS;
  if (!material)
    try {
      if (assets.has?.(FILE) === false) return;
      const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await assets.buffer(FILE), '');
      const found = sort(scene);
      let first!: T.Mesh;
      scene.traverse((o) => { if ((o as T.Mesh).isMesh) first ??= o as T.Mesh; });
      const { map, normalMap } = first.material as T.MeshStandardMaterial;
      if (tier === 'low') await Promise.all([halved(map!), halved(normalMap!)]);
      map!.anisotropy = normalMap!.anisotropy = tier === 'low' ? 2 : 8;
      material = look(map!, normalMap!);
      for (const [name, all] of found) shapes.set(name, all);
    } catch (error) {
      console.info('The small things stay as they are drawn:', String(error));
    }
  // One that throws a shadow and one that does not: their shaders are ready before the title card goes.
  const all = REAL.flatMap((name) => real(name) ?? []), dark = (r: Real) => r.children[0].castShadow;
  render.prepare(...[all.find(dark), all.find((r) => !dark(r))].filter((r) => !!r));
}
