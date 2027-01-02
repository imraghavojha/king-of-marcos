import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

// Somebody on an errand stands on the floor under his feet. His route was drawn when he set out, and a floor that has risen or sunk since is not in it (the rising floor of 9).
const TOP = 1.5;
/** A platform, and somebody on it who is sent across. `route`: the height his way was drawn at. */
function world(route: number) {
  const g = new Game(config(4), { mission: arena({ start: [22, 0, 22] as Vec3, areas: { yard: { center: [0, 0, 0] as Vec3, radius: 30 } }, acts: [{ id: 'a', region: ['yard'], population: [], done: () => false }] as never }), buildings: [building(wall([0, TOP / 2, 0], [4, TOP / 2, 8]))], capacity: 32 });
  g.tick();
  g.runtime.act({ person: 'extra', kind: 'neighbour', at: [0, TOP, -6] });
  const h = g.runtime.person('extra')!;
  h.mode = 'wait';
  g.s.errands.extra = { way: [0, route, -6, 0, route, 6], done: 0, run: false };
  return g;
}
for (const [name, route] of [['at its height', TOP], ['from before it rose', 0], ['from before it sank', 3.2]] as const)
  test(`he crosses a platform on a route ${name}: always on the floor`, () => {
    const g = world(route);
    for (let t = 0; t < 500 && g.s.errands.extra; t++) {
      g.tick();
      const [, y, z] = g.runtime.person('extra')!.position;
      assert.ok(Math.abs(y - TOP) < 0.01, `${y.toFixed(2)} m high at ${z.toFixed(1)}, the floor is at ${TOP}`);
    }
    const [x, , z] = g.runtime.person('extra')!.position;
    assert.ok(Math.hypot(x, z - 6) < 0.6, `he is at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  });
