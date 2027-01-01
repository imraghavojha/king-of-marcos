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
