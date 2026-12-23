import * as THREE from 'three/webgpu';
import type { AssetStore } from '../../core/context.ts';
import type { CharacterId } from '../../../shared/types.ts';

// Bone order: the army's 40 shared bones, then ours. See tools/characters/army/SKELETON.md and tools/characters/players/base.py.
export const B = {
  pelvis: 0, spine1: 1, spine2: 2, chest: 3, neck: 4, head: 5, clavL: 6, upperarmL: 7, forearmL: 8, handL: 9, fingAL: 10, fingBL: 11, thumbL: 12,
  clavR: 13, upperarmR: 14, forearmR: 15, handR: 16, fingAR: 17, fingBR: 18, thumbR: 19, thighL: 20, calfL: 21, footL: 22, toeL: 23,
  thighR: 24, calfR: 25, footR: 26, toeR: 27, eyeL: 28, eyeR: 29, propR: 30, propL: 31,
  indexAL: 40, indexBL: 41, thumb2L: 42, indexAR: 43, indexBR: 44, thumb2R: 45, twistL: 46, twistR: 47, pack: 48, hood: 49, holster: 50, tail: 51, skirtF: 32, skirtB: 33, skirtL: 34, skirtR: 35,
} as const;
export const BONES = 52, STORED = 28, FRAME = 116;

export interface Clip { name: string; start: number; count: number; loop: boolean; hold?: boolean; seconds: number; stride: number; layer: 'legs' | 'full'; hit?: number }
export interface Motion {
  frames: Int16Array; clips: Record<string, Clip>; parent: number[]; rest: Float32Array;
  /** Points that are not joints: fingertips and the ends of the knuckle row. */
  tips: Record<string, [number, number, number]>;
}
/** One drawable material's worth of a character: shared attributes and, per level and group, a range of indices. */
export interface Kind { name: 'cloth' | 'skin' | 'hair' | 'glass'; geometry: THREE.BufferGeometry; levels: Uint32Array[][] }
export interface Person { groups: string[]; kinds: Kind[]; hair: THREE.Texture }
export interface Shared { motion: Motion; skin: THREE.Texture; detail: THREE.DataArrayTexture; folds: THREE.Texture; print: THREE.Texture }

const PATH = 'characters/players';

async function unzip(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  // A server may already have undone the compression because of the file name.
  const head = new Uint8Array(buffer, 0, 2);
  return head[0] === 0x1f && head[1] === 0x8b ? new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buffer;
}

async function picture(assets: AssetStore, name: string): Promise<ImageBitmap> {
  return createImageBitmap(new Blob([await assets.buffer(`${PATH}/${name}`)]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}
async function flat(assets: AssetStore, name: string, repeat = false): Promise<THREE.Texture> {
  const texture = new THREE.Texture(await picture(assets, name));
  texture.flipY = false; texture.anisotropy = 4; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.name = `players ${name}`; texture.needsUpdate = true;
  return texture;
}

/** Square tiles stacked top to bottom in one image. */
async function stack(assets: AssetStore, name: string): Promise<THREE.DataArrayTexture> {
  const image = await picture(assets, name), context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  const size = image.width, texture = new THREE.DataArrayTexture(new Uint8Array(context.getImageData(0, 0, size, image.height).data.buffer), size, size, image.height / size);
  image.close();
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
  texture.name = `players ${name}`; texture.needsUpdate = true;
  return texture;
}

export async function loadShared(assets: AssetStore): Promise<Shared> {
  await assets.ensure('characters');
  const [info, frames, skin, detail, folds, print] = await Promise.all([
    assets.json<{ parents: number[]; rest: number[][]; tips: Motion['tips']; clips: Clip[] }>(`${PATH}/motion.json`), assets.buffer(`${PATH}/motion.bin`),
    flat(assets, 'skin.webp'), stack(assets, 'detail.webp'), flat(assets, 'folds.webp', true), flat(assets, 'print.webp'),
  ]);
  return { motion: { frames: new Int16Array(frames), clips: Object.fromEntries(info.clips.map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, skin, detail, folds, print };
}

type Stored = { name: Kind['name']; vertices: number; position: number; normal: number; uv: number; skinIndex: number; skinWeight: number; color: number; extra: number; morphs: number; morph: number; slope: number; levels: [number, number][][] };
export async function loadPerson(assets: AssetStore, id: CharacterId): Promise<Person> {
  const [info, blob, hair] = await Promise.all([assets.json<{ groups: string[]; morphRange: number; slopeRange: number; kinds: Stored[] }>(`${PATH}/${id}.json`), assets.buffer(`${PATH}/${id}.bin.gz`).then(unzip), flat(assets, `hair_${id}.webp`)]);
  const kinds = info.kinds.map((k): Kind => {
    const g = new THREE.BufferGeometry(), n = k.vertices;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(blob, k.position, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(blob, k.normal, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(blob, k.uv, n * 2), 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(blob, k.skinIndex, n * 4), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(blob, k.skinWeight, n * 4), 4, true));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(blob, k.color, n * 4), 4, true));
    g.setAttribute('extra', new THREE.BufferAttribute(new Uint8Array(blob, k.extra, n * 4), 4, true));
    if (k.morphs) {
      // Folds of the bent pose on clothes, expressions on faces. three.js wants floats.
      const from = new Int16Array(blob, k.morph, n * k.morphs * 3), tilt = k.slope < 0 ? null : new Int8Array(blob, k.slope, n * k.morphs * 3), a = info.morphRange / 32767, b = info.slopeRange / 127;
      const part = (source: Int16Array | Int8Array, scale: number, m: number) => { const out = new Float32Array(n * 3), at = m * n * 3; for (let i = 0; i < out.length; i++) out[i] = source[at + i] * scale; return new THREE.BufferAttribute(out, 3); };
      g.morphAttributes.position = Array.from({ length: k.morphs }, (_, m) => part(from, a, m)); if (tilt) g.morphAttributes.normal = Array.from({ length: k.morphs }, (_, m) => part(tilt, b, m)); g.morphTargetsRelative = true;
    }
    return { name: k.name, geometry: g, levels: k.levels.map((group) => group.map(([at, count]) => new Uint32Array(blob, at, count))) };
  });
  return { groups: info.groups, kinds, hair };
}
