// How deep the weapon he holds is in his own drawn body, and how far its butt stands off it. Every twentieth picture of standing, going, sprinting, aiming and crouching, with every weapon that has a stock.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/butt.ts [weapon,...]
import { Button as K } from '../../../src/shared/types.ts';
import { load } from '../physical/picture.ts';
import type { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { gun, held } from './gun.ts';
import type { Leg } from './course.ts';
import { shots } from './leaps.ts';

export const LEGS: (Leg & { time: number })[] = [
  { name: 'stands', time: 1.6 }, { name: 'jogs', time: 2.4, move: [0, 1] }, { name: 'strafes', time: 1.6, move: [1, 0] }, { name: 'sprints', time: 2.4, move: [0, 1], keys: K.sprint }, { name: 'aims, goes', time: 1.6, move: [0, 1], keys: K.aim }, { name: 'aims, strafes', time: 1.6, move: [-1, 0], keys: K.aim },
  { name: 'aims', time: 1.4, keys: K.aim }, { name: 'aims, crouched', time: 1.6, keys: K.aim | K.crouch }, { name: 'crouches', time: 1.6, keys: K.crouch }, { name: 'crouched, goes', time: 1.6, move: [0, 1], keys: K.crouch },
];
export const LONG = ['carbine', 'battleRifle', 'huntingRifle', 'leverAction', 'pumpShotgun', 'autoShotgun', 'doubleBarrel', 'grenadeLauncher', 'crossbow', 'fiftyCal', 'beltFed'];
export interface Row { weapon: string; leg: string; /** Metres: the deepest its stock was in his trunk, neck or head, in the middle over the pictures and at most; and how far the butt stood off the nearest cloth. */ deep: number; most: number; gap: number; /** How far each palm was from its place on the gun is asked elsewhere; here how folded the elbow behind the trigger was, metres from shoulder to hand. */ fold: number }
const TRUNK = new Set([0, 1, 2, 3, 4, 5, 6, 13]), middle = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1] ?? 0;
export async function butts(weapon: string, legs: Leg[] = LEGS): Promise<Row[]> {
  const shape = await gun(weapon), kinds = load('assets/built/characters/players', 'raghav'), m = new Float32Array(120 * 16), rows = new Map<string, { deep: number[]; gap: number[]; fold: number }>(); let n = 0;
  const stock: number[] = [], plate: number[] = [], back = Math.max(...shape.p.filter((_, i) => i % 3 === 2)); for (let i = 0; i < shape.p.length; i += 3) { if (shape.p[i + 2] > 0.06) stock.push(i); if (shape.p[i + 2] > back - 0.012) plate.push(i); }
  shots(legs, {}, (a, t, leg, s) => {
    if (n++ % 20 || t < 0.7) return; (a as unknown as { rig: Rig }).rig.write(a.pose, m); const all = held(shape, a.mountPosition as unknown as number[], a.mountQuaternion as Float32Array), cy = Math.cos(a.yaw), sy = Math.sin(a.yaw), row = rows.get(leg) ?? { deep: [], gap: [], fold: 9 }; rows.set(leg, row); let deep = 0, gap = 9;
    const q = a.pose.p; row.fold = Math.min(row.fold, Math.hypot(q[48] - q[42], q[49] - q[43], q[50] - q[44]));
    // His trunk as triangles, all layers. A point is inside if they stand all round it (winding number): coat, shirt and strap may lie over each other and be open at the sleeves.
    const soup: number[] = [];
    for (const k of kinds) {
      const v = new Float32Array(k.p.length), use = new Uint8Array(v.length / 3), done = new Uint8Array(v.length / 3);
      for (const i of k.tri) { if (done[i]) continue; done[i] = 1; let x = 0, y = 0, z = 0, most = 0, bone = 0; for (let e = 0; e < 4; e++) { const w = k.w[i * 4 + e] / 255; if (!w) continue; const o = k.j[i * 4 + e] * 16, [px, py, pz] = [k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]]; if (w > most) { most = w; bone = k.j[i * 4 + e]; } x += w * (m[o] * px + m[o + 4] * py + m[o + 8] * pz + m[o + 12]); y += w * (m[o + 1] * px + m[o + 5] * py + m[o + 9] * pz + m[o + 13]); z += w * (m[o + 2] * px + m[o + 6] * py + m[o + 10] * pz + m[o + 14]); } v[i * 3] = s.position[0] + x * cy + z * sy; v[i * 3 + 1] = s.position[1] + y; v[i * 3 + 2] = s.position[2] - x * sy + z * cy; use[i] = TRUNK.has(bone) ? 1 : 0; }
      for (let i = 0; i < k.tri.length; i += 3) if (use[k.tri[i]] && use[k.tri[i + 1]] && use[k.tri[i + 2]]) for (let e = 0; e < 3; e++) for (let c = 0; c < 3; c++) soup.push(v[k.tri[i + e] * 3 + c]);
    }
    const ask = (o: number) => { let round = 0, best = 9; const [X, Y, Z] = [all[o], all[o + 1], all[o + 2]];
      for (let i = 0; i < soup.length; i += 9) {
        const ax = soup[i] - X, ay = soup[i + 1] - Y, az = soup[i + 2] - Z, bx = soup[i + 3] - X, by = soup[i + 4] - Y, bz = soup[i + 5] - Z, cx = soup[i + 6] - X, cy_ = soup[i + 7] - Y, cz = soup[i + 8] - Z, a_ = Math.sqrt(ax * ax + ay * ay + az * az), b_ = Math.sqrt(bx * bx + by * by + bz * bz), c_ = Math.sqrt(cx * cx + cy_ * cy_ + cz * cz);
        round += 2 * Math.atan2(ax * (by * cz - bz * cy_) + ay * (bz * cx - bx * cz) + az * (bx * cy_ - by * cx), a_ * b_ * c_ + (ax * bx + ay * by + az * bz) * c_ + (bx * cx + by * cy_ + bz * cz) * a_ + (cx * ax + cy_ * ay + cz * az) * b_);
        // To its corners and its middle: the triangles of a body are a few centimetres wide.
        const mx = (ax + bx + cx) / 3, my = (ay + by + cy_) / 3, mz = (az + bz + cz) / 3; best = Math.min(best, a_, b_, c_, Math.sqrt(mx * mx + my * my + mz * mz));
      } return Math.abs(round) / (4 * Math.PI) > 0.5 ? -best : best; };
    for (let i = 0; i < stock.length; i += Math.max(1, stock.length >> 6)) { const d = -ask(stock[i]); if (d > deep) { deep = d; if (process.env.WHERE) { const o = stock[i]; console.log(leg, t.toFixed(2), d.toFixed(3), 'grip z', shape.p[o + 2].toFixed(2), 'y', shape.p[o + 1].toFixed(2), 'to head', [0, 1, 2].map((e) => (all[o + e] - s.position[e] - [q[15] * cy + q[17] * sy, q[16], -q[15] * sy + q[17] * cy][e]).toFixed(2)).join(' ')); } } }
    for (let i = 0; i < plate.length; i += Math.max(1, plate.length >> 5)) gap = Math.min(gap, Math.max(0, ask(plate[i])));
    row.deep.push(deep); row.gap.push(gap);
  }, 1, null, [0, 0, 0], weapon);
  return [...rows].map(([leg, r]) => ({ weapon, leg, most: Math.max(...r.deep), deep: middle(r.deep), gap: middle(r.gap), fold: r.fold }));
}
if (import.meta.main) for (const w of (process.argv[2] ?? 'carbine').split(',')) for (const r of await butts(w)) console.log(r.weapon.padEnd(15), r.leg.padEnd(16), `deep ${(r.deep * 100).toFixed(1)} most ${(r.most * 100).toFixed(1)} cm, butt off him ${(r.gap * 100).toFixed(1)}, shoulder to hand ${(r.fold * 100).toFixed(0)}`);
