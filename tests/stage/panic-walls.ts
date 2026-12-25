// Does anybody in a crowd that runs go through a wall, stand in a doorway or run towards the danger? Asks the real level of the mission. No graphics chip.
// node --experimental-strip-types --no-warnings tests/stage/panic-walls.ts <mission> <module that exports `plan`> [act]      a plan of src/client/stage/panic.ts
// node --experimental-strip-types --no-warnings tests/stage/panic-walls.ts crowd                                            the nameless runners of mission 1
// The same body as way.ts: 0.25 m round, from 0.35 m above the floor. Exit code 1 if there is something.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';

type World = { groundHeight(x: number, z: number, y: number): number; blocked(x: number, y: number, z: number, r: number, h: number): boolean };
type Row = { t: number; at: Vec3; pose: string };
const [mission, file, act] = process.argv.slice(2), one = mission === 'crowd', name = one ? '01-quiet-hours' : mission;
const session = new Session({ mission: name, seed: 1, act: one ? 'run' : act, players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor(name))());
const { world } = (session as unknown as { game: { world: World } }).game;
const who = new Map<string, { rows: Row[]; from: Vec3 }>();
if (one) {
  const { runner, RUNNERS } = await import('../../content/missions/01-quiet-hours/crowd.ts'), { court } = await import('../../content/missions/01-quiet-hours/places.ts');
  RUNNERS.forEach((_, n) => { const rows: Row[] = []; for (let t = -5; t < 45; t += 0.1) { const m = runner(n, t); if (m) rows.push({ t, at: m.at, pose: m.doing }); } who.set(`${n} ${RUNNERS[n].step} ${RUNNERS[n].way}`, { rows, from: court(9, 3, 0) }); });
} else {
  const { plan } = await import(pathToFileURL(resolve(file)).href), { lasts, moment } = await import('../../src/client/stage/panic.ts');
  for (const p of plan.people) { const rows: Row[] = []; for (let t = 0; t < lasts(plan) + 9; t += 0.1) { const m = moment(plan, p.id, t)!; rows.push({ t, at: m.at, pose: m.pose }); } who.set(p.id, { rows, from: plan.from }); }
}
const wall = (x: number, y: number, z: number) => { const g = world.groundHeight(x, z, y + 0.9); return Math.abs(g - y) > 1.2 ? 'no floor' : world.blocked(x, g + 0.35, z, 0.25, 1.2) ? 'wall' : ''; };
/** Something solid within a metre on two opposite sides, and free the other way: a door, a gate, a gap. */
const door = (x: number, y: number, z: number) => { const side = (a: number) => { for (let d = 0.4; d <= 1; d += 0.2) if (wall(x + Math.cos(a) * d, y, z + Math.sin(a) * d) === 'wall') return true; return false; }; for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 4; if (side(a) && side(a + Math.PI) && !side(a + Math.PI / 2) && !side(a - Math.PI / 2)) return true; } return false; };
let faults = 0, steps = 0;
const say = (id: string, what: string, rows: Row[]) => { faults++; const [a, b] = [rows[0], rows.at(-1)!]; console.log(`${id}: ${what}, ${a.t.toFixed(1)} to ${b.t.toFixed(1)} s, ${a.pose}, from ${a.at.map((v) => v.toFixed(1))} to ${b.at.map((v) => v.toFixed(1))}`); };
const HELPS = new Set(['haul', 'pulls', 'hauled']);
for (const [id, { rows, from }] of who) {
  let bad: Row[] = [], kind = '', still: Row[] = [], near = Infinity, toward: Row | null = null, best: Row | null = null;
  for (const r of [...rows, null]) {
    const now = r ? wall(...r.at) : ''; if (r) steps++;
    if (now !== kind) { if (kind) say(id, kind === 'wall' ? 'IN SOMETHING SOLID' : 'NO FLOOR', bad); bad = []; kind = now; }
    if (r && now) bad.push(r);
    const stands = r && (!still.length || Math.hypot(r.at[0] - still[0].at[0], r.at[2] - still[0].at[2]) < 0.4);
    if (!stands) { const s = still.filter((q) => q.pose !== 'startle' && q.pose !== 'frozen'); if (s.length > 25 && door(...s[0].at)) say(id, 'STANDS IN A GAP', s); still = r ? [r] : []; } else still.push(r!);
    if (r) { const d = Math.hypot(r.at[0] - from[0], r.at[2] - from[2]); if (!best || d > near) { near = d; best = r; } else if (near - d > 4 && near - d > near * 0.15 && !toward) toward = r; }
  }
  // Who goes back for somebody may, and who crosses far away from it.
  if (toward && best && !rows.some((r) => HELPS.has(r.pose) || r.pose === 'lead')) say(id, `RUNS ${(near - Math.hypot(toward.at[0] - from[0], toward.at[2] - from[2])).toFixed(0)} M TOWARDS THE DANGER`, [best, toward]);
}
console.log(`${who.size} people, ${steps} places, ${faults} faults`);
process.exitCode = faults ? 1 : 0;
