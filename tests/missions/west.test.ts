import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import city13 from '../../content/missions/13-bus-loop/index.ts';
import { busWay, groups, ids, type GroupId } from '../../content/missions/13-bus-loop/places.ts';
import { along, coach, downstairs, everybody, held, progress, upstairs } from '../../content/missions/13-bus-loop/crowd.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';
import { aboard, course, down, edge, HURT, ROLL, rolled, SAFE, WALL, WATCH } from '../../content/missions/13-bus-loop/bridge.ts';
import { poses } from '../../src/sim/roles.ts';
import { Course } from '../../src/shared/course.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Empty ground has no buildings to dress.
const { heroSets: _, ...loop } = city13;

// Missions 13 to 15 on flat, empty ground. The lab plays them in the real city.
const LOOP: Vec3 = [-586, 13.6, -39];
// Which buildings the army holds says nothing here: there are none.
function start() {
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: { ...loop, heroSets: undefined }, capacity: 400 });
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
test('whoever walks south along the street misses neither the queue nor the tower', () => {
  for (const from of ['rain', 'queue', 'tower']) for (const at of [[-565, 10, 181], [-690, 10, 70]] as Vec3[]) {
    const g = start();
    if (from !== 'rain') g.runtime.act({ goto: from });
    run(g, 0.2); run(g, 3, at);
    assert.equal(act(g), from, `${from} at ${at}`);
  }
});
// Physical errands need actual floors. On the empty map the leader
// fell from the landing to y=0 before the adjacent guard could see him.
async function withStairs() {
  const level = await levelFor(loop.id);
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  g.runtime.act({ director: false });
  return g;
}
test('people can be fetched in any order, and before anybody has seen the bus', async () => {
  for (const order of [['deck', 'ballroom', 'jackson'], ['jackson', 'deck', 'ballroom']] as GroupId[][]) {
    const g = await withStairs();
    for (const id of order) assert.equal(said(run(g, 0.2, groups[id].way[0]), 'found/' + id), 1, id);
    // Allow the separate stop-sign encounter to finish if it began
    // while a slower group was still descending.
    for (let t = 0; t < 75 && !everybody(g.runtime); t++) run(g, 1, LOOP);
    for (let t = 0; t < 150 && held(g.runtime); t++) run(g, 1, LOOP);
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
test('a man in their way holds them up, but not for ever', async () => {
  const g = await withStairs(), id = 'jackson';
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
  assert.equal(said(watch(g, 5), 'big/comes'), 1);
  assert.equal(said(watch(g, 5), 'big/rams'), 1);
});
test('bridge, cable, tilt, fall: every step once, and then the way is free', () => {
  const g = ready(), events = watch(g, 19.5);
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
test('while the towers come somebody has to be fetched from where the bridge will lie, and the bridge waits for that, but not for ever', () => {
  const g = ready(), c = g.runtime, hurt = c.person('wallHurt')!, press = (at: Vec3, seconds: number, buttons = 0) => run(g, seconds, at, buttons), mark = () => g.s.objective!.target!;
  watch(g, 6);
  assert.equal(step(g), 'comes');
  assert.deepEqual(mark(), HURT);
  press(edge(11, -2.8), 0.1, Button.use);
  assert.equal(hurt.mode, 'carry');
  press(edge(10.5, -5), 0.3);
  assert.deepEqual(mark(), SAFE);
  assert.equal(step(g), 'comes');
  // There he is put down by himself, and it is over.
  const events = press(edge(3.8, -8.4), 0.3);
  assert.equal(said(events, 'hurt/safe'), 1);
  assert.notEqual(hurt.mode, 'carry');
  assert.ok(!g.s.players[0].carrying);
  // And he cannot be lifted again, by a hand that is after ammunition.
  press(edge(3.8, -8.4), 0.2, Button.use);
  assert.ok(!g.s.players[0].carrying);
  for (const q of g.s.pickups) assert.ok(Math.hypot(q.position[0] - hurt.position[0], q.position[2] - hurt.position[2]) > 2.4 && Math.hypot(q.position[0] - HURT[0], q.position[2] - HURT[2]) > 2.4, `the key lifts him and not ${q.reward}`);
  // He is in the middle of the roof then. The bridge gives him the time to get back to the wall.
  watch(g, 3);
  assert.equal(step(g), 'comes');
  watch(g, 10);
  assert.notEqual(step(g), 'comes');
  // Whoever stands there with him on his back does not stop the tower.
  const other = ready();
  watch(other, 6);
  run(other, 0.1, edge(11, -2.8), Button.use);
  assert.equal(other.runtime.person('wallHurt')!.mode, 'carry');
  watch(other, 17, edge(11, -2.8));
  assert.notEqual(step(other), 'comes');
  watch(other, 6, edge(11, -2.8));
  assert.equal(step(other), 'across');
  assert.ok(!other.s.players[0].carrying, 'he has to fight with him on his back');
});
test('two hold the wall with him, and go back from it before the bridge comes down on it', () => {
  const g = ready(), at = (i: number) => g.runtime.person('wall' + i)!;
  watch(g, 3);
  for (const [i, spots] of WATCH.entries()) {
    // Rapier writes the horizontal coordinates back in single precision.
    assert.ok(Math.hypot(...at(i).position.map((v, k) => v - spots[0][k])) < 0.001);
    // In the picture beside him, and out of the lens: it is three metres and a half behind whoever stands at the wall.
    for (const s of [WALL, edge(5.6, -1.5), edge(2.4, -1.5), edge(7.2, -1.5)]) assert.ok(Math.hypot(spots[0][0] - s[0], spots[0][2] - s[2]) > 1.5, `${spots[0]} ${s}`);
  }
  for (let n = 0; n < 20 && step(g) !== 'rams'; n++) watch(g, 1);
  watch(g, 0.3);
  assert.equal(step(g), 'rams');
  for (const [i, spots] of WATCH.entries()) assert.deepEqual(at(i).hideAt, spots[1]);
});
test('nothing stands loose where the lens is when he turns round at the eye, and all of it slides off when the tower goes', () => {
  const c = new Course(course), keep = course.pieces!.findIndex((p) => p.id === 'keep'), { loose, then } = course.pieces![keep];
  // Between the posts nothing gets off it: it leant there beside him until the tower lay on the ground.
  for (const l of loose!) assert.ok(l.at[2] < -2.6, `${l.model} at ${l.at}`);
  c.state.starts[keep] = 1; c.state.thens[keep] = 100;
  c.now = 100 + 30 * then!.keys.at(-1)!.t;
  assert.deepEqual(c.loose(keep).map((l) => !!l.off), loose!.map(() => true));
});
test('it tips while whoever runs at once is still on it, not after he is on the roof with his back to it', () => {
  const g = ready();
  watch(g, 19.5);
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  watch(g, 3);
  const eye = g.runtime.prop('eye')!.position;
  watch(g, 0.2, [eye[0], eye[1] - 1.1, eye[2]]);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'eye'));
  for (let n = 0; n < 50 && step(g) !== 'taut'; n++) watch(g, 0.1, aboard(0, 12, 0));
  assert.equal(step(g), 'taut');
  // Half a second to turn round, then six metres a second towards the garage.
  let z = 0;
  for (let n = 0; n < 90 && step(g) === 'taut'; n++) {
    if (n > 15) z -= 0.2;
    stand(g, aboard(0, 12, z));
    const p = g.s.players[0].position, to = n > 15 ? edge(15, -3) : aboard(0, 12, 6);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p[0] - to[0], p[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
  }
  assert.equal(step(g), 'tips');
  assert.ok(z > -6.6, 'he was already at ' + z);
});

test('whoever hangs below the lip is not home: it does not fall while the deck is before his lens', () => {
  const g = ready();
  watch(g, 19.5);
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  watch(g, 3);
  const eye = g.runtime.prop('eye')!.position;
  watch(g, 0.2, [eye[0], eye[1] - 1.1, eye[2]]);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'eye'));
  for (let n = 0; n < 200 && step(g) !== 'tips'; n++) watch(g, 0.1, aboard(0, 12, 0));
  assert.equal(step(g), 'tips');
  const p = g.s.players[0];
  for (let n = 0; n < 240; n++) { p.stunt = { kind: 'hang' } as never; watch(g, 0.03, edge(15, 0.6, 22.9)); }
  assert.equal(step(g), 'tips');
});

test('it hangs until somebody who is still outside the wall is back on the roof, and lands five seconds after that', () => {
  const g = ready();
  watch(g, 19.5);
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  watch(g, 3);
  const eye = g.runtime.prop('eye')!.position, fallen = () => (g.s.time - g.world.course!.state.thens[1]) / 30;
  watch(g, 0.2, [eye[0], eye[1] - 1.1, eye[2]]);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'eye'));
  for (let n = 0; n < 200 && step(g) !== 'tips'; n++) watch(g, 0.1, aboard(0, 12, 0));
  assert.equal(step(g), 'tips');
  // It does not begin while somebody hangs there (lip-13.test.ts), so he goes over the edge when it is on its way.
  for (let n = 0; n < 30 && fallen() < 0.3; n++) watch(g, 0.1, aboard(0, 12, 0));
  // He hangs on the edge, two metres below it.
  watch(g, 7.5, edge(11, 0.6, 22.9));
  assert.equal(step(g), 'tips');
  assert.ok(Math.abs(fallen() - 4.8) < 0.1, 'it did not wait: ' + fallen());
  // The broken edge reaches as far as here now: left alone he would go on hanging on it.
  delete g.s.players[0].stunt;
  watch(g, 0.2, edge(11, -1.5));
  const pull = g.world.course!.state.gaze?.pull;
  assert.ok(pull !== undefined && pull > 0 && pull < 1, 'the view jerks as he comes over the wall');
  watch(g, 0.8, edge(11, -1.5));
  assert.equal(step(g), 'falls');
  assert.equal(g.world.course!.state.gaze?.pull, 0, 'the change of step turns him too soon');
  // Its sounds are counted from this step (told.ts), so it may not have waited anywhere else.
  assert.ok(fallen() > 4.7 && fallen() < 5.9, 'it is at ' + fallen());
  watch(g, 1.2, edge(11, -1.5));
  assert.equal(g.world.course!.state.gaze?.pull, 1, 'the turn should finish in time to watch the fall');
});
test('if nobody dares to cross, the tower does not stand there for ever', () => {
  const g = ready();
  watch(g, 150);
  assert.ok(down(g.runtime));
});
test('a wrecked bus is replaced, and the empty one follows whoever walks home', () => {
  const g = start();
  g.runtime.act({ goto: 'out' });
  run(g, 0.2, [-690, 10, 70]);
  assert.equal(act(g), 'out');
  g.runtime.vehicle('coach')!.health = 0;
  run(g, 1.5, [-690, 10, 70]);
  assert.equal(coach(g.runtime)?.tag, 'second');
  for (let s = 0; s < 240 && act(g) === 'out'; s++) { const bus = coach(g.runtime)!.position, [x, , z] = along(busWay, progress(bus) + 28).at; run(g, 1, [x, bus[1], z]); }
  assert.equal(act(g), 'counted', coach(g.runtime)!.position.map((v) => v.toFixed(0)).join());
  run(g, 2);
  assert.equal(g.s.objective, null);
});
test('whoever tries the wheel again and again while the tower stands does not walk the bus up the drive', () => {
  const g = start();
  g.runtime.act({ goto: 'tower' });
  run(g, 0.2, LOOP);
  const bus = coach(g.runtime)!, from = [...bus.position], events: SimEvent[] = [];
  for (let i = 0; i < 30 * 30; i++) {
    if (i % 14 === 0) stand(g, [bus.position[0] - 2, bus.position[1], bus.position[2] + 1.5]);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: 0.63, pitch: 0, weaponSlot: 0, buttons: i % 14 === 0 ? Button.use : 0 });
    events.push(...g.tick().events);
  }
  assert.ok(events.some((e) => e.type === 'line' && e.id === lines.seat.line));
  assert.ok(Math.hypot(bus.position[0] - from[0], bus.position[2] - from[2]) < 1.5, String(bus.position));
});
test('while people are being fetched nobody can take the bus away: whoever came to the mark on it left it behind the brick house', () => {
  const g = start();
  g.runtime.act({ goto: 'queue' });
  run(g, 0.2, LOOP);
  const bus = coach(g.runtime)!, from = [...bus.position], events: SimEvent[] = [];
  for (let i = 0; i < 20 * 30; i++) {
    if (i % 60 === 0) stand(g, [bus.position[0] - 2, bus.position[1], bus.position[2] + 1.5]);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: 0.63, pitch: 0, weaponSlot: 0, buttons: i % 60 === 0 ? Button.use : 0 });
    events.push(...g.tick().events);
  }
  assert.equal(act(g), 'queue');
  // The words about the garage are for the next act.
  assert.ok(events.some((e) => e.type === 'line' && e.id === lines.idleQueue.line) && !events.some((e) => e.type === 'line' && e.id === lines.seat.line));
  assert.ok(Math.hypot(bus.position[0] - from[0], bus.position[2] - from[2]) < 1.5, String(bus.position));
});
test('the empty bus never drives away from whoever runs after it, and a friend far ahead does not take it from him', () => {
  const two = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' }] }, { mission: { ...loop, heroSets: undefined }, capacity: 400 });
  two.runtime.act({ director: false });
  for (const g of [start(), two]) {
    g.runtime.act({ goto: 'out' });
    const bus = coach(g.runtime)!, from = [...bus.position];
    // Held up at the loop, twenty-five metres from its door, for two minutes.
    for (let i = 0; i < 120 * 30; i++) {
      stand(g, [from[0] + 20, from[1], from[2] + 15]);
      if (g.s.players[1]) Object.assign(g.s.players[1], { position: [-690, 10, 70], velocity: [0, 0, 0], health: 100 });
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
    }
    assert.ok(Math.hypot(bus.position[0] - from[0], bus.position[2] - from[2]) < 1, `${g.s.players.length}: ${bus.position}`);
  }
});
test('the empty bus waits for people on foot, but not for ever', () => {
  const g = start();
  g.runtime.act({ goto: 'out' });
  run(g, 0.2, [-690, 10, 70]);
  const from = [...coach(g.runtime)!.position], moved = () => Math.hypot(coach(g.runtime)!.position[0] - from[0], coach(g.runtime)!.position[2] - from[2]);
  run(g, 35, [-690, 10, 70]);
  assert.ok(moved() < 3, String(moved()));
  run(g, 20, [-690, 10, 70]);
  assert.ok(moved() > 40);
});

test('whoever is still on the garage after fifty seconds has its stair to himself, and the chase begins again at its foot', () => {
  const g = start();
  g.runtime.act({ goto: 'out' });
  g.runtime.act({ director: true });
  const [x, y, z] = groups.deck.way.slice(1, -3).find((at) => at[1] < 22)!, spot: Vec3 = [x, y, z];
  const fleeing = () => { const v = g.s.army.view; let n = 0; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && poses[v.pose[i]] === 'flee' && Math.hypot(v.x[i] - x, v.z[i] - z) < 12) n++; return n; };
  run(g, 47, spot);
  g.runtime.act({ spawn: { unit: 'manAtArms', at: [-609, 17.7, -7], count: 4, fixed: true } });
  run(g, 0.5, spot);
  assert.equal(fleeing(), 0);
  assert.ok(g.s.director.enabled);
  // The empty world has no stair to stand on: they are held on its second landing.
  for (let i = 0; i < 5 * 30; i++) { const v = g.s.army.view; for (let k = 0; k < v.count; k++) if (v.y[k] < 13 && Math.hypot(v.x[k] + 609, v.z[k] + 7) < 6) v.y[k] = 17.7; run(g, 1 / 30, spot); }
  assert.ok(fleeing() > 0);
  assert.ok(!g.s.director.enabled);
  run(g, 0.5, LOOP);
  assert.ok(g.s.director.enabled);
});
test('whoever has been on the way up the garage for twenty-five seconds has its stair to himself', () => {
  const g = start();
  g.runtime.act({ goto: 'tower' });
  const [x, y, z] = groups.deck.way.slice(1, -3).find((at) => at[1] < 22)!, spot: Vec3 = [x, y, z], down: Vec3 = [-580, 14, -65];
  const fleeing = () => { const v = g.s.army.view; let n = 0; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && poses[v.pose[i]] === 'flee' && Math.hypot(v.x[i] - x, v.z[i] - z) < 12) n++; return n; };
  const men = () => g.runtime.act({ spawn: { unit: 'manAtArms', at: [-609, 17.7, -7], count: 4, fixed: true } });
  // The empty world has no stair to stand on: they are held on its second landing.
  const wait = (seconds: number, at: Vec3) => { for (let i = 0; i < seconds * 30; i++) { const v = g.s.army.view; for (let k = 0; k < v.count; k++) if (v.y[k] < 18 && Math.hypot(v.x[k] + 609, v.z[k] + 7) < 6) v.y[k] = 17.7; run(g, 1 / 30, at); } };
  // On the loop nobody's time runs.
  run(g, 30, down);
  run(g, 22, spot);
  men();
  wait(1, spot);
  assert.equal(fleeing(), 0);
  wait(4, spot);
  assert.ok(fleeing() > 0);
});
test('from the roof the mark leads down the stair and never back up, and the bus is still there at its foot', () => {
  const g = start();
  g.runtime.act({ goto: 'out' });
  const stair = groups.deck.way.slice(1, -3), mark = () => g.s.objective!.target!, off = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  // Where the bridge came off the roof: the bus lies right below, and that is where the mark was.
  run(g, 0.3, edge(15, -2));
  const bus = coach(g.runtime)!, from = [...bus.position] as Vec3;
  assert.ok(off(mark(), stair[0]) < 0.1, String(mark()));
  let low = mark()[1];
  for (const at of stair) {
    run(g, 6, at);
    assert.ok(mark()[1] <= low + 0.01, `the mark goes up again at ${at}`); low = mark()[1];
    bus.health = 1;
  }
  // Somebody who takes his time is not left behind, and the bus does not burn down while it waits for him.
  assert.ok(g.runtime.elapsed > 60 && off(bus.position, from) < 3 && bus.health >= 1, `${g.runtime.elapsed} s, ${bus.position}`);
  run(g, 10, [-596, 14, -30]);
  assert.ok(off(mark(), bus.position) < 0.1 && off(bus.position, from) < 3 && bus.health >= 900);
});
test('down the garage the mark waits at the foot for twelve seconds, and then leads whoever is left behind', () => {
  const g = start(), c = g.runtime, stair = groups.deck.way.slice(1, -3), foot = stair[stair.length - 2];
  c.act({ goto: 'out' });
  g.s.players.push({ ...structuredClone(g.s.players[0]), id: 1 });
  const [a, b] = g.s.players, at = (p: typeof a, spot: Vec3) => { p.position = [...spot]; p.health = 100; };
  const height = (first: Vec3, last: Vec3) => { at(a, first); at(b, last); g.s.time++; return downstairs(c)![1]; };
  delete g.s.counters['deck/down'];
  // The first one is all the way down. The other one stands two floors up, on the landing.
  const landing = stair[4];
  for (const p of stair) height(p, landing);
  assert.equal(height([-600, 14, -20], landing), foot[1]);
  for (let i = 0; i < 11 * 30; i++) assert.equal(height([-600, 14, -20], landing), foot[1]);
  for (let i = 0; i < 2 * 30; i++) height([-600, 14, -20], landing);
  let low = height([-600, 14, -20], landing);
  assert.ok(low > foot[1] + 3 && low < landing[1], String(low));
  // It never goes back up for him, and ends at the foot.
  for (const p of stair.slice(5).filter((at) => at[1] > 15.6)) { const y = height([-600, 14, -20], p); assert.ok(y <= low + 0.01, `${y}`); low = y; }
  assert.equal(low, foot[1]);
});
test('nobody can shoot the garage down under the big moment, but its walls and the houses beside it still break', () => {
  const slab = (kind: 'column' | 'floor' | 'wall', center: Vec3, half: Vec3, supports: number[] = []) => ({ kind, surface: 'concrete', build: 'slab', storey: 0, center, half, yaw: 0, pitch: 0, health: 707, mass: 900, need: 0.5, supports, outline: null, opening: null });
  const [x, , z] = edge(4, -4), house = { id: 990001, name: '', hero: false, enterable: false, min: [x - 60, 13, z - 60], max: [x + 60, 26, z + 60], panels: [slab('column', [x, 15.9, z], [0.3, 1.8, 0.3]), slab('floor', [x, 17.8, z], [3, 0.1, 3], [0]), slab('wall', [x + 2, 15.9, z], [0.1, 1.8, 1]), slab('column', [x + 45, 15.9, z + 45], [0.3, 1.8, 0.3])] };
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: { ...loop, heroSets: undefined, structures: [...loop.structures, house as never] }, capacity: 400 });
  g.runtime.act({ director: false });
  run(g, 0.2);
  const base = g.world.panelBase(990001)!, stands = (i: number) => g.world.hp[base + i] > 0;
  // Three magazines into each of them.
  for (let n = 0; n < 60; n++) for (let i = 0; i < 4; i++) if (i !== 1) g.world.damage(g, base + i, 100, [0, 0, 1], house.panels[i].center);
  run(g, 1.5);
  assert.deepEqual([0, 1, 2, 3].map(stands), [true, true, false, false]);
});
test('up the garage the mark goes before whoever is highest, whatever the first player does, and nobody can lose the way', () => {
  const g = start(), c = g.runtime, first = g.s.players[0], stair: Vec3[] = [], roof = edge(4, 2.5);
  c.act({ goto: 'tower' });
  delete g.s.counters['deck/up'];
  g.s.players.push({ ...structuredClone(first), id: 1 });
  const [a, b] = g.s.players, from: Vec3 = [-580, 14, -65];
  a.position = [...from]; b.position = [...from];
  // The second one walks up. The first one goes back down for somebody again and again.
  for (let i = 0; i < 20 && upstairs(c, roof) !== roof; i++) {
    const next = upstairs(c, roof);
    assert.ok(!stair.length || next[1] >= stair.at(-1)![1] - 0.01, `down again at ${next}`);
    stair.push(next);
    b.position = [...next];
    a.position = i % 2 ? [...from] : [...stair[0]];
  }
  assert.equal(upstairs(c, roof), roof);
  assert.ok(stair.length > 4 && stair.at(-1)![1] > 24, stair.join(' | '));
  // Whoever was highest falls all the way: from the foot again, not from a landing nobody can see.
  b.position = [...from]; a.position = [...from];
  assert.deepEqual(upstairs(c, roof), stair[0]);
  // Lying on the ground he leads nobody.
  b.position = [...stair[3]]; b.stance = 'downed'; b.health = 0;
  assert.deepEqual(upstairs(c, roof), stair[0]);
});
test('nobody can catch the roof through the whole parapet before the bridge strikes', () => {
  const g = start(), closed = () => g.world.course!.state.shut.includes('lip');
  for (const act of ['rain', 'queue', 'tower']) {
    if (act !== 'rain') g.runtime.act({ goto: act });
    run(g, 0.3, LOOP);
    assert.ok(closed(), act + ' opened the lip before the impact');
  }
  g.s.counters['big/rammed'] = g.s.time;
  run(g, 0.3, LOOP);
  assert.equal(closed(), false, 'the broken edge must be catchable');
});
test('whoever catches the broken edge is up again after a few seconds, also when nobody gives him a hand', () => {
  const g = start();
  g.runtime.act({ goto: 'out' });
  stand(g, edge(15, 0.5, 24.2));
  let hung = 0;
  for (let i = 0; i < 30 * 8 && !(hung && !g.s.players[0].stunt); i++) { run(g, 1 / 30); if (g.s.players[0].stunt?.kind === 'hang') hung++; }
  assert.ok(hung > 20 && hung < 30 * 4.5, String(hung));
});

test('a ladder that is pushed off brings nobody up any more, and the winch gives in by itself', () => {
  const g = ready();
  watch(g, 19.5);
  for (const id of ['ladderFar', 'ladderNear']) g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
  g.s.army.hp.fill(0, 0, g.s.army.view.count);
  watch(g, 8);
  assert.equal(g.runtime.alive('ladder'), 0);
  const h = ready();
  watch(h, 18.5 + 30);
  assert.ok(h.runtime.prop('eye')!.active || down(h.runtime));
});
test('one ladder for somebody who is alone, two for a crew', () => {
  const g = ready(); watch(g, 19.5);
  assert.deepEqual(['ladderNear', 'ladderFar'].map((id) => !!g.runtime.prop(id)?.active), [true, false]);
  assert.equal(g.s.counters['ladders/both'], undefined);
});
test('the cover on the roof is where the stage draws it', async () => {
  const { DECK, PARKED, SOLID } = await import('../../src/client/stage/siege/roof.ts'), { COVER } = await import('../../content/missions/13-bus-loop/places.ts');
  const drawn = [...DECK.filter((p) => SOLID[p.kind]).map((p) => [p.kind, p.a, p.o, p.turn]), ...PARKED.map((p) => ['car', p.a, p.o, p.turn])];
  assert.deepEqual(COVER.map(String).sort(), drawn.map(String).sort());
});

test('the first man on the near ladder climbs it from the drive before crossing the parapet', () => {
  const g = ready(), a = g.s.army, v = a.view;
  let id = -1, last = 0, steps = 0, over = false;
  watch(g, 15);
  for (let t = 0; t < 16 * 30; t++) {
    watch(g, 1 / 30);
    for (let i = 0; i < v.count; i++) {
      if (a.groups[a.group[i]] !== 'ladder' || (id >= 0 && v.id[i] !== id)) continue;
      if (id < 0) {
        id = v.id[i];
        assert.ok(v.y[i] < 14, `first seen at ${v.y[i]} m`);
      } else if (a.climb[i] > 7) {
        assert.ok(v.y[i] >= last && v.y[i] - last < 0.12, `rung at ${last} to ${v.y[i]}`);
        const [x, , z] = edge(7.5, 2.6 - (v.y[i] - 13.5) * Math.tan(0.194), v.y[i]);
        assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z) < 0.4, 'left his ladder');
        assert.ok(v.phase[i] >= 0 && v.phase[i] <= 1);
        steps++;
      } else if (!a.climb[i] && v.y[i] > 25) over = true;
      last = v.y[i];
    }
    if (over) break;
  }
  assert.ok(over && steps > 120, `over=${over}, steps=${steps}`);
});

test('a man still halfway up falls with the ladder when it is pushed away', () => {
  const g = ready(), a = g.s.army, v = a.view;
  watch(g, 20);
  const i = Array.from(v.id.subarray(0, v.count)).findIndex((_, i) => a.groups[a.group[i]] === 'ladder' && a.climb[i] > 7);
  assert.ok(i >= 0);
  const y = v.y[i];
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'ladderNear'));
  watch(g, 1 / 30);
  assert.equal(a.climb[i], 0);
  assert.ok(a.thrown[i]);
  watch(g, 0.6);
  assert.ok(v.y[i] < y, 'still suspended on the wall');
});
