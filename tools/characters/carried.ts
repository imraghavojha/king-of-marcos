// The weapon in his hands, against his own body and in the real game: walking, running, aiming, shooting, reloading, crouching, turning. Every fourth tick the drawn gun, all of it, is held against the triangles of his drawn body, part by part.
// No browser, no graphics chip.   node --experimental-strip-types --no-warnings tools/characters/carried.ts carbine,pistol [--who raghav] [--keys "w 1; r 2"] [--trace]
import type { WeaponId } from '../../src/shared/types.ts';
import { B } from '../../src/client/characters/players/data.ts';
import type { Body } from '../../src/client/characters/players/index.ts';
import { play, type Row } from './keys.ts';
import { gun } from './locomotion/gun.ts';
import { load } from './physical/picture.ts';

/** Legs of a walk, each with a name of its own by its keys. */
export const KEYS = 'wait 1; w 1.6; w+shift 2; w 0.5; wait 0.6; s 1.2; a 1; d 1; wait 0.9 turn 170 0; wait 0.3; w+shift 1 turn 90 0; rmb 1; rmb+w 1.2; rmb+a 1; rmb+d 1; rmb+lmb 0.7; r 0.3; wait 2.4; rmb+lmb 0.7; w+r 0.3; w 2.4; rmb 0.7 turn 0 35; rmb 0.7 turn 0 -70; rmb 0.3 turn 0 35; c 1.2; c+w 1.6; c+a 0.8; c 0.6 turn 120 0; c+rmb 1; c+rmb+w 1; c+rmb+lmb 0.6; c+r 0.3; c 2.4; wait 0.8';
const PARTS: [string, number[]][] = [['trunk', [0, 1, 2, 3, 6, 13]], ['head', [4, 5]], ['left upper arm', [7, 46]], ['right upper arm', [14, 47]], ['left forearm', [8]], ['right forearm', [15]], ['left thigh', [20]], ['right thigh', [24]], ['left shin', [21, 22]], ['right shin', [25, 26]]], OF = new Map(PARTS.flatMap(([, j], i) => j.map((k) => [k, i] as const)));
export interface In { part: string; does: string; /** Pictures with more than 1.5 cm of it in him, of how many. */ n: number; of: number; most: number; t: number; where: string }
export async function carried(weapon: WeaponId, { who = 'raghav', keys = KEYS, every = 4, trace = false }: { who?: string; keys?: string; every?: number; trace?: boolean } = {}): Promise<In[]> {
  const shape = await gun(weapon), kinds = load('assets/built/characters/players', who), m = new Float32Array(120 * 16), out = new Map<string, In>(), count = new Map<string, number>(); let n = 0;
  const some: number[] = [], step = Math.max(1, Math.round(shape.p.length / 3 / 90)); for (let i = 0; i < shape.p.length; i += 3 * step) some.push(i);
  await play({ mission: '10-epiphany', act: 'court', at: [-180.5, -25.34, 720.5], keys, weapon, drawn: (b: Body, r: Row) => {
    if (n++ % every) return; const a = b.animator; (a as unknown as { rig: { write(p: unknown, m: Float32Array): void } }).rig.write(a.pose, m); const v3 = b.mount.position, q = b.mount.quaternion, g = b.group, inv = g.quaternion.clone().invert(), p = v3.clone();
    const does = `${r.stance}${/rmb/.test(r.keys) ? ' aims' : ''}${/lmb/.test(r.keys) ? ' shoots' : ''}${r.reloads ? ' reloads' : ''} ${r.v > 4 ? 'runs' : r.v > 0.3 ? 'goes' : 'stands'}`; count.set(does, (count.get(does) ?? 0) + 1);
    const pts = some.map((i) => { p.set(shape.p[i], shape.p[i + 1], shape.p[i + 2]).applyQuaternion(q).add(v3).sub(g.position).applyQuaternion(inv); return [p.x, p.y, p.z] as const; });
    const soup: number[][] = PARTS.map(() => []);
    for (const k of kinds) { const v = new Float32Array(k.p.length), of = new Int8Array(v.length / 3).fill(-1), done = new Uint8Array(v.length / 3);
      for (const i of k.tri) { if (done[i]) continue; done[i] = 1; let x = 0, y = 0, z = 0, most = 0, bone = 0; const [px, py, pz] = [k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]]; for (let e = 0; e < 4; e++) { const w = k.w[i * 4 + e] / 255; if (!w) continue; const j = k.j[i * 4 + e], o = j * 16; if (w > most) { most = w; bone = j; } x += w * (m[o] * px + m[o + 4] * py + m[o + 8] * pz + m[o + 12]); y += w * (m[o + 1] * px + m[o + 5] * py + m[o + 9] * pz + m[o + 13]); z += w * (m[o + 2] * px + m[o + 6] * py + m[o + 10] * pz + m[o + 14]); } v[i * 3] = x; v[i * 3 + 1] = y; v[i * 3 + 2] = z; of[i] = OF.get(bone) ?? -1; }
      for (let i = 0; i < k.tri.length; i += 3) { const s = of[k.tri[i]]; if (s < 0 || of[k.tri[i + 1]] < 0 || of[k.tri[i + 2]] < 0) continue; for (let e = 0; e < 3; e++) for (let c = 0; c < 3; c++) soup[s].push(v[k.tri[i + e] * 3 + c]); } }
    for (let s = 0; s < PARTS.length; s++) { const S = soup[s]; if (!S.length) continue; let x0 = 9, y0 = 9, z0 = 9, x1 = -9, y1 = -9, z1 = -9; for (let i = 0; i < S.length; i += 3) { x0 = Math.min(x0, S[i]); x1 = Math.max(x1, S[i]); y0 = Math.min(y0, S[i + 1]); y1 = Math.max(y1, S[i + 1]); z0 = Math.min(z0, S[i + 2]); z1 = Math.max(z1, S[i + 2]); }
      let deep = 0, at = 0; for (let k = 0; k < pts.length; k++) { const [X, Y, Z] = pts[k]; if (X < x0 || X > x1 || Y < y0 || Y > y1 || Z < z0 || Z > z1) continue; let round = 0, best = 9;
        for (let i = 0; i < S.length; i += 9) { const ax = S[i] - X, ay = S[i + 1] - Y, az = S[i + 2] - Z, bx = S[i + 3] - X, by = S[i + 4] - Y, bz = S[i + 5] - Z, cx = S[i + 6] - X, cy = S[i + 7] - Y, cz = S[i + 8] - Z, A = Math.sqrt(ax * ax + ay * ay + az * az), C = Math.sqrt(bx * bx + by * by + bz * bz), D = Math.sqrt(cx * cx + cy * cy + cz * cz); round += 2 * Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), A * C * D + (ax * bx + ay * by + az * bz) * D + (bx * cx + by * cy + bz * cz) * A + (cx * ax + cy * ay + cz * az) * C); best = Math.min(best, A, C, D, Math.hypot(ax + bx + cx, ay + by + cy, az + bz + cz) / 3); }
        if (Math.abs(round) / (4 * Math.PI) > 0.5 && best > deep) { deep = best; at = some[k]; } }
      if (deep <= 0.015) continue; const key = PARTS[s][0] + '|' + does, had = out.get(key) ?? { part: PARTS[s][0], does, n: 0, of: 0, most: 0, t: 0, where: '' }; out.set(key, had); had.n++; if (deep > had.most) { had.most = deep; had.t = r.t; had.where = [0, 1, 2].map((e) => shape.p[at + e].toFixed(2)).join(' '); } if (trace) console.log(r.t.toFixed(2), r.keys, PARTS[s][0], (deep * 100).toFixed(1)); }
  } });
  for (const o of out.values()) o.of = count.get(o.does)!; return [...out.values()].sort((a, b) => b.n * b.most - a.n * a.most);
}
void B;
if (process.argv[1]?.endsWith('characters/carried.ts')) { const a = process.argv.slice(2), opt = (k: string) => { const i = a.indexOf(`--${k}`); return i < 0 ? undefined : a.splice(i, 2)[1]; }, who = opt('who'), keys = opt('keys'), trace = a.includes('--trace');
  for (const w of a[0].split(',')) for (const r of await carried(w as WeaponId, { ...(who ? { who } : {}), ...(keys ? { keys } : {}), trace })) console.log(`${w.padEnd(13)} ${r.part.padEnd(16)} ${r.does.padEnd(30)} ${r.n} of ${r.of} pictures, most ${(r.most * 100).toFixed(1)} cm at ${r.t.toFixed(2)} s, point of the gun ${r.where}`); }
