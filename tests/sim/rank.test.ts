import test from 'node:test';
import assert from 'node:assert/strict';
import type { Panel } from '../../src/shared/city.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { registerPlan } from '../../src/sim/bands.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

// A man with a place in a band goes to it, also round what stands on his line. And whoever cannot get there says so and does not act as if he were there.
interface Spots { spots: [number, number][]; told: number[] }
let next: [number, number][] = [];
registerPlan({
  id: 'test/rank',
  roles: [{ id: 'man', units: ['levy', 'manAtArms', 'pavise'] }],
  begin: (): Spots => ({ spots: next, told: [] }),
  think(c, s: Spots) { s.told = c.men.filter((i) => c.cannot(i)); },
  place(c, i, s: Spots, out) { [out.x, out.z] = s.spots[c.data.slots.indexOf(i)]; out.pace = 3; },
  strikes: () => false,
});
/** Men on a lawn with a map, each with a place. The player stands beside and is never reached. */
function band(panels: Panel[], from: Vec3[], spots: [number, number][], units: UnitId[] = []) {
  next = spots;
  return new Game(config(4), {
    mission: arena({
      start: [22, 0, 0], areas: { yard: { center: [0, 0, 0] as Vec3, radius: 30 } }, acts: [{ id: 'a', region: ['yard'], population: [], done: () => false }] as never,
      setup: [...from.map((at, i) => ({ spawn: { unit: units[i] ?? 'manAtArms', at, fixed: true, group: 'm', yaw: 0 } })), { band: 'm', plan: 'test/rank', goal: 'hold' }, { alert: true }],
    }),
    buildings: panels.length ? [building(...panels)] : [], capacity: 32,
  });
}
function go(g: Game, seconds: number) {
  const v = g.s.army.view, p = g.s.players[0], path: string[] = [];
  let walls = 0;
  for (let t = 0; t < seconds * 30; t++) {
    p.health = 100; p.position = [22, 0, 0]; p.velocity = [0, 0, 0];
    // Nobody loses his nerve here, as beside a drum.
    for (let i = 0; i < v.count; i++) g.s.army.steady[i] = g.s.time + 30;
    g.tick();
    for (let i = 0; i < v.count; i++) if (g.world.blocked(v.x[i], v.y[i], v.z[i], 0.2, 1.6)) walls++;
    path.push(Array.from({ length: v.count }, (_, i) => v.x[i].toFixed(4) + ' ' + v.z[i].toFixed(4)).join());
  }
  assert.ok(g.s.bands[0]?.formed, 'the band is no more');
  const s = g.s.bands[0].state as Spots;
  return { walls, path, told: s.told, off: s.spots.map(([x, z], i) => Math.hypot(v.x[i] - x, v.z[i] - z)) };
}

test('nothing in the way: everybody is at his place', () => {
  const r = go(band([], [[0, 0, -10], [1.5, 0, -10], [3, 0, -10]], [[0, 4], [1.5, 4], [3, 4]]), 12);
  assert.ok(Math.max(...r.off) < 0.5, r.off.map((d) => d.toFixed(2)).join(' '));
  assert.deepEqual(r.told, []);
});
test('a fire basket on his line: round it, head on', () => {
  const r = go(band([wall([0, 0.5, 0], [0.35, 0.5, 0.35])], [[0, 0, -8]], [[0, 8]]), 14);
  assert.ok(r.off[0] < 0.5, `${r.off[0].toFixed(1)} m from his place`);
  assert.equal(r.walls, 0);
});
test('a house across his line: round its corner, each to his own place', () => {
  const r = go(band([wall([0, 1.5, 0], [7, 1.5, 0.2])], [[-1, 0, -6], [0.5, 0, -6], [2, 0, -6]], [[-1, 7], [0.5, 7], [2, 7]], ['levy', 'manAtArms', 'levy']), 24);
  assert.ok(Math.max(...r.off) < 0.5, r.off.map((d) => d.toFixed(1)).join(' '));
  assert.equal(r.walls, 0);
});
test('a friend who has his place in a gap makes room for whoever has his behind it', () => {
  const r = go(band([wall([-4.6, 1.5, 0], [4, 1.5, 0.2]), wall([4.6, 1.5, 0], [4, 1.5, 0.2])], [[0, 0, -3], [0, 0, -7]], [[0, -0.6], [0, 6]]), 24);
  assert.ok(r.off[1] < 0.5, `${r.off[1].toFixed(1)} m from his place`);
});
test('a place in a closed room: he says so, stands, and the others are at theirs', () => {
  const room = [wall([0, 1.5, 4], [3, 1.5, 0.2]), wall([0, 1.5, 10], [3, 1.5, 0.2]), wall([-3, 1.5, 7], [0.2, 1.5, 3.2]), wall([3, 1.5, 7], [0.2, 1.5, 3.2])], g = band(room, [[0, 0, -8], [8, 0, -8]], [[0, 7], [8, 7]]), r = go(g, 20);
  assert.deepEqual(r.told, [0]);
  assert.ok(r.off[1] < 0.5, `${r.off[1].toFixed(1)} m from his place`);
  const last = r.path.slice(-60).map((l) => l.split(',')[0]);
  assert.equal(new Set(last).size, 1, 'he walks on the spot');
});
test('saved on the way round, both games go on alike', () => {
  const make = () => band([wall([0, 1.5, 0], [7, 1.5, 0.2])], [[-1, 0, -6], [0.5, 0, -6]], [[-1, 7], [0.5, 7]]), g = make();
  go(g, 3);
  const again = make();
  again.restore(structuredClone(g.save()));
  assert.deepEqual(go(again, 14).path, go(g, 14).path);
});
