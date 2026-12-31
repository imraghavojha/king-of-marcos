import assert from 'node:assert/strict';
import test from 'node:test';
import { INSIDE } from '../../content/missions/01-quiet-hours/crowd.ts';
import { areas as town } from '../../content/missions/01-quiet-hours/places.ts';
import { areas as water, walk } from '../../content/missions/05-still-water/places.ts';
import { areas as office, spot } from '../../content/missions/09-top-down/places.ts';
import { areas as bus } from '../../content/missions/13-bus-loop/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { built, member } from './tower.ts';

// Only the name of the act survives an incompatible save. Check the
// ground left by the previous act, independently of its moving beacon.
const entries: Record<string, Record<string, Vec3>> = {
  '01-quiet-hours': { armed: INSIDE, truck: town.hood.center, overpass: town.deck.center },
  '05-still-water': { lake: water.slip.center, reeds: walk(1).at, far: water.landing.center },
  '09-top-down': { door: office.door.center, ward: spot(3, -3, 1.4) },
  '13-bus-loop': { counted: bus.drive.center },
};
for (const [mission, acts] of Object.entries(entries)) test(mission + ' resumes at the far end of the previous journey', built, async (t) => {
  const make = await levelFor(mission);
  for (const crew of [1, 4]) {
    const g = new Game({ mission, seed: 1, players: Array.from({ length: crew }, (_, i) => member(i)) }, make());
    const initial = g.save();
    for (const [id, [x, y, z]] of Object.entries(acts)) await t.test(id + ', crew ' + crew, () => {
      g.restore(initial);
      startAt(g, id);
      assert.equal(g.runtime.id, id);
      for (const p of g.s.players) {
        const [a, b, c] = p.position;
        assert.ok(Math.hypot(a - x, c - z) < 5 && Math.abs(b - y) < 1.5, p.position.join(', '));
        assert.ok(!g.world.walk(p).blocked?.(a, b, c, 0.29, 1.68), 'clear to stand');
      }
    });
    g.world.rest();
  }
});
