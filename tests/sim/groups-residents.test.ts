import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, type Goal } from '../../src/sim/choice.ts';
import { formBand } from '../../src/sim/bands.ts';
import { spawn } from '../../src/sim/army.ts';
import type { UnitId } from '../../src/shared/types.ts';
import { GROUPS } from '../../src/sim/groups/types.ts';
import { field } from './groups-field.ts';

// The director gives a plan to four or more men who live here and are in the fight already. Nobody chose them for it.

const UNITS: UnitId[] = ['levy', 'spearman', 'manAtArms', 'crossbowman', 'longbowman', 'sergeant', 'knight', 'penitent', 'pavise', 'drummer', 'engineer', 'censer', 'hookman', 'cavalry', 'falconer', 'dog'];

for (const id of GROUPS)
  test(`${id} out of a mixed handful: it comes to something or it does not begin, and nobody is lost`, () => {
    let formed = 0, refused = 0, spare = 0, open = 0;
    for (let n = 0; n < 24; n++) {
      const { g } = field({ kind: id, players: 1 + (n % 4), seed: n + 1 } as never), first = g.s.army.view.count, v = g.s.army.view, a = g.s.army;
      let r = n * 7919 + 17;
      const pick = (k: number) => Math.floor(((r = (r * 48271) % 2147483647) / 2147483647) * k);
      // Every second handful has what the idea depends on, among whoever else was there.
      const units: UnitId[] = n % 2 ? [...BANDS[id].units] : [];
      if (n % 2) units.splice(pick(units.length), 1, UNITS[pick(UNITS.length)]);
      while (units.length < 4 + (n % 4)) units.push(UNITS[pick(UNITS.length)]);
      units.forEach((unit, i) => spawn(g, { unit, at: [pick(24) - 12, 0, -18 - pick(10)], fixed: true }));
      const slots = units.map((_, i) => first + i), goals = BANDS[id].goals, goal = goals[n % goals.length] as Goal;
      const p = g.s.players[0].position, about = goal === 'kill' ? undefined : ({ at: [p[0], p[1], p[2]] } as never);
      if (!formBand(g, id, slots, { goal, about })) {
        refused++;
        assert.ok(slots.every((i) => !a.band[i]), `${units}: refused, and yet somebody belongs to it`);
        continue;
      }
      formed++;
      const mine = g.s.bands.at(-1)!.id;
      spare += slots.filter((i) => !a.band[i]).length;
      for (let t = 0; t < 30 * 40; t++) {
        for (const q of g.s.players) q.health = 100;
        g.tick();
      }
      for (const i of slots) assert.ok(Number.isFinite(v.x[i] + v.y[i] + v.z[i]), `${units}`);
      if (g.s.bands.some((b) => b.id === mine)) open++;
    }
    if (process.env.SHOW) console.log(`# ${id}: ${formed} formed, ${refused} refused, ${spare} men left as they were, ${open} still at it after 40 s`);
    assert.ok(formed > 0 && formed + refused === 24, `${formed} formed`);
  });
