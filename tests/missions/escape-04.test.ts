import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { bigTick } from '../../src/sim/big.ts';
import { Game } from '../../src/sim/index.ts';
import { place } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { away, climbing, together } from '../../content/missions/04-new-year/evening.ts';
import { runners, type Runner, WITH_YOU } from '../../content/missions/04-new-year/runners.ts';
import { bowl, local, tunnels } from '../../content/missions/04-new-year/places.ts';
import { brought, DOOR, members, PEOPLE, ROAD, road, TOWN } from '../../content/missions/04-new-year/road.ts';

const mission = '04-new-year', players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
const g = new Game({ mission, seed: 3, players }, (await levelFor(mission))());
const c = g.runtime, initial = g.save();
function start(act: string) {
  g.restore(initial);
  enterAct(g, g.mission.acts!.findIndex(a => a.id === act));
  g.s.time = 120;
  Object.assign(c.counters, { broken: 1, early: 1, round: 1 });
}

test('the last player under grille B can follow the others after the ring burns', () => {
  start('The tower');
  place(g, 0, bowl(42.4, 46));
  place(g, 1, bowl(50, 46));
  g.tick();
  assert.equal(c.prop('grilleB')!.active, false);
  place(g, 0, bowl(48, 46));
  g.tick();
  assert.equal(c.prop('grilleB')!.active, false);
  assert.ok(!g.events.some(e => e.type === 'mission' && e.phase === 'grille/falls'));
});

test('waiting in the east tunnel before the climb leaves time to cross the field', () => {
  start('The tower');
  g.s.players.forEach(p => place(g, p.id, bowl(55, 45.9)));
  const step = (ticks: number) => { g.s.time += ticks; bigTick(g); climbing(c); };
  step(1);
  step(25 * 30);
  assert.equal(c.big, '');
  g.s.players.forEach(p => place(g, p.id, bowl(28, 41 + p.id)));
  step(1);
  step(12 * 30);
  assert.equal(c.big, 'climb');
  step(15);
  assert.equal(c.big, 'climb');
  step(24 * 30);
  assert.equal(c.big, 'midnight');
});

function exit() {
  start('Out');
  Object.assign(c.counters, { midnight: 1, leaving: 1 });
  place(g, 0, bowl(...DOOR));
  assert.equal(together(c), 0);
  assert.equal(away(c), false);
  g.s.time += 301;
}

test('one runner cannot spend the group’s grace period while friends are inside', () => {
  exit();
  assert.equal(away(c), false);
  g.s.players.forEach(p => place(g, p.id, bowl(...DOOR)));
  assert.equal(away(c), false);
  g.s.time += 300;
  assert.equal(away(c), true);
});

test('seven suffice and the road keeps the remaining prisoner’s route to the yard', () => {
  exit();
  PEOPLE.slice(0, 7).forEach((id, i) => { c.person(id)!.position = bowl(84, 39 - i); });
  // The last two are still with the second player, well inside the stadium.
  place(g, 1, bowl(45, 46));
  for (const id of PEOPLE.slice(8)) {
    c.person(id)!.position = bowl(46, 46);
    c.act({ person: id, mode: 'follow' });
  }
  const late = PEOPLE[7];
  c.person(late)!.position = bowl(55, 46, 0.66);
  c.act({ person: late, to: bowl(84, 39), pace: 'run' });
  const route = g.s.errands[late];
  assert.ok(route);
  assert.equal(away(c), true);
  enterAct(g, g.mission.acts!.findIndex(a => a.id === ROAD), true);
  road(c);
  assert.equal(members(c).length, 7);
  assert.ok(g.s.errands[late] === route);
  assert.equal(c.person(PEOPLE[8])!.mode, 'follow');
  c.person(late)!.position = bowl(84, 39);
  place(g, 1, bowl(85, 39));
  g.s.time += 45 - g.s.time % 15;
  road(c);
  assert.ok(members(c).includes(late));
});

test('a walker on the lower road below the marker has not reached town', () => {
  start(ROAD);
  g.s.players.forEach(p => place(g, p.id, bowl(...DOOR)));
  road(c);
  const [x,,z] = bowl(...TOWN), high = g.world.groundHeight(x, z, -26), low = g.world.groundHeight(x, z, -34);
  assert.ok(high - low > 8);
  const id = members(c)[0], walker = c.person(id)!;
  g.s.players[0].position = [x, high, z];
  walker.position = [x, low, z];
  assert.ok(!brought(c).includes(id));
  walker.position = [x, high, z];
  assert.ok(brought(c).includes(id));
});

test('all files of the rush clear the east walls and follow the sloping tunnel floor', () => {
  start('The tower');
  const w = g.world, list: Runner[] = [], seen = new Set<number>();
  const players = [-0.8, 0.8].map((z, id) => ({ id, position: bowl(49 + id * 4, 46 + z, 0.5),
    health: 100, vehicle: null, velocity: [0, 0, 0] as Vec3 }));
  for (let tick = 330; tick < 900; tick++) {
    const t = tick / 30;
    runners(t, players, g.s.props, list, true);
    const count = runners(t, players, g.s.props, list, false);
    for (let j = 0; j < count; j++) {
      const { x, y, z, id } = list[j], [u,,v] = local([x, y, z]);
      if (u < 40) continue;
      const floor = w.groundHeight(x, z, y + 1);
      assert.ok(!w.blocked(x, floor + 0.1, z, 0.3, 1.5) || w.boxes[w.stopped]?.b !== tunnels.id, 'runner ' + id + ' in wall at ' + [u, v]);
      assert.ok(Math.abs(y - floor) < 0.08, 'runner ' + id + ' above/below ramp by ' + (y - floor) + ' at ' + [u, v]);
      if (u > 57) seen.add(id);
    }
  }
  assert.equal(seen.size, WITH_YOU);
});
