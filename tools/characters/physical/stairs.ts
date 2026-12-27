// The dead on a stair with an open side: whoever lies level in the air over the treads or beside them.   node --experimental-strip-types tools/characters/physical/stairs.ts [men] [blast, bullet, melee] [near: by his body, far: by army/falls.ts]
import { DeathMotion } from '../../../src/client/characters/army/impact.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { many } from './soldiers.ts';

const CELL = 12, TREAD = 0.3, RISE = 0.17, STEPS = 20, WIDE = 0.85;
/** One stair in every square of twelve metres: 1.7 m wide, twenty steps up towards +z, nothing but air to both sides, a landing above. */
export const stair = (x: number, z: number, max = 1e9) => {
  const X = x - Math.round(x / CELL) * CELL, Z = z - Math.round(z / CELL) * CELL, k = Math.max(0, Math.min(STEPS, Math.floor(Z / TREAD) + STEPS / 2 + 1)), top = Math.abs(X) < WIDE && Z < 5 ? k * RISE : 0;
  return top <= max ? top : 0;
};
/** `trunk`, `hips`: metres of air under his chest and his hips in the last picture; `own`: whether his body laid him down; `out`: how far he stood beside the middle. */
export interface OnStair { id: number; from: number; hips: number; chest: number; low: number; own: boolean; out: number; at: string }
export async function stairs(n = 48, cause = 'explosion', far = false, near = 0.35, seed = 0): Promise<OnStair[]> {
  const out = new Map<number, OnStair>(), rate = 60, every = 40, first = 30;
  await many(n, 1e9, (n * every) / rate + 9, (f, men: Man[], bodies, _crowd, ctx, time) => {
    const world = ctx.world as unknown as { groundHeight: typeof stair; floorBelow: typeof stair }; world.groundHeight = world.floorBelow = stair;
    for (const [i, m] of men.entries()) {
      // One after the other from the middle to the edge, and at another height.
      const side = (i % 2 ? 1 : -1) * (0.15 + 0.6 * ((i * 7) % 10) / 10), up = ((i * 5) % 11) / 10 * 2.4 - 1.2, at = first + i * every;
      if (m.alive || f <= at) { m.position[0] = (i % 8) * CELL + side; m.position[2] = Math.floor(i / 8) * CELL + up; m.position[1] = stair(m.position[0], m.position[2]); } m.distance = far ? 40 : 5;
      if (f === at) { const a = (i + seed) * 2.399, impulse: Vec3 = [Math.sin(a) * near * 9, near * 8, Math.cos(a) * near * 9], end = { type: 'soldierDeath', impulse, cause, soldier: m.id, look: m.seed + seed, yaw: m.yaw, unit: 'levy', position: [...m.position] } as never;
        m.dying = new DeathMotion(m, end, ctx, undefined); m.fall = m.dying.clip; const own = bodies.die(m, m.dying, end, undefined, ctx, time, f - 1); m.alive = false; out.set(m.id, { id: m.id, from: Math.round(a * 57.3) % 360, hips: 9, chest: 9, low: 9, own: !!own, out: +side.toFixed(2), at: '' }); if (!own) _falls(bodies).queue(m); }
      const r = out.get(m.id); if (!r || f <= at || f > at + 420 || (!r.own && f < at + 240)) continue;
      const s = bodies.bodies.find((b) => b.man === m), air = (x: number, y: number, z: number) => y - stair(x, z, y + 0.1);
      if (s) { const q = s.body.out.p, g = (j: number) => air(q[j * 3], q[j * 3 + 1], q[j * 3 + 2]); r.hips = g(J.pelvis); r.chest = g(J.chest); r.low = Math.min(...[J.pelvis, J.chest, J.head, J.calfL, J.calfR, J.footL, J.footR, J.handL, J.handR].map(g)); r.at = [0, 1, 2].map((k) => (q[k] - (k === 0 ? (i % 8) * CELL : k === 2 ? Math.floor(i / 8) * CELL : 0)).toFixed(2)).join(' '); }
      else if (!r.own) { r.chest = r.hips = r.low = air(m.chest[0], m.chest[1], m.chest[2]); r.at = `chest ${(m.chest[0] - (i % 8) * CELL).toFixed(2)} ${m.chest[1].toFixed(2)} ${(m.chest[2] - Math.floor(i / 8) * CELL).toFixed(2)}`; }
    }
  }, 'idle', rate);
  return [...out.values()];
}
const _falls = (bodies: unknown) => (bodies as { falls: { queue(m: Man): void } }).falls;
/** Hips and chest both this far over what is under them, metres: he hangs. One of the two may lean over an edge. */
export const HANGS = 0.42;
if (process.argv[1]?.endsWith('stairs.ts')) {
  const [n = '48', cause = 'explosion', where = 'near'] = process.argv.slice(2), rows = await stairs(+n, cause, where === 'far'), bad = rows.filter((r) => Math.min(r.hips, r.chest) > HANGS);
  console.log(`${cause} ${where}: ${rows.length} died, ${rows.filter((r) => r.own).length} by a body, ${bad.length} hang; most ${Math.max(...rows.map((r) => Math.min(r.hips, r.chest))).toFixed(2)} m`); for (const r of bad) console.log(`  man ${r.id} thrown to ${r.from}, ${r.out} m beside the middle: hips ${r.hips.toFixed(2)} chest ${r.chest.toFixed(2)} lowest ${r.low.toFixed(2)} at ${r.at}`);
  process.exit(0);
}
