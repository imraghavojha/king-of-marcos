import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Button } from '../../src/shared/types.ts';
import { Game, type Action, type Mission } from '../../src/sim/index.ts';

const missions = await Promise.all(CAMPAIGN.slice(0, 5).map(loadMission));
function game(n: number) {
  const mission = missions[n - 1];
  return new Game({ mission: mission.id, seed: 21, players: [{ id: 0, character: 'raghav', name: '' }] },
    { mission, capacity: 256 });
}
// Focused branch fixtures. Full runs in opening-runs.ts use only real input.
function begin(g: Game, id: string) {
  const index = g.mission.objectives.findIndex(o => o.id === id);
  assert.ok(index >= 0);
  g.runtime.begin(index);
}
function use(g: Game, id: string) {
  const index = g.s.props.findIndex(p => p.id === id);
  assert.ok(index >= 0);
  return g.runtime.activate(index);
}
function actions(m: Mission): Action[] {
  return [...m.setup ?? [], ...(m.props ?? []).flatMap(p => p.actions),
    ...m.objectives.flatMap(o => [...o.start ?? [], ...o.finish ?? [], ...(o.triggers ?? []).flatMap(t => t.actions),
      ...(o.phases ?? []).flatMap(p => [...p.enter ?? [], ...p.blocked ?? [], ...p.finish ?? []])])];
}
for (const [i, m] of missions.entries()) test(m.id + ' resolves all authored references', () => {
  assert.equal(m.id, CAMPAIGN[i]);
  const ids = new Set(m.objectives.map(o => o.id));
  assert.equal(ids.size, m.objectives.length);
  const phases = new Set(m.objectives.flatMap(o => o.phases?.map(p => p.id) ?? []));
  const props = new Set(m.props?.map(p => p.id));
  assert.equal(props.size, m.props?.length ?? 0);
  const area = (name?: string) => { if (name) assert.ok(m.areas[name], name); };
  const edge = (id?: string) => { if (id) assert.ok(ids.has(id) || id === 'complete', id); };
  const all = actions(m);
  for (const o of m.objectives) {
    assert.ok(o.id.trim().split(/\s+/).length <= 5, o.id);
    edge(o.next); edge(o.failTo); area(o.area);
    if (o.vehicle) assert.ok(all.some(a => 'vehicle' in a && a.tag === o.vehicle));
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
    if ('goto' in a) edge(a.goto);
    if ('setProp' in a) assert.ok(props.has(a.setProp));
    if ('line' in a) assert.ok(a.speaker && a.line);
  }
});

test('the first stone precedes the first soldier', () => {
  const g = game(1);
  let hit = false;
  for (let i = 0; i < 150; i++) {
    const { snapshot, events } = g.tick();
    if (events.some(e => e.type === 'explosion' && e.kind === 'boulder')) hit = true;
    assert.equal(snapshot.soldiers.count, 0);
  }
  assert.ok(hit);
});

test('a neighbour opens a faster evacuation and the decision survives a save', () => {
  const g = game(1);
  assert.ok(use(g, 'door'));
  const save = g.save();
  g.restore(save);
  begin(g, 'Hold the courtyard');
  g.s.time += 118 * 30;
  g.s.players[0].position = [...g.point('court')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Get everyone inside');
});

test('a wreck on the deck leads to the foot route', () => {
  const g = game(2);
  begin(g, 'Take the pickup');
  begin(g, 'Break the toll line');
  g.s.vehicles[0].health = 0;
  g.s.players[0].vehicle = 0;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Abandon the pickup');
  g.s.players[0].position = [...g.point('wall')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Flank the shields');
});

test('aiming during supper breaks it without a shot', () => {
  const g = game(3);
  begin(g, 'Stay for supper');
  g.s.kit[0].frame.buttons = Button.aim;
  const { events } = g.tick();
  assert.equal(g.runtime.id, 'Get past the guards');
  assert.ok(!events.some(e => e.type === 'shot'));
});

test('the kitchen chain works only after the cases and with the boss under it', () => {
  const g = game(3);
  begin(g, 'Bury him under supplies');
  assert.equal(use(g, 'pullChain'), false);
  assert.equal(use(g, 'cutBand'), true);
  assert.equal(use(g, 'pullChain'), false);
  const a = g.s.army.view, i = a.count - 1;
  [a.x[i], a.y[i], a.z[i]] = g.point('kitchen');
  assert.equal(use(g, 'pullChain'), true);
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Pack the food');
});

test('losing the joust still permits the midnight shot', () => {
  const g = game(4);
  begin(g, 'Ride the lists');
  g.s.time += 36 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Dodge the charge');
  g.s.players[0].position = [...g.point('line')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Reach the fireworks');
  g.s.players[0].position = [...g.point('bench')];
  g.runtime.advance();
  assert.equal(use(g, 'lightFuse'), false);
  const a = g.s.army.view, i = a.count - 1;
  [a.x[i], a.y[i], a.z[i]] = g.point('rack');
  assert.ok(use(g, 'lightFuse'));
  g.runtime.advance();
  assert.equal(g.s.hour, 0);
  assert.equal(g.s.objective, null);
});

test('each watch responds at most once and a broken hull leaves an exit', () => {
  const g = game(5);
  begin(g, 'Pass the reeds');
  const n = g.runtime.remaining();
  g.s.noise = 7;
  g.runtime.advance();
  assert.equal(g.runtime.remaining(), n);
  g.s.noise = 8;
  g.runtime.advance(); g.runtime.advance();
  assert.equal(g.runtime.remaining(), n + 1);
  g.s.vehicles[0].health = 0;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Make for the bank');
  g.s.players[0].position = [...g.point('steps')];
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Put out the lamp');
});
