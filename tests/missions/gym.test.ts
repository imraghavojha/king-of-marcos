import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import gym from '../../content/missions/15-open-gym/index.ts';
import { ride, rider, RIDE } from '../../content/missions/15-open-gym/ride.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { REST } from '../../content/missions/15-open-gym/passes.ts';
import { lines, type LineId } from '../../content/missions/15-open-gym/lines.ts';
import { reads, tell } from '../../content/missions/15-open-gym/words.ts';
import { areas } from '../../content/missions/15-open-gym/places.ts';
import { COUNT, horse, WAYS, type Way } from '../../content/missions/15-open-gym/herd.ts';
import { broken, fallen, loose, way } from '../../content/missions/15-open-gym/works.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 15 on flat, empty ground. The lab plays it in the real city.
const { heroSets: _, ...rest } = gym, mission = rest as typeof gym;
function start() {
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 400 });
  g.runtime.act({ director: false });
  return g;
}
function run(g: Game, seconds: number, at?: Vec3) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) { g.s.players[0].position = [...at]; g.s.players[0].velocity = [0, 0, 0]; g.s.players[0].health = 100; }
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
const TRACK: Vec3 = [-1106, 24.99, 80], HERE: Vec3 = [-1257, 21.8, -7];

test('one noise, two seconds of nothing, and then the ground', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  assert.equal(act(g), 'ready');
  use(g, 'alarm');
  assert.equal(said(run(g, 1.5, TRACK), 'herd/hush'), 1);
  assert.ok(!loose(g.runtime));
  assert.equal(said(run(g, 1.2, TRACK), 'herd/go'), 1);
});
for (const [prop, to] of [['gateFront', 'front'], ['gateCourt', 'court'], ['gateEast', 'east'], ['', 'court']] as [string, Way][])
  test('the herd takes the open door: ' + (prop || 'none is open'), () => {
    const g = start();
    run(g, 0.2, areas.middle.center);
    if (prop) use(g, prop);
    use(g, 'board');
    run(g, 4, TRACK);
    assert.equal(way(g.runtime), to);
    run(g, 11, TRACK);
    // The hall is empty but for four. Those are for the players.
    assert.equal(act(g), 'ride');
  });
test('two jobs in any order, and then the doors', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  for (const id of ['horn', 'saddles']) { assert.equal(act(g), 'ready'); use(g, id); run(g, 0.2, TRACK); }
  assert.equal(act(g), 'stampede');
});
test('one shot in the stable is a warning, and a long fight sets the herd off', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  // Real shots: noise lasts only for the tick in which one is fired.
  const shoot = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) { const p = g.s.players[0]; p.position = [...areas.middle.center]; p.velocity = [0, 0, 0]; p.health = 100; p.ammo = 5; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0.6, weaponSlot: 0, buttons: i % 30 < 2 ? Button.fire : 0 }); g.tick(); } };
  shoot(2);
  run(g, 3, areas.middle.center);
  assert.equal(act(g), 'ready');
  assert.ok(g.s.counters['herd/loud'] >= 1, 'nobody heard it');
  assert.equal(g.s.counters['herd/hush'], undefined);
  shoot(20);
  assert.notEqual(g.s.counters['herd/hush'], undefined, String(g.s.counters['herd/loud']));
});
test('the ride: everybody in a saddle, through the pool and the glass, and out onto the field', () => {
  const g = new Game({ seed: 5, mission: mission.id, players: [0, 1, 2, 3].map((id) => ({ id, name: '', character: (['raghav', 'aadin', 'dhruv', 'mohit'] as const)[id] })) }, { mission, capacity: 400 });
  g.runtime.act({ director: false });
  g.runtime.act({ goto: 'ride' });
  const events: SimEvent[] = [];
  const all = (seconds: number, at?: Vec3) => { for (let i = 0; i < seconds * 30; i++) { g.s.players.forEach((p, k) => { if (at) { p.position = [at[0] + k, at[1], at[2]]; p.velocity = [0, 0, 0]; } g.input(k, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -2.25, pitch: 0, weaponSlot: 0, buttons: 0 }); }); events.push(...g.tick().events); } };
  // Nobody touches a horse. They are put into the saddles all the same.
  all(9, [-1092, 21.1, 88]);
  for (let n = 0; n < 200 && g.runtime.piece('pen0') < 1; n++) all(0.1);
  assert.ok(g.runtime.piece('pen0') >= 1, 'it did not begin: ' + act(g) + ' ' + g.runtime.big);
  let furthest = 0;
  // Where each of them sits on the horse, in every tick. It must never change, or the picture jumps.
  const seats = [0, 1, 2, 3].map(() => new Set<string>());
  for (let n = 0; n < 200 && g.runtime.piece('pen0') < RIDE - 0.2; n++) {
    // A player who lets go of the reins again and again is back in the saddle at once.
    if (n % 5 === 0) exit(g, g.s.players[2]);
    for (let k = 0; k < 6; k++) { all(1 / 30); g.s.players.forEach((p, i) => { const v = g.s.vehicles[p.vehicle ?? -1]; seats[i].add(v ? Math.hypot(p.position[0] - v.position[0], p.position[2] - v.position[2]).toFixed(1) : 'afoot'); }); }
    g.s.players.forEach((p, k) => { const { at } = rider(k, g.runtime.piece('pen0')); assert.notEqual(p.vehicle, null, 'player ' + k); furthest = Math.max(furthest, Math.hypot(p.position[0] - at[0], p.position[2] - at[2])); });
  }
  assert.deepEqual(seats.map((s) => s.size), [1, 1, 1, 1], seats.map((s) => [...s].join(' ')).join(' | '));
  assert.ok(furthest < 2.2, 'one was ' + furthest.toFixed(1) + ' m away from his place');
  all(6);
  for (const id of ['saddles', 'go', 'corner', 'wall', 'pool', 'sun', 'grass', 'free', 'over']) assert.equal(said(events, 'big/' + id), 1, id);
  assert.equal(act(g), 'field');
  // Being put somewhere closes the player's eyes for a moment. Once for each of them, or the ride is a black picture.
  assert.ok(events.filter((e) => e.type === 'brought').length <= 8, events.filter((e) => e.type === 'brought').length + ' blinks');
  // And the horses are theirs.
  assert.ok(g.s.vehicles.filter((v) => v.tag?.startsWith('ride') && v.health > 0).length === 4);
});
test('somebody who stands in its way is run over, but not ground to dust', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  use(g, 'gateFront');
  use(g, 'alarm');
  run(g, 2.2, TRACK);
  // In the middle of the front doors until the first one has got him.
  let low = 100;
  for (let i = 0; i < 480 && low === 100; i++) { run(g, 1 / 30, [-1111.3, 21.09, 45.1]); low = g.s.players[0].health; }
  assert.ok(low < 100 && low > 20, String(low));
});
test('horses never jump and always leave', () => {
  for (const w of WAYS)
    for (let k = 0; k < COUNT; k++) {
      let old = horse(k, w, 0)!;
      for (let t = 1 / 30; t < 60; t += 1 / 30) {
        const h = horse(k, w, t);
        if (!h) break;
        assert.ok(Math.hypot(h.at[0] - old.at[0], h.at[2] - old.at[2]) < 1.1, `${w} ${k} at ${t.toFixed(1)}: ${Math.hypot(h.at[0] - old.at[0], h.at[2] - old.at[2]).toFixed(2)} m`);
        old = h;
      }
      assert.equal(horse(k, w, 60), null);
    }
});
test('through the front, the herd has broken the line before anybody gets there', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  use(g, 'gateFront');
  use(g, 'alarm');
  run(g, 40, TRACK);
  assert.ok(broken(g.runtime));
});
test('the line waits until somebody is on the grass, and then it comes', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  run(g, 1, areas.near.center);
  assert.equal(act(g), 'field');
  assert.equal(said(run(g, 3, [-1170, 21, -10]), 'line/horn'), 0);
  const events = run(g, 4, areas.centre.center);
  assert.equal(said(events, 'line/horn'), 1);
  assert.equal(said(events, 'line/charge'), 1);
});
/** Until the third pass begins, which is their captain's. Seconds it took. */
const passed = (g: Game, at: Vec3) => { let t = 0; run(g, 0.2, at); while (act(g) === 'field' && t < 140) { run(g, 1, at); t++; } return t; };
test('three passes: a line, two halves, and then their captain alone', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  run(g, 0.2, HERE);
  const events: string[] = [], a = g.s.army, v = a.view;
  let nearest = Infinity;
  const seen = new Set<number>();
  for (let t = 0; act(g) === 'field' && t < 100 * 30; t++) {
    for (const e of run(g, 1 / 30, HERE)) if (e.type === 'mission' && /^(pass|line)\//.test(e.phase)) events.push(e.phase);
    for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'line' && !seen.has(v.id[i])) { seen.add(v.id[i]); nearest = Math.min(nearest, Math.hypot(v.x[i] - HERE[0], v.z[i] - HERE[2])); }
  }
  const order = ['pass/forms', 'line/horn', 'line/charge', 'pass/turns', 'pass/two', 'pass/over'];
  assert.deepEqual(events.filter((e) => order.includes(e)), order);
  assert.ok(nearest > 70, 'one of them appears ' + nearest.toFixed(0) + ' m away');
  assert.equal(act(g), 'duel');
  run(g, 4, areas.far.center);
  assert.ok(g.runtime.boss('orsolaCaptain')?.health);
  g.s.counters['boss/rider/end'] = 1;
  // He kneels, and there is time to see it.
  run(g, 14, areas.far.center);
  assert.equal(act(g), 'officers');
});
test('whoever stands in their way is ridden down, once in each pass, and lives', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  run(g, 0.2, HERE);
  // Down there he counts as outside the mission. Those who would hunt him for that are not what is tested.
  g.s.acts.calmUntil = 1e9;
  let hits = 0, lost = 0;
  const p = g.s.players[0];
  for (let t = 0; act(g) === 'field' && t < 100 * 30; t++) {
    // On this empty ground the riders are down at its height, and so is he.
    p.position = [HERE[0], g.world.groundHeight(HERE[0], HERE[2], 30), HERE[2]]; p.velocity = [0, 0, 0];
    const before = p.health;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    hits += said(g.tick().events, 'pass/hit');
    lost += Math.max(0, before - p.health);
  }
  assert.ok(hits >= 1 && hits <= 3, hits + ' times');
  assert.ok(p.health > 0 && lost < 90, 'lost ' + lost.toFixed(0));
  assert.equal(act(g), 'duel');
});
test('nobody is out on the grass yet: the line does not ride for an empty field', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  assert.equal(said(run(g, 20, areas.middle.center), 'pass/forms'), 0);
  assert.equal(said(run(g, 3, HERE), 'pass/forms'), 1);
});
test('whoever goes back to the hall instead does not wait for them for ever', () => {
  const g = start();
  g.runtime.act({ goto: 'field' });
  run(g, 1, HERE);
  assert.ok(passed(g, areas.middle.center) < 135, act(g));
});
test('nobody walks past the ride and the captain: not over the lawn, not by the road to Holland, not over the field', () => {
  for (const from of ['stable', 'ready', 'stampede', 'ride', 'duel']) {
    const g = start();
    if (from !== 'stable') g.runtime.act({ goto: from });
    run(g, 0.2);
    for (const at of [areas.lawn.center, areas.freedom.center, areas.ridge.center, ...(from === 'duel' ? [] : [HERE])]) { run(g, 3, at); assert.equal(act(g), from, `${from} at ${at}`); }
    assert.ok(!g.runtime.prop('rope')!.active, from);
  }
  // Out on the field on foot, for longer than anybody stays there: the four still stand in the hall.
  const g = start();
  g.runtime.act({ goto: 'ride' });
  run(g, 60, HERE);
  assert.equal(act(g), 'ride');
  const events = run(g, 6, areas.horses.center);
  assert.equal(said(events, 'ride/saddles'), 1);
});
test('the banner falls once, and only then is Holland the way home', () => {
  const g = start();
  run(g, 0.5, areas.ridge.center);
  assert.equal(act(g), 'stable');
  g.runtime.act({ goto: 'officers' });
  run(g, 0.2, areas.lawn.center);
  assert.equal(act(g), 'officers');
  use(g, 'rope');
  assert.equal(said(run(g, 6, areas.lawn.center), 'banner/down'), 1);
  assert.ok(fallen(g.runtime));
  assert.equal(act(g), 'ridge');
  // An hour later, on the road up, in the saddle. Whoever has ridden there gets off.
  run(g, 0.2);
  assert.ok(g.s.vehicles[g.s.players[0].vehicle ?? -1]?.tag?.startsWith('home/'), 'not in a saddle');
  exit(g, g.s.players[0]);
  // Riders all round him. The ending must not cost him his life.
  g.runtime.act({ spawn: { unit: 'knight', at: [-1470, 26.4, -186], count: 6, fixed: true, group: 'late' } });
  run(g, 2, areas.ridge.center);
  assert.equal(g.s.objective, null);
  g.s.players[0].health = 100;
  for (let i = 0; i < 600; i++) { g.s.players[0].position = [...areas.ridge.center]; run(g, 1 / 30); }
  assert.equal(g.s.players[0].health, 100);
});

// ---- Who speaks, and when
/** Every sentence with the second in which it came. */
const spoken = (g: Game, seconds: number, at?: Vec3, each?: () => void) => {
  const out: { t: number; line: string }[] = [];
  for (let i = 0; i < seconds * 30; i++) { each?.(); for (const e of run(g, 1 / 30, at)) if (e.type === 'line') out.push({ t: i / 30, line: e.id }); }
  return out;
};
const is = (id: LineId) => (l: { line: string }) => l.line === lines[id].line;
test('one voice at a time: the second waits until the first has been read, and what is late is not said', () => {
  const g = start();
  run(g, 0.2, [-1084, 18.75, 6]);
  const c = g.runtime as never;
  tell(c, 'saddles1'); tell(c, 'hornGone', 6); tell(c, 'winch', 3);
  const heard = spoken(g, 11, [-1084, 18.75, 6]).filter((l) => !is('smell')(l));
  assert.deepEqual(heard.map((l) => l.line), [lines.saddles1.line, lines.hornGone.line]);
  assert.ok(heard[1].t - heard[0].t >= reads(lines.saddles1.line) / 30, 'nobody could have read the first');
});
test('what a friend has said before a fall is not said again after it', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  assert.equal(spoken(g, 12, [-1097, 21.1, 60]).filter(is('many')).length, 1);
  g.restore();
  assert.equal(spoken(g, 12, [-1097, 21.1, 60]).filter(is('many')).length, 0);
});
test('the hall stands alone for four seconds, and then one sentence after another', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  const heard = spoken(g, 40, areas.middle.center);
  assert.ok(heard[0].t >= 3.7 && is('many')(heard[0]), JSON.stringify(heard[0]));
  assert.deepEqual(heard.slice(0, 4).map((l) => l.line), [lines.many, lines.jobs, lines.groom, lines.groom2].map((l) => l.line));
  heard.slice(1).forEach((l, k) => assert.ok(l.t - heard[k].t >= reads(heard[k].line) / 30, l.line));
});
test('the reminder names only what is left, twice at most, and then nobody nags', () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  use(g, 'saddles');
  const heard = spoken(g, 240, [-1097, 21.1, 60]);
  assert.equal(heard.filter(is('stillHorn')).length, 2);
  assert.equal(heard.filter(is('stillSaddles')).length, 0);
  assert.equal(heard.filter(is('jobs')).length, 0, 'an order for something that has been done');
});
test('with a door open nobody is told to open one', () => {
  for (const open of [true, false]) {
    const g = start();
    run(g, 0.2, areas.middle.center);
    if (open) use(g, 'gateFront');
    for (const id of ['saddles', 'horn']) use(g, id);
    const heard = spoken(g, 20, TRACK);
    assert.equal(heard.some(is('idea')), !open);
    assert.equal(heard.some(is('board')), open);
  }
});

// ---- After the ride
const after = () => {
  const g = start();
  run(g, 0.2, areas.middle.center);
  use(g, 'gateFront'); use(g, 'alarm');
  run(g, 40, TRACK);
  g.runtime.act({ goto: 'field' });
  return g;
};
test('what the stampede has done is seen and said, and only then a line forms, and their captain comes from far away', () => {
  const g = after(), a = g.s.army, v = a.view, group = (n: string) => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === n);
  let laughs = 0, first = Infinity;
  const heard = spoken(g, REST - 0.5, HERE, () => { if (group('unhorsed').length === 3 && group('unhorsed').every((i) => Math.hypot(v.x[i] - HERE[0], v.z[i] - HERE[2]) < 45)) laughs++; });
  assert.equal(act(g), 'field');
  assert.ok(heard.length === 1 && is('loose')(heard[0]) && heard[0].t < 3, JSON.stringify(heard));
  assert.ok(laughs > (REST - 2) * 30, laughs + ' ticks');
  assert.equal(g.s.players[0].health, 100);
  assert.equal(g.s.counters['pass/forms'], undefined);
  spoken(g, 60, HERE, () => { for (const i of group('rider')) if (first === Infinity) first = Math.hypot(v.x[i] - HERE[0], v.z[i] - HERE[2]); });
  assert.ok(first > 70 && first < Infinity, 'he appears ' + first.toFixed(0) + ' m away');
  assert.equal(act(g), 'duel');
});
test('nobody has beaten him: he turns round and rides home, somebody says so, and there is time to see it', () => {
  const g = after();
  passed(g, HERE);
  const heard = spoken(g, 118, HERE, () => { g.s.missiles.length = 0; }), left = heard.find(is('leaves'));
  assert.ok(left && left.t > 95, JSON.stringify(heard));
  assert.equal(act(g), 'officers');
  assert.equal(heard.filter(is('shy')).length, 1); assert.equal(heard.filter(is('throwIt')).length, 1);
  run(g, 12, HERE);
  assert.ok(!g.runtime.boss('orsolaCaptain')?.health, 'he still stands there');
});
// A phone that rings beside her, as it does for the engine a moment before it does more than ring.
test('something loud at her feet, twice, and a hand on her bridle: that is won, without a shot', () => {
  const g = after();
  passed(g, HERE);
  let last = 0;
  const v = g.s.army.view, boss = () => g.s.counters['boss/rider/slot'];
  const heard = spoken(g, 30, undefined, () => {
    const i = boss(), me = g.s.players[0]; me.position = [...HERE]; me.velocity = [0, 0, 0]; me.health = 100;
    if (g.s.counters['boss/rider/phase'] === 2) { const h = g.runtime.vehicle('orsola/horse'); if (h) { me.position = [h.position[0] + 1.2, h.position[1], h.position[2]]; } }
    else if (g.s.counters['boss/rider/showed'] !== undefined && g.s.time - last > 150) { last = g.s.time; g.s.phones.push({ id: last, position: [v.x[i], v.y[i], v.z[i]], until: last + 600 } as never); }
    if (g.s.time - last === 4) g.s.phones.length = 0;
  });
  assert.equal(g.s.counters['boss/rider/end'], 1, JSON.stringify(heard));
  assert.deepEqual(heard.filter((l) => is('thrown')(l) || is('beaten')(l) || is('leaves')(l)).map((l) => l.line), [lines.thrown.line, lines.beaten.line]);
  assert.equal(act(g), 'officers');
});
test('the way home: all four in the saddle, and nobody has anything against it', () => {
  const g = new Game({ seed: 5, mission: mission.id, players: [0, 1, 2, 3].map((id) => ({ id, name: '', character: (['raghav', 'aadin', 'dhruv', 'mohit'] as const)[id] })) }, { mission, capacity: 400 });
  g.runtime.act({ goto: 'officers' }); run(g, 1);
  g.runtime.act({ spawn: { unit: 'knight', at: [-1380, 19, 140], count: 6, fixed: true, group: 'late' } });
  g.runtime.act({ goto: 'ridge' });
  run(g, 20);
  assert.ok(g.s.players.every((p) => p.vehicle !== null && p.health === 100), g.s.players.map((p) => p.health + ' ' + p.vehicle).join(' | '));
});

test('riders keep their saddles when the lead player leaves and a replacement joins', () => {
  const g = start(), c = g.runtime;
  for (const [i, character] of (['aadin', 'dhruv', 'mohit'] as const).entries()) g.join({ id: i + 1, name: '', character });
  c.act({ goto: 'ride' });
  run(g, 1 / 30);
  for (let i = 0; i < 4; i++) c.act({ piece: 'pen' + i, do: 'start' });
  g.s.time += 150;
  ride(c);
  ride(c);
  const seats = g.s.players.map((p) => p.vehicle);
  assert.ok(!seats.includes(null) && new Set(seats).size === 4);
  g.leave(0);
  g.events.length = 0;
  ride(c);
  assert.deepEqual(g.s.players.map((p) => p.vehicle), seats.slice(1));
  assert.ok(!g.events.some((e) => e.type === 'brought'));
  assert.ok(g.join({ id: 0, name: '', character: 'raghav' }));
  ride(c);
  for (const p of g.s.players) {
    assert.equal(p.vehicle, seats[p.id]);
    assert.deepEqual(g.s.vehicles[p.vehicle!].occupants, [p.id]);
  }
});

test('only the riders leave the stable, including a friend who joins in the corridor', () => {
  for (const count of [1, 2, 3, 4]) {
    const g = start(), c = g.runtime;
    const join = (id: number) => g.join({ id, name: '', character: (['raghav', 'aadin', 'dhruv', 'mohit'] as const)[id] });
    for (let k = 1; k < count; k++) assert.ok(join(k));
    c.act({ goto: 'ride' });
    for (let n = 0; n < 900 && c.piece('pen0') < 2; n++) {
      for (const p of g.s.players) {
        if (c.big === '') p.position = [...areas.horses.center];
        g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      }
      g.tick();
    }
    const check = (size: number) => {
      const t = c.piece('pen0');
      assert.ok(t >= 2);
      assert.deepEqual([0, 1, 2, 3].map((k) => c.piece('pen' + k)), [0, 1, 2, 3].map((k) => k < size ? t : 0));
      for (const p of g.s.players) {
        const v = c.vehicle('ride' + p.id)!;
        assert.equal(p.vehicle, v.id);
        assert.deepEqual(v.occupants, [p.id]);
        const { at } = rider(p.id, t);
        assert.ok(Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) < 1.5);
      }
    };
    check(count);
    if (count < 4) {
      assert.ok(join(count));
      run(g, 2 / 30);
      check(count + 1);
    }
  }
});

test('two riders who let go together keep the horses they chose by hand', () => {
  const g = start(), c = g.runtime;
  assert.ok(g.join({ id: 1, name: '', character: 'aadin' }));
  c.act({ goto: 'ride' });
  run(g, 2 / 30);
  for (const p of g.s.players) {
    p.position = [...c.vehicle('ride' + (1 - p.id))!.position];
    assert.ok(enter(g, p));
  }
  c.act({ piece: 'pen0', do: 'start' });
  g.s.time += 20;
  ride(c);
  const before = g.s.players.map((p) => p.vehicle);
  for (const p of g.s.players) exit(g, p);
  ride(c);
  assert.deepEqual(g.s.players.map((p) => p.vehicle), before);
});

test('alone from hall to meadow, no empty saddle gallops within six metres behind', () => {
  const g = start(), c = g.runtime, me = g.s.players[0];
  c.act({ goto: 'ride' });
  run(g, 13, areas.horses.center);
  let measured = 0, behind = 0;
  for (let n = 0; n < (RIDE + 18) * 30 && c.id === 'ride'; n++) {
    run(g, 1 / 30);
    const t = c.piece('pen0');
    if (t <= 0 || t >= RIDE) continue;
    const own = g.s.vehicles[me.vehicle!];
    assert.ok(own?.occupants.includes(me.id));
    measured++;
    const yaw = rider(Number(own.tag!.slice(4)), t).yaw;
    if (g.s.vehicles.some((v) => {
      if (v.kind !== 'horse' || v.occupants.length || v.health <= 0) return false;
      const dx = v.position[0] - own.position[0], dz = v.position[2] - own.position[2];
      return Math.hypot(dx, dz) < 6 && dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0;
    })) behind++;
  }
  assert.ok(measured >= RIDE * 30 - 2, String(measured));
  assert.equal(behind, 0, behind + ' of ' + measured + ' ticks');
  assert.equal(c.id, 'field');
});

test('an early rider stays at the start until the pens move, then takes the reins', () => {
  const g = start(), c = g.runtime, p = g.s.players[0];
  c.act({ goto: 'ride' });
  run(g, 2 / 30);
  const v = c.vehicle('ride0')!, home = [...v.position];
  p.position = [...v.position];
  assert.ok(enter(g, p));
  // The recorded rider pushed forward and turned out of the pen before the horn.
  for (let n = 0; n < 50; n++) {
    g.input(0, { seq: g.s.time + 1, moveX: -1, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
  }
  assert.ok(Math.hypot(v.position[0] - home[0], v.position[2] - home[2]) < 0.1, 'horse left the pen before the start');
  c.act({ piece: 'pen0', do: 'start' });
  run(g, 1);
  assert.ok(!v.throttleLocked);
  assert.equal(c.counters['ride/caught'] ?? 0, 0);
});
