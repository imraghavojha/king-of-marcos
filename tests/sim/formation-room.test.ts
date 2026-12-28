import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { limitOf, press } from '../../src/sim/director.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';

function street(n: number) {
  const panels = [-15, 15].flatMap(x => [-45, -15, 15, 45].map(z => wall([x, 1.5, z], [0.1, 1.5, 8])));
  const g = new Game(config(3, 4), {
    mission: arena({ start: [0, 0, 35], areas: {
      town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3),
      gate: { center: [0, 0, -70], radius: 3 },
    }, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], done: () => false,
      pressure: { limit: 4, mobs: false, specials: false, bands: ['wall'], goals: ['kill'],
        mix: [{ id: 'wall', plan: 'shields', contingent: 'redBoar', units: Array(n).fill('manAtArms') }] },
    }] }),
    buildings: [building(...panels)], capacity: 256,
  });
  // Exercise one new wave on an empty street, independent of resident patrols.
  g.s.army.view.count = 0;
  g.s.acts.squads.length = 0;
  g.tick();
  g.s.time = 301;
  g.s.acts.mood = 'build';
  g.s.director.next = 0;
  g.s.acts.calmUntil = 0;
  assert.equal(limitOf(g), 7);
  const before = g.s.army.view.count;
  press(g);
  return [g.s.army.view.count - before, ...g.s.acts.announced.map(group => group.units.length)].filter(Boolean);
}

test('four can face one whole formation if there is no room for two', () => {
  assert.deepEqual(street(5), [5]);
  assert.deepEqual(street(7), [7]);
  assert.deepEqual(street(8), []);
});
