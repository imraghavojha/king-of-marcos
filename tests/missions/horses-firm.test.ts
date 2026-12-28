import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { spawn } from '../../src/sim/army.ts';
import { leads } from '../../src/sim/entrance.ts';
import { fits } from '../../src/sim/horse.ts';
import { UNITS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Riders who are sent home. Nobody looked where the horse had its head and croup then, and whole games had them with half a horse in a wall or a column for up to forty seconds.
// Where a rider and a player were when it happened, from the contact games of 27 December.
const PLACES: { mission: string; act: string; wall: Vec3 }[] = [
  { mission: '02-toll-road', act: 'gate', wall: [2568.6, -31.6, -408.2] },
  { mission: '03-dine-in', act: 'home', wall: [2331.7, -27.8, -321.0] },
  { mission: '04-new-year', act: 'Out', wall: [1349.5, -36.0, -217.2] },
  { mission: '15-open-gym', act: 'duel', wall: [-1295.4, 22.1, -0.5] },
  { mission: '16-first-day', act: 'quad', wall: [-200.7, -11.7, -16.5] },
];
for (const { mission, act, wall } of PLACES) test(`${mission}: a rider who is sent home keeps his whole horse out of the walls, and gets away`, async () => {
  const level = (await levelFor(mission as never))();
  let inside = 0, longest = 0, seen = 0, away = 0, riders = 0;
  for (const turn of [0, 1, 2, 3]) {
    const g = new Session({ mission, seed: 3 + turn, act, players: [{ id: 0, name: '', character: 'raghav' }] } as never, level).game, w = g.world, v = g.s.army.view, p = g.s.players[0];
    const at = (r: number, k: number): Vec3 | undefined => { for (let n = 0; n < 16; n++) { const a = (k + n / 16) * 2 * Math.PI, x = wall[0] + Math.sin(a) * r, z = wall[2] + Math.cos(a) * r, y = w.groundHeight(x, z, wall[1] + 1); if (Math.abs(y - wall[1]) < 0.8 && fits(w, x, y, z, 0, true) && fits(w, x, y, z, Math.PI / 2, true)) return [x, y, z]; } };
    // He stands where a man has room and a horse has none: behind the column, in the doorway, between two cars.
    let stands: Vec3 | undefined;
    for (let n = 0; n < 160 && !stands; n++) { const a = (turn / 4 + n / 32) * 2 * Math.PI, r = 0.8 + 0.7 * (n >> 5), x = wall[0] + Math.sin(a) * r, z = wall[2] + Math.cos(a) * r, y = w.groundHeight(x, z, wall[1] + 1); if (Math.abs(y - wall[1]) < 0.8 && !w.blocked(x, y + 0.1, z, 0.34, 1.7) && ![0, 0.8, 1.6, 2.4].some((yaw) => fits(w, x, y, z, yaw, true))) stands = [x, y, z]; }
    stands ??= at(4, turn / 4);
    const from = [0.35, 0.5, 0.65].map((k) => at(12, turn / 4 + k)).filter((x) => x !== undefined);
    if (!stands || !from.length) continue;
    p.vehicle = null;
    for (const spot of from) spawn(g, { unit: 'cavalry', at: spot, group: 'firm/test' } as never);
    const group = g.s.army.groups.indexOf('firm/test'), mine = new Set([...v.id.subarray(0, v.count)].filter((_, i) => g.s.army.group[i] === group)), run: Record<number, number> = {};
    for (let t = 0; t < 750; t++) {
      p.health = 100; p.position = [...stands]; p.velocity = [0, 0, 0];
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      if (t === 60) for (let i = 0; i < v.count; i++) if (mine.has(v.id[i])) leads(g, i);
      for (let i = 0; i < v.count; i++) if (mine.has(v.id[i]) && g.s.army.hp[i] > 0 && v.unit[i] === UNITS.indexOf('cavalry') && !g.s.army.stun[i]) {
        seen++;
        const deep = !fits(w, v.x[i], v.y[i], v.z[i], v.yaw[i]);
        run[v.id[i]] = deep ? (run[v.id[i]] ?? 0) + 1 : 0;
        if (deep) inside++;
        longest = Math.max(longest, run[v.id[i]]);
      }
    }
    for (let i = 0; i < v.count; i++) if (mine.has(v.id[i]) && g.s.army.hp[i] > 0) { riders++; if (Math.hypot(v.x[i] - stands[0], v.z[i] - stands[2]) > 25) away++; }
  }
  if (process.env.TELL) console.log(mission, { seen, inside, longest, riders, away });
  assert.ok(seen > 300, `${seen} ticks with a rider`);
  assert.ok(inside <= 5 && longest <= 3, `${inside} of ${seen} ticks in a wall, ${longest} in one go`);
  assert.ok(away >= riders * 0.5, `${away} of ${riders} got away`);
});
