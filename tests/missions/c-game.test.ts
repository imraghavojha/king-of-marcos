import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Action, Mission } from '../../src/sim/mission.ts';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import { Button } from '../../src/shared/types.ts';
import { unit } from '../../src/sim/state.ts';
import { record } from '../../content/missions/campaign.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { Timeline } from '../../src/client/stage/score.ts';

function start(m: Mission, step?: string) {
  const g = new Game(
    { seed: 37, mission: m.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: m, capacity: 3000 },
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
for (const m of [mile] as Mission[]) {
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
test('campaign router covers standalone, saved, and walk sessions', async () => {
  const { missionFor } = await import('../../content/missions/campaign.ts');
  const { CAMPAIGN } = await import('../../content/missions/index.ts');
  for (const id of CAMPAIGN) assert.equal((await missionFor(id, {})).id, id);
  assert.deepEqual((await missionFor('walk:1,2,3')).start, [1, 2, 3]);
  const saved = record(record({}, 'bus/relief'), 'car/home');
  assert.notDeepEqual(saved, {});
  const absent = await missionFor(mile.id, { freed: { stadium: false } });
  assert.ok(!absent.setup?.some((a) => 'reward' in a && a.at === 'workshop'));
});


test('the east lane opens through wood only, leaving the adjacent partition alone', () => {
  const wood = (i: number): Panel => ({
    kind: i === 1 ? 'wall' : 'partition',
    surface: 'wood',
    build: 'woodPost',
    center: [i ? -133 : -138, -26, 672 + 3 * i],
    half: [1.5, 2.55, 0.23],
    yaw: 0,
    pitch: 0,
    storey: 0,
    health: 460,
    mass: 210,
    supports: [],
    need: 0,
    outline: null,
    opening: null,
  });
  const structure: CompiledBuilding = {
    id: 45001,
    name: null,
    hero: false,
    enterable: false,
    min: [-140, -30, 669],
    max: [-126, -21, 689],
    panels: [0, 1, 2, 3, 4].map(wood),
  };
  const g = new Game(
    { seed: 1, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: mile, buildings: [structure] },
  );
  press(g, 0);
  assert.ok(g.world.hp[0] > 0 && g.world.hp[1] > 0);
  for (let i = 2; i < 5; i++) assert.equal(g.world.hp[i], 0);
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

test('every flag of the campaign is still earned somewhere in its mission', () => {
  for (const [folder, key, place] of [
    ['03-dine-in', 'meal/load', 'kitchen'],
    ['04-new-year', 'stadium/encore', 'stadium'],
    ['06-home-court', 'front/coats', 'court'],
    ['07-high-water', 'rope/bank', 'river'],
    ['08-command-performance', 'actors/rope', 'theatre'],
    ['10-epiphany', 'freed/square', 'square'],
    ['12-quiet-floor', 'stacks/safe', 'binder'],
  ] as const) {
    const dir = new URL('../../content/missions/' + folder + '/', import.meta.url),
      source = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join();
    assert.ok(source.includes("'" + key + "'"), `${folder} never signals ${key}, so ${place} can no longer be freed`);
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

