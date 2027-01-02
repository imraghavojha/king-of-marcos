import { fit } from '../../src/shared/stride.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import floor from '../../content/missions/12-quiet-floor/index.ts';
import { BLIND_WAY, NOVICES, UP, areas } from '../../content/missions/12-quiet-floor/places.ts';
import { alarmed, body, ring, slot, sounds } from '../../content/missions/12-quiet-floor/ears.ts';
import { wayOut } from '../../content/missions/12-quiet-floor/fire.ts';
import { LOCK, wayUp } from '../../content/missions/12-quiet-floor/door.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// The rules of sound, in a building without walls. Every storey is a height, and people are held where they stand.
function start(act = 'quiet') {
  const mission = { ...floor, structures: [] };
  const g = new Game({ seed: 3, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 400 });
  g.s.next = act;
  run(g, 0.1, FAR);
  return g;
}
const FAR: Vec3 = [-351, 60, 40];
function run(g: Game, seconds: number, at: Vec3, buttons = 0, speed = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const p = g.s.players[0];
    p.position = [...at];
    p.velocity = [speed, 0, 0];
    p.stance = 'stand';
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    // The storeys are not there. Everybody stays on the height he was put on.
    const { view, vy } = g.s.army, height = [...view.y.subarray(0, view.count)];
    vy.fill(0);
    events.push(...g.tick().events);
    height.forEach((y, k) => { if (view.y[k] < y) view.y[k] = y; });
    vy.fill(0);
  }
  return events;
}
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
test('nobody rings without a reason', () => {
  const g = start();
  assert.equal(heard(run(g, 60, FAR), 'monk/stops'), 0);
  assert.ok(!alarmed(g.runtime));
});
test('hurt and heard, he goes for the rope, and twelve seconds are enough to stop him', () => {
  for (const stop of [false, true]) {
    const g = start(), i = slot(g.runtime, 'monk/ringer');
    run(g, 0.1, FAR);
    g.s.army.hp[i] -= 1;
    const events = run(g, 3, FAR);
    assert.equal(heard(events, 'monk/stops'), 1);
    assert.equal(heard(events, 'monk/goes'), 1);
    if (stop) g.s.army.hp[i] = 0;
    assert.equal(heard(run(g, 12, FAR), 'alkek/bell'), stop ? 0 : 1);
  }
});
test('a cut rope is not a bell, only half a minute more', () => {
  const g = start(), i = slot(g.runtime, 'monk/ringer');
  g.s.used.push('rope');
  g.s.army.hp[i] -= 1;
  const first = run(g, 15, FAR);
  assert.equal(heard(first, 'alkek/bell'), 0);
  assert.equal(heard(first, 'monk/finds'), 1);
  assert.equal(heard(run(g, 26, FAR), 'alkek/horn'), 1);
});
test('after the bell the candles go out, and come back when nobody has seen anybody', () => {
  const g = start(), i = slot(g.runtime, 'monk/ringer');
  g.s.army.hp[i] -= 1;
  assert.equal(heard(run(g, 12, FAR), 'alkek/dark'), 1);
  // Nobody comes on empty ground, but those who are up have to lose him.
  const events = run(g, 60, [-300, 60, 100]);
  assert.equal(heard(events, 'alkek/candles'), 1);
  assert.ok(!alarmed(g.runtime));
});
test('the blind man goes where a bottle falls', () => {
  const g = start('dark'), v = g.s.army.view;
  run(g, 1, FAR);
  const i = slot(g.runtime, 'blind'), to: Vec3 = [BLIND_WAY[0][0] - 6, v.y[i], BLIND_WAY[0][2] - 14];
  g.s.counters['blind/s'] = 2;
  g.s.counters['blind/t'] = g.s.time;
  g.s.counters['blind/d'] = 0;
  [g.s.counters['blind/x'], g.s.counters['blind/y'], g.s.counters['blind/z']] = [v.x[i], v.y[i], v.z[i]];
  [g.s.counters['blind/u'], g.s.counters['blind/v'], g.s.counters['blind/w']] = to;
  const events = run(g, 6, FAR);
  assert.equal(heard(events, 'blind/loses'), 1);
  assert.ok(Math.hypot(v.x[i] - to[0], v.z[i] - to[2]) < 3);
});
test('the door: it rings, and opens after what the sign says, or when somebody finds the switch', () => {
  for (const found of [false, true]) {
    const g = start('door');
    g.s.used.push('exit');
    assert.equal(heard(run(g, 1, FAR), 'door/alarm'), 1);
    assert.ok(alarmed(g.runtime));
    if (found) g.s.used.push('switch');
    assert.equal(heard(run(g, 3, FAR), 'door/opens'), found ? 1 : 0);
    if (!found) assert.equal(heard(run(g, LOCK, FAR), 'door/opens'), 1);
  }
});
test('the alarm rings and they come, by every way, and a way that is shut is one less', () => {
  const g = start('door'), events: SimEvent[] = [], LOBBY: Vec3 = [-411, 3.18, 60];
  g.s.used.push('exit');
  for (let t = 0; t < 72; t++) {
    events.push(...run(g, 1, LOBBY));
    // Nobody shoots here, so they are cleared away, or the limit is reached and nobody new comes.
    const a = g.s.army, k = a.groups.indexOf('column');
    if (t % 8 === 7) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k) a.hp[i] = 0;
    if (t === 10) g.s.used.push('bar/east');
  }
  for (const id of ['west', 'stair']) assert.ok(heard(events, `hold/${id}/comes`), id);
  assert.ok(heard(events, 'hold/west/comes') >= 2);
  assert.equal(heard(events, 'bar/east/stands'), 1);
  assert.ok(heard(events, 'hold/east/knocks'), 'they stand behind the table and hit it');
  assert.equal(heard(events, 'bar/east/breaks'), 1);
  assert.equal(heard(events, 'hold/fire'), 1);
  const late = events.slice(events.findIndex((e) => e.type === 'mission' && e.phase === 'hold/fire'));
  assert.equal(heard(late, 'hold/stair/comes'), 0);
});
test('whoever cut the cable walks out in silence', () => {
  const g = start('door');
  g.s.used.push('cable', 'exit');
  const events = run(g, 1, FAR);
  assert.equal(heard(events, 'door/opens'), 1);
  assert.equal(heard(events, 'door/alarm'), 0);
  assert.ok(!alarmed(g.runtime));
});
test('the list is read on the bench, by hand or by itself', () => {
  for (const hand of [true, false]) {
    const g = start('names');
    for (const p of g.s.props) if (p.id === 'names') p.position = [p.position[0], 0.5, p.position[2]];
    run(g, 2, [areas.bench.center[0], 0, areas.bench.center[2]]);
    // Those who came out of the fire stay sitting in the grass. Nobody else is left.
    const army = g.s.army.view, seated = Array.from({ length: army.count }, (_, i) => i).filter((i) => g.s.army.hp[i] > 0 && g.s.counters['fire/seat/' + army.id[i]] !== undefined);
    assert.equal(g.runtime.alive(), seated.length);
    run(g, hand ? 0.3 : 45, [areas.bench.center[0], 0, areas.bench.center[2]], hand ? Button.use : 0);
    assert.equal(g.s.objective, null);
  }
});
test('under the grand steps is not outside', () => {
  const g = start('door');
  run(g, 0.2, [-400, 3.2, 60]);
  run(g, 3, [-372, -3, 35]);
  assert.equal(g.s.objective?.id, 'door');
  run(g, 1, [-351, -3, 38]);
  assert.equal(g.s.objective?.id, 'names');
});
test('whoever leaves the way up is shown the doors again', () => {
  const g = start('quiet'), at = (p: Vec3) => { run(g, 0.2, p); return g.s.objective!.target!; };
  assert.ok(at([-396, 13, 20])[1] > 12);
  assert.deepEqual(at([-351, -3.7, 60]).map(Math.round), areas.north.center.map(Math.round));
});

test('walking is heard close by, running from far away', () => {
  const heard = (speed: number) => {
    const g = start();
    const at = areas.north.center;
    let reach = 0;
    g.s.players[0].position = [...at];
    g.s.players[0].velocity = [speed, 0, 0];
    g.s.players[0].stance = 'stand';
    for (const s of sounds({ g, players: g.s.players } as never)) reach = Math.max(reach, s.reach);
    return reach;
  };
  assert.ok(heard(fit(4.8)) < 6 && heard(fit(4.8)) > 3);
  assert.ok(heard(fit(7.6)) > 10);
});

test('the scribe keeps quiet for whoever comes quietly, even if a bell rang long ago, but not for a killer', () => {
  const horn = (before: (g: Game) => void) => {
    const g = start('dark');
    before(g);
    run(g, 0.5, FAR);
    g.s.used.push('list');
    run(g, 1, FAR);
    return g.s.counters['boy/goes'] !== undefined;
  };
  assert.equal(horn(() => {}), false);
  assert.equal(horn((g) => { g.s.counters.rings = 1; g.s.counters.relit = g.s.time - 60 * 30; }), false);
  assert.equal(horn((g) => { g.s.counters.relit = g.s.time - 5 * 30; }), true);
  assert.equal(horn((g) => { g.s.kills = 1; }), true);
});

test('whoever turns round on the stairs is not sent back to the front door', () => {
  const at = (p: Vec3, counters: Record<string, number>) => wayUp({ counters, players: [{ health: 100, position: p }] } as never);
  const [, rope2, turn, rope3] = UP, counters: Record<string, number> = {};
  at(UP[0], counters);
  at(rope2, counters);
  const half: Vec3 = [rope3[0], (rope2[1] + rope3[1]) / 2, rope3[2]];
  // First the landing, where the stair turns. Then the floor above, also for somebody who goes back down a few steps.
  assert.deepEqual(at(rope2, counters), turn);
  assert.deepEqual(at(turn, counters), rope3);
  for (const p of [half, rope2, half, rope2]) assert.deepEqual(at(p, counters), rope3);
  // On the next floor, and then all the way down: the stair beside him, not the entrance.
  at(rope3, counters);
  assert.notDeepEqual(at(rope2, counters), UP[0]);
});

test('the brothers find any of their own on the ground, once', () => {
  const g = start(), v = g.s.army.view, [i] = [slot(g.runtime as never, 'monk/porter')], groups = g.s.army.groups;
  assert.ok(i >= 0);
  for (const group of ['novice/0', 'life/somebody', 'copyists']) {
    g.runtime.act({ spawn: { unit: 'levy', at: [v.x[i], v.y[i], v.z[i] + 1], group, pose: 'work', fixed: true } });
    const k = v.count - 1;
    [v.x[k], v.y[k], v.z[k]] = [v.x[i] + 1, v.y[i], v.z[i]];
    g.s.army.hp[k] = 0;
    assert.ok(body(g.runtime as never, i), group);
    assert.equal(body(g.runtime as never, i), undefined, group + ' twice');
    assert.ok(groups.includes(group));
  }
});
test('a novice rings when he finds somebody, not for as long as he sees them', () => {
  const g = start('dark'), at = NOVICES[0].at, here: Vec3 = [at[0], at[1], at[2] - 6];
  const first = run(g, 12, here).filter((e) => e.type === 'mission' && e.phase === 'novice/rings').length;
  // He looks from side to side, so it takes him a moment. Then once, and not every four seconds.
  assert.equal(first, 1);
});

test('whoever goes down during the alarm begins again in a quiet house, with the old man far away', () => {
  const g = start('dark'), at: Vec3 = [-398, 17.4, 35];
  run(g, 1, at);
  ring(g.runtime as never, 'bell');
  const i = slot(g.runtime as never, 'blind'), v = g.s.army.view;
  [v.x[i], v.y[i], v.z[i]] = [-398, 17.4, 33];
  g.s.counters['blind/s'] = 2;
  run(g, 1, at);
  assert.ok(alarmed(g.runtime as never));
  // What the engine does after a restart: it says so.
  (g as unknown as { restored: boolean }).restored = true;
  run(g, 0.1, at);
  assert.ok(!alarmed(g.runtime as never));
  assert.ok(Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) > 14, 'far away');
  run(g, 3, at);
  assert.ok(!alarmed(g.runtime as never));
});

test('a shot that visibly severs the rope stops the ringer', () => {
  const g = start();
  g.runtime.activate(g.s.props.findIndex((p) => p.id === 'silence'));
  g.s.army.hp[slot(g.runtime, 'monk/ringer')] -= 1;
  const events = run(g, 15, FAR);
  assert.equal(heard(events, 'alkek/bell'), 0);
  assert.equal(heard(events, 'monk/finds'), 1);
});

test('the escape runs from four to the south stair, then the alarm lamp opens the door', () => {
  const g = start('door'), c = g.runtime;
  g.s.players[0].position = [-396, 13, 17];
  assert.deepEqual(wayOut(c), [-415, 13, 88]);
  assert.equal(c.prop('lock')?.active, false);
  g.s.used.push('exit');
  run(g, 0.2, areas.exit.center);
  assert.ok(c.prop('lock')?.active);
  assert.deepEqual(wayOut(c), c.prop('lock')!.position);
  g.runtime.activate(g.s.props.findIndex((p) => p.id === 'lock'));
  assert.equal(heard(run(g, 0.1, areas.exit.center), 'door/opens'), 1);
  assert.deepEqual(wayOut(c), areas.breakIn.center);
});
