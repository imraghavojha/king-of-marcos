import { clearSteps } from './alkek.ts';
import * as THREE from 'three/webgpu';
import { releasePixels } from '../texture-array.ts';
import type { ClientContext } from '../../core/context.ts';
import { fell } from './felled.ts';
import { trimCrowns } from './trimmed.ts';

export interface Variant { name: string; height: number; radius: number; trunk: number; tree: boolean; boundRadius: number; boundHeight: number; lods: { bark: [number, number]; leaf: [number, number] }[] }
export interface PlantData { variants: Variant[]; bark: THREE.BufferGeometry; leaf: THREE.BufferGeometry; bytes: number }
/** 8 floats per plant: x, y, z, rotation, width scale, height scale, seed, variant. The first `trees` rows are trees. */
export interface Instances { count: number; trees: number; data: Float32Array }
/** Ground cover at 1 m: low 3 bits are the kind, high 5 bits the density. Kind 6 without density is the floor of a building: nothing grows there. */
export interface Cover { width: number; height: number; x: number; z: number; cells: Uint8Array; /** How each square metre is kept: 2 bits of height (0 worn bare, 1 mown, 2 long, 3 never mown), 3 of green, 3 of tone. */ yard: Uint8Array }

const PATH = 'vegetation/';
async function unzip(ctx: ClientContext, name: string): Promise<ArrayBuffer> {
  const raw = await ctx.assets.buffer(PATH + name), head = new Uint8Array(raw, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return raw; // the server or pack may already have unpacked it
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export async function loadPlants(ctx: ClientContext): Promise<PlantData> {
  const [info, body] = await Promise.all([ctx.assets.json<{ variants: Variant[]; bark: { vertices: number; indices: number }; leaf: { vertices: number; indices: number } }>(`${PATH}plants.json`), unzip(ctx, 'plants.bin')]);
  let at = 0;
  const build = ({ vertices: n, indices }: { vertices: number; indices: number }) => {
    const take = <A>(make: (b: ArrayBuffer, o: number, l: number) => A, count: number, bytes: number) => { const a = make(body, at, count); at += count * bytes; return a; };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(take((b, o, l) => new Float32Array(b, o, l), n * 3, 4), 3));
    g.setAttribute('shape', new THREE.BufferAttribute(take((b, o, l) => new Int8Array(b, o, l), n * 4, 1), 4, true));
    g.setAttribute('coord', new THREE.BufferAttribute(take((b, o, l) => new Uint16Array(b, o, l), n * 2, 2), 2, true));
    g.setAttribute('info', new THREE.BufferAttribute(take((b, o, l) => new Uint8Array(b, o, l), n * 4, 1), 4, true));
    g.setAttribute('girth', new THREE.BufferAttribute(take((b, o, l) => new Float32Array(b, o, l), n, 4), 1));
    g.setIndex(new THREE.BufferAttribute(take((b, o, l) => new Uint32Array(b, o, l), indices, 4), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  };
  const bark = build(info.bark), leaf = build(info.leaf);
  return { variants: info.variants, bark, leaf, bytes: body.byteLength };
}

export async function loadInstances(ctx: ClientContext): Promise<Instances> {
  const b = await unzip(ctx, 'instances.bin'), [, count, trees] = new Uint32Array(b, 0, 4);
  const data = new Float32Array(b, 16, count * 8);
  trimCrowns(data, trees);
  fell(data, ctx.level?.mission.felled);
  clearSteps(data, 8);
  return { count, trees, data };
}

export async function loadCover(ctx: ClientContext): Promise<Cover> {
  const b = await unzip(ctx, 'cover.bin'), [, width, height] = new Uint32Array(b, 0, 4), [x, z] = new Float32Array(b, 16, 2);
  return { width, height, x, z, cells: new Uint8Array(b, 24, width * height), yard: new Uint8Array(b, 24 + width * height) };
}

const FORMAT: Record<number, THREE.CompressedPixelFormat> = { 1: THREE.RGB_S3TC_DXT1_Format, 3: THREE.RGBA_S3TC_DXT5_Format, 5: THREE.RED_GREEN_RGTC2_Format };
export async function loadTextureArray(ctx: ClientContext, name: string, colour: boolean): Promise<THREE.CompressedArrayTexture> {
  const b = await unzip(ctx, `${name}.bin`), [, format, size, layers, levels] = new Uint32Array(b, 0, 5), block = format === 1 ? 8 : 16;
  const mips: { data: Uint8Array; width: number; height: number }[] = []; let at = 20;
  for (let m = 0; m < levels; m++) {
    const s = Math.max(1, size >> m), bytes = Math.max(1, s >> 2) ** 2 * block * layers; mips.push({ data: new Uint8Array(b, at, bytes), width: s, height: s }); at += bytes;
  }
  const t = new THREE.CompressedArrayTexture(mips as never, size, size, layers, FORMAT[format], THREE.UnsignedByteType);
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  releasePixels(t);
  t.userData.bytes = at - 20;
  return t;
}
