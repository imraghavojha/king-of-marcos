import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { Frame, Timeline } from '../../src/client/stage/score.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { nearest, track } from '../../content/missions/11-last-mile/wheel.ts';
import { CUP, FREE, GUARD, JURY, lifeProps, MAT, METER, ROUND, seat, SITS, verdict } from '../../content/missions/11-last-mile/life.ts';
import { life as staged } from '../../src/client/stage/missions/11-life.ts';

// Ten small situations, docs/LIFE.md, in the real town. Each runs without anybody, and each way of meeting it comes to an end.
const level = await levelFor('11-last-mile');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1) => new Game({ seed: 5, mission: '11-last-mile', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const { mission } = level();
const flat = (a: Vec3 | readonly number[], b: Vec3 | readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Between the houses behind the Square, far from all ten. */
const AWAY: Vec3 = [-212, -24, 676];
const river = track(roads.river);
type Each = (g: Game, t: number) => void;

function step(g: Game, buttons = 0) {
  for (const p of g.s.players) { p.health = Math.max(p.health, 60); g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons }); }
  return tick(g);
}
/** The last snapshot of each game, as it goes out to everybody. */
const sent = new WeakMap<Game, ReturnType<Game['tick']>['snapshot']>();
const tick = (g: Game) => { const { snapshot, events } = g.tick(); sent.set(g, snapshot); return events; };
/** Everybody stands there and does nothing, or holds a key. */
function stand(g: Game, at: Vec3, seconds: number, { buttons = 0, each }: { buttons?: number; each?: Each } = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => { p.vehicle = null; p.position = [at[0] + 0.5 * k, g.world.groundHeight(at[0] + 0.5 * k, at[2], at[1] + 1), at[2]]; p.velocity = [0, 0, 0]; });
    events.push(...step(g, buttons));
    each?.(g, i / 30);
  }
  return events;
}
/** Along a street at a steady speed, `side` metres right of its middle, as if on rails. Points are two metres each. */
function drive(g: Game, from: number, to: number, speed: number, { side = 2.4, road = river, each, buttons = 0 }: { side?: number; road?: typeof river; each?: Each; buttons?: number } = {}) {
  const car = g.s.vehicles.find((v) => v.tag === 'blue')!, events: SimEvent[] = [], way = Math.sign(to - from), n = Math.round((Math.abs(to - from) * 2 * 30) / speed);
  const place = (at: number) => {
    const i = Math.min(road.x.length - 3, Math.max(1, Math.floor(at))), f = at - i, dx = road.x[i + 1] - road.x[i - 1], dz = road.z[i + 1] - road.z[i - 1], d = Math.hypot(dx, dz);
    const x = road.x[i] + (road.x[i + 1] - road.x[i]) * f - (dz / d) * side * way, z = road.z[i] + (road.z[i + 1] - road.z[i]) * f + (dx / d) * side * way;
    car.position = [x, g.world.groundHeight(x, z, 60), z]; car.velocity = [(dx / d) * speed * way, 0, (dz / d) * speed * way];
    car.yaw = Math.atan2(-dx * way, -dz * way); car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)]; car.speed = speed;
  };
  place(from);
  const p = g.s.players[0];
  if (p.vehicle === null) { p.position = [...car.position]; assert.ok(enter(g, p)); }
  for (let i = 0; i < n; i++) { place(from + (way * i * speed) / 60); events.push(...step(g, buttons)); each?.(g, i / 30); }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const press = (g: Game, id: string) => { const at = g.s.props.find((p) => p.id === id)!.position; stand(g, [at[0] + 0.6, at[1], at[2]], 0.2); return stand(g, [at[0] + 0.6, at[1], at[2]], 0.2, { buttons: Button.use }); };
/** A bullet into the ground, `off` metres beside it. */
const shoot = (g: Game, at: Vec3, off = 6) => { const p = g.s.players[0], i = g.s.time; stand(g, [at[0] + off, at[1], at[2]], 0.1); p.pitch = -1.2; const e: SimEvent[] = []; for (let k = 0; k < 20; k++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: -1.2, weaponSlot: 0, buttons: k % 6 < 3 ? Button.fire : 0 }); e.push(...tick(g)); } assert.ok(e.some((x) => x.type === 'shot'), 'a shot was fired at ' + i); return e; };
const men = (g: Game, id: string) => { const a = g.s.army, v = a.view, n = a.groups.indexOf(id); return [...Array(v.count).keys()].filter((i) => a.group[i] === n && n > 0).map((i) => ({ i, x: v.x[i], y: v.y[i], z: v.z[i], yaw: v.yaw[i], pose: v.pose[i], anim: ANIMS[v.anim[i]] as string, hp: a.hp[i] })); };
const living = (g: Game, id: string) => men(g, id).filter((m) => m.hp > 0);
const told = (g: Game, id: string) => g.s.told.some((t) => t.id === id);

/** What the stage draws of the ten, for somebody who knows only what is in the state. */
function drawn(g: Game, timeline = new Timeline(), events: SimEvent[] = []) {
  const f: Frame = timeline.read(mission, sent.get(g)!, events);
  staged(f);
  for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key + ' is nowhere');
  assert.equal(new Set(f.notes.map((n) => n.key)).size, f.notes.length, 'two things have one name');
  return new Map(f.notes.map((n) => [n.key, JSON.stringify([n.model, n.position.map((v) => +v.toFixed(3)), +n.yaw.toFixed(3), +(n.roll ?? 0).toFixed(3), +(n.pitch ?? 0).toFixed(3), n.pose, +(n.size ?? 1).toFixed(3)])]));
}
/** Shows the first place where they differ, and not two whole states. */
function alike(a: string, b: string, what: string) { let i = 0; while (i < a.length && a[i] === b[i]) i++; assert.ok(a === b, `${what}: ${a.slice(Math.max(0, i - 80), i + 60)} | ${b.slice(Math.max(0, i - 80), i + 60)}`); }
/** Whoever was there all the time, whoever joins now, and whoever comes back to a save: all of them see and get the same. */
function same(g: Game, go: (g: Game) => void, what: string) {
  const save = g.save(), after = () => { go(g); const v = g.s.army.view; return JSON.stringify([[...Array(v.count).keys()].filter((i) => (g.s.army.groups[g.s.army.group[i]] ?? '').startsWith('life/')).map((i) => [v.x[i], v.y[i], v.z[i], v.anim[i], v.pose[i], g.s.army.hp[i]]), g.s.told.filter((t) => t.id.startsWith('life/')), g.s.props.filter((p) => p.id.startsWith('life/')), g.s.players.map((p) => p.health), [...drawn(g)]]); };
  const once = after();
  g.restore(save);
  alike(after(), once, what + ' is another one after a restore');
}

test('nobody is in the way: seven metres on each side of all five streets, and nothing to use where one gets into a car', () => {
  const all = Object.entries(roads).map(([id, road]) => ({ id, t: track(road) }));
  const g = start(), off = (at: Vec3 | readonly number[]) => Math.min(...all.map(({ t }) => { const i = nearest(t, at[0], at[2]); return Math.hypot(t.x[i] - at[0], t.z[i] - at[2]); }));
  for (const at of [JURY.at, seat(0), seat(2), CUP, GUARD.at]) assert.ok(off(at) > 7, `${at} is ${off(at).toFixed(1)} m from the middle`);
  for (const p of lifeProps) for (const v of g.s.vehicles) assert.ok(flat(p.at as Vec3, v.position) > 4, `${p.id} is ${flat(p.at as Vec3, v.position).toFixed(1)} m from a ${v.kind}`);
  // They themselves neither.
  stand(g, AWAY, 45, { each: (g) => { for (const id of ['life/jury']) for (const m of living(g, id)) assert.ok(off([m.x, 0, m.z]) > 7, `${id} at ${off([m.x, 0, m.z]).toFixed(1)}`); } });
});

test('all of it goes on without anybody, and nobody jumps, sinks or falls out of it', () => {
  const g = start(), was = new Map<number, number[]>(), went = new Map<string, number>(), did = new Map<string, Set<string>>();
  // Near enough that they are not asleep, and nobody is on the Square.
  stand(g, [-23, -30, 470], 90, { each: (g) => { for (const id of ['life/shrine', 'life/dog', 'life/jury']) for (const m of living(g, id)) {
    const old = was.get(m.i) ?? [m.x, m.y, m.z], d = Math.hypot(m.x - old[0], m.z - old[2]);
    assert.ok(d < 0.25 && Math.abs(m.y - old[1]) < 0.2, `${id} jumps ${d}`);
    assert.ok(Math.abs(m.y - g.world.groundHeight(m.x, m.z, m.y + 0.6)) < 0.35, `${id} stands ${m.y - g.world.groundHeight(m.x, m.z, m.y + 0.6)} m over the ground`);
    was.set(m.i, [m.x, m.y, m.z]); went.set(id, (went.get(id) ?? 0) + d); (did.get(id) ?? did.set(id, new Set()).get(id)!).add(m.anim);
  } } });
  for (const [id, n] of [['life/shrine', 4], ['life/dog', 1], ['life/jury', 3]] as const) { assert.equal(living(g, id).length, n, id); assert.ok(went.get(id)! > 4, `${id} went ${went.get(id)}`); }
  for (const anim of ['operate', 'pray', 'cheer', 'walk']) assert.ok(did.get('life/shrine')!.has(anim), 'nobody at the shrine does ' + anim);
  assert.ok(did.get('life/jury')!.has('point'), 'nobody looks for a car');
  for (const [id, s] of Object.entries(ROUND)) assert.ok(s >= 20 && s <= 90, id);
});

test('shrine: watched, used, spoiled', () => {
  const g = start(), by: Vec3 = [METER[0] + 1.6, METER[1], METER[2] - 1.2];
  let e = stand(g, by, 44);
  assert.equal(said(e, 'life/shrine/coin'), 3);
  assert.equal(said(e, 'life/shrine/over'), 3);
  g.s.players[0].health = 60;
  e = press(g, 'life/shrine');
  assert.equal(said(e, 'life/shrine/used'), 1);
  assert.ok(g.s.players[0].health > 80, 'no bread');
  stand(g, by, 1);
  assert.ok(drawn(g).has('life/meterFlag'), 'it buzzes and shows nothing');
  stand(g, by, 2);
  assert.deepEqual(living(g, 'life/shrine').map((m) => m.anim), ['pray', 'pray', 'pray', 'pray']);
  stand(g, by, 12);
  assert.ok(living(g, 'life/shrine').some((m) => m.anim !== 'pray'), 'they pray for ever');
  // The bread was all he had. The meter still buzzes.
  g.s.players[0].health = 60;
  assert.equal(said(press(g, 'life/shrine'), 'life/shrine/used'), 1);
  assert.equal(Math.round(g.s.players[0].health), 60);
  same(g, (g) => stand(g, by, 8), 'the shrine');
  shoot(g, METER, 8);
  assert.ok(told(g, 'life/shrine/spoiled'));
  stand(g, AWAY, 60);
  assert.equal(living(g, 'life/shrine').length, 0, 'they are still there');
  const left = drawn(g);
  assert.ok(left.size === 0 || !left.has('life/wick0'), 'candles burn');
});

test('dog: he barks at the trunk, shows it to whoever strokes him, runs after the truck, and is home before you', () => {
  const g = start(), by: Vec3 = [SITS[0] - 0.8, SITS[1], SITS[2]];
  assert.ok(said(stand(g, by, 27), 'life/dog/barks') >= 1);
  const e = [...press(g, 'life/dog'), ...stand(g, by, 4)];
  assert.equal(said(e, 'life/dog/used'), 1);
  assert.ok(said(e, 'life/dog/barks') >= 1, 'he shows nothing');
  assert.equal(g.s.players[0].vehicle, null, 'stroking a dog is not getting into a truck');
  same(g, (g) => stand(g, by, 10), 'the dog');
  g.s.counters.stolen = g.s.time;
  stand(g, AWAY, 3);
  assert.equal(living(g, 'life/dog')[0].anim, 'run');
  stand(g, [-60, -31, 540], 40);
  assert.equal(living(g, 'life/dog').length, 0);
  g.s.next = 'gold';
  stand(g, [MAT[0] + 20, 26, MAT[2] + 20], 3);
  assert.equal(living(g, 'life/home').length, 1, 'he is not at home');
  assert.ok(living(g, 'life/home')[0].y > 26);
});

test('dog: who shoots at him has frightened a dog, and that is all', () => {
  const g = start();
  stand(g, AWAY, 1);
  const [d] = living(g, 'life/dog');
  g.s.army.hp[d.i] = 1;
  shoot(g, SITS, 5);
  assert.ok(told(g, 'life/dog/spoiled'));
  const far = flat([living(g, 'life/dog')[0].x, 0, living(g, 'life/dog')[0].z], SITS);
  stand(g, AWAY, 2);
  assert.ok(living(g, 'life/dog').length === 0 || flat([living(g, 'life/dog')[0].x, 0, living(g, 'life/dog')[0].z], SITS) > far + 2, 'he does not run');
  assert.ok(!g.s.props.find((p) => p.id === 'life/dog')!.active);
});

test('jury: as many shields as your driving was worth, in time to be seen, and never twice for one pass', () => {
  assert.deepEqual([5, 8, 15, 22].map(verdict), [0, 1, 2, 3]);
  for (const speed of [5, 9, 15, 22]) {
    const g = start(), n = verdict(speed);
    let seenAt = 0;
    const e = drive(g, 150, 230, speed, { each: (g) => { if (!seenAt && told(g, 'life/jury/' + n)) seenAt = flat(g.s.vehicles.find((v) => v.tag === 'blue')!.position, JURY.at); } });
    assert.deepEqual([0, 1, 2, 3].map((k) => said(e, 'life/jury/' + k)), [0, 1, 2, 3].map((k) => (k === n ? 1 : 0)), `at ${speed}`);
    assert.ok(seenAt > 25, `at ${speed} it is only ${seenAt} m away`);
    assert.equal(living(g, 'life/jury').length, 3);
  }
  const g = start(), car = g.s.vehicles.find((v) => v.tag === 'blue')!;
  car.health = 100;
  drive(g, 150, 190, 22);
  assert.equal(car.health, 160);
  const up = [0, 1, 2].map((k) => JSON.parse(drawn(g).get('life/score' + k)!)[1][1] - seat(k)[1]);
  assert.ok(up.every((y) => y > 1.7), `shields at ${up}`);
  same(g, (g) => drive(g, 190, 215, 22), 'the jury');
});

test('jury: on foot, ducking, and driven at', () => {
  let g = start();
  assert.equal(said(press(g, 'life/jury'), 'life/jury/used'), 1);
  assert.ok(!drawn(g).has('life/cup'));
  shoot(g, JURY.at, 7);
  stand(g, AWAY, 0.2);
  assert.equal(living(g, 'life/jury').length, 3);
  assert.ok(told(g, 'life/jury/ducks') && !told(g, 'life/jury/spoiled'));
  // Straight over the bench.
  g = start();
  drive(g, 170, 200, 15, { side: 10.5 });
  assert.ok(told(g, 'life/jury/spoiled'));
  stand(g, AWAY, 40);
  assert.equal(living(g, 'life/jury').length, 0);
});

test('guard: she shows the free half before the wagon can be seen, and whistles behind you', () => {
  let g = start(), at = 0;
  let e = drive(g, 190, 310, 20, { side: -2.5, each: (g) => { if (!at && told(g, 'life/guard/shows')) at = g.s.time; } });
  assert.equal(said(e, 'life/guard/shows'), 1);
  const passes = g.s.told.find((t) => t.id === 'life/guard/passes')!.at;
  assert.ok((passes - at) / 30 > 4, `${(passes - at) / 30} s are not enough to change lanes`);
  assert.equal(said(e, 'life/guard/whistles'), 1);
  assert.equal(said(e, 'life/guard/despairs'), 0);
  // The disc is on the side that is free.
  g = start(); drive(g, 190, 235, 20, { side: -2.5 });
  const disc = JSON.parse(drawn(g).get('life/disc')!)[1] as Vec3, right = (p: Vec3) => (p[0] - GUARD.at[0]) * -GUARD.way[1] + (p[2] - GUARD.at[2]) * GUARD.way[0];
  assert.ok(right(FREE) < 0 && right(disc) < -0.8, `she points at the wagon, ${right(disc)}`);
  same(g, (g) => drive(g, 235, 290, 20, { side: -2.5 }), 'the guard');
  // The other half: firewood, and she holds her head.
  g = start(); g.s.next = 'chase'; e = drive(g, 190, 310, 20, { side: 2.5 });
  assert.ok(g.s.counters['wagon/5'] !== undefined, 'the wagon stands');
  assert.equal(said(e, 'life/guard/despairs'), 1);
});

test('guard: on foot, shot at, driven at', () => {
  const g = start();
  g.s.players[0].health = 60;
  stand(g, [GUARD.at[0], GUARD.at[1], GUARD.at[2] + 2], 1);
  press(g, 'life/guard');
  assert.ok(g.s.players[0].health > 95);
  shoot(g, GUARD.at, 12);
  assert.ok(told(g, 'life/guard/ducks'));
  assert.match(drawn(g).get('life/guard')!, /cower/);
  stand(g, [GUARD.at[0] + 20, GUARD.at[1], GUARD.at[2]], 9);
  assert.doesNotMatch(drawn(g).get('life/guard')!, /cower/);
  drive(g, 240, 251, 15, { side: 8 });
  assert.ok(told(g, 'life/guard/jumps'));
});

test('whoever joins late sees what somebody sees who was there all the time', () => {
  const g = start(2), always = new Timeline();
  let n = 0;
  const look: Each = (g) => { const mine = drawn(g, always, g.events as SimEvent[]); if (++n % 40) return; const late = drawn(g); assert.deepEqual([...late.keys()], [...mine.keys()]); for (const [key, note] of mine) assert.equal(late.get(key), note, `${key} at ${g.s.time}`); };
  stand(g, [METER[0] + 1.6, METER[1], METER[2] - 1.2], 16, { each: look });
  drive(g, 130, 300, 20, { side: -2.4, each: look });
  assert.ok(n > 900);
});
