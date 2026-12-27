import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { BEND, ROAD } from '../../content/missions/15-open-gym/home.ts';
import { areas } from '../../content/missions/15-open-gym/places.ts';

// The gym as it is built, not the flat ground of gym.test.ts.
const level = await levelFor('15-open-gym');
const start = () => { const g = new Game({ seed: 5, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); g.tick(); g.runtime.act({ goto: 'ready' }); g.s.players[0].position = [...areas.middle.center]; for (let i = 0; i < 6; i++) g.tick(); return g; };
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 30; i++) { g.s.players[0].health = 100; g.tick(); } };
test('whoever has fallen below the floor through a broken wall stands on it again two seconds later', () => {
  for (const at of [[-1112.2, 17.8, 40.3], [-1150, 17.8, 49], [-1158.5, 19.16, 43], [-1170, 17.6, 79]] as Vec3[]) {
    const g = start();
    g.s.players[0].position = [...at];
    run(g, 1.5);
    assert.ok(g.s.players[0].position[1] < 19.9, 'too early at ' + at);
    run(g, 1.5);
    const [x, y, z] = g.s.players[0].position;
    assert.ok(y > 20 && Math.hypot(x - at[0], z - at[2]) < 6, [at, [x, y, z]].join(' → '));
  }
});
test('nobody is lifted out of the pool, off the ramp or out of the yard', () => {
  for (const at of [[-1195, 20, 76], [-1189, 20.4, 75.7], [-1107, 21, 36], [-1214, 18.3, 78], [-1209.6, 18.6, 74]] as Vec3[]) {
    const g = start();
    g.s.players[0].position = [...at];
    let brought = 0;
    for (let i = 0; i < 120; i++) brought += g.tick().events.filter((e) => e.type === 'brought').length;
    assert.equal(brought, 0, String(at));
  }
});
test('the way home: from every horse to the bend and up to Holland nothing stands in the way', () => {
  const g = start(), w = g.world, up = areas.ridge.center;
  for (const from of ROAD) for (const [a, b] of [[from, BEND], [BEND, up]] as [Vec3, Vec3][]) {
    let y = a[1];
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    // Eight metres before the top the mission is over.
    for (let d = 0; d < long - (b === up ? 8 : 0); d += 0.5) {
      const x = a[0] + ((b[0] - a[0]) * d) / long, z = a[2] + ((b[2] - a[2]) * d) / long, h = w.groundHeight(x, z, y + 0.8);
      assert.ok(Math.abs(h - y) < 0.6 || d === 0, `a step of ${(h - y).toFixed(2)} at ${[x, z].map((v) => v.toFixed(1))}`);
      y = h;
      // The post below the bend and the tree near the crest are on opposite sides of the route.
      for (const [tx, tz, r] of [[-1406.89, -50.32, 0.09], [-1456.33, -156.79, 0.2]])
        assert.ok(Math.hypot(x - tx, z - tz) >= 0.6 + r, `the horse brushes ${tx}, ${tz}`);
      assert.ok(!w.blocked(x, y + 0.4, z, 0.6, 1.6), `blocked at ${[x, z].map((v) => v.toFixed(1))}`);
    }
  }
});
