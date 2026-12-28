import * as T from 'three/webgpu';
import type { AssetStore } from '../../core/context.ts';
import { releasePixels } from '../../world/texture-array.ts';

/** Bones are the players' (src/client/characters/players/data.ts). A frame holds 28 turns and the place of the hips. */
export const BONES = 76,
  STORED = 28,
  FRAME = 116,
  LEVELS = 4;
/** Expressions, in the order tools/characters/people/pack.mjs stores them. */
export const FACE = { blink: 0, pain: 1, shout: 2, worry: 3, wide: 4, jaw: 5 } as const;
export const FACES = 6;
const PATH = 'characters/people';

export interface Clip {
  name: string;
  start: number;
  count: number;
  loop: boolean;
  seconds: number;
  stride: number;
  at: 'move' | 'stand' | 'low' | 'once';
  /** What is in the right hand. */
  prop?: 'phone' | 'case' | 'script' | 'bread';
  carries?: 'bag' | 'child';
  /** How the hands close, see grips.json. */
  grip?: { L?: GripName; R?: GripName };
}
export type GripName = 'phone' | 'handle' | 'cloth' | 'hand';
/** The right hand round a thing: a turn for each of fifteen finger bones, and where the middle of the thing is from the wrist, on the resting body. */
export interface Grip {
  q: number[][];
  place: number[];
}
export interface Grips extends Record<GripName, Grip> {
  /** Of the resting right hand: along the fingers, towards the thumb side, out of the palm. */
  axes: { f: number[]; s: number[]; out: number[] };
}
export interface Motion {
  grips: Grips;
  frames: Int16Array;
  clips: Record<string, Clip>;
  parent: number[];
  rest: Float32Array;
}
type Span = [at: number, count: number];
/** One line of people.json, written by the packer. */
export interface Who {
  id: string;
  sex: 'f' | 'm';
  age: number;
  /** Height in metres, then head, shoulders, hands and feet against the shared body. */
  size: [number, number, number, number, number];
  bones: number;
  bytes: number;
  vertices: number;
  moving: number;
  faces: number;
  range: number;
  morphRange: number;
  wide: boolean;
  position: number;
  normal: number;
  uv: number;
  joints: number;
  weights: number;
  tint: number;
  extra: number;
  morph: number;
  body: Span[];
  hair: Span[];
}
export interface Folk {
  who: Who;
  /** Geometry per level: everything solid, and hair. From the third level on hair is a part of the body, which saves a draw and a bald shadow. */
  body: T.InstancedBufferGeometry[];
  hair: (T.InstancedBufferGeometry | null)[];
  /** First texel of this person's expressions in the shared sheet. */
  face: number;
}

export async function unzip(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  // A server may already have undone the compression because of the file name.
  const head = new Uint8Array(buffer, 0, 2);
  return head[0] === 0x1f && head[1] === 0x8b ? new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buffer;
}
async function pixels(assets: AssetStore, path: string, width?: number) {
  const image = await createImageBitmap(new Blob([await assets.buffer(path)]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  if (!width || width >= image.width) return image;
  const small = await createImageBitmap(image, { resizeWidth: width, resizeHeight: Math.round((image.height * width) / image.width), resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  image.close();
  return small;
}
async function flat(assets: AssetStore, path: string, width?: number, repeat = false) {
  const t = new T.Texture(await pixels(assets, path, width));
  releasePixels(t);
  t.flipY = false;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.name = 'people ' + path;
  t.needsUpdate = true;
  return t;
}
/** Square tiles stacked top to bottom in one picture. */
async function stack(assets: AssetStore, path: string, width?: number, repeat = false) {
  const image = await pixels(assets, path, width),
    g = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0);
  const n = image.width,
    t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, n, image.height).data.buffer), n, n, Math.round(image.height / n));
  image.close();
  g.canvas.width = g.canvas.height = 0;
  releasePixels(t);
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.name = 'people ' + path;
  t.needsUpdate = true;
  return t;
}

export interface Sheets {
  skins: T.DataArrayTexture;
  relief: T.DataArrayTexture;
  detail: T.DataArrayTexture;
  folds: T.Texture;
  hair: T.Texture;
}
/** Low and medium read smaller pictures: these people are rarely nearer than three metres. */
export async function loadSheets(assets: AssetStore, tier: string): Promise<Sheets> {
  const [skin, cloth, strand] = tier === 'high' ? [1024, 512, 2048] : tier === 'medium' ? [512, 512, 1024] : [512, 256, 1024];
  const [skins, relief, detail, folds, hair] = await Promise.all([
    stack(assets, PATH + '/skins.webp', skin),
    stack(assets, PATH + '/relief.webp', skin),
    // The same cloth as the players wear.
    stack(assets, 'characters/players/detail.webp', cloth, true),
    flat(assets, 'characters/players/folds.webp', cloth * 2, true),
    flat(assets, PATH + '/hair.webp', strand),
  ]);
  return { skins, relief, detail, folds, hair };
}

export async function loadMotion(assets: AssetStore): Promise<Motion> {
  const [info, frames] = await Promise.all([assets.json<{ parents: number[]; rest: number[][]; clips: Clip[]; grips: Grips }>(PATH + '/motion.json'), assets.buffer(PATH + '/motion.bin')]);
  const all = new Int16Array(frames.slice(0));
  for (const c of info.clips) if (c.at === 'move') straighten(all, c);
  return { grips: info.grips, frames: all, // Until the next motion file two clips are called haul: carrying, which goes round, and pulling somebody up, which happens once.
    clips: Object.fromEntries(info.clips.map((c) => (c.name === 'haul' && c.loop ? { ...c, name: 'carry' } : c)).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()) };
}
type Turn = [number, number, number, number];
const times = (a: Turn, b: Turn): Turn => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const back = (q: Turn): Turn => [-q[0], -q[1], -q[2], q[3]];
/** How far a bone leans forwards, in radians. */
const leans = (q: Turn) => Math.atan2(-2 * (q[1] * q[2] + q[0] * q[3]), 1 - 2 * (q[0] ** 2 + q[2] ** 2));
/** Hips, two joints of the spine, chest and neck: each is the child of the one before. The thighs hang from the hips. */
const TRUNK = [0, 1, 2, 3, 4], THIGHS = [20, 24];
/**
 * Whoever runs leans forwards from the ankles, the chest a little further than the hips. The one who ran for `sprint`, and so for `flail`, `panic`
 * and `urge`, was measured with the hips tipped forwards by 26 degrees under an upright chest: a hollow back, and a shirt folded over the
 * behind. The hips come back up and the chest goes on ahead of them, half of the bend each way and a little more. Legs and gaze stay as they were.
 */
export function straighten(frames: Int16Array, { start, count }: Pick<Clip, 'start' | 'count'>) {
  const read = (f: number, i: number): Turn => { const o = (start + f) * FRAME + i * 4, n = Math.hypot(frames[o], frames[o + 1], frames[o + 2], frames[o + 3]) || 1; return [frames[o] / n, frames[o + 1] / n, frames[o + 2] / n, frames[o + 3] / n]; };
  const write = (f: number, i: number, q: Turn) => q.forEach((v, k) => (frames[(start + f) * FRAME + i * 4 + k] = Math.round(v * 32767)));
  const world = (f: number) => TRUNK.reduce<Turn[]>((all, i) => [...all, i ? times(all[i - 1], read(f, i)) : read(f, i)], []);
  let bend = 0;
  for (let f = 0; f < count; f++) { const w = world(f); bend += (leans(w[0]) - leans(w[3])) / count; }
  // The stroll and a limp have five degrees of it, and that is how they walk.
  if (bend < 0.14) return;
  // By how much each of them tips further forwards.
  const hips = -bend * 0.72, chest = bend * 0.42, by = [hips, hips * 0.62 + chest * 0.38, hips * 0.28 + chest * 0.72, chest, 0];
  for (let f = 0; f < count; f++) {
    const w = world(f), now = w.map((q, i) => times([Math.sin(-by[i] / 2), 0, 0, Math.cos(by[i] / 2)], q)), legs = THIGHS.map((i) => times(w[0], read(f, i)));
    TRUNK.forEach((i) => write(f, i, i ? times(back(now[i - 1]), now[i]) : now[0]));
    THIGHS.forEach((i, k) => write(f, i, times(back(now[0]), legs[k])));
  }
}
export const loadCast = (assets: AssetStore) => assets.json<{ people: Who[] }>(PATH + '/people.json').then((x) => x.people);

/** A shirt in the colour of her own skin: from behind she ran through the car park with nothing on. Until the next build of the people has the colour of cast.py. */
const DYED: Record<string, { from: readonly number[]; to: readonly number[] }> = { barefoot: { from: [126, 74, 58], to: [170, 176, 166] } };
export function redress(id: string, tint: Uint8Array) {
  const dye = DYED[id];
  if (!dye) return;
  for (let i = 0; i < tint.length; i += 4) if (dye.from.every((v, k) => Math.abs(tint[i + k] - v) < 5)) dye.to.forEach((v, k) => (tint[i + k] = v));
}
/** Texels a line of the sheet of expressions has. */
export const FACE_ROW = 1024;
/** Unpacks one person. `faces` is the shared sheet, four half floats a texel; this person's part begins at texel `at`. */
export async function loadFolk(assets: AssetStore, who: Who, faces: Uint16Array, at: number): Promise<Folk> {
  const blob = await unzip(await assets.buffer(`${PATH}/${who.id}.bin.gz`)),
    n = who.vertices;
  if (who.bones !== BONES || who.faces !== FACES || who.bytes !== blob.byteLength) throw Error(`${who.id} and people.json are from different builds. Run tools/characters/people/build.sh.`);
  const packed = new Int16Array(blob, who.position, n * 4),
    position = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    position[i * 3] = (packed[i * 4] / 32767) * who.range;
    position[i * 3 + 1] = (packed[i * 4 + 1] / 32767) * who.range + 0.9;
    position[i * 3 + 2] = (packed[i * 4 + 2] / 32767) * who.range;
  }
  const halves = new Uint16Array(blob, who.uv, n * 2),
    uv = Float32Array.from(halves, T.DataUtils.fromHalfFloat);
  const shape = new Int16Array(blob, who.morph, who.moving * FACES * 4);
  for (let i = 0; i < shape.length; i++) faces[at * 4 + i] = T.DataUtils.toHalfFloat((shape[i] / 32767) * who.morphRange);
  const shared: Record<string, T.BufferAttribute> = {
    position: new T.BufferAttribute(position, 3),
    normal: new T.BufferAttribute(new Int8Array(blob, who.normal, n * 4), 4, true),
    uv: new T.BufferAttribute(uv, 2),
    // The chip has no single bytes that are not fractions, so three.js widens these when they first arrive, and takes the wider list for another kind of
    // person: the first neighbour on the stairs had his shader worked out all over again, 35 ms in one picture. So they are wide from the start.
    skinIndex: new T.BufferAttribute(Uint32Array.from(new Uint8Array(blob, who.joints, n * 4)), 4),
    skinWeight: new T.BufferAttribute(new Uint8Array(blob, who.weights, n * 4), 4, true),
    tint: new T.BufferAttribute(new Uint8Array(blob, who.tint, n * 4), 4, true),
    extra: new T.BufferAttribute(new Uint8Array(blob, who.extra, n * 4), 4, true),
  };
  redress(who.id, shared.tint.array as Uint8Array);
  const list = ([from, count]: Span) => (who.wide ? new Uint32Array(blob, from, count) : new Uint16Array(blob, from, count));
  const make = (span: Span, more?: Span) => {
    if (!span[1]) return null;
    const g = new T.InstancedBufferGeometry();
    for (const [name, a] of Object.entries(shared)) g.setAttribute(name, a);
    g.setIndex(new T.BufferAttribute(more?.[1] ? (who.wide ? Uint32Array.of(...list(span), ...list(more)) : Uint16Array.of(...list(span), ...list(more))) : list(span), 1));
    g.instanceCount = 0;
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2);
    return g;
  };
  return { who, body: who.body.map((s, level) => make(s, level > 1 ? who.hair[level] : undefined)!), hair: who.hair.map((s, level) => (level > 1 ? null : make(s))), face: at };
}
