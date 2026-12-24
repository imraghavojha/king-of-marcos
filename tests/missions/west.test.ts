import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import built from '../../content/missions/13-bus-loop/index.ts';
import { busWay, CART, groups, ids, type GroupId } from '../../content/missions/13-bus-loop/places.ts';
import { coach, door, everybody } from '../../content/missions/13-bus-loop/crowd.ts';
import { aboard, down, edge, ROLL, rolled, WALL } from '../../content/missions/13-bus-loop/bridge.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';

// The army's things on the plaza belong to a building of the city, and this world has none.
const { heroSets: _, ...rest } = built, loop = rest as typeof built;

// Missions 13 to 15 on flat, empty ground. The lab plays them in the real city.
const LOOP: Vec3 = [-586, 13.6, -39];
function start() {
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: loop, capacity: 400 });
  g.runtime.act({ director: false });
  return g;
}
const stand = (g: Game, at: Vec3) => { g.s.players[0].position = [...at]; g.s.players[0].velocity = [0, 0, 0]; g.s.players[0].health = 100; };
function run(g: Game, seconds: number, at?: Vec3, buttons = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) stand(g, at);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
/** All of them in the queue without the walk. */
const fill = (g: Game) => { for (const id of ids) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; } };

test('whoever walks onto the loop skips the student centre, and its people still wait', () => {
  const g = start();
  assert.equal(act(g), 'rain');
  run(g, 0.2, LOOP);
  assert.equal(act(g), 'queue');
  assert.ok(ids.every((id) => g.runtime.person(id)));
});
test('people can be fetched in any order, and before anybody has seen the bus', () => {
  for (const order of [['deck', 'ballroom', 'jackson'], ['jackson', 'deck', 'ballroom']] as GroupId[][]) {
    const g = start();
    for (const id of order) assert.equal(said(run(g, 0.2, groups[id].way[0]), 'found/' + id), 1, id);
    run(g, 75, LOOP);
    assert.ok(everybody(g.runtime), order.join());
  }
});
test('if nobody fetches them they come by themselves', () => {
  const g = start();
  run(g, 1, LOOP);
  g.s.since -= 280 * 30;
  run(g, 70, LOOP);
  assert.ok(everybody(g.runtime));
});
test('a man in their way holds them up, but not for ever', () => {
  const g = start(), id = 'jackson';
  run(g, 0.1, groups[id].way[0]);
  g.runtime.act({ spawn: { unit: 'manAtArms', at: groups[id].way[1], fixed: true, group: 'guard' } });
  g.s.players[0].health = 0;
  const i = g.s.army.view.count - 1, before = g.s.counters['way/' + id] ?? 0;
  const hold = () => { const v = g.s.army.view, p = g.runtime.person(id)!.position; v.x[i] = p[0] + 1; v.y[i] = p[1]; v.z[i] = p[2]; };
  for (let k = 0; k < 60; k++) { hold(); run(g, 1 / 30, LOOP); }
  assert.ok((g.s.counters['way/' + id] ?? 0) - before < 1);
  for (let k = 0; k < 1500; k++) { hold(); run(g, 1 / 30, LOOP); }
  assert.ok(g.s.counters['way/' + id] > 5);
});
/** On the top deck, at the wall, looking at the drive. The world has no garage, so he is held there. */
const DECK: Vec3 = [...WALL];
function watch(g: Game, seconds: number, at: Vec3 | null = DECK) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) stand(g, at);
    const p = g.s.players[0], to = aboard(0, 12, 0);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  return events;
}
const step = (g: Game) => g.runtime.big;
/** All three groups in the queue, and the tower at the garage. */
function ready() {
  const g = start();
  fill(g);
  run(g, 1, LOOP);
  assert.equal(act(g), 'tower');
  run(g, ROLL + 2, LOOP);
  assert.ok(rolled(g.runtime));
  return g;
}
test('the tower waits in front of the garage until somebody looks over the wall', () => {
  const g = ready();
  // In the middle of the roof one sees nothing of the street, so nothing begins there.
  watch(g, 2, edge(14, -9));
  assert.equal(step(g), '');
  assert.ok(!down(g.runtime));
  assert.equal(said(watch(g, 3), 'big/street'), 1);
  assert.equal(said(watch(g, 4), 'big/comes'), 1);
  assert.equal(said(watch(g, 5), 'big/rams'), 1);
});
test('bridge, cable, tilt, fall: every step once, and then the way is free', () => {
  const g = ready(), events = watch(g, 18.5);
  assert.equal(step(g), 'across');
  assert.ok(g.runtime.alive('bridgemen') > 4);
  assert.ok(g.runtime.alive('ladder') > 0);
  // One of them winds the eye out of reach, until he is stopped or tired.
  assert.ok(!g.runtime.prop('eye')!.active);
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  events.push(...watch(g, 3));
  assert.ok(g.runtime.prop('eye')!.active);
  const eye = g.runtime.prop('eye')!.position;
  events.push(...watch(g, 0.2, [eye[0], eye[1] - 1.1, eye[2]]));
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'eye'));
  events.push(...watch(g, 4, aboard(0, 12, 0)));
  events.push(...watch(g, 40));
  for (const id of ['street', 'comes', 'rams', 'across', 'taut', 'tips', 'falls', 'look back', 'over']) assert.equal(said(events, 'big/' + id), 1, id);
  assert.ok(down(g.runtime));
  run(g, 1, LOOP);
  assert.equal(act(g), 'out');
});
test('if nobody dares to cross, the tower does not stand there for ever', () => {
  const g = ready();
  watch(g, 150);
  assert.ok(down(g.runtime));
});
test('a wrecked bus is replaced, and the empty one follows whoever walks home', () => {
  const g = start();
  run(g, 0.2, [-690, 10, 70]);
  assert.equal(act(g), 'out');
  g.runtime.vehicle('coach')!.health = 0;
  run(g, 1.5, [-690, 10, 70]);
  assert.equal(coach(g.runtime)?.tag, 'second');
  // Somebody walks home, a little ahead of it. The road is not flat, but this world is.
  for (const at of busWay.slice(3)) for (let s = 0; s < 60 && act(g) === 'out' && Math.hypot(at[0] - coach(g.runtime)!.position[0], at[2] - coach(g.runtime)!.position[2]) > 14; s++) run(g, 1, at);
  assert.equal(act(g), 'counted');
  run(g, 2);
  assert.equal(g.s.objective, null);
});
test('the empty bus comes after whoever walks on, and never drives away from anybody', () => {
  const g = start();
  run(g, 0.2, [-690, 10, 70]);
  const from = [...coach(g.runtime)!.position] as Vec3, moved = () => Math.hypot(coach(g.runtime)!.position[0] - from[0], coach(g.runtime)!.position[2] - from[2]);
  // Behind it, at the bus, and in the fields beside the road: for three minutes nothing.
  for (const at of [[from[0] + 25, from[1], from[2] + 10], [from[0] + 60, from[1], from[2] + 60]] as Vec3[]) run(g, 90, at);
  assert.ok(moved() < 3, String(moved()));
  // Sixty metres down the road.
  const on = busWay[3];
  run(g, 5, on);
  assert.ok(moved() < 3, 'it starts at once');
  run(g, 25, on);
  assert.ok(Math.hypot(coach(g.runtime)!.position[0] - on[0], coach(g.runtime)!.position[2] - on[2]) < 16, 'it does not come');
});

test('a ladder that is pushed off brings nobody up any more, and the winch gives in by itself', () => {
  const g = ready();
  watch(g, 18.5);
  for (const id of ['ladderFar', 'ladderNear']) g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  watch(g, 8);
  assert.equal(g.runtime.alive('ladder'), 0);
  const h = ready();
  watch(h, 18.5 + 30);
  assert.ok(h.runtime.prop('eye')!.active || down(h.runtime));
});
test('the cover on the roof is where the stage draws it', async () => {
  const { DECK, PARKED, SOLID } = await import('../../src/client/stage/siege/roof.ts'), { COVER } = await import('../../content/missions/13-bus-loop/places.ts');
  const drawn = [...DECK.filter((p) => SOLID[p.kind]).map((p) => [p.kind, p.a, p.o, p.turn]), ...PARKED.map((p) => ['car', p.a, p.o, p.turn])];
  assert.deepEqual(COVER.map(String).sort(), drawn.map(String).sort());
});

// ---- The way out: the wheel is the player's, and everything says so
/** The tower is down, everybody is in the bus, and he is still on the roof. */
function out() {
  const g = start();
  for (const id of ids) g.s.counters['in/' + id] = 1;
  run(g, 0.2, [-690, 10, 70]);
  assert.equal(act(g), 'out');
  return g;
}
const goal = (g: Game) => g.s.objective!.target!, lineAt = (events: SimEvent[], text: string) => events.filter((e) => e.type === 'line' && e.id.startsWith(text)).length;
const beside = (g: Game): Vec3 => { const at = coach(g.runtime)!.position; return [at[0] + 2.4, at[1], at[2]]; };
const near = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]) < 1;
test('the marker stays on the bus until somebody sits in it, however long that takes', () => {
  const g = out(), at: Vec3 = [-575, 0, -41];
  for (let k = 0; k < 9; k++) { run(g, 10, at); assert.ok(near(goal(g), door(coach(g.runtime)!)), k * 10 + ' s'); }
});
test('from the roof the marker leads down the stair, landing by landing, and not over the broken edge', () => {
  const g = out(), way = groups.deck.way.slice(0, -3), at = [...edge(16, -4)] as Vec3;
  // The landings lie above one another.
  const here = (a: Vec3, b: ArrayLike<number>) => near(a, b) && Math.abs(a[1] - b[1]) < 0.5;
  let seen = 0;
  // Always straight towards it, three metres a second, as somebody walks who has never been there.
  for (let s = 0; s < 90 && at[1] > 14.5; s += 0.2) {
    run(g, 0.2, at);
    // On the last steps it already shows the bus.
    if (at[1] < 17 && near(goal(g), door(coach(g.runtime)!))) break;
    const to = goal(g), d = to.map((v, i) => v - at[i]), long = Math.hypot(...d);
    assert.ok(way.some((v) => here(v, to)), to.join());
    seen = Math.max(seen, way.findIndex((v) => here(v, to)));
    for (let i = 0; i < 3; i++) at[i] += (d[i] / long) * Math.min(long, 0.6);
    // The breach is at o > 0.
    assert.ok((at[0] + 600) * 0.71 + (at[2] + 36.1) * -0.704 < 0.5, 'over the edge at ' + at.join());
  }
  assert.ok(seen >= way.length - 2, 'only as far as ' + seen);
  run(g, 0.2, [-595, 0, -31]);
  assert.ok(near(goal(g), door(coach(g.runtime)!)));
});
test('Lee stays on the roof as long as somebody is up there, and then he runs down as well', () => {
  const g = out(), lee = () => g.s.people.find((h) => h.id === 'lee');
  g.runtime.act({ person: 'lee', kind: 'student', at: edge(14, -3) });
  run(g, 20, edge(14, -7));
  assert.ok(lee() && Math.hypot(lee()!.position[0] - edge(14, -3)[0], lee()!.position[2] - edge(14, -3)[2]) < 1);
  assert.ok(g.world.course!.state.shut.includes('lip'), 'whoever walks over the edge now must not hang there');
  run(g, 1, beside(g));
  run(g, 60, beside(g));
  assert.equal(lee(), undefined);
});
test('the bus does not leave while somebody is still on the deck above it', () => {
  const g = out(), from = [...coach(g.runtime)!.position], roof = edge(14, -7);
  run(g, 90, roof);
  assert.ok(near(coach(g.runtime)!.position, from));
});
test('whoever fights beside the bus still has it after a minute and a half', () => {
  const g = out(), from = [...coach(g.runtime)!.position];
  run(g, 2, beside(g));
  run(g, 90, [from[0] + 22, from[1], from[2]]);
  assert.ok(near(coach(g.runtime)!.position, from));
});
test('the order to drive is given at the bus and not on the roof', () => {
  const g = out(), roof = edge(14, -7);
  assert.equal(lineAt(run(g, 30, roof), 'You drive'), 0);
  // The bus stands on this flat ground, not at the height of the loop.
  assert.equal(lineAt(run(g, 2, beside(g)), 'You drive'), 1);
});
test('whoever sits at the wheel and does nothing hears where the pedal is, and whoever drives hears the way', () => {
  const g = out(), bus = coach(g.runtime)!, events: SimEvent[] = [];
  const ride = (seconds: number, moveY: number) => { for (let i = 0; i < seconds * 30; i++) { g.s.players[0].health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); events.push(...g.tick().events); } };
  run(g, 1, beside(g));
  g.s.players[0].vehicle = bus.id; g.s.players[0].stance = 'driving'; coach(g.runtime)!.occupants.push(0);
  ride(12, 0);
  assert.equal(lineAt(events, 'The long one'), 1);
  assert.equal(lineAt(events, 'Tower Hall.'), 0);
  ride(9, 1);
  assert.equal(lineAt(events, 'Tower Hall.'), 1);
  assert.ok(!near(goal(g), door(coach(g.runtime)!)), 'the marker is still on the bus he drives');
});

// ---- What is said in the queue, and when
const words = (events: SimEvent[]) => events.filter((e) => e.type === 'line').map((e) => (e as { id: string }).id);
test('he counts aloud: every group is a number, and zero is only said to somebody who has found nobody yet', () => {
  for (const order of [['ballroom', 'jackson'], ['deck', 'jackson'], ['jackson', 'ballroom']] as GroupId[][]) {
    const g = start(), said: string[] = [];
    run(g, 0.2, groups[order[0]].way[0]);
    said.push(...words(run(g, 3, LOOP)));
    let sum = 0;
    for (const id of order) {
      g.s.counters['go/' + id] ??= 1; g.s.counters['way/' + id] = 1e4; sum += groups[id].people;
      said.push(...words(run(g, 7, LOOP)));
    }
    assert.ok(!said.some((l) => l.includes('zero') || l.startsWith('Ballroom')), said.join(' / '));
    const names: Record<number, string> = { 4: 'Four', 5: 'Five', 9: 'Nine', 13: 'Thirteen', 14: 'Fourteen' };
    assert.deepEqual(said.filter((l) => /^(Four|Five|Nine|Thirteen|Fourteen)/.test(l)).map((l) => l.split('.')[0]), [names[groups[order[0]].people], names[sum]]);
  }
  const g = start();
  assert.ok(words(run(g, 3, LOOP)).some((l) => l.includes('zero')));
});

// ---- The first act: whoever is lost, and whoever nobody has seen
const MALL = loop.start as Vec3;
test('whoever gets nowhere in the rain is told where the bus is, although its horn goes on', () => {
  const g = start(), events = run(g, 130, MALL), at = events.filter((e) => e.type === 'line' && e.id.startsWith('It’s behind'));
  assert.ok(at.length >= 2, String(at.length));
  assert.ok(said(events, 'bus/horn') >= 6, String(said(events, 'bus/horn')));
});
test('nobody hunts somebody who only walked away and was neither seen nor heard', () => {
  const g = start();
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  run(g, 20, MALL);
  g.runtime.act({ director: false });
  run(g, 30, [MALL[0], MALL[1], MALL[2] + 60]);
  assert.ok(!g.s.director.enabled, 'he is hunted for walking');
  run(g, 40, [MALL[0], MALL[1], MALL[2] + 60]);
  assert.ok(g.s.director.enabled, 'and nobody ever comes');
});
test('the shopping cart is only talked about by somebody who sees it', () => {
  const g = start(), away: Vec3 = [CART[0], CART[1], CART[2] + 6];
  const line = (yaw: number) => { const e: SimEvent[] = []; for (let i = 0; i < 60; i++) { stand(g, away); g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); e.push(...g.tick().events); } return lineAt(e, 'He’s got a shopping cart'); };
  assert.equal(line(Math.PI), 0);
  g.runtime.act({ spawn: { unit: 'looter', at: [CART[0] - 2, 0, CART[2]], group: 'shop', fixed: true, count: 1 } });
  assert.equal(line(0), 1);
});

test('the first at the wheel cannot leave the others beside the bus, but he does not wait for ever', () => {
  for (const comes of [true, false]) {
    const g = new Game({ seed: 5, mission: loop.id, players: (['raghav', 'aadin'] as const).map((character, id) => ({ id, name: '', character })) }, { mission: loop, capacity: 400 });
    g.runtime.act({ director: false });
    for (const id of ids) g.s.counters['in/' + id] = 1;
    run(g, 0.2, [-690, 10, 70]);
    const bus = coach(g.runtime)!, from = [...bus.position], sit = (i: number) => { g.s.players[i].vehicle = bus.id; g.s.players[i].stance = 'driving'; coach(g.runtime)!.occupants.push(i); }, e: SimEvent[] = [];
    const drive = (seconds: number) => {
      for (let k = 0; k < seconds * 30; k++) {
        const other = g.s.players[1];
        if (other.vehicle === null) { other.position = [from[0] + 12, from[1], from[2]]; other.velocity = [0, 0, 0]; }
        g.s.players[0].health = other.health = 100;
        for (const i of [0, 1]) g.input(i, { seq: g.s.time + 1, moveX: 0, moveY: i ? 0 : 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
        e.push(...g.tick().events);
      }
    };
    sit(0);
    drive(8);
    assert.ok(near(coach(g.runtime)!.position, from), 'he has left without him');
    assert.ok(near(goal(g), door(coach(g.runtime)!)) && lineAt(e, 'Not yet.') === 1);
    if (comes) sit(1);
    drive(comes ? 4 : 17);
    assert.ok(Math.hypot(coach(g.runtime)!.position[0] - from[0], coach(g.runtime)!.position[2] - from[2]) > 5, 'he still waits');
  }
});
