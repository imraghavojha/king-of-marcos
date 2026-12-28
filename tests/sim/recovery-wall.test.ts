import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Field, Land } from '../../src/sim/land.ts';
import { recover } from '../../src/sim/recovery.ts';
import { arena, building, config, wall } from './arenas.ts';

// Mission 14, building 79, centred on the panel at -709.27, 11.52, 124.54.
// The shoulder of a stored route cuts through this diagonal wall.
test('a soldier leaves a stored route before stepping into a brick wall', () => {
  const mission = arena({ areas: { yard: { center: [0, 0, 0], radius: 8 } }, acts: [{ id: 'a', region: ['yard'], done: () => false }] as never });
  const yaw = Math.atan2(-0.599139, 0.800645), dx = Math.sin(yaw), dz = Math.cos(yaw);
  const g = new Game(config(4), { mission, buildings: [building(wall([0, 1.82, 0], [2.2, 2.85, 0.22], { yaw }))] });
  g.s.players[0].position = [4, 0, 0];
  g.tick();
  g.runtime.act({ spawn: { unit: 'engineer', count: 1, at: [-2, 0, 0], fixed: true } });
  const a = g.s.army, v = a.view, i = v.count - 1;
  assert.ok(i >= 0 && a.hp[i] > 0);
  g.land ??= new Land(g.world, mission);
  const route = g.crowd.flows[0].field = new Field();
  route.cost = Int16Array.of(1);
  [g.land.x[0], g.land.y[0], g.land.z[0]] = [dx, 0, dz];
  a.rail[i] = 7;
  a.railTo[i] = 0;
  [v.x[i], v.y[i], v.z[i]] = [-0.65 * dx, 0, -0.65 * dz];
  for (let tick = 0; tick < 10 && a.rail[i]; tick++) recover(g, i, [4, 0, 0], true);
  const side = () => v.x[i] * dx + v.z[i] * dz;
  assert.ok(side() > -0.649, 'can still take a clear step');
  assert.ok(side() < -0.44, `body crossed the wall to ${side()}`);
  assert.equal(a.rail[i], 0);

  // A shove can leave a shoulder touching it. He cannot walk farther into
  // the brick, but on the other side the route away must still work.
  [v.x[i], v.z[i], a.rail[i]] = [-0.28 * dx, -0.28 * dz, 7];
  recover(g, i, [4, 0, 0], true);
  assert.equal(a.rail[i], 0);
  assert.ok(side() < -0.25);
  [v.x[i], v.z[i], a.rail[i]] = [0.36 * dx, 0.36 * dz, 7];
  recover(g, i, [4, 0, 0], true);
  assert.ok(side() > 0.36);
});
