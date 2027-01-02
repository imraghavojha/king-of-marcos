import { recordings, type Database } from '../mover/database.ts';
import * as THREE from 'three/webgpu';
import type { AssetStore } from '../../core/context.ts';
import { releasePixels } from '../../world/texture-array.ts';
import type { CharacterId } from '../../../shared/types.ts';
import { gait } from '../../../shared/gait.ts';
import type { MovesFile } from '../motion/moves.ts';

// Bone order: the army's 40 shared bones, then ours. See tools/characters/army/SKELETON.md and tools/characters/players/base.py.
export const B = {
  pelvis: 0, spine1: 1, spine2: 2, chest: 3, neck: 4, head: 5, clavL: 6, upperarmL: 7, forearmL: 8, handL: 9, fingAL: 10, fingBL: 11, thumbL: 12,
  clavR: 13, upperarmR: 14, forearmR: 15, handR: 16, fingAR: 17, fingBR: 18, thumbR: 19, thighL: 20, calfL: 21, footL: 22, toeL: 23,
  thighR: 24, calfR: 25, footR: 26, toeR: 27, eyeL: 28, eyeR: 29, propR: 30, propL: 31,
  indexAL: 40, indexBL: 41, thumb2L: 42, indexAR: 43, indexBR: 44, thumb2R: 45, twistL: 46, twistR: 47, pack: 48, hood: 49, holster: 50, tail: 51, rootarmL: 63, rootarmR: 75, skirtF: 32, skirtB: 33, skirtL: 34, skirtR: 35,
} as const;
export const BONES = 76, STORED = 28, FRAME = 116;
/** What a face can do, in the order of EXPR in tools/characters/players/base.py. The first five are whole moods, the rest single muscles. */
export const FACE = { blink: 0, effort: 1, pain: 2, shout: 3, relief: 4, browsUp: 5, browsDown: 6, worry: 7, squint: 8, wide: 9, jaw: 10, stretch: 11, round: 12, press: 13, part: 14 } as const;
export const FACES = 15;

export interface Clip { name: string; start: number; count: number; loop: boolean; hold?: boolean; seconds: number; stride: number; layer: 'legs' | 'full'; hit?: number }
export interface Motion {
  clean?: Database;
  frames: Int16Array; clips: Record<string, Clip>; parent: number[]; rest: Float32Array;
  /** Recorded takes with their travel, see ../motion/moves.ts. */
  moves?: { info: MovesFile; bin: Int16Array };
  /** Points that are not joints: fingertips and the ends of the knuckle row. */
  tips: Record<string, [number, number, number]>;
}
/** One drawable material's worth of a character: shared attributes and, per level and group, a range of indices. */
export interface Kind { name: 'cloth' | 'skin' | 'hair' | 'glass' | 'limb' | 'brow'; geometry: THREE.BufferGeometry; levels: Uint32Array[][] }
export interface Person { /** Which expressions its face has, see MOOD in tools/characters/players/base.py. */ mood?: number; groups: string[]; kinds: Kind[]; hair: THREE.Texture }
/** Finger bones of the left hand in the order a grip stores them. The right hand's are twelve further on, except the first ones. */
export const FINGERS = {
  L: [40, 41, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 12, 42, 53], R: [43, 44, 64, 66, 67, 68, 69, 70, 71, 72, 73, 74, 19, 45, 65],
} as const;
const JOINTS = ['indexA', 'indexB', 'indexC', 'midA', 'midB', 'midC', 'ringA', 'ringB', 'ringC', 'pinkA', 'pinkB', 'pinkC', 'thumb', 'thumb2', 'thumb3'];
/** One hand on one weapon, in the weapon's frame: turn of the hand, place of the wrist, turn of every finger bone. */
export interface Grasp { q: Float32Array; p: Float32Array; fingers: Float32Array }
export interface Grip { main: Record<'L' | 'R', Grasp>; support: Record<'L' | 'R', Grasp> | null; /** Forefinger on the trigger: three bones. */ trigger: Record<'L' | 'R', Float32Array> | null }
interface StoredHand { q: number[]; p: number[]; fingers: Record<string, number[]> }
type StoredGrips = Record<string, { main: StoredHand; support?: StoredHand; trigger?: Record<string, number[]> }>;

export function grips(stored: StoredGrips): Record<string, Grip> {
  // The solver holds every weapon right-handed. The other hand is the mirror image.
  const both = (h: StoredHand, own: 'L' | 'R'): Record<'L' | 'R', Grasp> => {
    const flat = Float32Array.from(JOINTS.flatMap((j) => h.fingers[j + own] ?? [0, 0, 0, 1])), as = { q: Float32Array.from(h.q), p: Float32Array.from(h.p), fingers: flat };
    const flip = (q: Float32Array) => q.map((v, i) => (i % 4 === 1 || i % 4 === 2 ? -v : v)), other = { q: flip(as.q), p: as.p.map((v, i) => (i ? v : -v)), fingers: flip(flat) };
    return own === 'R' ? { R: as, L: other } : { L: as, R: other };
  };
  return Object.fromEntries(Object.entries(stored).map(([id, g]) => {
    const t = g.trigger ? Float32Array.from(JOINTS.slice(0, 3).flatMap((j) => g.trigger![`${j}R`])) : null;
    return [id, { main: both(g.main, 'R'), support: g.support ? both(g.support, 'L') : null, trigger: t && { R: t, L: t.map((v, i) => (i % 4 === 1 || i % 4 === 2 ? -v : v)) } }];
  }));
}

export interface Shared { grips: Record<string, Grip>; motion: Motion; skin: THREE.Texture; /** Relief of the skin, its gloss, and where hairs of a beard stand. */ pores: THREE.Texture; detail: THREE.DataArrayTexture; folds: THREE.Texture; print: THREE.Texture }

const PATH = 'characters/players';

async function unzip(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  // A server may already have undone the compression because of the file name.
  const head = new Uint8Array(buffer, 0, 2);
  return head[0] === 0x1f && head[1] === 0x8b ? new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buffer;
}

async function picture(assets: AssetStore, name: string, width?: number): Promise<ImageBitmap> {
  return createImageBitmap(new Blob([await assets.buffer(`${PATH}/${name}`)]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(width ? { resizeWidth: width, resizeQuality: 'high' as const } : {}) });
}
async function flat(assets: AssetStore, name: string, repeat = false, width?: number): Promise<THREE.Texture> {
  const texture = new THREE.Texture(await picture(assets, name, width));
  releasePixels(texture);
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
  context.canvas.width = context.canvas.height = 0;
  releasePixels(texture);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
  texture.name = `players ${name}`; texture.needsUpdate = true;
  return texture;
}

export async function loadShared(assets: AssetStore, small = false): Promise<Shared> {
  await assets.ensure('characters');
  const [info, frames, skin, pores, detail, folds, print, held] = await Promise.all([
    assets.json<{ parents: number[]; rest: number[][]; tips: Motion['tips']; clips: Clip[] }>(`${PATH}/motion.json`), assets.buffer(`${PATH}/motion.bin`),
    flat(assets, 'skin.webp', false, small ? 1024 : undefined), flat(assets, 'pores.webp', false, small ? 1024 : undefined), stack(assets, 'detail.webp'), flat(assets, 'folds.webp', true), flat(assets, 'print.webp'), assets.json<StoredGrips>(`${PATH}/grips.json`),
  ]);
  // Without the recordings he still walks, with the older clips. The same if the two files are not from one build.
  const clean = await recordings();
  const moves = gait.on ? await Promise.all([assets.json<MovesFile>(`${PATH}/moves.json`), assets.buffer(`${PATH}/moves.bin`)]).then(([info, bin]) => { const need = info.takes.reduce((n, t) => n + t.count, 0) * info.width * 2; if (bin.byteLength !== need) throw new Error(`moves.bin has ${bin.byteLength} bytes, moves.json describes ${need}`); return { info, bin: new Int16Array(bin) }; })
    .catch((error: unknown) => { console.warn('The recorded walk is missing, the players use the older clips:', error); return undefined; }) : undefined;
  return { grips: grips(held), motion: { clean, moves, frames: new Int16Array(frames), clips: Object.fromEntries(info.clips.map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, skin, pores, detail, folds, print };
}

type Stored = { name: Kind['name']; vertices: number; position: number; normal: number; uv: number; skinIndex: number; skinWeight: number; color: number; extra: number; morphs: number; morph: number; slope: number; levels: [number, number][][] };
/** `look` is what they wear: nothing added for the clothes of the game, `home` for the ones they slept in. */
export async function loadPerson(assets: AssetStore, who: CharacterId, look: 'street' | 'home' = 'street'): Promise<Person> {
  const id = look === 'street' ? who : `${who}_${look}`;
  const [info, blob, hair] = await Promise.all([assets.json<{ bones?: number; faces?: number; mood?: number; bytes?: number; groups: string[]; morphRange: number; slopeRange: number; kinds: Stored[] }>(`${PATH}/${id}.json`), assets.buffer(`${PATH}/${id}.bin.gz`).then(unzip), flat(assets, `hair_${who}.webp`)]);
  // A body made for another skeleton is drawn in loose pieces. Better none than that, and a message that says why.
  if (info.bones !== BONES) throw new Error(`${id} was packed for ${info.bones ?? 'an older set of'} bones and the code has ${BONES}. Run tools/characters/players/build.sh ${id}, or reload.`);
  if (info.faces !== FACES) throw new Error(`${id} was packed for ${info.faces ?? 5} expressions and the code has ${FACES}. Run tools/characters/players/build.sh ${id}, or reload.`);
  if (info.bytes !== undefined && info.bytes !== blob.byteLength) throw new Error(`${id}.json and ${id}.bin.gz are from different builds. Reload the page.`);
  const kinds = info.kinds.map((k): Kind => {
    const g = new THREE.BufferGeometry(), n = k.vertices;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(blob, k.position, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(blob, k.normal, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(blob, k.uv, n * 2), 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint32Array.from(new Uint8Array(blob, k.skinIndex, n * 4)), 4));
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
  return { groups: info.groups, kinds, hair, mood: info.mood };
}
/**
 * Going up a ladder. One step of the clip, left and right, is four rungs of ours (`ladder()` in stage/props.ts: the first at 0.28 m, then every 0.303): the clip itself climbs a metre with it. It was
 * played as 0.6 m, and counted from the height of the sea: hands and shoes slid down the ladder all the way up. `begins`: metres above its foot at which a step begins.
 * `hands`, `shoes`: what is left to the rung then. `deep`: how far before him the hands of the clip close.
 */
export const RUNGS = { first: 0.28, each: 0.303, step: 4 * 0.303, begins: -0.113, hands: 0, shoes: 0.075, deep: 0.4 };
