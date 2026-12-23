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
// Focused branch fixtures. Full runs in opening-runs.ts use only real input.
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

test('the first stone precedes the first soldier', () => {
  const g = game(1);
  let hit = false;
  for (let i = 0; i < 150; i++) {
    const { snapshot, events } = g.tick();
    if (events.some((e) => e.type === 'explosion' && e.kind === 'boulder')) hit = true;
    assert.equal(snapshot.soldiers.count, 0);
  }
  assert.ok(hit);
});

test('silencing the alarm exposes the belt early and a missed alarm still gives a rescue', () => {
  for (const fast of [false, true]) {
    const g = game(1);
    begin(g, 'Silence the car alarm');
    g.s.players[0].position = [...g.point('sedan')];
    assert.equal(use(g, 'belt'), false);
    if (fast) assert.ok(use(g, 'car/trapped'));
    else g.s.time += 40 * 30;
    g.runtime.advance();
    assert.equal(g.runtime.id, 'Get him clear');
    assert.equal(use(g, 'car/trapped'), false);
    assert.ok(use(g, 'belt'));
  }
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
  assert.equal(g.s.weaponsLowered, true);
  g.s.kit[0].frame.buttons = Button.aim;
  const { events } = g.tick();
  assert.equal(g.runtime.id, 'Get past the guards');
  assert.equal(g.s.weaponsLowered, false);
  assert.ok(!events.some((e) => e.type === 'shot'));
});

test('the kitchen chain works only after the cases and with the boss under it', () => {
  const g = game(3);
  begin(g, 'Bury him under supplies');
  assert.equal(use(g, 'pullChain'), false);
  const [tx, ty, tz] = g.point('barricade');
  assert.ok(g.world.blocked(tx, ty, tz, 0.3, 1.7));
  assert.equal(use(g, 'cutBand'), false);
  assert.equal(use(g, 'unbuckle'), false);
  const a = g.s.army.view,
    i = g.runtime.boss('quartermaster')!.id - 1;
  [a.x[i], a.y[i], a.z[i]] = g.point('spill');
  assert.equal(use(g, 'cutBand'), true);
  assert.ok(!g.world.blocked(tx, ty, tz, 0.3, 1.7));
  assert.equal(use(g, 'pullChain'), false);
  assert.equal(use(g, 'rack/swing'), true);
  assert.equal(use(g, 'shootLatch'), false);
  assert.equal(use(g, 'pullChain'), false);
  [a.x[i], a.y[i], a.z[i]] = g.point('beneath');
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
  assert.equal(g.runtime.id, 'Open the horse line');
  begin(g, 'Reach the fireworks');
  g.s.time += 36 * 30;
  g.s.players[0].position = [...g.point('bench')];
  g.runtime.advance();
  assert.equal(use(g, 'lightFuse'), false);
  const a = g.s.army.view,
    i = g.runtime.boss('champion')!.id - 1;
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

test('stage directions cover every action, prop and protected phase', () => {
  const text = readFileSync(new URL('../../content/missions/SIGNALS.md', import.meta.url), 'utf8');
  for (const [i, m] of missions.entries()) {
    const section = text.split('## 0')[i + 1];
    const names = [
      ...actions(m).flatMap((a) => ('signal' in a ? [a.signal] : [])),
      ...(m.props?.map((p) => p.id) ?? []),
      ...m.objectives.flatMap((o) => o.phases?.map((p) => p.id) ?? []),
    ];
    for (const name of names) assert.ok(section.includes('| ' + name + ' |'), m.id + ' ' + name);
  }
});

test('the court opens on more than 300 soldiers, without an early mass attack', () => {
  const g = game(1);
  begin(g, 'Reach the courtyard');
  assert.ok(g.s.army.view.count >= 300);
  assert.equal(g.runtime.remaining(), 0);
  begin(g, 'Open the pool gate');
  assert.equal(g.runtime.remaining('files'), 7);
  assert.equal(g.runtime.remaining('column'), 0);
});

test('either gate release opens the path immediately and excludes the other release', () => {
  for (const id of ['gateLatch', 'gate/burst']) {
    const g = game(1);
    begin(g, 'Open the pool gate');
    assert.ok(use(g, id));
    assert.equal(use(g, id === 'gateLatch' ? 'gate/burst' : 'gateLatch'), false);
    g.s.players[0].position = [...g.point('gateIn')];
    g.runtime.advance();
    assert.equal(g.runtime.id, 'Draw them off');
  }
});

test('the 60-file front has two reserve ranks and breaks on impact', () => {
  const g = game(2);
  begin(g, 'Take the pickup');
  const v = g.s.army.view;
  assert.equal(v.pose.slice(0, v.count).filter((p) => p === 3).length, 183);
  const across = new Set(Array.from(v.x.slice(0, 60), (x, i) => Math.round(10 * (x * 0.786 + v.z[i] * 0.619))));
  assert.equal(across.size, 60);
  assert.ok(use(g, 'shieldCrash'));
  assert.equal(v.pose.slice(0, v.count).filter((p) => p === 7).length, 180);
});

test('the west stand rises in the first light and flees in the second', () => {
  const g = game(4);
  begin(g, 'Watch the west stand');
  g.s.time += 60;
  g.runtime.advance();
  const v = g.s.army.view;
  assert.equal(v.pose.filter((p) => p === 6).length, 396);
  g.s.time += 300;
  g.runtime.advance();
  assert.equal(v.pose.filter((p) => p === 7).length, 396);
});

test('the Champion keeps one identity through four passes and a dismount', () => {
  const g = game(4);
  begin(g, 'Ride the lists');
  const first = g.runtime.boss('champion')!;
  assert.equal(first.role, 'mounted');
  for (const id of [
    'Turn for the second pass',
    'Take his pennant',
    'Break the final lance',
    'Open the horse line',
    'Lure him over fireworks',
  ]) {
    begin(g, id);
    assert.equal(g.runtime.boss('champion')?.id, first.id);
  }
  assert.equal(g.runtime.boss('champion')?.role, 'foot');
});

test('the Champion rides toward the oncoming truck and dismounts in place', () => {
  const g = game(4);
  const a = g.s.army;
  for (const [leg, target] of [
    ['Ride the lists', 'truck'],
    ['Turn for the second pass', 'lane'],
    ['Take his pennant', 'truck'],
    ['Break the final lance', 'lane'],
  ]) {
    begin(g, leg);
    const i = g.runtime.boss('champion')!.id - 1;
    assert.equal(a.orders[i], 2);
    assert.ok(Math.hypot(a.turnX[i] - g.point(target)[0], a.turnZ[i] - g.point(target)[2]) < 0.01);
  }
  const i = g.runtime.boss('champion')!.id - 1;
  const before = [a.view.x[i], a.view.z[i]];
  begin(g, 'Open the horse line');
  assert.deepEqual([a.view.x[i], a.view.z[i]], before);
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

test('a toppled rail ladder stays down across a checkpoint', () => {
  const g = game(1);
  begin(g, 'Take the stairs');
  assert.ok(use(g, 'unhook'));
  const before = g.runtime.remaining();
  const save = g.save();
  g.restore(save);
  begin(g, 'Watch the balconies');
  g.tick();
  assert.equal(g.runtime.remaining(), before);
  assert.equal(g.s.ladders[0], 2);
});

test('cover at the pier screens the first archer before the next gets a shot', () => {
  const g = game(2);
  begin(g, 'Stop the ram');
  g.s.time += 6 * 30;
  g.runtime.advance();
  assert.ok(g.events.some((e) => e.type === 'mission' && e.phase === 'bolts/brace'));
  assert.equal(g.runtime.remaining('lowBow'), 0);
  g.s.time += 6 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.remaining('lowBow'), 1);
  begin(g, 'Cross under the span');
  g.s.players[0].position = [...g.point('refuge')];
  g.runtime.advance();
  assert.equal(g.runtime.remaining('lowBow'), 0);
  assert.equal(g.runtime.remaining('highBow'), 0);
});

test('helping with the sole unlocks the side route only for that run', () => {
  for (const helped of [false, true]) {
    const g = game(3);
    begin(g, 'Walk with the escort');
    if (helped) assert.ok(use(g, 'sole'));
    begin(g, 'Turn the queue around');
    g.s.time += 38 * 30;
    g.s.players[0].position = [...g.point('exit')];
    g.runtime.advance();
    assert.equal(g.runtime.id, helped ? 'Take the side door' : 'Return to the booth');
  }
});

test('a destroyed roof opens the service wall escape', () => {
  const g = game(3);
  begin(g, 'Cover the loading door');
  g.s.players[0].position = [...g.point('kitchen')];
  g.s.time += 44 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Force the loading door');
  g.s.players[0].position = [...g.point('breach')];
  g.s.time += 34 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Intercept the supply cart');
});

test('the outer gap and inner shutters both lead to the breaker room', () => {
  for (const [area, beat] of [
    ['outer', 'Take the outer fence'],
    ['shadow', 'Pass behind the shutters'],
  ]) {
    const g = game(4);
    g.s.players[0].position = [...g.point(area)];
    g.runtime.advance();
    assert.equal(g.runtime.id, beat);
    g.s.players[0].position = [...g.point(area === 'outer' ? 'blind' : 'switchAisle')];
    g.s.time += 40 * 30;
    g.runtime.advance();
    assert.equal(g.runtime.id, 'Reach the electrical room');
  }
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

test('the cook and the staged supper have no duplicate combat Quartermaster', () => {
  const g = game(3);
  begin(g, 'Stay for supper');
  assert.equal(g.runtime.boss('quartermaster'), undefined);
  begin(g, 'Bury him under supplies');
  assert.ok(g.runtime.boss('quartermaster'));
});

test('every opening has a shortcut, but outstanding action still protects the beat', () => {
  for (const m of missions)
    assert.ok(
      m.objectives.some((o) => o.readyEarly),
      m.id,
    );
  const g = game(2);
  begin(g, 'Find the ambulance');
  g.s.players[0].position = [...g.point('siren')];
  g.s.time += 27 * 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Find the ambulance');
  g.s.time += 30;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Get the driver out');
});
test('a second shove wedges the frame, even if the neighbour is still talking', () => {
  const g = game(1);
  begin(g, 'Brace the frame');
  assert.ok(use(g, 'door/wedge'));
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Take the stairs');
});
test('backing over a turnaround forfeits the mounted pass, not the mission', () => {
  const g = game(4);
  g.runtime.act({ vehicle: 'pickup', at: 'runout', tag: 'red' });
  begin(g, 'Ride the lists');
  begin(g, 'Turn for the second pass');
  const pickup = g.runtime.vehicle('red')!;
  const p = g.s.players[0];
  p.vehicle = pickup.id;
  p.position = [...g.point('runout')];
  pickup.speed = -3;
  g.runtime.advance();
  assert.equal(g.runtime.id, 'Dodge the charge');
});
