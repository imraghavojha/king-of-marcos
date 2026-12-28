import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { bay } from '../../content/missions/03-dine-in/places.ts';

// The car wash and after it: every rider has his own place there, and there are as many as there are places, also for four players.
// Doubled as other men are, two sergeants got down in one spot and stood in each other, an arm's length from whoever hid there.
const skip = !existsSync('assets/built/' + INDEX_PATH), level = skip ? null : await levelFor('03-dine-in');
for (const crew of [1, 4]) test(`the two who come back for the lamp are two, and stand apart, for ${crew}`, { skip }, () => {
  const g = new Game({ seed: 1, mission: '03-dine-in', players: CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' })) }, level!());
  g.tick();
  const n = g.s.counters, a = g.s.army, v = a.view, of = (group: string) => [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === group);
  enterAct(g, g.mission.acts!.findIndex((x) => x.id === 'hide'));
  n['wash/in'] = g.s.time - 1200;
  // Their car has rolled out of the wash and stands behind it.
  const car = g.runtime.vehicle('delivery')!;
  let least = Infinity, most = 0;
  for (let t = 0; t < 32 * 30 && n['hide/over'] === undefined; t++) {
    g.s.players.forEach((p, k) => { p.vehicle = null; p.health = 100; p.stance = 'crouch'; p.position = bay(-1.5 + k, 2.4); });
    car.position = bay(24); car.speed = 0;
    g.tick();
    const men = of('search');
    most = Math.max(most, men.length);
    if (men.length > 1) least = Math.min(least, Math.hypot(v.x[men[0]] - v.x[men[1]], v.z[men[0]] - v.z[men[1]]));
  }
  assert.equal(most, 2);
  assert.ok(least > 1, `never in each other: ${least.toFixed(2)} m`);
  assert.ok(n['hide/down'] !== undefined, 'and one of them gets down to look');
});
