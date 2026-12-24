import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Button } from '../../src/shared/types.ts';
import { Game, type Action, type Mission } from '../../src/sim/index.ts';

const missions = await Promise.all(CAMPAIGN.slice(0, 5).map(loadMission));
function game(n: number) {
  const mission = missions[n - 1];
  return new Game(
    { mission: mission.id, seed: 21, players: [{ id: 0, character: 'raghav', name: '' }] },
    { mission, capacity: 3000 },
  );
}
// Single branches of mission 5, the last of the first five on the old structure. The lab plays all of it.
function begin(g: Game, id: string) {
  const index = g.mission.objectives.findIndex((o) => o.id === id);
  assert.ok(index >= 0);
  g.runtime.begin(index);
}
function use(g: Game, id: string) {
  const index = g.s.props.findIndex((p) => p.id === id);
  assert.ok(index >= 0);
  return g.runtime.activate(index);
}
function actions(m: Mission): Action[] {
  return [
    ...(m.setup ?? []),
    ...(m.props ?? []).flatMap((p) => p.actions),
    ...(m.acts ?? []).flatMap((a) => [
      ...(a.arrive ?? []),
      ...(a.settle ?? []),
      ...(a.beats ?? []).flatMap((b) => b.actions),
    ]),
    ...m.objectives.flatMap((o) => [
      ...(o.start ?? []),
      ...(o.finish ?? []),
      ...(o.triggers ?? []).flatMap((t) => t.actions),
      ...(o.phases ?? []).flatMap((p) => [...(p.enter ?? []), ...(p.blocked ?? []), ...(p.finish ?? [])]),
    ]),
  ];
}
for (const [i, m] of missions.entries())
  test(m.id + ' resolves all authored references', () => {
    assert.equal(m.id, CAMPAIGN[i]);
    const ids = new Set(m.objectives.map((o) => o.id));
    assert.equal(ids.size, m.objectives.length);
    const phases = new Set(m.objectives.flatMap((o) => o.phases?.map((p) => p.id) ?? []));
    const props = new Set(m.props?.map((p) => p.id));
    assert.equal(props.size, m.props?.length ?? 0);
    const area = (name?: string) => {
      if (name) assert.ok(m.areas[name], name);
    };
    const edge = (id?: string) => {
      if (id) assert.ok(ids.has(id) || id === 'complete', id);
    };
    const all = actions(m);
    for (const o of m.objectives) {
      assert.ok(o.id.trim().split(/\s+/).length <= 5, o.id);
      edge(o.next);
      edge(o.failTo);
      area(o.area);
      if (o.vehicle) assert.ok(all.some((a) => 'vehicle' in a && a.tag === o.vehicle));
      for (const t of o.triggers ?? []) {
        area(t.enter);
        if (t.used) assert.ok(props.has(t.used));
        if (t.phase) assert.ok(phases.has(t.phase));
      }
    }
    for (const p of m.props ?? []) {
      area(p.bossIn);
      if (typeof p.at === 'string') area(p.at);
      if (p.phase) assert.ok(phases.has(p.phase));
    }
    for (const a of all) {
      const mark = 'spawn' in a ? a.spawn.at : 'blast' in a ? a.blast : 'at' in a ? a.at : undefined;
      if (typeof mark === 'string') area(mark);
      if ('turnBoss' in a && typeof a.toward === 'string') area(a.toward);
      if ('goto' in a) edge(a.goto);
      if ('setProp' in a) assert.ok(props.has(a.setProp));
      if ('line' in a) assert.ok(a.speaker && a.line);
    }
  });

test('each watch responds at most once and a broken hull leaves an exit', () => {
  const g = game(5);
  begin(g, 'Pass the reeds');
  const n = g.runtime.remaining();
  g.s.noise = 7;
  g.runtime.advance();
  assert.equal(g.runtime.remaining(), n);
  g.s.noise = 8;
  g.runtime.advance();
  g.runtime.advance();
  assert.equal(g.runtime.remaining(), n + 1);
  g.s.vehicles[0].health = 0;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Make for the bank');
  g.s.players[0].position = [...g.point('steps')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Put out the lamp');
});

test('a hard wake breaks the patrol stealth route and the boat remains usable', () => {
  const g = game(5);
  begin(g, 'Follow the bubbles');
  begin(g, 'Drift past the patrol');
  g.s.noise = 8;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Lose the patrol');
  assert.equal(g.s.vehicles.length, 2);
  assert.equal(g.runtime.remaining('watch'), 2);
  g.s.time += 48 * 30;
  g.s.players[0].position = [...g.point('shallows')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Cross the sounding line');
});

test('the propeller cannot foul outside the drifting zone or strand a drifting crew', () => {
  const g = game(5),
    boat = g.s.vehicles[0],
    p = g.s.players[0];
  begin(g, 'Coast into the fog');
  p.vehicle = boat.id;
  p.position = [...g.point('thread')];
  g.s.time += 35 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Coast into the fog');
  assert.ok(!boat.throttleLocked);
  p.position = [...g.point('drift')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Clear the propeller');
  assert.ok(boat.throttleLocked);
  p.position[0] += 10;
  g.s.time += 39 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Prime the motor');
  g.s.time += 24 * 30;
  g.runtime.advance();
  assert.equal(boat.throttleLocked, false);
});

test('taking the glass boat early trades the keys for a pursuit', () => {
  const g = game(5);
  begin(g, 'Follow the wet footprints');
  g.s.players[0].vehicle = 0;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Pass the reeds');
  assert.equal(g.runtime.counters.horn, 1);
});

test('the searchlight passes above a crouched player in the hall', () => {
  for (const low of [true, false]) {
    const g = game(5);
    begin(g, 'Slip behind the display');
    g.s.players[0].position = [...g.point('lobby')];
    g.s.players[0].stance = low ? 'crouch' : 'stand';
    g.s.time += 16 * 30;
    g.runtime.advance();
    assert.equal(!!g.runtime.counters.spotted, !low);
  }
});

