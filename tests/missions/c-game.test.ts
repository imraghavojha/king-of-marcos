import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Action, Mission } from '../../src/sim/mission.ts';
import { Button } from '../../src/shared/types.ts';
import { unit } from '../../src/sim/state.ts';
import { record } from '../../content/missions/campaign.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import library from '../../content/missions/12-quiet-floor/index.ts';
import loop from '../../content/missions/13-bus-loop/index.ts';
import quad, { officeHours } from '../../content/missions/14-office-hours/index.ts';
import { batteries, fortifications } from '../../content/missions/14-office-hours/places.ts';
import main from '../../content/missions/15-first-day/index.ts';

function start(m: Mission, step?: string) {
  const g = new Game(
    { seed: 37, mission: m.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: m, capacity: 3000, buildings: m.id === quad.id ? fortifications : [] },
  );
  if (step) {
    const i = m.objectives.findIndex((o) => o.id === step);
    assert.ok(i >= 0, step);
    g.runtime.begin(i);
  }
  return g;
}
function place(g: Game, at: string) {
  const p = g.s.players[0];
  p.position = [...g.point(at)];
  p.velocity = [0, 0, 0];
}
function press(g: Game, buttons: number, slot = 0, yaw = 0) {
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, pitch: 0, yaw, weaponSlot: slot, buttons });
  return g.tick();
}
for (const m of [mile, library, loop, quad, main] as Mission[]) {
  test(m.id + ' has short unique objectives and resolved references', () => {
    const keys = new Set(m.objectives.map((o) => o.id));
    assert.equal(keys.size, m.objectives.length);
    function check(actions?: Action[]) {
      for (const a of actions ?? []) {
        if ('goto' in a) assert.ok(keys.has(a.goto) || a.goto === 'complete', a.goto);
        if ('setProp' in a) assert.ok(m.props?.some((p) => p.id === a.setProp));
        const at = 'spawn' in a ? a.spawn.at : 'at' in a ? a.at : 'blast' in a ? a.blast : undefined;
        if (typeof at === 'string') assert.ok(m.areas[at], at);
      }
    }
    check(m.setup);
    for (const p of m.props ?? []) {
      if (typeof p.at === 'string') assert.ok(m.areas[p.at]);
      check(p.actions);
    }
    for (const o of m.objectives) {
      assert.ok(o.id.trim().split(/\s+/).length <= 5, o.id);
      if (o.area) assert.ok(m.areas[o.area], o.area);
      for (const key of [o.next, o.failTo]) if (key) assert.ok(keys.has(key) || key === 'complete', key);
      check(o.start);
      check(o.finish);
      for (const t of o.triggers ?? []) {
        if (t.enter) assert.ok(m.areas[t.enter], t.enter);
        check(t.actions);
      }
    }
  });
}
test('the load survives loss of the blue sedan', () => {
  const g = start(mile, 'Run for the bus loop');
  g.s.vehicles[0].health = 0;
  const loss = press(g, 0);
  assert.ok(loss.events.some((e) => e.type === 'mission' && e.phase === 'car/lost'));
  assert.equal(g.runtime.id, 'Carry the cold box');
  place(g, 'handoff');
  press(g, 0);
  assert.equal(g.runtime.id, 'Open the trunk');
  place(g, 'latch');
  press(g, Button.use);
  assert.equal(g.s.objective, null);
});
test('silent bolt and gunshot lead to different stair fights', () => {
  const g = start(library);
  press(g, Button.fire);
  assert.equal(g.runtime.id, 'Enter the library');
  const loud = start(library);
  press(loud, Button.fire, 2);
  assert.equal(loud.runtime.id, 'Cut the bell rope');
  place(loud, 'bell');
  press(loud, Button.use);
  assert.equal(loud.runtime.id, 'Save the last binder');
});
test('the first suppressed shot is safe for the bell, the second is not', () => {
  const g = start(library);
  press(g, Button.fire, 3);
  assert.equal(g.runtime.id, 'Enter the library');
  for (let i = 0; i < 8; i++) press(g, 0, 3);
  press(g, Button.fire, 3);
  assert.equal(g.runtime.id, 'Cut the bell rope');
});
test('a blown ramp still allows evacuation and a wrecked bus has a backup', () => {
  const g = start(loop, 'Stop the sappers');
  g.s.since = -45 * 30;
  press(g, 0);
  assert.equal(g.runtime.id, 'Divert the boarding line');
  place(g, 'stop');
  press(g, Button.use);
  assert.equal(g.runtime.id, 'Climb above the tower');
  const bus = start(loop, 'Drive out of the loop');
  bus.s.vehicles[0].health = 0;
  press(bus, 0);
  assert.equal(bus.runtime.id, 'Transfer at the bend');
  place(bus, 'relief');
  press(bus, 0);
  assert.equal(bus.runtime.id, 'Take the relief bus');
  assert.equal(bus.s.vehicles[1].kind, 'bus');
});
test('a paroled captain stays away and a shattered engine gets a fuse', () => {
  const m = officeHours(record({}, 'orsola/paroled')),
    g = start(m, 'Turn the trebuchets');
  const i = g.s.army.group.indexOf(g.s.army.groups.indexOf('west'));
  assert.ok(i >= 0);
  g.s.army.hp[i] = 0;
  place(g, 'westWall');
  press(g, Button.use);
  const saved = g.save();
  for (let pass = 0; pass < 2; pass++) {
    if (pass) g.restore(saved);
    place(g, 'westCast');
    for (let k = 0; k < 181; k++) press(g, 0);
    assert.equal(g.runtime.remaining('captains'), 0);
    assert.ok(g.s.counters['open/west'] > 0);
    assert.equal(g.world.hp[0], 0);
    assert.ok(g.world.hp[5] > 0);
  }
});
test('each captured engine can land a real boulder before any other wall falls', () => {
  for (const b of batteries) {
    const g = start(quad, 'Turn the trebuchets');
    const [x, , z] = g.point(b.cast),
      [tx, , tz] = g.point(b.wall);
    // No terrain in this fixture. Put the battery and foot on the same floor.
    const i = g.s.army.group.indexOf(g.s.army.groups.indexOf(b.name));
    g.s.army.view.y[i] = 0;
    g.s.players[0].position = [x, 0, z];
    press(g, Button.use, 0, Math.atan2(x - tx, z - tz));
    assert.ok(g.s.army.view.flags[i] & 16);
    for (let k = 0; k < 140; k++) press(g, 0);
    assert.ok(g.s.counters['open/' + b.name], b.name);
  }
});
test('the king walks through alive, and class waits for a player', () => {
  const g = start(main, 'Lower your weapon');
  place(g, 'crown');
  let killed = false;
  for (let i = 0; i < 1300; i++) {
    if (g.runtime.id === 'Hold the rope')
      place(g, (g.s.counters.passage ?? 0) < 180 ? 'standard' : g.s.counters.passage < 390 ? 'crown' : 'crack');
    const step = press(g, g.runtime.id === 'Hold the rope' ? Button.use : 0);
    killed ||= step.events.some((e) => e.type === 'soldierDeath' && e.unit === 'boss');
    if (g.runtime.id === 'Go back downstairs') break;
  }
  assert.equal(killed, false);
  assert.equal(g.runtime.id, 'Go back downstairs');
  assert.equal(g.s.army.view.unit.slice(0, g.s.army.view.count).includes(unit.boss), false);
  place(g, 'rack');
  press(g, 0);
  press(g, Button.use);
  assert.equal(g.runtime.id, 'Meet the first bus');
  for (const at of ['booth', 'booth', 'south', 'southDoors']) {
    place(g, at);
    g.s.kit[0].frame.buttons = Button.use;
    g.runtime.advance();
  }
  assert.equal(g.runtime.id, 'Make room');
  place(g, 'seat201');
  press(g, Button.use);
  assert.equal(g.s.objective, null);
});

test('the bell column is playable after a missed cut', () => {
  const g = start(library, 'Cut the bell rope');
  g.s.since = -46 * 30;
  press(g, 0);
  assert.equal(g.runtime.id, 'Get past the column');
  place(g, 'northStair');
  press(g, 0);
  assert.equal(g.runtime.id, 'Save the last binder');
});
test('relief choices stay local to the chosen campaign snapshot', () => {
  const state = record(record({}, 'redBoar/dead'), 'guild/paroled');
  const m = officeHours(state);
  const g = start(m, 'Turn the trebuchets');
  for (const b of batteries) {
    const i = g.s.army.group.indexOf(g.s.army.groups.indexOf(b.name));
    g.s.army.hp[i] = 0;
    place(g, b.wall);
    press(g, Button.use);
  }
  place(g, 'upper');
  for (let i = 0; i < 181; i++) press(g, 0);
  assert.equal(g.runtime.remaining('captains'), 2);
  assert.equal(g.runtime.boss('boarCaptain'), undefined);
  assert.equal(g.runtime.boss('guildCaptain'), undefined);
  assert.ok(g.runtime.boss('orsolaCaptain'));
  assert.ok(g.runtime.boss('pilgrimCaptain'));
});
test('the queue assigns the escort who meets it and restores that decision', () => {
  const g = start(loop, 'Cover the main stair');
  place(g, 'desk');
  press(g, 0);
  assert.equal(g.runtime.person('first-row')?.mode, 'follow');
  const save = g.save();
  g.runtime.act({ person: 'first-row', mode: 'wait' });
  g.restore(save);
  assert.equal(g.runtime.person('first-row')?.player, 0);
  assert.deepEqual(g.s.objective?.target, g.point('desk'));
  press(g, 0);
  assert.deepEqual(g.s.objective?.target, g.point('vault'));
});

test('campaign router covers standalone, saved, and walk sessions', async () => {
  const { missionFor } = await import('../../content/missions/campaign.ts');
  const { CAMPAIGN } = await import('../../content/missions/index.ts');
  for (const id of CAMPAIGN) assert.equal((await missionFor(id, {})).id, id);
  assert.deepEqual((await missionFor('walk:1,2,3')).start, [1, 2, 3]);
  const saved = record(record({}, 'bus/relief'), 'car/home');
  const m = await missionFor(main.id, saved);
  assert.ok(m.setup?.some((a) => 'vehicle' in a && a.vehicle === 'sedan'));
  assert.ok(!m.setup?.some((a) => 'reward' in a && a.reward === 'fiftyCal'));
  const absent = await missionFor(mile.id, { freed: { stadium: false } });
  assert.ok(!absent.setup?.some((a) => 'reward' in a && a.at === 'workshop'));
});

test('the host and siege are physical ranks, with room for co-op specialists', () => {
  for (const m of [main, quad]) {
    const g = start(m);
    const v = g.s.army.view,
      rank = v.pose.slice(0, v.count).filter(Boolean).length;
    assert.ok(rank >= 1500 && rank < 2500);
    assert.ok(g.s.army.hp.subarray(0, rank).every((n) => n > 0));
    assert.ok(!g.runtime.remaining('reserve'));
  }
});
test('holding the last end leaves a thread instead of sealing the crossing', () => {
  const g = start(main, 'Let go');
  for (let i = 0; i < 149; i++) press(g, Button.use);
  const { events } = press(g, Button.use);
  assert.equal(g.runtime.id, 'Go back downstairs');
  assert.ok(events.some((e) => e.type === 'mission' && e.phase === 'sky/thread'));
  assert.ok(!events.some((e) => e.type === 'mission' && e.phase === 'sky/closes'));
});
test('loaded trolley rolls back to its actual position on restore', () => {
  const g = start(library, 'Wheel the books south');
  g.runtime.act({ setProp: 'cart', active: true });
  place(g, 'railNorth');
  for (let i = 0; i < 40; i++) {
    place(g, 'railNorth');
    press(g, Button.use);
  }
  const checkpoint = g.save(),
    distance = g.s.counters.rolled;
  assert.ok(distance > 0);
  for (let i = 0; i < 15; i++) {
    place(g, 'railNorth');
    press(g, Button.use);
  }
  assert.ok(g.s.counters.rolled > distance);
  g.restore(checkpoint);
  assert.equal(g.s.counters.rolled, distance);
});
