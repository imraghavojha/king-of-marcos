import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import { thin } from './aside.ts';
import { render, surface } from '../render/api.ts';
import { tsl, type Node } from '../render/tsl.ts';

/**
 * The small things that stand close to the players, from the workshop in tools/models/things: assets/built/things. They have the names, sizes and origins of
 * the drawings in props.ts, supplies.ts and street.ts, and those are what is seen while there is no file, or no such thing in it.
 */
interface Level { n: number; t: number; p: number; r: number; uv: number; c: number; f: number; i: number; j?: number; bones?: Bone[] }
/** Name, parent (-1: none), and where it is in the pose the thing is drawn in. */
export type Bone = [name: string, parent: number, x: number, y: number, z: number];
/** Metres from the lens at which the second and the third shape take over, for a thing of half a metre. Larger ones keep the finer shape for longer. */
export const FROM = [5, 13];
/** Things of which there is more than one shape. */
export const OTHERS: Record<string, string[]> = { rock: ['rock2'] };
const models = new Map<string, T.BufferGeometry[]>();
let look: T.MeshStandardNodeMaterial | undefined;

/** Places and corner numbers are written as steps from the one before (tools/models/things/pack.py): all low bytes, then all high ones, and steps back are odd. */
function steps(bytes: ArrayBuffer, at: number, n: number): Uint16Array {
  const b = new Uint8Array(bytes, at, n * 2), out = new Uint16Array(n);
  for (let k = 0, v = 0; k < n; k++) { const z = b[k] | (b[k + n] << 8); out[k] = v += (z >> 1) ^ -(z & 1); }
  return out;
}

/** Reads the file: length and JSON of what is where, then the numbers. `mean`: the finish without a second picture, for Low. */
export function unpack(bytes: ArrayBuffer, mean = false): Map<string, T.BufferGeometry[]> {
  const size = new DataView(bytes).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))) as Record<string, Level[]>, from = 4 + size, out = new Map<string, T.BufferGeometry[]>();
  for (const [name, levels] of Object.entries(head)) out.set(name, levels.map(({ n, t, p, r, uv, c, f, i, j, bones }) => {
    const g = new T.BufferGeometry(), own = new Uint8Array(bytes, from + f, n * 3), finish = new Float32Array(n * 3), axes = new Int16Array(steps(bytes, from + p, n * 3).buffer), places = new Float32Array(n * 3);
    // First all x, then all y, then all z.
    for (let k = 0; k < n * 3; k++) places[k] = axes[(k % 3) * n + ((k / 3) | 0)] / 16384;
    // How rough: a share of what the picture says, or without the picture the average of this material. How much of it is metal.
    for (let k = 0; k < n; k++) { finish[k * 3] = mean ? own[k * 3 + 2] / 255 : (own[k * 3] / 255) * 2; finish[k * 3 + 1] = own[k * 3 + 1] / 255; }
    g.setAttribute('position', new T.BufferAttribute(places, 3));
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(new Int8Array(bytes, from + r, n * 3), (v) => v / 127), 3));
    g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(new Uint16Array(bytes, from + uv, n * 2), (v) => v / 16384), 2));
    g.setAttribute('color', new T.BufferAttribute(Float32Array.from(new Uint8Array(bytes, from + c, n * 3), (v) => 2 * (v / 255) ** 2), 3));
    g.setAttribute('finish', new T.BufferAttribute(finish, 3));
    if (j !== undefined) {
      const held = new Uint8Array(bytes, from + j, n * 4), who = new Uint16Array(n * 4), share = new Float32Array(n * 4);
      for (let k = 0; k < n * 4; k += 4) for (let b = 0; b < 2; b++) { who[k + b] = held[k + b]; share[k + b] = held[k + 2 + b] / 255; }
      g.setAttribute('skinIndex', new T.BufferAttribute(who, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(share, 4));
    }
    if (bones) g.userData.bones = bones;
    g.setIndex(new T.BufferAttribute(steps(bytes, from + i, t * 3), 1)); g.computeBoundingSphere(); return g;
  }));
  return out;
}

async function picture(ctx: ClientContext, path: string, colour: boolean): Promise<T.Texture> {
  const image = await createImageBitmap(new Blob([await ctx.assets.buffer(path)], { type: 'image/jpeg' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new T.Texture(image);
  // The strips of the sheet repeat to the side.
  t.flipY = false; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}

/** One material for all of them: the sheet, coloured and shaded by the corners. Low has no bumps, and src/client/lean draws `map` and corners by itself. */
function material(skin: T.Texture, relief: T.Texture | null): T.MeshStandardNodeMaterial {
  const m = new T.MeshStandardNodeMaterial({ map: skin, vertexColors: true }), finish: Node = tsl.attribute('finish', 'vec3');
  m.name = 'small things';
  if (relief) {
    const at: Node = tsl.texture(relief, tsl.uv());
    m.roughnessNode = at.b.mul(finish.x).clamp(0.05, 1); m.normalNode = tsl.normalMap(tsl.vec3(at.rg, 1));
  } else m.roughnessNode = finish.x;
  m.metalnessNode = finish.y;
  return surface(m as never, { porosity: 0.5, puddles: 0 }) as unknown as T.MeshStandardNodeMaterial;
}

/** One file of shapes with its pictures. Null when it is known to be missing; fails when it does not come. */
export async function fetch(ctx: ClientContext, bin: string, skinned: string, bumps: string): Promise<{ made: Map<string, T.BufferGeometry[]>; look: T.MeshStandardNodeMaterial } | null> {
  const low = ctx.tier === 'low';
  if (ctx.assets.has?.(`things/${bin}.bin`) === false) return null;
  const [file, skin, relief] = await Promise.all([ctx.assets.buffer(`things/${bin}.bin`), picture(ctx, `things/${low ? 'low' : 'full'}/${skinned}.jpg`, true), low ? null : picture(ctx, `things/full/${bumps}.jpg`, false)]);
  return { made: unpack(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), low), look: material(skin, relief) };
}

/** The next mission asks again if it did not work. */
let coming: Promise<void> | undefined;
/** Never fails. Until it is through, and for good when a file is missing, build() knows nothing and the older drawings are used. */
export function load(ctx: ClientContext): Promise<void> {
  return (coming ??= (async () => {
    const got = await fetch(ctx, 'things', 'skin', 'relief'); if (!got) return false;
    const { made } = got; look = got.look;
    for (const [name, levels] of made) models.set(name, levels);
    return true;
  })().catch((e) => { console.info('Small things: the older drawings stay.', String(e)); return false; }).then((came) => { if (!came) coming = undefined; })).then(() => {
    // Every shape once, and one without a shadow, behind the title card: nothing of theirs is to be made in the middle of play.
    if (render.playing || !look) return;
    const all = [...models].flatMap(([name, levels]) => levels.map((g) => { const m = build(name)!; m.geometry = g; return m; })), plain = all[0]?.clone();
    if (plain) {
      // All shapes share this sheet. Aside wears the same cached fade on a close prop.
      const faded = plain.clone();
      faded.material = thin(look);
      plain.castShadow = false;
      render.prepare(...all, plain, faded);
    }
  });
}

let more: Promise<boolean> | undefined;
/** What the army throws, shoots and carries, and what lies about to be thrown: the same sheet, a file of its own. src/client/combat asks for it. False: the older drawings. */
export function arms(ctx: ClientContext): Promise<boolean> {
  return (more ??= load(ctx).then(async () => {
    if (!look || ctx.assets.has?.('things/ordnance.bin') === false) return false;
    const file = await ctx.assets.buffer('things/ordnance.bin');
    for (const [name, levels] of unpack(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), ctx.tier === 'low')) models.set(name, levels);
    return true;
  }).catch((e) => { console.info('Ordnance: the older drawings stay.', String(e)); return false; }).then((came) => { if (!came) more = undefined; return came; }));
}
/** For those who draw many at once: the three shapes and the one material. Low starts with the second shape. */
export function parts(name: string, low = false): { levels: T.BufferGeometry[]; look: T.MeshStandardNodeMaterial } | null {
  const l = models.get(name); return l && look ? { levels: low ? [l[1], l[1], l[2]] : l, look } : null;
}

/** Is there a model for this name by now? */
export const has = (name: string): boolean => models.has(name);
/** Null: use the older drawing. `place`: whoever has a name of his own gets one of several shapes, always the same. */
export function build(name: string, place = ''): T.Mesh | null {
  const more = place ? (OTHERS[name] ?? []).filter((n) => models.has(n)) : []; let seed = 0; for (const c of place) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const own = more.length ? [name, ...more][seed % (more.length + 1)] : name, levels = models.get(own); if (!levels || !look) return null;
  const m = new T.Mesh(levels[0], look); m.name = name; m.userData.shape = own; m.receiveShadow = m.castShadow = true; return m;
}
/** The shape that is fine enough for this distance in metres. It changes a little later on the way back, or it would flicker at the border. */
export function fit(object: T.Object3D, name: string, far: number): void {
  const m = object as T.Mesh, levels = models.get((m.userData.shape as string | undefined) ?? name); if (!levels) return;
  const now = levels.indexOf(m.geometry); if (now < 0) return;
  const d = far / Math.max(0.6, (levels[0].boundingSphere!.radius / 0.35) * m.scale.x), k = d > FROM[1] + (now === 2 ? -1 : 0) ? 2 : d > FROM[0] + (now >= 1 ? -0.5 : 0) ? 1 : 0;
  if (k !== now) m.geometry = levels[k];
}
/** For the tests, which have no pictures. */
export function use(made: Map<string, T.BufferGeometry[]>, with_: T.MeshStandardNodeMaterial | undefined): void { models.clear(); for (const [name, levels] of made) models.set(name, levels); look = with_; }
