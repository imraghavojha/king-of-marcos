import assert from 'node:assert/strict';
import test from 'node:test';
import { areas } from '../../content/missions/09-top-down/places.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { built, tower } from './tower.ts';

test('the wounded man travels from the far edge of the litter into the van without a jump', built, async () => {
  const t = await tower(4), { g } = t;
  t.step();
  const [x, y, z] = areas.litter.center;
  g.runtime.act({ person: 'last', kind: 'wounded', at: [x, y, z + 1.6] });
  g.s.weaponsLowered = true;
  g.s.counters['ward/pact'] = g.s.counters['last/home'] = g.s.time;
  g.runtime.act({ goto: 'drive' });
  const h = g.runtime.person('last')!;
  for (let i = 0; i < 90 && !g.s.counters['van/in/last']; i++) {
    const [a, b, c] = h.position;
    t.step();
    const distance = Math.hypot(h.position[0] - a, h.position[1] - b, h.position[2] - c);
    assert.ok(distance <= 0.121, distance + ' m in one tick');
  }
  assert.ok(g.s.counters['van/in/last']);
});

test('the patient stays down when the van moves', built, async () => {
  const t = await tower(), { g } = t;
  t.step();
  g.runtime.act({ person: 'last', kind: 'wounded', at: [...areas.litter.center] });
  g.s.weaponsLowered = true;
  g.s.counters['ward/pact'] = g.s.counters['last/home'] = g.s.counters['van/in/last'] = g.s.time;
  g.runtime.act({ goto: 'drive' });
  const stage = new Stage(topDown, null);
  const read = () => {
    const { snapshot, events } = g.tick();
    return stage.read(g, snapshot, events).notes.find(n => n.key === 'person:last')!;
  };
  const before = read();
  const van = g.s.vehicles.find(v => v.kind === 'suburban')!;
  van.position[2] += 0.1;
  const after = read();
  assert.ok(Math.abs(after.position[2] - before.position[2]) > 0.05);
  // On his back in the boot, or sunk down on the ground. Never on his feet.
  assert.ok(after.pose === 'floor' || (after.pitch ?? 0) > 1.2, `${after.pose}, pitch ${after.pitch}`);
});

test('a friend cannot take the rescue van before the litter arrives, but can leave by either exit', built, async () => {
  const { enter } = await import('../../src/sim/vehicles.ts');
  for (const exit of ['drive', 'out']) {
    const t = await tower(4), { g } = t;
    t.step();
    const driver = g.s.players[0], van = g.s.vehicles.find(v => v.kind === 'suburban')!;
    const beside = () => t.put(driver, [van.position[0] + 1.6, van.position[1], van.position[2]]);
    g.runtime.act({ goto: 'last' });
    g.s.counters['ward/pact'] = g.s.time;
    g.s.weaponsLowered = true;
    beside();
    t.step();
    assert.equal(enter(g, driver, false), false, 'no seat while the others are still carrying him');
    assert.equal(enter(g, driver), false);
    if (exit === 'drive') g.s.counters['last/home'] = g.s.time;
    else g.s.counters['pact/broken'] = g.s.time;
    g.runtime.act({ goto: exit });
    t.wait(0.2);
    beside();
    assert.ok(enter(g, driver), exit);
    assert.equal(driver.vehicle, van.id);
  }
});

test('at the carts a nearby friend using the van cannot lift the delivered patient again', built, async () => {
  const t = await tower(4, 1), { g } = t;
  const { interact } = await import('../../src/sim/players.ts');
  t.step();
  const van = g.runtime.vehicle('van')!, p = g.s.players[3];
  van.position = [110, g.world.groundHeight(110, 150, -34), 150];
  van.yaw = Math.PI;
  van.rotation = [0, 1, 0, 0];
  van.occupants.push(g.s.players[0].id);
  g.s.players[0].vehicle = van.id;
  g.s.weaponsLowered = true;
  g.s.counters['ward/pact'] = g.s.counters['last/home'] = g.s.counters['van/in/last'] = g.s.counters['drive/pass'] = g.s.time;
  g.runtime.act({ person: 'last', kind: 'wounded', at: [...van.position] });
  g.runtime.act({ goto: 'drive' });
  t.step();
  const h = g.runtime.person('last')!;
  // Two from the carts have to get to the back of it first.
  for (let k = 0; k < 200; k++) {
    t.step();
    t.put(p, [h.position[0], h.position[1], h.position[2] - 1.9]);
    if (k > 40) {
      assert.ok(g.runtime.canCarry(p, h.position));
      assert.notEqual(interact(g, p, g.s.kit[3]), 'carry');
    }
  }
  assert.ok(g.s.counters['last/out']);
});
