// The drawn skin of players and of the people of the stage, at a few hundred places: soles, seat, palms, fingers, and some of everything else.
import * as T from 'three';
import type { Body as Player } from '../../src/client/characters/players/index.ts';
import type { onStage } from './stage.ts';
type Folk = ReturnType<typeof onStage>[number];
const FEET = { L: new Set([22, 23]), R: new Set([26, 27]) }, SEAT = new Set([0, 51, 20, 24]), SHINS = new Set([21, 25]), TRUNK = new Set([1, 2, 3, 48]), HEAD = new Set([4, 5, 49]);
export const HANDS = { L: [9, 10, 11, 12, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62], R: [16, 17, 18, 19, 43, 44, 45, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74] };
const inL = new Set(HANDS.L), inR = new Set(HANDS.R);
export type Part = 'soleL' | 'soleR' | 'seat' | 'shin' | 'back' | 'head' | 'handL' | 'handR' | 'rest';
/** Places on the skin: where, and its four bones. */
interface Shape { at: Float32Array; bone: Uint8Array; weight: Float32Array; part: Part[]; rest: Float32Array }
const shapes = new Map<string, Shape>();
function sample(key: string, list: { position: T.BufferAttribute; skinIndex: T.BufferAttribute; skinWeight: T.BufferAttribute; index: ArrayLike<number> }[], rest: Float32Array): Shape {
  const known = shapes.get(key); if (known) return known;
  const rows: { p: number[]; b: number[]; w: number[]; main: number }[] = [];
  for (const g of list) { const seen = new Set<number>(); for (let i = 0; i < g.index.length; i++) { const v = g.index[i]; if (seen.has(v)) continue; seen.add(v); const b = [0, 1, 2, 3].map((k) => g.skinIndex.getComponent(v, k)), w = [0, 1, 2, 3].map((k) => g.skinWeight.getComponent(v, k)); rows.push({ p: [g.position.getX(v), g.position.getY(v), g.position.getZ(v)], b, w, main: b[w.indexOf(Math.max(...w))] }); } }
  const low = Math.min(...rows.filter((r) => FEET.L.has(r.main) || FEET.R.has(r.main)).map((r) => r.p[1])), knee = rest[21 * 3 + 1], hip = rest[1];
  const part = (r: (typeof rows)[number]): Part => FEET.L.has(r.main) && r.p[1] < low + 0.012 ? 'soleL' : FEET.R.has(r.main) && r.p[1] < low + 0.012 ? 'soleR' : inL.has(r.main) ? 'handL' : inR.has(r.main) ? 'handR' : SEAT.has(r.main) && r.p[1] > knee + 0.16 && r.p[2] > rest[2] - 0.02 && r.p[1] < hip + 0.06 ? 'seat' : SHINS.has(r.main) ? 'shin' : TRUNK.has(r.main) && r.p[2] > rest[11] ? 'back' : HEAD.has(r.main) ? 'head' : 'rest';
  const by = new Map<Part, typeof rows>(); for (const r of rows) { const k = part(r); by.has(k) ? by.get(k)!.push(r) : by.set(k, [r]); }
  const most: Record<Part, number> = { soleL: 26, soleR: 26, seat: 60, shin: 24, back: 30, head: 24, handL: 40, handR: 40, rest: 40 }, kept: typeof rows = [], names: Part[] = [];
  for (const [k, all] of by) { const step = Math.max(1, all.length / most[k]); all.sort((a, b) => a.p[2] - b.p[2] || a.p[0] - b.p[0]); for (let i = 0; i < all.length; i += step) { kept.push(all[i | 0]); names.push(k); } }
  const s: Shape = { at: Float32Array.from(kept.flatMap((r) => r.p)), bone: Uint8Array.from(kept.flatMap((r) => r.b)), weight: Float32Array.from(kept.flatMap((r) => { const sum = r.w.reduce((a, b) => a + b, 0) || 1; return r.w.map((w) => w / sum); })), part: names, rest };
  shapes.set(key, s); return s;
}
export interface Posed { who: string; kind: 'player' | 'folk'; /** x, y, z of every place, in the world. */ at: Float32Array; part: Part[]; /** Joints in the world. */ joint(i: number): T.Vector3; /** Middle of the closed hand and the way out of its palm. */ palm: { L: { at: T.Vector3; out: T.Vector3 }; R: { at: T.Vector3; out: T.Vector3 } }; feet: number; pose?: string; role?: string; tall: number }
function pose(who: string, kind: Posed['kind'], s: Shape, rows: ArrayLike<number>, tall: number): Posed {
  const n = s.part.length, at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = s.at[i * 3], y = s.at[i * 3 + 1], z = s.at[i * 3 + 2]; for (let k = 0; k < 4; k++) { const w = s.weight[i * 4 + k]; if (!w) continue; const o = s.bone[i * 4 + k] * 12; for (let r = 0; r < 3; r++) at[i * 3 + r] += w * (rows[o + r * 4] * x + rows[o + r * 4 + 1] * y + rows[o + r * 4 + 2] * z + rows[o + r * 4 + 3]); } }
  const turned = (b: number, x: number, y: number, z: number, one: number) => { const o = b * 12; return new T.Vector3(...([0, 1, 2].map((r) => rows[o + r * 4] * x + rows[o + r * 4 + 1] * y + rows[o + r * 4 + 2] * z + rows[o + r * 4 + 3] * one) as [number, number, number])); };
  const joint = (i: number) => turned(i, s.rest[i * 3], s.rest[i * 3 + 1], s.rest[i * 3 + 2], 1);
  const palm = (S: 'L' | 'R') => { const h = S === 'L' ? 9 : 16, first = S === 'L' ? 10 : 17, sgn = S === 'L' ? 1 : -1, r = s.rest, w = [r[h * 3], r[h * 3 + 1], r[h * 3 + 2]], f = [r[first * 3], r[first * 3 + 1], r[first * 3 + 2]], mid = w.map((v, k) => v + (f[k] - v) * 0.85) as [number, number, number];
    // At rest the arms hang out to the side and the palms face down and inwards: out of the palm is across the fingers and the thumb.
    const thumb = S === 'L' ? 42 : 45, a = f.map((v, k) => v - w[k]), b = [0, 1, 2].map((k) => r[thumb * 3 + k] - w[k]), out = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map((v) => v * -sgn), l = Math.hypot(...out) || 1;
    return { at: turned(h, ...mid, 1), out: turned(h, out[0] / l, out[1] / l, out[2] / l, 0).normalize() }; };
  let feet = Infinity; for (let i = 0; i < n; i++) if (s.part[i] === 'soleL' || s.part[i] === 'soleR') feet = Math.min(feet, at[i * 3 + 1]);
  return { who, kind, at, part: s.part, joint, palm: { L: palm('L'), R: palm('R') }, feet, tall };
}
const rows = new Float32Array(76 * 12);
export function folk(f: Folk): Posed {
  const g = f.folk.body[1] ?? f.folk.body[0], a = g.attributes as unknown as Record<string, T.BufferAttribute>;
  const s = sample('folk ' + f.folk.who.id, [{ position: a.position, skinIndex: a.skinIndex, skinWeight: a.skinWeight, index: g.index!.array }], f.body.motion.rest as Float32Array);
  f.body.put(rows, 0, f.world, [0, 0, 0]);
  const p = pose((f as unknown as { key: string }).key, 'folk', s, rows, f.body.tall); p.role = f.folk.who.id; return p;
}
const m4 = new T.Matrix4();
export function player(id: number, b: Player): Posed | null {
  const own = b as unknown as { meshes: T.SkinnedMesh[]; shapes: T.BufferGeometry[][]; skeleton: { boneMatrices: Float32Array }; rig: { rest: Float32Array }; group: T.Group; character: string; look: string };
  if (!own.meshes.length || !own.group.visible) return null;
  const list = own.meshes.map((m, i) => [m, own.shapes[i].find((g) => g.index?.count)] as const).filter(([m, g]) => g && !/glass|brow|hair/.test(m.name));
  const s = sample(`player ${own.character} ${own.look} ${list.map(([, g]) => g!.id).join()}`, list.map(([, g]) => { const a = g!.attributes as unknown as Record<string, T.BufferAttribute>; return { position: a.position, skinIndex: a.skinIndex, skinWeight: a.skinWeight, index: g!.index!.array }; }), own.rig.rest);
  for (let i = 0; i < 76; i++) { m4.fromArray(own.skeleton.boneMatrices, i * 16).premultiply(own.group.matrixWorld); const e = m4.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[i * 12 + r * 4 + c] = e[c * 4 + r]; }
  return pose(`player ${id}`, 'player', s, rows, 1);
}
