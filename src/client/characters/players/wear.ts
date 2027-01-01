import * as THREE from 'three/webgpu';
import type { AssetStore, ClientContext } from '../../core/context.ts';
import type { PlayerId, Snapshot, Vec3 } from '../../../shared/types.ts';
import type { Animator } from './animator.ts';
import { B, BONES, type Person } from './data.ts';
import { clamp, type Flat } from './maths.ts';
import { cuts } from '../motion/span.ts';

// What players put on over their own clothes: a Brother's coat, a life jacket, four costumes. One garment fits all four. It is a
// skinned mesh on the body's own bones and in the body's own cloth material, so it gets wet, dirty, torn and lit like the rest.
// Who wears what is read from the snapshot alone, so every machine and whoever joins late sees the same. tools/characters/wear makes them.

export const GARMENTS = ['coats', 'king', 'sergeant', 'tree', 'brother', 'vest'] as const;
export type Garment = (typeof GARMENTS)[number];

/** Which garments a mission can need, so that they are there before somebody reaches for one. */
export const WARDROBE: Record<string, readonly Garment[]> = { '05-still-water': ['brother'], '07-high-water': ['vest'], '08-command-performance': ['coats', 'king', 'sergeant', 'tree'] };

const COSTUMES = ['king', 'sergeant', 'tree'] as const;
type Seen = Pick<Snapshot, 'tick' | 'told' | 'props'> & { players: readonly { id: PlayerId; position: Vec3; health: number }[] };

/** Who wears what now. `was` is the answer of the last time: some signals only say that something was taken, not by whom. */
export function wearing(mission: string, now: Seen, was: ReadonlyMap<PlayerId, Garment> = new Map()): Map<PlayerId, Garment> {
  const out = new Map<PlayerId, Garment>(), when = (id: string) => now.told?.find((t) => t.id === id)?.at ?? -1;
  const nearest = (at: Vec3 | undefined, among = now.players) => { let best: (typeof among)[number] | undefined, far = Infinity; if (at) for (const p of among) { const d = (p.position[0] - at[0]) ** 2 + (p.position[1] - at[1]) ** 2 + (p.position[2] - at[2]) ** 2; if (d < far) { far = d; best = p; } } return best; };
  if (mission === '05-still-water') {
    for (const p of now.players) if (when(`coat/taken/${p.id}`) > when(`coat/off/${p.id}`)) out.set(p.id, 'brother');
  } else if (mission === '07-high-water') {
    const taken = when('life/vest'); if (taken < 0) return out;
    for (const p of now.players) if (when(`life/vest/on/${p.id}`) >= 0) out.set(p.id, 'vest');
    if (out.size) return out;
    for (const p of now.players) if (was.get(p.id) === 'vest') out.set(p.id, 'vest');
    // Until the mission says who: whoever stands at the hook in the moment it is taken.
    if (!out.size && now.tick - taken < 45) { const who = nearest(now.props?.find((q) => q.id === 'life/vest')?.position, now.players.filter((p) => p.health > 0)); if (who) out.set(who.id, 'vest'); }
  } else if (mission === '08-command-performance') {
    // From the first costume on everybody has one. Three of them are followed by a prop; whoever has none of these wears their own jacket.
    if (when('part/coats') < 0) return out;
    for (const p of now.players) out.set(p.id, 'coats');
    for (const part of COSTUMES) { const prop = now.props?.find((q) => q.id === `worn/${part}`), who = prop?.active ? nearest(prop.position) : undefined; if (who) out.set(who.id, part); }
  }
  return out;
}

/** Round one axis of the resting body: how far out the garment is at each height and angle, in steps of 2 mm. 0 is where it leaves off. */
interface Cover { name: string; from: Vec3; d: Vec3; x: Vec3; y: Vec3; rows: number; cols: number; step: number; far: Uint8Array }
export interface Piece { name: Garment; attributes: Record<string, THREE.BufferAttribute>; levels: Uint32Array[]; hides: ReadonlySet<string>; sways: readonly string[]; covers: Cover[]; /** The inner rim of what sits on the head. */ head: { y: number; rx: number; rz: number; z: number } | null }
type Stored = { vertices: number; position: number; normal: number; uv: number; skinIndex: number; skinWeight: number; color: number; extra: number; levels: [number, number][]; hides: string[]; sways: string[]; head?: Piece['head']; covers: (Omit<Cover, 'far'> & { far: number })[]; bytes: number };
export interface Rail { bones: number; pieces: Partial<Record<Garment, Stored>> }

/** A ray that slipped through a seam left a pinhole in the map of what is covered, and the two cells that are taken off at every edge made a hole of five rows of it: crouching, Raghav's shirt came
 * through the closed front of his coat there. Where the map goes on above and below and the cloth does too, it is closed again. */
function mend(c: Cover, at: ArrayLike<number>) {
  const { rows, cols, far } = c, cloth = new Uint8Array(rows * cols);
  for (let i = 0; i < at.length; i += 3) {
    const x = at[i] - c.from[0], y = at[i + 1] - c.from[1], z = at[i + 2] - c.from[2], r = Math.round((x * c.d[0] + y * c.d[1] + z * c.d[2]) / c.step); if (r < 0 || r >= rows) continue;
    const a = Math.round((Math.atan2(x * c.y[0] + y * c.y[1] + z * c.y[2], x * c.x[0] + y * c.x[1] + z * c.x[2]) / (2 * Math.PI)) * cols); for (let d = -1; d <= 1; d++) cloth[r * cols + (((a + d) % cols) + cols) % cols] = 1;
  }
  for (let a = 0; a < cols; a++) for (let r = 1; r < rows; r++) {
    if (far[r * cols + a] || !far[(r - 1) * cols + a]) continue;
    let to = r, held = 0; while (to < rows && !far[to * cols + a]) held += cloth[to++ * cols + a];
    if (to < rows && to - r <= 5 && held > 0) for (let k = r; k < to; k++) far[k * cols + a] = Math.min(far[(r - 1) * cols + a], far[to * cols + a]);
    r = to;
  }
}
export function unfold(name: Garment, rail: Rail, blob: ArrayBuffer): Piece {
  const k = rail.pieces[name]; if (!k) throw new Error(`There is no ${name} on the rail. Run tools/characters/wear/build.sh ${name}.`);
  if (rail.bones !== BONES) throw new Error(`The garments were packed for ${rail.bones} bones and the code has ${BONES}. Run tools/characters/wear/build.sh.`);
  if (k.bytes !== blob.byteLength) throw new Error(`wear.json and wear_${name}.bin.gz are from different builds. Reload the page.`);
  const n = k.vertices;
  return {
    name, hides: new Set(k.hides), sways: k.sways, head: k.head ?? null, levels: k.levels.map(([at, count]) => new Uint32Array(blob, at, count)), covers: k.covers.map((c) => { const cover = { ...c, far: new Uint8Array(blob, c.far, c.rows * c.cols) }; mend(cover, new Float32Array(blob, k.position, n * 3)); return cover; }),
    attributes: {
      position: new THREE.BufferAttribute(new Float32Array(blob, k.position, n * 3), 3), normal: new THREE.BufferAttribute(new Int8Array(blob, k.normal, n * 4), 4, true), uv: new THREE.BufferAttribute(new Float32Array(blob, k.uv, n * 2), 2),
      skinIndex: new THREE.BufferAttribute(Uint32Array.from(new Uint8Array(blob, k.skinIndex, n * 4)), 4), skinWeight: new THREE.BufferAttribute(new Uint8Array(blob, k.skinWeight, n * 4), 4, true), tint: new THREE.BufferAttribute(new Uint8Array(blob, k.color, n * 4), 4, true), extra: new THREE.BufferAttribute(new Uint8Array(blob, k.extra, n * 4), 4, true),
    },
  };
}
const PATH = 'characters/players';
async function load(assets: AssetStore, name: Garment, rail: Promise<Rail>): Promise<Piece> {
  const buffer = await assets.buffer(`${PATH}/wear_${name}.bin.gz`), head = new Uint8Array(buffer, 0, 2);
  // A server may already have undone the compression because of the file name.
  return unfold(name, await rail, head[0] === 0x1f && head[1] === 0x8b ? await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : buffer);
}

const ARMS: Record<number, string> = { [B.upperarmL]: 'upperL', [B.rootarmL]: 'upperL', [B.upperarmR]: 'upperR', [B.rootarmR]: 'upperR', [B.forearmL]: 'foreL', [B.twistL]: 'foreL', [B.forearmR]: 'foreR', [B.twistR]: 'foreR' };
const TRUNK = new Set<number>([B.pelvis, B.spine1, B.spine2, B.chest, B.neck, B.clavL, B.clavR, B.thighL, B.thighR, B.skirtF, B.skirtB, B.skirtL, B.skirtR, B.tail]);
/** Clothes that stick out of the garment by less than this at rest are left out too, or they would come through. Under the arm of a coat there is only the coat. */
const SLACK = 0.03, SLEEVED = 0.065;
/** 1 for every vertex of somebody's clothes that this garment hides from all sides. */
export function hidden(piece: Piece, position: ArrayLike<number>, bones: ArrayLike<number>, weights: ArrayLike<number>): Uint8Array {
  const n = position.length / 3, out = new Uint8Array(n), by = new Map(piece.covers.map((c) => [c.name, c])), trunk = by.get('trunk'), slack = by.has('upperL') ? SLEEVED : SLACK;
  const under = (c: Cover | undefined, i: number): boolean => {
    if (!c) return false;
    const x = position[i * 3] - c.from[0], y = position[i * 3 + 1] - c.from[1], z = position[i * 3 + 2] - c.from[2], r = Math.round((x * c.d[0] + y * c.d[1] + z * c.d[2]) / c.step); if (r < 0 || r >= c.rows) return false;
    const u = x * c.x[0] + y * c.x[1] + z * c.x[2], v = x * c.y[0] + y * c.y[1] + z * c.y[2], a = Math.round((Math.atan2(v, u) / (2 * Math.PI)) * c.cols), far = c.far[r * c.cols + ((a % c.cols) + c.cols) % c.cols];
    return far > 0 && Math.hypot(u, v) < far * 0.002 + slack;
  };
  for (let i = 0; i < n; i++) {
    let most = 0; for (let k = 1; k < 4; k++) if (weights[i * 4 + k] > weights[i * 4 + most]) most = k;
    const bone = bones[i * 4 + most], arm = ARMS[bone];
    // Round the shoulder a point may belong to the trunk or to the sleeve.
    out[i] = (bone === B.hood ? piece.hides.has('hood') : arm ? under(by.get(arm), i) || (arm.startsWith('upper') && under(trunk, i)) : TRUNK.has(bone) && (under(trunk, i) || (position[i * 3 + 1] > 1.3 && Math.abs(position[i * 3]) > 0.13 && under(by.get(position[i * 3] < 0 ? 'upperL' : 'upperR'), i)))) ? 1 : 0;
  }
  return out;
}

/** A cloth bone is a pendulum. Its tip lives in the world and lags behind by itself, as on the soldiers (army/compute.ts). */
interface Pendulum { bone: number; parent: number; length: number; pull: number; tip: THREE.Vector3; last: THREE.Vector3 }
const swinging = (bone: number, parent: number, length: number, pull: number): Pendulum => ({ bone, parent, length, pull, tip: new THREE.Vector3(), last: new THREE.Vector3() });
const SWAYS: Record<string, () => Pendulum[]> = {
  skirt: () => [B.skirtF, B.skirtB, B.skirtL, B.skirtR].map((b) => swinging(b, B.pelvis, 0.42, 60)),
  cloak: () => [36, 37, 38].map((b, i) => swinging(b, i ? 35 + i : B.chest, 0.36, 26)),
};
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const root = q(), back = q(), anchor = v(), home = v(), next = v(), fore = v(), side = v(), up = v(), step = v(), was = v(), knees = [v(), v()], bent = q(), hold = q(), DOWN = v(), here = v();

/** Which points of somebody's clothes a garment hides. The same for everybody who wears these clothes, and worked out once. */
const under = new WeakMap<Piece, Map<object, Uint8Array>>();
function covered(piece: Piece, kind: { geometry: THREE.BufferGeometry }): Uint8Array {
  let all = under.get(piece); if (!all) under.set(piece, all = new Map());
  let mask = all.get(kind.geometry); if (!mask) { const a = kind.geometry.attributes; all.set(kind.geometry, mask = hidden(piece, a.position.array, a.skinIndex.array, a.skinWeight.array)); }
  return mask;
}
function shape(piece: Piece, level: Piece['levels'][number], position = piece.attributes.position): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(piece.attributes)) g.setAttribute(name, name === 'position' ? position : a);
  g.setIndex(new THREE.BufferAttribute(level, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7); return g;
}

/** The garment on one body. */
export class Worn {
  what: Garment | null = null; private piece: Piece | null = null; private mesh: THREE.SkinnedMesh | null = null; private shapes: THREE.BufferGeometry[] = []; private level = -1; private readonly ahead = new Map<Piece, THREE.BufferGeometry>();
  private swings: Pendulum[] = []; private fresh = true; /** Seconds of the last step. */ private took = 1 / 60; private readonly at = new Float32Array(BONES * 3); private readonly turns = new Float32Array(BONES * 4);

  /** Takes a garment, or none. The body has to be dressed again afterwards: other parts of it are hidden now. */
  take(piece: Piece | null) { this.piece = piece; this.what = piece?.name ?? null; this.swings = (piece?.sways ?? []).flatMap((s) => SWAYS[s]()); this.fresh = true; }
  /** Gear that has no room under it stays off as long as it is worn. */
  hides(group: string): boolean { return this.piece?.hides.has(group) ?? false; }
  /** The triangles of somebody's clothes that can still be seen. */
  trim(kind: { name: string; geometry: THREE.BufferGeometry }, index: Uint32Array): Uint32Array {
    if (!this.piece?.covers.length || kind.name !== 'cloth') return index;
    const mask = covered(this.piece, kind);
    const out = new Uint32Array(index.length); let n = 0; for (let t = 0; t < index.length; t += 3) if (!(mask[index[t]] && mask[index[t + 1]] && mask[index[t + 2]])) { out[n++] = index[t]; out[n++] = index[t + 1]; out[n++] = index[t + 2]; }
    return out.slice(0, n);
  }
  /**
   * A garment of this mission before he puts it on, for `render.prepare()`. Its program takes about a second to build. Until 28 December that began when he took
   * the coat: his own clothes were trimmed already, and for that second he was a head, two hands and a gun.
   */
  foresee(piece: Piece, skeleton: THREE.Skeleton, material: THREE.Material, person: Person): THREE.SkinnedMesh | null {
    if (this.ahead.has(piece)) return null;
    for (const kind of person.kinds) if (piece.covers.length && kind.name === 'cloth') covered(piece, kind);
    const g = shape(piece, piece.levels[0]), mesh = new THREE.SkinnedMesh(g, material); this.ahead.set(piece, g);
    mesh.bindMode = THREE.DetachedBindMode; mesh.bind(skeleton, new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.name = `player will wear ${piece.name}`; return mesh;
  }
  /** He leaves the game. */
  leave(group: THREE.Group) { this.dispose(group); for (const g of this.ahead.values()) g.dispose(); this.ahead.clear(); }
  dispose(group: THREE.Group) { if (this.mesh) group.remove(this.mesh); for (const g of this.shapes) g.dispose(); this.mesh = null; this.shapes = []; this.level = -1; }
  /** Hangs it on the body, on the same bones and in the same material. */
  put(group: THREE.Group, skeleton: THREE.Skeleton, material: THREE.Material, person: Person | null) {
    this.dispose(group); if (!this.piece) return;
    const { attributes, levels, head } = this.piece, position = head && person ? fitted(this.piece, person) : attributes.position;
    this.shapes = levels.map((l) => shape(this.piece!, l, position));
    const mesh = this.mesh = new THREE.SkinnedMesh(this.shapes[0], material); mesh.bindMode = THREE.DetachedBindMode; mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = this.shapes[0].boundingSphere!.clone(); mesh.castShadow = mesh.receiveShadow = true; mesh.name = `player wears ${this.piece.name}`; group.add(mesh);
    return { mesh, shape: this.shapes[2] };
  }
  /** After the pose has been written into the bones and before they are drawn. `ground`: there is a floor at his feet. */
  update(dt: number, a: Animator, rest: Flat, bones: Float32Array, group: THREE.Object3D, level: number, ground: boolean, filmed = false) {
    if (!this.mesh) return;
    if (level !== this.level) { this.level = level; this.mesh.geometry = this.shapes[level]; } this.mesh.frustumCulled = !filmed;
    if (this.swings.length) this.swing(dt, a, rest, bones, group, ground);
  }
  private swing(dt: number, a: Animator, rest: Flat, bones: Float32Array, group: THREE.Object3D, ground: boolean) {
    const { p: P, q: Q } = a.pose, { at, turns } = this; at.set(P); turns.set(Q); root.copy(group.quaternion); here.copy(group.position); const bone = (b: number, out: THREE.Vector3) => out.fromArray(at, b * 3), axis = (b: number, x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyQuaternion(back.fromArray(turns, b * 4));
    // How far each thigh is out in front, seen from the hips: lying, hanging and sitting are the same to a skirt.
    axis(B.pelvis, 0, 0, -1, fore); axis(B.pelvis, 1, 0, 0, side); axis(B.pelvis, 0, 1, 0, up); const ahead = [[B.thighL, B.calfL], [B.thighR, B.calfR]].map(([t, c], i) => bone(c, knees[i]).sub(bone(t, was)).dot(fore)), upright = clamp(up.y * 1.6 - 0.3);
    // In steps of a sixtieth, see motion/span.ts; the way of the step before counts for as long as that step was.
    const n_ = cuts(dt), h = Math.max(1e-4, Math.min(dt, 0.1) / n_);
    for (let i = 0; i < this.swings.length; i++) {
      const s = this.swings[i], b = s.bone, skirt = b < 36; hold.fromArray(turns, s.parent * 4); anchor.set(rest[b * 3] - rest[s.parent * 3], rest[b * 3 + 1] - rest[s.parent * 3 + 1], rest[b * 3 + 2] - rest[s.parent * 3 + 2]).applyQuaternion(hold).add(bone(s.parent, was)); anchor.toArray(at, b * 3);
      home.set(0, -1, skirt ? 0 : 0.16).normalize().applyQuaternion(hold).multiplyScalar(s.length).add(anchor);
      if (skirt) { const n = i % 4, reach = n === 0 ? Math.max(...ahead) : n === 1 ? Math.min(...ahead) : ahead[n - 2]; home.addScaledVector(fore, reach * 0.92); if (n > 1) home.addScaledVector(side, (n === 3 ? 1 : -1) * (0.04 + 0.17 * Math.abs(reach))); }
      // From the body's frame into the world and back: the tip is where it was, whatever the body did.
      const toWorld = (x: THREE.Vector3) => x.applyQuaternion(root).add(here), toBody = (x: THREE.Vector3) => x.sub(here).applyQuaternion(back.copy(root).conjugate());
      was.copy(home); toWorld(was); if (this.fresh || s.tip.distanceTo(was) > 1.2) { s.tip.copy(was); s.last.copy(was); }
      for (let j = 0; j < n_; j++) { if (j) { s.last.copy(s.tip); s.tip.copy(next); } next.copy(s.tip).add(step.copy(s.tip).sub(s.last).multiplyScalar(0.93 ** (h * 60) * (j ? 1 : h / this.took))); step.copy(was).sub(s.tip).multiplyScalar(s.pull); step.y -= 9.8; next.addScaledVector(step, h * h); }
      if (skirt) { step.copy(next).sub(was); const d = step.length(); if (d > 0.125) next.copy(was).addScaledVector(step, 0.125 / d); }
      s.last.copy(s.tip); toBody(next);
      if (skirt && i % 4 === 0) { const knee = Math.max(...[B.calfL, B.calfR].map((c) => bone(c, step).sub(anchor).dot(fore))); const d = knee + 0.09 - step.copy(next).sub(anchor).dot(fore); if (d > 0) next.addScaledVector(fore, d); }
      // A mantle stays behind the back and the legs, unless he lies on it.
      if (!skirt) { const legs = Math.max(...[B.calfL, B.calfR].map((c) => bone(c, step).dot(fore) * -1)) * upright + 0.1, floor = Math.max(anchor.dot(fore) * -1 - 0.02, b > 36 && upright > 0.5 ? legs : -1e9), d = floor + next.dot(fore); if (d > 0) next.addScaledVector(fore, -d); }
      // Whoever lies on the ground has his coat beside him, not in the road.
      const low = skirt ? 0.02 : 0.09; if (ground && next.y < low) next.y = low;
      next.sub(anchor).normalize(); DOWN.copy(home).sub(anchor).normalize(); bent.setFromUnitVectors(DOWN, next).multiply(hold); bent.toArray(turns, b * 4); next.multiplyScalar(s.length).add(anchor); s.tip.copy(next); toWorld(s.tip); write(bones, b, bent, anchor, rest);
    }
    this.fresh = false; this.took = h;
  }
}
/** One skinning matrix: turn, place, and back out of the resting pose. The same sum as Rig.write. */
function write(out: Float32Array, b: number, { x, y, z, w }: THREE.Quaternion, p: THREE.Vector3, rest: Flat) {
  const o = b * 16, a = b * 3, m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0], at = [p.x, p.y, p.z];
  for (let i = 0; i < 12; i++) out[o + i] = m[i]; for (let i = 0; i < 3; i++) out[o + 12 + i] = at[i] - m[i] * rest[a] - m[4 + i] * rest[a + 1] - m[8 + i] * rest[a + 2]; out[o + 15] = 1;
}
/** What sits on the head is widened to whatever hair or hat is there. */
export function fitted(piece: Piece, person: Person): THREE.BufferAttribute {
  const rim = piece.head!, old = piece.attributes.position, joints = piece.attributes.skinIndex.array, wide: number[] = [], front: number[] = [], rear: number[] = [];
  for (const kind of person.kinds) if (kind.name === 'cloth' || kind.name === 'hair') person.groups.forEach((g, i) => { if (g !== 'hat' && g !== 'hair') return; const p = kind.geometry.attributes.position.array; for (const t of kind.levels[i][1]) if (Math.abs(p[t * 3 + 1] - rim.y) < 0.02) { wide.push(Math.abs(p[t * 3])); (p[t * 3 + 2] < rim.z ? front : rear).push(Math.abs(p[t * 3 + 2] - rim.z)); } });
  // A few single strands may stick out. The brim of a cap may too: the ring stands on it.
  const most = (a: number[]) => (a.length ? a.sort((x, y) => x - y)[Math.floor((a.length - 1) * 0.94)] : 0), x = clamp((most(wide) + 0.002) / rim.rx, 0.9, 1.3), z0 = clamp((Math.min(most(front), rim.rz * 1.15) + 0.002) / rim.rz, 0.9, 1.15), z1 = clamp((most(rear) + 0.002) / rim.rz, 0.9, 1.35), out = Float32Array.from(old.array);
  for (let i = 0; i < old.count; i++) if (joints[i * 4] === B.head) { const dz = out[i * 3 + 2] - rim.z; out[i * 3] *= x; out[i * 3 + 2] = rim.z + dz * (dz < 0 ? z0 : z1); }
  return new THREE.BufferAttribute(out, 3);
}

/** Keeps the garments of this mission ready and knows who has which. */
export class Outfits {
  private pieces = new Map<Garment, Piece | null>(); private now: Map<PlayerId, Garment> = new Map(); private mission = ''; private tick = -1; private rail: Promise<Rail> | null = null;
  /** Waits for nothing. Until a garment has arrived its wearer keeps the clothes they came in. */
  init(ctx: ClientContext) { this.mission = ctx.level?.mission.id ?? ''; for (const g of WARDROBE[this.mission] ?? []) this.fetch(ctx.assets, g); }
  private fetch(assets: AssetStore, g: Garment) { if (this.pieces.has(g)) return; this.pieces.set(g, null); this.rail ??= assets.json<Rail>(`${PATH}/wear.json`); load(assets, g, this.rail).then((p) => this.pieces.set(g, p), (error) => console.error(`Nobody can be seen in the garment "${g}".`, error)); }
  /** Once a frame. Only a new snapshot can change anything. ?wear=king puts one garment on everybody, to look at it. */
  follow(ctx: ClientContext) {
    const s = ctx.snapshot; if (!s || s.tick === this.tick) return; this.tick = s.tick; const asked = ctx.params.get('wear') as Garment | null;
    if (asked && GARMENTS.includes(asked)) { this.fetch(ctx.assets, asked); this.now = new Map(s.players.map((p) => [p.id, asked])); } else if (WARDROBE[this.mission]) this.now = wearing(this.mission, s, this.now);
  }
  /** The garments of this mission that have arrived. */
  get arrived(): Piece[] { return [...this.pieces.values()].filter((p): p is Piece => !!p); }
  /** What this player should have on, if it has arrived. */
  of(id: PlayerId): Piece | null { const g = this.now.get(id); return (g && this.pieces.get(g)) || null; }
}
