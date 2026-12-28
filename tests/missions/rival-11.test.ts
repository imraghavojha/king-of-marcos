import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { aboard } from '../../content/missions/11-last-mile/bed.ts';
import { rival } from '../../content/missions/11-last-mile/crew.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { areas, roads } from '../../content/missions/11-last-mile/places.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';

test('gold: the second pickup and all three men come from down the road even when a friend trails the driver', () => {
  const players = CHARACTERS.map((character, id) => ({ id, name: '', character }));
  const mission = { ...mile, structures: [], acts: mile.acts!.map(a => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 1, mission: mission.id, players }, { mission, capacity: 600 });
  g.s.next = 'gold';
  g.s.counters['pack/next'] = 1e9;
  g.s.counters['garage/back'] = 1;
  g.tick(); g.tick();
  const t = track(roads.out), mine = g.s.vehicles.find(v => v.occupants.includes(0))!;
  const lag = g.s.players[2];
  if (lag.vehicle !== null) {
    const old = g.s.vehicles[lag.vehicle];
    old.occupants = old.occupants.filter(id => id !== lag.id);
    lag.vehicle = null;
  }
  lag.stance = 'stand';
  function arrive(n: number) {
    mine.position = [t.x[n], 0, t.z[n]];
    mine.speed = 12;
    for (const p of g.s.players) p.position = p === lag ? [t.x[n - 18], 0, t.z[n - 18]] : [...mine.position];
    rival(g.runtime, 'out', areas.porch.center);
    return g.runtime.vehicle('rival');
  }
  assert.equal(arrive(31)?.id, undefined, 'no road behind the last player yet');
  const car = arrive(t.x.length - 134);
  assert.ok(car);
  assert.equal(aboard(g.runtime, car).length, 3);
  for (const p of g.s.players)
    assert.ok(Math.hypot(p.position[0] - car.position[0], p.position[2] - car.position[2]) > 63);
});
