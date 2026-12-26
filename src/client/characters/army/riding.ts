// The riding cape: the long cloak cut off above the saddle, as a second shape beside it. A long one hangs on the thighs of its man, and in the saddle a sixth of its lower half lay inside the horse.
// It is made when the pack is loaded: the same triangles over its own points, so nothing has to be baked and the file stays as it is.
import type { ArmyData, Part } from './data.ts';
import { normal, place, point } from './flesh.ts';

/** Metres over the soles, standing, where it ends: at the hips, just over the saddle. Six centimetres lower it touches the horse. */
export const HEM = 0.94;
const LONG = /^cloak(_[a-z]+)?$/, done = new WeakSet<ArmyData>();
export const riding = (name: string) => `riding_${name}`;

export function shortCloaks(data: ArmyData) {
  if (done.has(data)) return; done.add(data);
  const long = data.parts.filter((p) => LONG.test(p.name)); if (!long.length) return;
  const old = data.vertices, all = new Uint32Array(old.length + long.reduce((n, p) => n + p.vertexCount * 6, 0)); all.set(old); let to = old.length;
  for (const p of long) {
    const from = p.vertexBase * 6, at: number[][] = [], way: number[][] = [], rim: number[] = []; all.copyWithin(to, from, from + p.vertexCount * 6);
    for (let i = 0; i < p.vertexCount; i++) { at.push(point(old, from + i * 6, data.range)); way.push(normal(old, from + i * 6)); if (at[i][1] >= HEM && at[i][1] < HEM + 0.12) rim.push(i); }
    for (let i = 0; i < p.vertexCount; i++) {
      const [x, y, z] = at[i]; if (y >= HEM) continue; const turn = Math.atan2(x, z); let best = -1, least = Infinity;
      // The point of the rim on the same side of him and of the cloth.
      for (const k of rim) { const q = at[k], d = Math.atan2(q[0], q[2]) - turn, far = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) + (q[1] - HEM) * 0.8 + (way[i][0] * way[k][0] + way[i][2] * way[k][2] < 0 ? 0.5 : 0); if (far < least) { least = far; best = k; } }
      if (best < 0) continue; const o = to + i * 6; for (let k = 0; k < 6; k++) all[o + k] = old[from + best * 6 + k]; place(all, o, data.range, [at[best][0], HEM, at[best][2]]);
    }
    const part: Part = { ...p, id: data.parts.length, name: riding(p.name), vertexBase: to / 6, min: [p.min[0], HEM, p.min[2]] }; data.parts.push(part); data.part.set(part.name, part); to += p.vertexCount * 6;
  }
  data.vertices = all;
}

/** The tail of a horse in a cloth: metres it hangs further back than that of a bare one, from a hand's breadth under its root on, and how much of it follows the croup, as the cloth does, instead of its own joints.
 *  At a gallop those swing it forward under the horse: more than half of it lay in the cloth, up to half a metre deep. */
export const TAIL = 0.14, CALM = 0.7;
const CROUP = 0, hung = new WeakSet<ArmyData>();
/** Only horses in a cloth wear this tail. It is changed once, when the pack is loaded. */
export function hangTail(data: ArmyData) {
  const p = data.part.get('horse_tail'); if (!p || hung.has(data)) return; hung.add(data); const v = data.vertices, lanes = [0, 8, 16, 24], from = p.vertexBase * 6, end = from + p.vertexCount * 6; let top = -Infinity;
  for (let o = from; o < end; o += 6) top = Math.max(top, point(v, o, data.range)[1]);
  for (let o = from; o < end; o += 6) {
    const q = point(v, o, data.range), t = Math.max(0, Math.min(1, (top - 0.06 - q[1]) / 0.22)), k = t * t * (3 - 2 * t); if (k) place(v, o, data.range, [q[0], q[1], q[2] + TAIL * k]);
    const hangs = new Map<number, number>([[CROUP, 0]]); for (const l of lanes) { const bone = (v[o + 3] >>> l) & 255, w = (v[o + 4] >>> l) & 255, goes = bone === CROUP ? 0 : w * CALM; if (!w) continue; hangs.set(bone, (hangs.get(bone) ?? 0) + w - goes); hangs.set(CROUP, hangs.get(CROUP)! + goes); }
    // Four bones at the most, and their shares make 255 again.
    const most = [...hangs].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([bone, w]) => [bone, Math.round(w)]); most[0][1] += 255 - most.reduce((n, m) => n + m[1], 0);
    v[o + 3] = most.reduce((n, m, j) => (n | (m[0] << lanes[j])) >>> 0, 0); v[o + 4] = most.reduce((n, m, j) => (n | (m[1] << lanes[j])) >>> 0, 0);
  }
  p.max = [p.max[0], p.max[1], p.max[2] + TAIL];
}
