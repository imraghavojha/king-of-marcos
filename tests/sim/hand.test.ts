// One hand for one man: whoever the mission walks is moved by nothing of the army, and with the step in which it no longer walks him the army has him again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import { lure } from '../../src/sim/lure.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

const panels: Panel[] = [];
for (const x of [-40, 40]) for (const z of [-60, 0, 60]) panels.push(wall([x, 1.5, z], [0.1, 1.5, 7], { health: 1e9 }));
const areas: Mission['areas'] = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80], radius: 4 } };
const STEP = 0.05;
/** A place with one man and one player. `walks`: does the mission walk him a step to the east in this tick? */
function stage(at: Vec3, pose: 'flee' | 'patrol' | 'guard', walks: (g: Game, i: number, t: number) => boolean) {
  let man = -1, t = 0;
  const g: Game = new Game(config(3, 1), {
    mission: arena({ start: [0, 0, 20], areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], done: () => { if (man >= 0 && walks(g, man, t)) g.s.army.view.x[man] += STEP; return false; } }] }),
    buildings: [building(...panels)], capacity: 200,
  });
  const tick = () => { const p = g.s.players[0]; p.health = 100; p.position = [0, 0, 20]; g.tick(); };
  for (let k = 0; k < 3; k++) tick();
  const i = g.s.army.view.count;
  g.runtime.act({ spawn: { unit: 'levy', at, fixed: true, pose, group: 'led' } });
  const v = g.s.army.view, place = () => [v.x[i], v.z[i]];
  return { g, i, v, a: g.s.army, place, go: (n: number, each?: (moved: [number, number], t: number) => void) => { man = i; for (let k = 0; k < n; k++) { const [x, z] = place(); tick(); each?.([v.x[i] - x, v.z[i] - z], t); t++; } } };
}
const close = (a: number, b: number) => Math.abs(a - b) < 0.004;

test('somebody who runs for his life is walked by the mission alone, and runs again when it lets go', () => {
  const o = stage([-3, 0, 12], 'flee', (_, __, t) => t >= 20 && t < 110);
  o.go(20);
  const [x0, z0] = o.place();
  assert.ok(Math.hypot(x0 + 3, z0 - 12) > 0.3, 'by himself he runs away');
  // In the first step the army has moved him already when the mission takes him.
  o.go(1);
  o.go(89, ([x, z], t) => assert.ok(close(x, STEP) && close(z, 0), `step ${t}: ${x.toFixed(3)}, ${z.toFixed(3)}`));
  const far = () => { const [x, z] = o.place(); return Math.hypot(x, z - 20); }, was = far();
  o.go(45);
  assert.ok(far() > was + 2, `he runs again: ${was.toFixed(1)} to ${far().toFixed(1)}`);
});
test('a noise does not call back whom the mission goes on walking', () => {
  const o = stage([-3, 0, 2], 'guard', () => true);
  o.go(5);
  lure(o.g, [-3, 0, -6], 14);
  assert.equal(o.g.s.lures.length, 1, 'he has heard it');
  o.go(240, ([x, z], t) => assert.ok(close(x, STEP) && close(z, 0), `step ${t}: ${x.toFixed(3)}, ${z.toFixed(3)}`));
  assert.equal(o.g.s.lures.length, 0);
});
test('a mission that stops walking him for a noise loses him to it', () => {
  const o = stage([-3, 0, 2], 'guard', (g, i) => !g.s.lures.some((l) => l.slot === i));
  o.go(5);
  const [, z] = o.place();
  lure(o.g, [-3, 0, -6], 14);
  o.go(200);
  assert.ok(o.place()[1] < z - 2, `he goes and looks: ${z.toFixed(1)} to ${o.place()[1].toFixed(1)}`);
});
test('whoever is called to the fight while he is walked fights as soon as the mission lets go', () => {
  const o = stage([-12, 0, -10], 'patrol', (g, i) => g.s.army.view.pose[i] !== 0);
  o.go(30, ([x], t) => { if (t) assert.ok(close(x, STEP), `step ${t}`); });
  const far = () => { const [x, z] = o.place(); return Math.hypot(x, z - 20); }, was = far();
  o.g.runtime.act({ group: 'led', pose: 'join' });
  o.go(120);
  assert.ok(far() < was - 4, `he comes: ${was.toFixed(1)} to ${far().toFixed(1)}`);
});
test('somebody who fights is walked by the mission alone', () => {
  const o = stage([-3, 0, -10], 'guard', (_, __, t) => t >= 10 && t < 100);
  o.g.runtime.act({ group: 'led', pose: 'join' });
  o.go(12);
  o.go(88, ([x, z], t) => assert.ok(close(x, STEP) && close(z, 0), `step ${t}: ${x.toFixed(3)}, ${z.toFixed(3)}`));
  const far = () => { const [x, z] = o.place(); return Math.hypot(x, z - 20); }, was = far();
  o.go(60);
  assert.ok(far() < was - 4, `he comes again: ${was.toFixed(1)} to ${far().toFixed(1)}`);
});
test('a chain that only pulls him back does not take his steps', () => {
  // The chain ends at z = -6. He goes on along that line towards his man, and may not stand still in every second step because of it.
  const o = stage([-30, 0, -10], 'guard', (g, i) => { const { z } = g.s.army.view; if (z[i] > -6) z[i] = -6; return false; });
  o.g.runtime.act({ group: 'led', pose: 'join' });
  let at = 0, still = 0;
  o.go(240, ([x]) => { if (o.place()[1] < -6.001 || o.place()[0] > -6) return; at++; if (Math.abs(x) < 0.01) still++; });
  assert.ok(at > 40, `he runs along the line: ${at} steps`);
  assert.ok(still <= at / 10, `${still} of ${at} steps he stood`);
  // Without the rule he is 21 m along in this time. Starting anew after each held step he got 9.
  assert.ok(o.place()[0] > -12.5, `he has come only as far as ${o.place()[0].toFixed(1)}`);
});
test('a nudge aside is no walk: he goes on with what he was about', () => {
  const o = stage([-3, 0, 12], 'flee', (g, i) => { g.s.army.view.x[i] += 0.018; return false; }), free = stage([-3, 0, 12], 'flee', () => false);
  const far = (q: typeof o) => { const [x, z] = q.place(); return Math.hypot(x, z - 20); };
  o.go(90); free.go(90);
  assert.ok(far(o) > far(free) - 2.5, `nudged he gets ${far(o).toFixed(1)} m away, else ${far(free).toFixed(1)}`);
});
test('a squad on its round is the army and no mission: it goes on, and a noise calls one of them', () => {
  const g: Game = new Game(config(3, 1), {
    mission: arena({ start: [0, 0, 60], areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', quiet: true, done: () => false,
      population: [{ id: 'round', kind: 'patrol', groups: 1, count: 3, units: ['levy', 'levy', 'levy'], at: [-20, 0, -50], route: [[20, 0, -50], [-20, 0, -50]] }] }] }),
    buildings: [building(...panels)], capacity: 200,
  });
  const a = g.s.army, v = a.view, tick = (n: number) => { for (let k = 0; k < n; k++) { const p = g.s.players[0]; p.health = 100; p.position = [0, 0, 60]; g.tick(); } };
  tick(60);
  const men = [...Array(v.count).keys()].filter((i) => a.groups[a.group[i]] === 'round');
  assert.equal(men.length, 3);
  const from = men.map((i) => v.x[i]);
  tick(150);
  men.forEach((i, k) => assert.ok(Math.abs(v.x[i] - from[k]) > 3, `man ${k} has gone ${Math.abs(v.x[i] - from[k]).toFixed(1)} m in five seconds`));
  lure(g, [v.x[men[0]], 0, v.z[men[0]] - 9], 20);
  tick(150);
  assert.ok(g.s.lures.some((l) => l.goes && l.stage !== 'hear'), 'nobody goes and looks');
});
