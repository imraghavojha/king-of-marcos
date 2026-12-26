import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import loop from '../../content/missions/13-bus-loop/index.ts';
import { ids } from '../../content/missions/13-bus-loop/places.ts';
import { aboard, ROLL, WALL } from '../../content/missions/13-bus-loop/bridge.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';
import { exit } from '../../src/sim/vehicles.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Nobody comes out of nothing, and nobody stands in somebody else (docs/CONTACT.md). On flat, empty ground.
const start = (mission: Mission) => new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: { ...mission, structures: [], heroSets: undefined }, capacity: 400 });
function tick(g: Game, at: Vec3, to?: Vec3) {
  const p = g.s.players[0];
  p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100;
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: to ? Math.atan2(at[0] - to[0], at[2] - to[2]) : 0, pitch: 0, weaponSlot: 0, buttons: 0 });
  g.tick();
}
test('13: whoever fights on the bridge has come with the tower, and nobody is set down on it before your eyes', () => {
  const g = start(loop as Mission), LOOP: Vec3 = [-586, 13.6, -39];
  g.runtime.act({ director: false });
  for (const id of ids) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; }
  // He runs for the stair of the garage while it comes, and has it behind him.
  for (let i = 0; i < (ROLL + 3) * 30; i++) tick(g, LOOP, [-610, 14, 0]);
  assert.equal(g.s.objective?.id, 'tower');
  const a = g.s.army, v = a.view, known = new Set(v.id.subarray(0, v.count)), out: string[] = [];
  for (let i = 0; i < 30 * 30; i++) {
    tick(g, WALL, aboard(0, 12, 0));
    for (let k = 0; k < v.count; k++) if (!known.has(v.id[k])) { known.add(v.id[k]); if (a.groups[a.group[k]] !== 'ladder') out.push(`${g.runtime.big}: ${a.groups[a.group[k]]} ${v.unit[k]}`); }
  }
  assert.deepEqual(out, []);
  assert.ok(g.runtime.alive('bridgemen') > 4, 'and they do come over it');
});
test('13: whoever presses E at the parked bus stays where he stands and hears its driver, and he is not offered the wheel until it goes', () => {
  for (const act of ['queue', 'tower', 'out']) {
    const g = start(loop as Mission), p = g.s.players[0], heard: string[] = [];
    g.runtime.act({ director: false });
    g.runtime.act({ goto: act });
    for (let i = 0; i < 6; i++) tick(g, [-586, 13.6, -39]);
    const bus = g.s.vehicles.find((v) => v.tag === 'coach')!, seats = g.s.players.map((q) => q.vehicle);
    if (act === 'out' && seats[0] !== null) exit(g, p);
    const by: Vec3 = [bus.position[0] - 2, bus.position[1], bus.position[2] + 1.5];
    tick(g, by); tick(g, by);
    if (act === 'out') { assert.equal(p.use, 'drive', 'now it goes, and it is offered'); continue; }
    assert.notEqual(p.use, 'drive', act);
    for (let i = 0; i < 90; i++) {
      p.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: i % 14 === 0 ? Button.use : 0 });
      const from = [...p.position], { events } = g.tick() as { events: SimEvent[] };
      assert.equal(p.vehicle, null, act);
      assert.ok(Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) < 0.4, `${act}: from ${from} to ${p.position}`);
      assert.ok(!events.some((e) => e.type === 'moved' || e.type === 'brought'), act + ': a black picture');
      for (const e of events) if (e.type === 'line') heard.push(e.id);
    }
    assert.ok(heard.includes((act === 'queue' ? lines.idleQueue : lines.seat).line), `${act}: ${heard}`);
  }
});
test('13: those who look at the fallen tower are there when the bus comes by, and nobody saw them come', () => {
  const g = start(loop as Mission), a = g.s.army, many = () => g.runtime.alive('gawkers'), BUS: Vec3 = [-592.7, 13.6, -41];
  g.runtime.act({ director: false });
  g.runtime.act({ goto: 'out' });
  // He looks at the place where they are going to stand: nobody comes. On the empty plain nothing else hides it.
  for (let i = 0; i < 60; i++) { if (g.s.players[0].vehicle !== null) exit(g, g.s.players[0]); tick(g, BUS, [-622, 12, -84]); }
  assert.equal(many(), 0);
  for (let i = 0; i < 30; i++) tick(g, BUS, [-560, 12, 10]);
  assert.equal(many(), 6, 'he has turned round once');
  assert.ok(a.view.count >= 6);
});
