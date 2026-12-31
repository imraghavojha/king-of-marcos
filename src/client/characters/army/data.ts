import * as THREE from 'three/webgpu';
import { releasePixels } from '../../world/texture-array.ts';
import { releaseBytes } from '../../core/bytes.ts';
import type { AssetStore } from '../../core/context.ts';
import { settleFlesh } from './flesh.ts';
import { settleClips } from './firm.ts';

/** One modelled piece of kit. Index offsets are into a shared list of 16-bit vertex numbers, local to the part. */
export interface Part {
  id: number;
  name: string;
  vertexBase: number;
  vertexCount: number;
  morphBase: number;
  min: [number, number, number];
  max: [number, number, number];
  lods: [offset: number, count: number][];
}
export interface Clip {
  name: string;
  anim: string;
  layer: 'body' | 'arms' | 'full';
  cls?: string;
  unit?: string;
  stance?: string;
  mood?: string;
  way?: string;
  start: number;
  count: number;
  loop: boolean;
  hold?: boolean;
  /** Metres covered in one cycle, 0 when standing. */
  stride: number;
  seconds: number;
  hit?: number;
  /** Runs by the clock of the stage, so that two men who saw stay together. */
  beat?: boolean;
  vertical?: boolean;
  skeleton?: number;
}
export interface ArmyData {
  range: number;
  vertices: Uint32Array;
  morphs: Uint32Array;
  indices: Uint32Array;
  parts: Part[];
  part: Map<string, Part>;
  /** Per head: scale and offset for x, y, z of the skull, then of the jaw. */
  headFit: number[][];
  /** Per head: middle of the right eyeball, and how far from it its lids lie. See flesh.ts. */
  eyes?: number[][];
  frames: Uint32Array;
  clips: Clip[];
  clip: Map<string, Clip>;
  skeletons: { parents: number[]; rest: Float32Array }[];
  textures: {
    hide: THREE.DataArrayTexture;
    detail: THREE.DataArrayTexture;
    skin: THREE.DataArrayTexture;
    hair: THREE.DataTexture;
    charges: THREE.DataArrayTexture;
  };
}

export type MotionData = Pick<ArmyData, 'frames' | 'clip' | 'clips' | 'skeletons' | 'part'>;
export const BONES = 40;
/** Bones held in the clips, in order. The rest are eyes and cloth, which are worked out live. */
export const STORED = [...Array.from({ length: 28 }, (_, i) => i), 30, 31];
export const FRAME_WORDS = 64;

const unzip = async (buffer: ArrayBuffer): Promise<ArrayBuffer> => {
  // A server may already have undone the compression because of the file name.
  const head = new Uint8Array(buffer, 0, 2);
  return head[0] === 0x1f && head[1] === 0x8b
    ? new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : buffer;
};

async function pixels(assets: AssetStore, path: string): Promise<ImageData> {
  const image = await createImageBitmap(new Blob([await assets.buffer(path)]), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  image.close();
  const pixels = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  context.canvas.width = context.canvas.height = 0;
  return pixels;
}

/** Colour and alpha are stored as two images, because browsers damage colours under low alpha. */
async function layered(assets: AssetStore, path: string, name: string, layers: number, shrink = 1): Promise<THREE.DataArrayTexture> {
  const [color, alpha] = await Promise.all([pixels(assets, `${path}/${name}.webp`), pixels(assets, `${path}/${name}_a.webp`)]);
  if (name === 'detail') layers = color.height / color.width;
  const { width } = color,
    height = color.height / layers,
    w = width / shrink,
    h = height / shrink,
    out = new Uint8Array(w * h * layers * 4);
  for (let layer = 0, o = 0; layer < layers; layer++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++, o += 4) {
        for (let c = 0; c < 4; c++) {
          let sum = 0;
          const from = c === 3 ? alpha.data : color.data,
            channel = c === 3 ? 0 : c;
          for (let j = 0; j < shrink; j++)
            for (let i = 0; i < shrink; i++) sum += from[((layer * height + y * shrink + j) * width + x * shrink + i) * 4 + channel];
          out[o + c] = sum / (shrink * shrink);
        }
      }
  releaseBytes(color.data.buffer);
  releaseBytes(alpha.data.buffer);
  const texture = new THREE.DataArrayTexture(out, w, h, layers);
  texture.name = `army ${name}`;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

async function pictures(assets: AssetStore, path: string, low: boolean): Promise<ArmyData['textures']> {
  const [detail, skin, hide, hairImage, chargeImage] = await Promise.all([
    layered(assets, path, 'detail', 20),
    layered(assets, path, 'skin', 8, low ? 2 : 1),
    layered(assets, path, 'hide', 1, low ? 2 : 1),
    pixels(assets, `${path}/hair.webp`),
    pixels(assets, `${path}/charges.webp`),
  ]);
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  skin.colorSpace = THREE.NoColorSpace;
  const hair = new THREE.DataTexture(new Uint8Array(hairImage.data.buffer), hairImage.width, hairImage.height);
  hair.generateMipmaps = true;
  hair.minFilter = THREE.LinearMipmapLinearFilter;
  hair.magFilter = THREE.LinearFilter;
  hair.anisotropy = 4;
  hair.needsUpdate = true;
  const size = chargeImage.width,
    single = new Uint8Array(size * chargeImage.height);
  for (let i = 0; i < single.length; i++) single[i] = chargeImage.data[i * 4];
  releaseBytes(chargeImage.data.buffer);
  const charges = new THREE.DataArrayTexture(single, size, size, chargeImage.height / size);
  charges.format = THREE.RedFormat;
  charges.generateMipmaps = true;
  charges.minFilter = THREE.LinearMipmapLinearFilter;
  charges.magFilter = THREE.LinearFilter;
  charges.needsUpdate = true;
  for (const map of [detail, skin, hide, hair, charges]) releasePixels(map);
  return { detail, skin, hide, hair, charges };
}

/** `bare` leaves the pictures out, for a renderer that paints men its own way. */
export async function loadArmy(assets: AssetStore, low: boolean, bare = false): Promise<ArmyData> {
  const path = 'characters/army';
  await assets.ensure('characters');
  const [info, motion, blob, frames, textures] = await Promise.all([
    assets.json<{
      range: number;
      vertexWords: number;
      morphWords: number;
      indexCount: number;
      headFit: number[][];
      parts: Omit<Part, 'id'>[];
    }>(`${path}/army.json`),
    assets.json<{ parents: number[]; rest: number[][]; clips: Clip[]; skeletons?: { parents: number[]; rest: number[][] }[] }>(
      `${path}/motion.json`
    ),
    assets.buffer(`${path}/army.bin.gz`).then(unzip),
    assets.buffer(`${path}/motion.bin`),
    bare ? (null as unknown as ArmyData['textures']) : pictures(assets, path, low),
  ]);
  const parts = info.parts.map((p, id) => ({ ...p, id }) as Part),
    v = info.vertexWords * 4,
    m = info.morphWords * 4;
  const indexBytes = Math.ceil(info.indexCount / 2) * 4,
    skeletons = (motion.skeletons ?? [{ parents: motion.parents, rest: motion.rest }]).map((s) => ({
      parents: s.parents,
      rest: Float32Array.from(s.rest.flat()),
    }));
  const data: ArmyData = {
    range: info.range,
    vertices: new Uint32Array(blob, 0, info.vertexWords),
    morphs: new Uint32Array(blob, v, info.morphWords),
    indices: new Uint32Array(blob, v + m, indexBytes / 4),
    parts,
    part: new Map(parts.map((p) => [p.name, p])),
    headFit: info.headFit,
    frames: new Uint32Array(frames),
    clips: motion.clips,
    clip: new Map(motion.clips.map((c) => [c.name, c])),
    skeletons,
    textures,
  };
  settleFlesh(data);
  settleClips(data);
  return data;
}
