import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import { BANDS, type Goal } from '../../src/sim/choice.ts';
import { formBand, planNames } from '../../src/sim/bands.ts';
import { spawn } from '../../src/sim/army.ts';
import { GROUPS, type GroupId } from '../../src/sim/groups/types.ts';
import { men } from '../../src/sim/groups/list.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Panel } from '../../src/shared/city.ts';
import { PHASES } from '../../src/client/audio/calls.ts';
import { arena, building, config, wall } from './arenas.ts';
import { field } from './groups-field.ts';

// The director's own test puts stand-ins in the place of these plans. Here the real director sends the real ones.

/** A street with houses on both sides, so that there are ways and corners out of sight. */
const panels: Panel[] = [];
for (const x of [-40, -13, 13, 40])
  for (const z of [-60, -30, 0, 30, 60])
    for (const [dx, dz, hx, hz] of [[0, -7, 7, 0.1], [0, 7, 7, 0.1], [-7, 0, 0.1, 7], [7, 0, 0.1, 7]]) panels.push(wall([x + dx, 1.5, z + dz], [hx, 1.5, hz], { health: 1e9 }));
const areas: Mission['areas'] = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80], radius: 4 } };
function street(players: number, seed = 3) {
  const g = new Game(config(seed, players), {
    mission: arena({ start: [0, 0, 45], areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], pressure: { every: [500, 500], mobs: false, specials: false }, done: () => false }] }),
    buildings: [building(...panels)], capacity: 1500,
  });
  g.runtime.act({ vehicle: 'pickup', at: [4, 0, 40], tag: 'truck' });
  g.s.director.next = 1e9;
  return g;
}

test('the director knows every group by the name of its plan, and every man he sends has a role in it', () => {
  assert.deepEqual([...GROUPS].sort(), Object.keys(BANDS).sort());
  for (const id of GROUPS) {
    assert.ok(planNames().includes(id), id);
    for (const players of [1, 2, 3, 4]) {
      const { g } = field({ kind: id, players });
      const first = g.s.army.view.count;
      men(id, players).forEach((unit, i) => spawn(g, { unit, at: [30 + (i % 4) * 1.4, 0, -30 - Math.floor(i / 4) * 1.4], fixed: true }));
      const slots = men(id, players).map((_, i) => first + i);
      assert.ok(formBand(g, id, slots), `${id} for ${players}`);
      assert.ok(slots.every((i) => g.s.army.band[i]), `${id} for ${players}: somebody has nothing to do`);
    }
  }
});

for (const id of GROUPS)
  test(`the director sends ${id}: they arrive, form and do what they are for`, () => {
    const seen: string[] = [];
    let formed = 0, sent = 0;
    for (const seed of [3, 4, 5]) {
      const g = street(1, seed);
      g.runtime.act({ encounter: { band: id, goal: 'kill' } } as never);
      for (let t = 0; t < 30 * 75; t++) {
        g.s.players[0].health = 100;
        g.tick();
        for (const e of g.events) if (e.type === 'mission') {
          if (e.phase === `encounter/${id}/kill`) sent++;
          if (e.phase.startsWith(`band/${id}/`)) seen.push(e.phase.split('/')[2]);
        }
        if (g.s.bands.some((b) => b.plan === (id as GroupId) && b.formed)) formed |= 1 << seed;
      }
    }
    if (process.env.SHOW) console.log(`# ${id}: ${[...new Set(seen)].join(' ')}`);
    assert.equal(sent, 3, 'announced');
    assert.equal(formed, 0b111000, 'formed every time');
    const act: Record<GroupId, string> = { shields: 'volley', drum: 'roll', riders: 'charge', engineers: 'built', hooks: 'rope', archers: 'rain', falcon: 'hunt', smoke: 'rush' };
    assert.ok(seen.includes(act[id]), `${act[id]}: only ${[...new Set(seen)].join(', ')}`);
  });

test('the director sends them for every other goal it knows for them, and nothing breaks', () => {
  const never: string[] = [];
  for (const id of GROUPS)
    for (const goal of BANDS[id].goals.filter((x) => x !== 'kill')) {
      const g = street(goal === 'cut' ? 2 : 1);
      let sent = false;
      g.runtime.act({ encounter: { band: id, goal: goal as Goal } });
      for (let t = 0; t < 30 * 60; t++) {
        g.s.players.forEach((p, i) => ((p.health = 100), i && (p.position = [0, 0, 20])));
        g.tick();
        sent ||= g.events.some((e) => e.type === 'mission' && e.phase === `encounter/${id}/${goal}`);
      }
      if (!sent) never.push(`${id} ${goal}`);
      const v = g.s.army.view;
      for (let i = 0; i < v.count; i++) assert.ok(Number.isFinite(v.x[i] + v.y[i] + v.z[i]), `${id} ${goal}`);
    }
  // Only an author can name a door, a person or a captive. This street has none.
  assert.ok(never.every((x) => /door|free|steal/.test(x)), never.join(', '));
});

test('the sound knows the sign of every group, and does not take the end of an idea for one', () => {
  const heard = (phase: string) => PHASES.findIndex(([name]) => name.test(phase)),
    signs: Partial<Record<GroupId, string>> = { shields: 'volley', drum: 'roll', engineers: 'build', hooks: 'rope', archers: 'draw', falcon: 'hunt', riders: 'charge', smoke: 'rush' };
  for (const [id, sign] of Object.entries(signs)) assert.ok(heard(sign!) >= 0, `${id}: ${sign}`);
  assert.equal(heard('apart'), -1, 'nobody draws a bow when they give up');
  assert.equal(heard('draw'), heard('volley'));
});
