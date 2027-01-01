// Does it fit? Puts a packed garment on a packed player in the poses of play, with the game's own animator and the game's own wear.ts,
// and measures. No picture.  node --experimental-strip-types --no-warnings tools/characters/wear/fit.ts [garment...] [--who raghav] [--where] [--bad]
// --where says at which place, --bad prints only what is too much.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { MeshBVH } from 'three-mesh-bvh';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, WeaponId } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, BONES, grips, type Clip, type Kind, type Motion, type Person } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { played } from '../locomotion/recorded.ts';
import { GARMENTS, Worn, unfold, type Garment, type Piece, type Rail } from '../../../src/client/characters/players/wear.ts';

const read = (path: string): ArrayBuffer => { const b = readFileSync(path); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const open = (path: string): ArrayBuffer => { const b = gunzipSync(readFileSync(path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export function loadRig(folder: string): Rig {
  const info = JSON.parse(readFileSync(join(folder, 'motion.json'), 'utf8')), motion: Motion = { ...played(folder), frames: new Int16Array(read(join(folder, 'motion.bin'))), clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  return new Rig(motion, grips(JSON.parse(readFileSync(join(folder, 'grips.json'), 'utf8'))));
}
export function loadGarment(folder: string, name: Garment): Piece | null { const at = join(folder, `wear_${name}.bin.gz`); return existsSync(at) ? unfold(name, JSON.parse(readFileSync(join(folder, 'wear.json'), 'utf8')) as Rail, open(at)) : null; }
/** Clothes and hair of one person, as data.ts reads them. */
export function loadBody(folder: string, who: string): Person {
  const info = JSON.parse(readFileSync(join(folder, `${who}.json`), 'utf8')), blob = open(join(folder, `${who}.bin.gz`));
  const kinds = (info.kinds as { name: Kind['name']; vertices: number; position: number; normal: number; skinIndex: number; skinWeight: number; levels: [number, number][][] }[]).filter((k) => k.name === 'cloth' || k.name === 'hair').map((k): Kind => { const g = new THREE.BufferGeometry(), n = k.vertices; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(blob, k.position, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(blob, k.normal, n * 4), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(blob, k.skinIndex, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(blob, k.skinWeight, n * 4), 4, true)); return { name: k.name, geometry: g, levels: k.levels.map((group) => group.map(([at, count]) => new Uint32Array(blob, at, count))) }; });
  return { groups: info.groups, kinds, hair: null as never };
}

type Scene = { weapon?: WeaponId; state?: Partial<PlayerState>; shown?: Partial<Shown>; speed?: number; /** Where the ground is not under the feet. */ off?: boolean };
const seat = (pose: string): Shown['seat'] => ({ hands: [[-0.17, 0.98, -0.42], [0.17, 0.98, -0.42]], feet: [[-0.12, 0.1, -0.62], [0.12, 0.1, -0.62]], pose, drives: true, window: 0, recline: 0.2 }) as Shown['seat'];
export const POSES: Record<string, Scene> = {
  stand: {}, unarmed: { state: { unarmed: true } as Partial<PlayerState>, shown: { lowered: true, safe: true } }, aim: { state: { aiming: true } }, pistol: { weapon: 'pistol', state: { aiming: true } }, walk: { speed: 1.5, shown: { lowered: true, safe: true } }, run: { speed: 4.6 }, sprint: { speed: 7.4 }, crouch: { state: { stance: 'crouch' }, weapon: 'pumpShotgun' },
  slide: { state: { stance: 'slide' }, speed: 5 }, downed: { state: { stance: 'downed', health: 0 }, weapon: 'pistol' }, drive: { shown: { seat: seat('sit') }, off: true }, ride: { shown: { seat: { ...seat('ride')!, hands: [[-0.07, 0.63, -0.39], [0.07, 0.65, -0.36]], feet: [[-0.36, -0.21, -0.09], [0.36, -0.21, -0.09]] } }, off: true },
  hang: { state: { stunt: { kind: 'hang', on: 1, u: 4, t: 40, n: 0, face: 0 } } as Partial<PlayerState>, off: true }, climb: { state: { stunt: { kind: 'climb', on: 0, u: 1, t: 40, n: 0, face: 0 }, velocity: [0, 1.4, 0] } as Partial<PlayerState>, off: true },
};
const ARM = new Set<number>([B.upperarmL, B.rootarmL, B.forearmL, B.twistL, B.handL, B.upperarmR, B.rootarmR, B.forearmR, B.twistR, B.handR]);

/** The animator throws dice for glances, breath and gestures. Here they fall the same way every time, or a limit would mean nothing. */
function sameDice<T>(seed: number, work: () => T): T {
  const real = Math.random; let x = seed * 7919 + 1; Math.random = () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
  try { return work(); } finally { Math.random = real; }
}
/** Plays a scene three times with other dice and hands over the bones, cloth bones included, several times. */
export function play(rig: Rig, scene: Scene, worn: Worn, each: (bones: Float32Array, a: Animator) => void, times = 2) { for (const seed of [1, 2, 3]) sameDice(seed, () => once(rig, scene, worn, each, times)); }
function once(rig: Rig, scene: Scene, worn: Worn, each: (bones: Float32Array, a: Animator) => void, times: number) {
  const p = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: scene.weapon ?? 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...scene.state } as PlayerState;
  const a = new Animator(rig), s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: p.aiming ? 1 : 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false, ...scene.shown }, bones = new Float32Array(BONES * 16), group = new THREE.Group();
  for (let i = 0; i < 90 + times * 7; i++) { s.position[2] -= (scene.speed ?? 0) / 60; a.update(1 / 60, s, null, null); group.position.fromArray(s.position); group.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.yaw); rig.write(a.pose, bones); worn.update(1 / 60, a, rig.rest, bones, group, 1, !scene.off); if (i >= 90 && (i - 90) % 7 === 0) each(bones, a); }
}
export function skin(position: ArrayLike<number>, joints: ArrayLike<number>, weights: ArrayLike<number>, m: Float32Array): Float32Array {
  const n = position.length / 3, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const f = weights[i * 4 + k] / 255; if (!f) continue; const o = joints[i * 4 + k] * 16, x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2]; for (let r = 0; r < 3; r++) out[i * 3 + r] += f * (m[o + r] * x + m[o + 4 + r] * y + m[o + 8 + r] * z + m[o + 12 + r]); }
  return out;
}
/** What lies below a garment at rest does not depend on the pose. */
const known = new WeakMap<Piece, WeakMap<Person, number[]>>();
function below(piece: Piece, body: Person, find: () => number[]): number[] {
  let of = known.get(piece); if (!of) known.set(piece, of = new WeakMap()); let list = of.get(body); if (!list) of.set(body, list = find()); return list;
}
export interface Fit { /** Clothes that come through: share of what lies below the garment, in per cent. */ through: number; where: string; /** Longest edge that grew to more than twice its length, metres. */ torn: number; tear: string; /** Vertices in front of the face. Sleeves do not count: he raises his arms himself. */ face: number; lying: string; /** Lowest point above the ground. */ low: number }
export function examine(rig: Rig, piece: Piece, body: Person, scene: Scene, times = 2, /** A fault on purpose: nothing under the garment is left out, and his own clothes are pushed forwards by so many metres once he is posed. */ pushed = NaN): Fit {
  const sleeves = piece.covers.some((x) => x.name === 'upperL'), worn = new Worn(), group = new THREE.Group(), material = new THREE.MeshBasicMaterial(); worn.take(piece); worn.put(group, new THREE.Skeleton(Array.from({ length: BONES }, () => new THREE.Bone())), material, body);
  const mesh = group.children[0] as THREE.SkinnedMesh, g = mesh.geometry.attributes, tri = piece.levels[1], cloth = body.kinds.find((k) => k.name === 'cloth')!, c = cloth.geometry.attributes, parts = body.groups.map((name, i) => (name === 'body' && !worn.hides(name) ? cloth.levels[i][1] : null)).filter((x) => x !== null), all = Uint32Array.from(parts.flatMap((x) => [...x])), index = pushed >= 0 ? all : worn.trim(cloth, all);
  // Below it at rest: whoever steps outwards from here meets the garment.
  const at = g.position.array as Float32Array, tree = (v: Float32Array) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(v, 3)); q.setIndex(new THREE.BufferAttribute(tri.slice(), 1)); return new MeshBVH(q); }, ray = new THREE.Ray(), used = new Set(index), P = c.position.array, N = c.normal.array;
  const meets = (t: MeshBVH, p: ArrayLike<number>, n: ArrayLike<number>, i: number, far: number) => { ray.direction.set(n[0], n[1], n[2]).normalize(); ray.origin.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).addScaledVector(ray.direction, -0.002); return t.raycastFirst(ray, THREE.DoubleSide, 0, far) !== null; };
  const resting = tree(at.slice()), TILTS = [[0, 0, 0], [0.9, 0, 0], [-0.9, 0, 0], [0, 0.9, 0], [0, -0.9, 0], [0, 0, 0.9], [0, 0, -0.9]],
    // Not what lies near an opening: one may look in there. Nor a standing collar: it looks out at the neck of everything.
    lies = below(piece, body, () => [...new Set(all)].filter((i) => !(c.skinIndex.array[i * 4] === B.neck && P[i * 3 + 1] > 1.53) && TILTS.every((d) => meets(resting, P, [N[i * 4] / 127 + d[0], N[i * 4 + 1] / 127 + d[1], N[i * 4 + 2] / 127 + d[2]], i, 0.14)))), under = lies.filter((i) => used.has(i)), fit: Fit = { through: 0, where: '', torn: 0, tear: '', lying: '', face: 0, low: 9 }, spots = new Map<string, number>(), edge = (v: ArrayLike<number>, a: number, b: number) => Math.hypot(v[a * 3] - v[b * 3], v[a * 3 + 1] - v[b * 3 + 1], v[a * 3 + 2] - v[b * 3 + 2]); let out = 0, seen = 0; // what was left out cannot come through, but it counts as covered
  const names = Object.keys(B) as (keyof typeof B)[];
  play(rig, scene, worn, (bones, a) => {
    const v = skin(at, g.skinIndex.array, g.skinWeight.array, bones), w = skin(P, c.skinIndex.array, c.skinWeight.array, bones), t = tree(v.slice()), n = [0, 0, 0]; seen += lies.length; for (let i = 2; pushed && i < w.length; i += 3) w[i] -= pushed;
    for (const i of under) { const o = c.skinIndex.array[i * 4] * 16; for (let r = 0; r < 3; r++) n[r] = bones[o + r] * N[i * 4] + bones[o + 4 + r] * N[i * 4 + 1] + bones[o + 8 + r] * N[i * 4 + 2]; if (!meets(t, w, n, i, 0.3)) {
      // A bare arm may leave an open mantle, and a shirt stands beside the open edge of a life jacket. It is only through if the garment is now inside him there.
      if (!sleeves && !meets(t, w, [-n[0], -n[1], -n[2]], i, 0.06)) continue;
       out++; const key = `${names.find((b) => B[b] === c.skinIndex.array[i * 4])} ${P[i * 3 + 1].toFixed(1)} ${N[i * 4 + 2] < 0 ? 'front' : 'back'}`; spots.set(key, (spots.get(key) ?? 0) + 1); } }
    for (let k = 0; k < tri.length; k += 3) for (const [e, f] of [[0, 1], [1, 2], [2, 0]]) { const x = tri[k + e], y = tri[k + f], now = edge(v, x, y); if (now > 0.06 && now > edge(at, x, y) * 2.2 && now > fit.torn) { fit.torn = now; const bone = (i: number) => names.find((b) => B[b] === g.skinIndex.array[i * 4]) ?? g.skinIndex.array[i * 4]; fit.tear = `${bone(x)} to ${bone(y)}, from ${(edge(at, x, y) * 100).toFixed(0)} cm at ${[0, 1, 2].map((r) => at[x * 3 + r].toFixed(2)).join(' ')}`; } }
    // Back into the resting head: the box from the brow to the chin and forwards has to stay empty.
    const h = B.head * 16, m = new THREE.Matrix4().fromArray(bones, h).invert(), q = new THREE.Vector3(); let before = 0; for (const i of new Set(tri)) { q.fromArray(v, i * 3); if (v[i * 3 + 1] < fit.low) { fit.low = v[i * 3 + 1]; fit.lying = `${names.find((b) => B[b] === g.skinIndex.array[i * 4])} ${[0, 1, 2].map((r) => at[i * 3 + r].toFixed(2)).join(' ')}`; } if (ARM.has(g.skinIndex.array[i * 4])) continue; q.applyMatrix4(m); if (Math.abs(q.x) < 0.075 && q.y > 1.545 && q.y < 1.715 && q.z < -0.09) before++; } fit.face = Math.max(fit.face, before); void a;
  }, times);
  fit.through = seen ? (out / seen) * 100 : 0; fit.where = [...spots].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, x]) => `${k} ${Math.round((x / Math.max(out, 1)) * 100)}%`).join(', '); return fit;
}

/** What a fitting may show: a few points at a collar, a coat stretched over a stride. */
export const tooMuch = (f: Fit): boolean => f.through > 3 || f.torn > 0.32 || f.face > 10;

if (process.argv[1]?.endsWith('fit.ts')) {
  const args = process.argv.slice(2), who = args.includes('--who') ? args[args.indexOf('--who') + 1].split(',') : ['raghav', 'aadin', 'dhruv', 'mohit'], bad = args.includes('--bad'), where = bad || args.includes('--where'), folder = 'assets/built/characters/players', rig = loadRig(folder), asked = GARMENTS.filter((g) => args.includes(g)); let shown = 0, worse = 0;
  for (const name of asked.length ? asked : GARMENTS) { const piece = loadGarment(folder, name); if (!piece) { console.log(`${name}: not built`); continue; } for (const id of who) { const body = loadBody(folder, id); for (const [pose, scene] of Object.entries(POSES)) { const f = examine(rig, piece, body, scene); shown++; const much = tooMuch(f); worse += much ? 1 : 0; if (!bad || much) console.log(`${name.padEnd(9)}${id.padEnd(8)}${pose.padEnd(8)} through ${f.through.toFixed(1).padStart(5)}%  torn ${(f.torn * 100).toFixed(0).padStart(3)} cm  before the face ${String(f.face).padStart(3)}  low ${f.low.toFixed(2).padStart(5)}${where && f.through > 0.5 ? `  ${f.where}` : ''}${where && f.torn > 0.1 ? `  | ${f.tear}` : ''}${where && f.low < 0 ? `  | lowest ${f.lying}` : ''}`); } } }
  console.log(`${shown} fittings, ${worse} of them bad.`);
  if (!shown) { console.error('Nothing was measured: no garment is built.'); process.exit(1); }
}
