import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Action, Mission } from '../../src/sim/mission.ts';
import { Button } from '../../src/shared/types.ts';
import { unit } from '../../src/sim/state.ts';
import { record } from '../../content/missions/campaign.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import library from '../../content/missions/12-quiet-floor/index.ts';
import { footsteps } from '../../content/missions/12-quiet-floor/acoustics.ts';
import quad, { officeHours } from '../../content/missions/16-quad/index.ts';
import {
  areas as siegeAreas,
  batteries,
  fortifications,
  inTowPath,
  clothAt,
  inProcession,
} from '../../content/missions/16-quad/places.ts';
import { inAisle } from '../../content/missions/16-first-day/places.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { officeHours as stageQuad } from '../../src/client/stage/missions/16-quad.ts';
import main from '../../content/missions/16-first-day/index.ts';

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
for (const m of [mile, library, quad, main] as Mission[]) {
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
test('sprinting up the outside steps is safe until the library threshold', () => {
  const g = start(library);
  const p = g.s.players[0];
  p.stance = 'stand';
  p.velocity = [-7.65, 0, 0];
  assert.ok(footsteps(g.runtime) <= 10);
  place(g, 'seal');
  p.velocity = [-4.8, 0, 0];
  assert.ok(footsteps(g.runtime) > 10);
  p.stance = 'crouch';
  assert.ok(footsteps(g.runtime) <= 10);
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
test('cutting the axle chain early saves a return trip and checkpoints the moving tower', () => {
  const g = start(quad, 'Bring the tower around');
  place(g, 'letters');
  // The fixture's Quad is flat at zero. Match the prop to that ground.
  g.s.props.find((p) => p.id === 'wheel/chain')!.position = [g.point('letters')[0], 0, g.point('letters')[2]];
  g.s.players[0].position[1] = 0;
  press(g, Button.use);
  assert.ok(g.runtime.used('wheel/chain'));
  const v = g.s.army.view;
  const i = v.engine.subarray(0, v.count).lastIndexOf(4);
  g.s.counters.wheelGoal = 2;
  [v.x[i], v.y[i], v.z[i]] = g.point('crossing');
  const e = press(g, 0).events;
  assert.equal(e.filter((a) => a.type === 'mission' && a.phase === 'quad/chain').length, 1);
  assert.equal(g.runtime.id, 'Push into the breach');
  g.restore();
  assert.equal(g.runtime.id, 'Push into the breach');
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
test('the bearer waits for company and quickens if the player walks ahead', () => {
  const g = start(main);
  const a = g.s.army;
  const i = a.group.indexOf(a.groups.indexOf('guide'));
  const [x, , z] = g.point('booth');
  const step = (lead: number) => {
    a.view.x[i] = x;
    a.view.z[i] = z;
    g.s.players[0].position = [x - lead, 0, z - lead];
    press(g, 0);
    return Math.hypot(a.view.x[i] - x, a.view.z[i] - z);
  };
  assert.equal(step(-15), 0);
  assert.ok(step(4) > step(-2) * 1.5);
});
test('the king walks through alive, and class waits for a player', () => {
  const g = start(main, 'Lower your weapon');
  place(g, 'crown');
  let killed = false;
  for (let i = 0; i < 1300; i++) {
    if (g.runtime.id === 'Hold the rope')
      place(g, (g.s.counters.passage ?? 0) < 180 ? 'westRail' : g.s.counters.passage < 390 ? 'standard' : 'belay');
    const step = press(g, g.runtime.id === 'Hold the rope' ? Button.use : 0);
    killed ||= step.events.some((e) => e.type === 'soldierDeath' && e.unit === 'boss');
    if (g.runtime.id === 'Go back downstairs') break;
  }
  assert.equal(killed, false);
  assert.equal(g.s.army.view.count, 0);
  assert.equal(g.s.people.length, 0);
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

test('the hill aisle stays clear and the three guards break ranks in place', () => {
  const g = start(main),
    a = g.s.army,
    v = a.view;
  const landing = [];
  let ranks = 0;
  for (let j = 0; j < v.count; j++) {
    if (a.groups[a.group[j]] === 'hill') {
      ranks++;
      assert.equal(inAisle(v.x[j], v.z[j]), false);
    }
    if (a.groups[a.group[j]] === 'landing' && v.unit[j] === unit.manAtArms) {
      landing.push(j);
      assert.ok(v.pose[j]);
    }
  }
  assert.equal(ranks, 2050);
  assert.equal(landing.length, 3);
  g.runtime.begin(main.objectives.findIndex((o) => o.id === 'Break the stair guard'));
  assert.ok(landing.every((j) => !v.pose[j] && a.hp[j] > 0));
});

test('the breach drops only the timber bays over the named wall', () => {
  const g = start(quad, 'Turn the trebuchets');
  const { snapshot } = press(g, 0);
  const timeline = new Timeline();
  const initial = timeline.read(quad, snapshot);
  stageQuad(initial);
  const panels = initial.notes.filter((n) => n.model === 'stockade');
  assert.equal(panels.length, 15);
  for (const [i, n] of panels.entries()) {
    const box = fortifications[Math.floor(i / 5)].panels[i % 5];
    assert.equal(n.yaw, box.yaw);
    assert.equal(n.position[0], box.center[0]);
    assert.equal(n.position[2], box.center[2]);
  }
  timeline.read(quad, snapshot, [{ type: 'mission', id: quad.id, phase: 'wall/north' }]);
  const after = timeline.read(quad, { ...snapshot, tick: snapshot.tick + 40 });
  stageQuad(after);
  const fallen = after.notes.filter((n) => n.model === 'stockade' && Math.abs(n.pitch ?? 0) > 1.5);
  assert.equal(fallen.length, 5);
  assert.ok(fallen.every((n) => n.key.startsWith('wallnorth')));
});
test('the east lane opens through wood only, leaving the adjacent partition alone', () => {
  const structure = structuredClone(fortifications[0]);
  structure.id = 45001;
  structure.min = [-140, -30, 669];
  structure.max = [-126, -21, 689];
  for (const [i, p] of structure.panels.entries()) {
    p.center = [-133, -26, 672 + 3 * i];
    p.kind = 'partition';
    p.yaw = 0;
  }
  structure.panels[0].center[0] = -138;
  structure.panels[1].kind = 'wall';
  const g = new Game(
    { seed: 1, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: mile, buildings: [structure] },
  );
  press(g, 0);
  assert.ok(g.world.hp[0] > 0 && g.world.hp[1] > 0);
  for (let i = 2; i < 5; i++) assert.equal(g.world.hp[i], 0);
});
test('the tower marker clears its chassis and the cloth leaves a space for the escort', () => {
  const g = start(quad, 'Bring the tower around');
  const { snapshot } = press(g, 0),
    v = snapshot.soldiers;
  const a = g.s.army;
  for (let j = 0; j < v.count; j++)
    if (a.groups[a.group[j]] === 'reserve') assert.equal(inTowPath(v.x[j], v.z[j]), false);
  const tower = v.engine!.lastIndexOf(4);
  const at = snapshot.objective!.target!;
  assert.ok(tower >= 0);
  const gap = Math.hypot(v.x[tower] - at[0], v.z[tower] - at[2]);
  assert.ok(gap >= 4 && gap < 6);
  const s = start(quad, 'Walk between the armies');
  place(s, 'westWall');
  const { snapshot: escort } = press(s, 0);
  const hand = escort.objective!.target!,
    sheet = escort.props!.find((p) => p.id === 'sheet')!;
  assert.ok(Math.hypot(hand[0] - sheet.position[0], hand[2] - sheet.position[2]) > 2.9);
});

test('the trunk catch follows the arriving car even when the driver stops short of the shelter', () => {
  const g = start(mile, 'Open the trunk');
  const car = g.s.vehicles[0];
  const [x, y, z] = g.point('handoff');
  car.position = [x - 9, y, z];
  const ready = press(g, 0).snapshot;
  const catchAt = ready.props!.find((p) => p.id === 'latch')!;
  assert.ok(catchAt.active);
  assert.deepEqual(catchAt.position, ready.objective?.target);
  const yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]);
  assert.ok(Math.abs(catchAt.position[2] - car.position[2] - 2.55 * Math.cos(yaw)) < 0.05);
  assert.ok(Math.abs(catchAt.position[0] - car.position[0] - 2.55 * Math.sin(yaw)) < 0.05);
  g.s.players[0].position = [catchAt.position[0], y, catchAt.position[2]];
  const step = press(g, Button.use);
  assert.ok(step.events.some((e) => e.type === 'mission' && e.phase === 'bus/heater-starts'));
  assert.equal(step.snapshot.objective, null);
});

test('the prisoners pass outside all three winch beds with a clear lane between the ranks', () => {
  const reserve = quad.setup!.flatMap((a) => ('spawn' in a && a.spawn.group === 'reserve' ? [a.spawn] : []));
  assert.equal(reserve.length, 1710);
  for (const man of reserve) {
    assert.ok(Array.isArray(man.at));
    assert.ok(!inProcession(man.at[0], man.at[2]));
  }
  for (let i = 0; i <= 500; i++) {
    const [x, , z] = clothAt(i / 500);
    for (const { cast } of batteries) {
      const [u, , v] = siegeAreas[cast].center;
      assert.ok(Math.hypot(x - u, z - v) > 5, cast);
    }
  }
});

test('hill weapons come up on the break, and the final morning stays peaceful', () => {
  const g = start(main);
  assert.ok(press(g, 0).snapshot.weaponsLowered);
  g.runtime.begin(main.objectives.findIndex((o) => o.id === 'Break the stair guard'));
  assert.ok(!press(g, 0).snapshot.weaponsLowered);
  const day = start(main, 'Go back downstairs');
  const before = day.s.players[0].ammo;
  const step = press(day, Button.aim | Button.fire);
  assert.ok(step.snapshot.weaponsLowered);
  assert.equal(day.s.players[0].ammo, before);
  assert.ok(!step.events.some((e) => e.type === 'shot'));
});

test('taking the white sheet lowers arms and the player can break the truce', () => {
  const g = start(quad, 'Collect the white sheet');
  place(g, 'westWall');
  const step = press(g, Button.use);
  assert.equal(g.runtime.id, 'Walk between the armies');
  assert.ok(step.snapshot.weaponsLowered);
  assert.ok(!press(g, Button.aim).snapshot.weaponsLowered);
});

test('letting go of the trolley beside the binder pads the joint and saves the shelves', () => {
  const g = start(library, 'Bring the cart through');
  const [x, y, z] = g.point('railNorth'),
    [u, , v] = g.point('railSouth'),
    length = Math.hypot(u - x, v - z);
  const set = (fraction: number) => {
    g.s.counters.rolled = length * fraction;
    g.s.players[0].position = [x + (u - x) * fraction, y, z + (v - z) * fraction];
  };
  g.s.counters.alarm = 1;
  g.s.counters['cart/jam'] = 1;
  g.s.counters['cart/first'] = 1;
  for (let i = 0; i < 30; i++) {
    set(0.62);
    press(g, 0);
  }
  assert.equal(g.s.counters.pad, 1);
  set(0.76);
  const step = press(g, Button.use);
  assert.ok(!step.events.some((e) => e.type === 'mission' && e.phase === 'stacks/domino'));
  assert.ok(g.s.counters['cart/last']);
});

test('a forward scout takes the shortcut once, then rejoins the army if hit', () => {
  const g = start(mile, 'Drive to the kitchens');
  const a = g.s.army,
    v = a.view;
  const i = a.group.indexOf(a.groups.indexOf('creekCut'));
  assert.ok(i >= 0);
  g.s.players[0].position = [v.x[i] + 52, 0, v.z[i] - 42];
  const origin = [v.x[i], v.z[i]];
  const save = g.save();
  for (let n = 0; n < 10; n++) press(g, 0);
  const first = [v.x[i], v.z[i]];
  assert.ok(Math.hypot(first[0] - origin[0], first[1] - origin[1]) > 3);
  g.restore(save);
  for (let n = 0; n < 10; n++) press(g, 0);
  assert.deepEqual([g.s.army.view.x[i], g.s.army.view.z[i]], first);
  g.s.army.hp[i] -= 1;
  press(g, 0);
  assert.equal(g.s.army.view.pose[i], 0);
  assert.equal(g.s.counters['joined/creekCut'], 1);
});

test('a broken tower stair leaves a usable return cord and a second way to drop the guy', () => {
  const g = start(main, 'Climb the northwest tower');
  place(g, 'returnCord');
  press(g, Button.use);
  assert.equal(g.runtime.id, 'Cross the catwalk');
  assert.equal(g.runtime.prop('roof/return-cord')?.active, false);
  g.runtime.begin(main.objectives.findIndex((o) => o.id === 'Loose the southeast line'));
  assert.equal(g.runtime.prop('roof/anchor')?.active, true);
  g.runtime.activate(g.s.props.findIndex((p) => p.id === 'roof/anchor'));
  press(g, 0);
  assert.equal(g.runtime.id, 'Return to the catwalk');
  assert.equal(g.runtime.prop('roof/anchor')?.active, false);
});

test('ridge boards catch a missed step at the rope and leave the hatch open', () => {
  const g = start(main);
  for (const at of ['westRail', 'standard', 'belay', 'crack', 'eastRail']) {
    const [x, y, z] = g.point(at);
    assert.ok(Math.abs(g.world.groundHeight(x, z, 24) - y) < 0.35, at);
  }
  const [x, , z] = g.point('walk');
  assert.ok(g.world.groundHeight(x, z, 24) < 18);
});

test('the captain’s offer covers the collecting party before the sheet is lifted', () => {
  const g = start(quad, 'Collect the white sheet');
  g.runtime.act({ spawn: { unit: 'hookman', at: 'north', fixed: true } });
  const i = g.s.army.view.count - 1;
  const step = press(g, 0);
  assert.ok(step.snapshot.weaponsLowered);
  assert.ok(g.s.army.view.pose[i] && g.s.army.hp[i]);
  assert.equal(g.runtime.id, 'Collect the white sheet');
});

test('the last interaction fits the aisle and cannot finish on top of a student', () => {
  const [x, , z] = main.areas.seat201.center;
  for (const key of ['windowSeat', 'nextSeat']) {
    const [u, , v] = main.areas[key].center;
    assert.ok(Math.hypot(u - x, v - z) - main.areas.seat201.radius > 1);
  }
  const g = start(main, 'Make room');
  place(g, 'windowSeat');
  press(g, Button.use);
  assert.equal(g.runtime.id, 'Make room');
  place(g, 'seat201');
  press(g, Button.use);
  assert.equal(g.s.objective, null);
});

test('the saved ending uses real completion cues and survives rebuilding the mission', async () => {
  const { missionFor } = await import('../../content/missions/campaign.ts');
  const { firstDay } = await import('../../src/client/stage/missions/16-first-day.ts');
  const choices = [
    'meal/load',
    'stadium/encore',
    'front/coats',
    'rope/bank',
    'actors/rope',
    'freed/square',
    'stacks/safe',
    'car/home',
    'bus/relief',
    'guild/paroled',
    'orsola/paroled',
  ].reduce(record, {});
  const m = await missionFor(main.id, choices);
  assert.equal(m.objectives.find((o) => o.id === 'Take him down alive')?.area, 'south');
  assert.equal(main.objectives.find((o) => o.id === 'Take him down alive')?.area, 'booth');
  const notes = (mission: Mission, id: string) => {
    const g = start(mission, id);
    const f = new Timeline().read(mission, press(g, 0).snapshot);
    firstDay(f);
    return f.notes.map((n) => n.key);
  };
  const room = notes(m, 'Make room');
  for (const name of ['scorer', 'swimmer', 'actor', 'mask', 'reader201', 'binder', 'copy', 'newBook', 'lesson'])
    assert.ok(room.includes(name), name);
  assert.ok(!notes(main, 'Make room').includes('binder'));
  const bus = notes(m, 'Meet the first bus');
  for (const name of ['breakfast', 'groundsman', 'lastCan', 'spareChair', 'witness'])
    assert.ok(bus.includes(name), name);
  assert.ok(notes(m, 'Bring the standard east').includes('outrider'));
});

test('the surrendered captains report their own fates without overwriting an absent one', () => {
  const g = start(quad, 'Collect the white sheet');
  g.runtime.act({ spawn: { unit: 'boss', boss: 'guildCaptain', group: 'captains', at: 'north' } });
  g.runtime.act({ spawn: { unit: 'boss', boss: 'pilgrimCaptain', group: 'captains', at: 'upper' } });
  g.s.army.hp[g.s.army.view.count - 1] = 0;
  const events = press(g, 0).events;
  const phases = events.flatMap((e) => (e.type === 'mission' ? [e.phase] : []));
  assert.ok(phases.includes('guild/paroled'));
  assert.ok(phases.includes('pilgrims/dead'));
  assert.ok(!phases.some((k) => k.startsWith('orsola/')));
});

test('a spared rider belays the sail while the party moves to the next grip', async () => {
  const { missionFor } = await import('../../content/missions/campaign.ts');
  for (const fate of ['paroled', 'dead'] as const) {
    const g = start(await missionFor(main.id, { captains: { orsola: fate } }), 'Bring the standard east');
    g.s.counters.tack = 0.44;
    g.s.since = -215;
    press(g, 0);
    if (fate === 'paroled') assert.equal(g.s.counters.tack, 0.44);
    else assert.ok(g.s.counters.tack < 0.44);
  }
});

test('breaking the parapet during the warning prevents the returning shot', () => {
  for (const fallen of [false, true]) {
    const g = start(quad, 'Turn the trebuchets');
    let shooter = -1;
    for (let i = 0; i < 39; i++) {
      place(g, 'northCast');
      for (const e of press(g, 0).events)
        if (e.type === 'rangedWarning' && e.unit === 'longbowman') shooter = e.soldier;
    }
    assert.ok(shooter > 0);
    if (fallen) g.s.counters['open/north'] = g.s.time;
    for (let i = 0; i < 36; i++) press(g, 0);
    assert.equal(
      g.s.missiles.some((m) => m.kind === 'arrow' && m.owner === shooter),
      !fallen,
    );
  }
});
test('the canteen and the register flags are earned by real mission cues', async () => {
  const { loadMission, CAMPAIGN } = await import('../../content/missions/index.ts');
  for (const [n, key, place] of [
    [3, 'meal/load', 'kitchen'],
    [4, 'stadium/encore', 'stadium'],
    [6, 'front/coats', 'court'],
    [7, 'rope/bank', 'river'],
    [8, 'actors/rope', 'theatre'],
    [10, 'freed/square', 'square'],
    [12, 'stacks/safe', 'binder'],
  ] as const) {
    const m = await loadMission(CAMPAIGN[n - 1]);
    assert.ok(JSON.stringify(m).includes(key), key);
    assert.equal(record({}, key).freed?.[place], true);
  }
});

test('the medic no longer competes with a car door for the carry command', () => {
  const g = start(mile, 'Carry the stretcher');
  assert.equal(g.runtime.person('medic')?.kind, 'neighbour');
  place(g, 'ambulance');
  press(g, Button.use);
  assert.equal(g.runtime.id, 'Clamp the radiator hose');
  assert.ok(!g.s.players[0].carrying);
});

test('the three side grips all reach a real winch', () => {
  for (const b of batteries) {
    const g = start(quad, 'Turn the trebuchets');
    const [x, , z] = g.point(b.grip);
    const [u, , v] = g.point(b.cast);
    const j = g.s.army.group.indexOf(g.s.army.groups.indexOf(b.name));
    g.s.army.view.y[j] = 0;
    assert.ok(Math.hypot(u - x, v - z) > 2.2);
    g.s.players[0].position = [x, 0, z];
    press(g, Button.use);
    assert.ok(g.s.army.view.flags[j] & 16, b.name);
  }
});
