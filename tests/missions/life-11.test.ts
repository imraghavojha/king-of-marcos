import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { poses } from '../../src/sim/roles.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { Frame, Timeline } from '../../src/client/stage/score.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { nearest, track } from '../../content/missions/11-last-mile/wheel.ts';
import { BOX, BRAZIER, CHEST, CUP, DRIVE, flats, FLIES, FORGE, FREE, GUARD, JURY, KITE, LANDS, LAWN, lifeProps, lifted, MAT, METER, rolling, ROUND, seat, SITS, slope, verdict, WON } from '../../content/missions/11-last-mile/life.ts';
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
    g.s.players.forEach((p, k) => { if (p.vehicle !== null) exit(g, p); p.position = [at[0] + 0.5 * k, g.world.groundHeight(at[0] + 0.5 * k, at[2], at[1] + 1), at[2]]; p.velocity = [0, 0, 0]; });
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
  // The cars are shut until the engine of the truck has been seen to. Here it is only about the street.
  delete g.s.counters['shut/' + car.id];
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
  for (const at of [JURY.at, seat(0), seat(2), CUP, GUARD.at, FORGE.at, BRAZIER, CHEST, WON.at, KITE, LANDS, DRIVE, BOX, MAT, ...[0, 0.25, 0.5, 0.75, 1].map((u) => slope(u))]) assert.ok(off(at) > 7, `${at} is ${off(at).toFixed(1)} m from the middle`);
  for (const p of lifeProps) for (const v of g.s.vehicles) assert.ok(flat(p.at as Vec3, v.position) > 4, `${p.id} is ${flat(p.at as Vec3, v.position).toFixed(1)} m from a ${v.kind}`);
  // They themselves neither.
  stand(g, AWAY, 45, { each: (g) => { for (const id of ['life/jury', 'life/smith', 'life/kite']) for (const m of living(g, id)) assert.ok(off([m.x, 0, m.z]) > 7, `${id} at ${off([m.x, 0, m.z]).toFixed(1)}`); } });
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

test('the dog rounds the stopped pickup when chasing it or fleeing a gunshot', () => {
  for (const scared of [false, true]) {
    const g = start(4);
    stand(g, AWAY, 1);
    const truck = g.s.vehicles.find((v) => v.tag === 'truck')!;
    if (scared) g.s.army.hp[living(g, 'life/dog')[0].i] = 1;
    else g.s.counters.stolen = g.s.time;
    let passed = false;
    stand(g, AWAY, 5, { each: () => {
      for (const dog of living(g, 'life/dog')) {
        assert.ok(!withinVehicle(truck, dog.x, dog.z, 0.2), 'inside the pickup at ' + [dog.x, dog.z]);
        if (dog.x > truck.position[0] + 2.6) passed = true;
      }
    } });
    assert.ok(passed, 'he got past the front bumper');
  }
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

test('smith: one wheel after the other goes down, by himself, and he pumps them up again', () => {
  assert.deepEqual(flats(0), [0, 0, 0, 0]);
  assert.deepEqual(flats(71), [1, 1, 1, 1]);
  assert.ok(flats(87.9).every((v) => v < 0.02));
  const g = start(), did = new Set<string>();
  let last = living(g, 'life/smith')[0];
  const e = stand(g, [FORGE.at[0] - 30, FORGE.at[1], FORGE.at[2] + 20], 90, { each: (g) => {
    const [m] = living(g, 'life/smith');
    assert.ok(Math.hypot(m.x - last.x, m.z - last.z) < 0.25); did.add(m.anim);
    assert.ok(Math.abs(m.y - g.world.groundHeight(m.x, m.z, m.y + 0.6)) < 0.4);
    last = m;
  } });
  assert.equal(said(e, 'life/smith/hiss'), 4);
  for (const a of ['walk', 'attackHigh', 'operate', 'point']) assert.ok(did.has(a), 'he never does ' + a);
  assert.equal(living(g, 'life/smith').length, 1);
});

test('smith: passed, his chest, and frightened', () => {
  const g = start(), car = g.s.vehicles.find((v) => v.tag === 'blue')!;
  assert.equal(said(drive(g, 310, 360, 20), 'life/smith/misses'), 1);
  car.health = 80;
  car.position = [FORGE.at[0] + 8, FORGE.at[1], FORGE.at[2] - 8]; car.speed = 0;
  same(g, (g) => stand(g, [CHEST[0] + 3, CHEST[1], CHEST[2]], 8), 'the smith');
  press(g, 'life/smith');
  assert.equal(g.s.vehicles.find((v) => v.tag === 'blue')!.health, 280);
  shoot(g, FORGE.at, 9);
  stand(g, AWAY, 0.2);
  const s = g.s.told.find((t) => t.id === 'life/smith/spoiled');
  assert.ok(s, 'he goes on hammering');
  stand(g, AWAY, 60);
  assert.equal(living(g, 'life/smith').length, 0);
  // The car stays as he has left it.
  stand(g, [FORGE.at[0] - 12, FORGE.at[1], FORGE.at[2] + 8], 0.1); const one = drawn(g).get('life/shoed'); stand(g, [FORGE.at[0] - 12, FORGE.at[1], FORGE.at[2] + 8], 5);
  assert.equal(drawn(g).get('life/shoed'), one);
  assert.ok(!drawn(g).has('life/forgeFire'));
});

test('smith: his chest is offered while a car there needs it, also once he has run', () => {
  const g = start(), car = g.s.vehicles.find((v) => v.tag === 'blue')!, chest = () => g.s.props.find((p) => p.id === 'life/smith')!.active;
  const near: Vec3 = [CHEST[0] + 3, CHEST[1], CHEST[2]];
  for (const v of g.s.vehicles) if (v !== car && flat(v.position, FORGE.at) < 30) v.health = 1e9;
  car.position = [FORGE.at[0] + 8, FORGE.at[1], FORGE.at[2] - 8]; car.speed = 0;
  stand(g, near, 1); assert.ok(!chest(), 'nothing is broken, and he may repair it');
  shoot(g, FORGE.at, 9); stand(g, near, 3);
  assert.ok(g.s.told.some((t) => t.id === 'life/smith/spoiled'), 'he goes on hammering');
  car.health = 80; stand(g, near, 0.2); assert.ok(chest());
  press(g, 'life/smith');
  assert.equal(g.s.vehicles.find((v) => v.tag === 'blue')!.health, 280);
  stand(g, near, 0.2); assert.ok(!chest(), 'it is empty');
});

const where = (g: Game, id: string) => g.s.props.find((p) => p.id === id)!.position;
test('mare: she runs beside whoever drives, keeps off the road, and stands when you do', () => {
  const g = start(), home = [...where(g, 'life/mare')];
  stand(g, [home[0] + 30, home[1], home[2]], 5);
  assert.ok(flat(where(g, 'life/mare'), home) < 1.5, 'she runs from nobody');
  let level_ = 0, was = where(g, 'life/mare');
  const e = drive(g, 548, 640, 16, { each: (g) => {
    const m = where(g, 'life/mare'), car = g.s.vehicles.find((v) => v.tag === 'blue')!, i = nearest(river, m[0], m[2]);
    assert.ok(Math.hypot(river.x[i] - m[0], river.z[i] - m[2]) > 7.5, 'she is on the street');
    assert.ok(flat(m, was) < 0.8, `she jumps ${flat(m, was)}`);
    assert.ok(Math.abs(m[1] - g.world.groundHeight(m[0], m[2], m[1] + 0.6)) < 0.05, 'she floats');
    if (flat(m, car.position) < 18) level_++;
    was = [...m];
  } });
  assert.equal(said(e, 'life/mare/runs'), 1);
  assert.ok(level_ > 120, `only ${level_ / 30} s beside you`);
  same(g, (g) => drive(g, 640, 700, 16), 'the mare');
  const end = g.s.told.find((t) => t.id === 'life/mare/stands');
  assert.ok(end, 'she never stops');
  const last = nearest(river, where(g, 'life/mare')[0], where(g, 'life/mare')[2]);
  assert.ok(last <= LAWN.to + 2, 'she runs into the wagon');
  // Her saddlebag, and only once.
  g.s.pickups.length = 0;
  press(g, 'life/mare');
  assert.ok(told(g, 'life/mare/used'));
  assert.ok(!g.s.props.find((p) => p.id === 'life/mare')!.active);
});

test('mare: you stop and she stops, you shoot and she is gone', () => {
  const g = start();
  drive(g, 552, 600, 16);
  const at = nearest(river, where(g, 'life/mare')[0], where(g, 'life/mare')[2]);
  assert.ok(at > 590 && at < 625, `she is at ${at}`);
  stand(g, [river.x[600], -37, river.z[600]], 6);
  const rest = [...where(g, 'life/mare')];
  stand(g, [river.x[600], -37, river.z[600]], 3);
  assert.ok(flat(where(g, 'life/mare'), rest) < 0.1, 'she runs without you');
  shoot(g, where(g, 'life/mare') as Vec3, 9);
  stand(g, [river.x[640], -37, river.z[640]], 16);
  assert.ok(told(g, 'life/mare/spoiled') && nearest(river, where(g, 'life/mare')[0], where(g, 'life/mare')[2]) >= LAWN.to - 2, 'she is not gone');
});

test('drum: up the slope, down again, and nothing jumps in the picture either', () => {
  const none = () => Infinity;
  let last = rolling(none, 0), top = 0, low = 1;
  for (let t = 0; t < 2 * ROUND.drum; t += 1 / 30) { const s = rolling(none, t); assert.ok(Math.abs(s.u - last.u) < 0.012 && Math.abs(s.they - last.they) < 0.012, `at ${t}: ${last.u} to ${s.u}, ${last.they} to ${s.they}`); top = Math.max(top, s.u); if (t > 1) low = Math.min(low, s.u); last = s; }
  assert.ok(top === 1 && low === 0);
  const g = start(), e = stand(g, slope(0.5, 12), 97);
  assert.ok(said(e, 'life/drum/rolls') >= 2, 'nobody hears it');
  assert.equal(g.s.told.filter((t) => t.id.startsWith('life/drum/slips')).length, 0);
});

test('drum: you go past and they let go; four hands more and it is up there', () => {
  const g = start();
  // Until it is half way up.
  while (rolling(() => Infinity, g.s.time / 30).u < 0.5 || rolling(() => Infinity, g.s.time / 30).does !== 'push') stand(g, AWAY, 0.1);
  const e = drive(g, 834, 872, 20);
  const slips = e.filter((x) => x.type === 'mission' && x.phase.startsWith('life/drum/slips/'));
  assert.equal(slips.length, 1);
  assert.equal(said(e, 'life/drum/rolls'), 1);
  same(g, (g) => stand(g, slope(0.3, 9), 12), 'the drum');
  // Use it where it is now, and hold on.
  let n = 0;
  for (let i = 0; i < 40 && !g.s.told.some((t) => t.id.startsWith('life/drum/helped')); i++) { const p = where(g, 'life/drum'); g.s.players[0].health = 60; stand(g, [p[0] + 1, p[1], p[2] + 0.6], 0.3, { buttons: Button.use }); n += 0.3; }
  assert.ok(n > 3 && n < 9, `it took ${n} s`);
  assert.ok(g.s.players[0].health >= 80);
  const later = stand(g, slope(0.5, 12), 40);
  assert.ok(said(later, 'life/drum/beats') >= 3, 'they do not play');
  assert.equal(said(later, 'life/drum/rolls'), 0);
  assert.match(drawn(g).get('life/drum')!, /"drum"/);
});

test('drum: a shot, and a car', () => {
  let g = start();
  while (rolling(() => Infinity, g.s.time / 30).u < 0.5) stand(g, AWAY, 0.1);
  shoot(g, slope(0.5), 10);
  assert.ok(told(g, 'life/drum/ducks') && g.s.told.some((t) => t.id.startsWith('life/drum/slips/')));
  stand(g, slope(0.5, 12), 1);
  assert.match(drawn(g).get('life/student0')!, /cower/);
  g = start();
  while (rolling(() => Infinity, g.s.time / 30).u < 0.5) stand(g, AWAY, 0.1);
  drive(g, 838, 860, 15, { side: -9.6 });
  assert.ok(told(g, 'life/drum/hit'));
  assert.ok(!g.s.props.find((p) => p.id === 'life/drum')!.active);
  stand(g, slope(0.5, 12), 3); const lies = drawn(g).get('life/drum'); stand(g, slope(0.5, 12), 20);
  assert.equal(drawn(g).get('life/drum'), lies, 'it still moves');
});

test('joust: it chirps by itself, wakes up when you pass, is quiet for whoever turns it off, and dies when shot', () => {
  let g = start();
  assert.equal(said(stand(g, [WON.at[0] + 20, WON.at[1], WON.at[2]], 41), 'life/joust/chirps'), 1);
  assert.equal(said(drive(g, 1165, 1205, 20), 'life/joust/alarm'), 1);
  same(g, (g) => stand(g, [WON.at[0] + 20, WON.at[1], WON.at[2]], 12), 'the alarm');
  g.s.pickups.length = 0;
  press(g, 'life/joust');
  assert.ok(told(g, 'life/joust/used'));
  assert.equal(said(stand(g, WON.at, 45), 'life/joust/chirps'), 0);
  g = start();
  shoot(g, WON.at, 4);
  assert.ok(told(g, 'life/joust/shot'));
  stand(g, [WON.at[0] + 10, WON.at[1], WON.at[2]], 1);
  assert.equal(said(stand(g, [WON.at[0] + 10, WON.at[1], WON.at[2]], 45), 'life/joust/chirps'), 0);
  for (let i = 0; i < 30; i++) { stand(g, [WON.at[0] + 10, WON.at[1], WON.at[2]], 0.05); assert.ok(!drawn(g).has('life/hazard0')); }
});

test('kite: it lifts him, a car lifts him higher, two can hold it, and once it is free it comes down on Holland Street', () => {
  const none = () => Infinity;
  assert.ok(Math.abs(lifted(none, 18.5) - 1.1) < 0.01 && lifted(none, 5) === 0);
  let g = start(), high = 0;
  const near_: Vec3 = [KITE[0] + 12, KITE[1], KITE[2] + 6];
  let e = stand(g, near_, 38, { each: (g) => { const [he] = living(g, 'life/kite'); high = Math.max(high, he.y - g.world.groundHeight(he.x, he.z, 22)); } });
  assert.ok(high > 1 && high < 1.3, `${high} m`);
  assert.equal(said(e, 'life/kite/lifts'), 1);
  same(g, (g) => stand(g, near_, 20), 'the kite');
  // The hunt of the mission has found the field by now and hits whoever stands there, so look at that one tick only.
  let healed = 0, was = (g.s.players[0].health = 60);
  e = stand(g, [KITE[0] + 1, KITE[1], KITE[2]], 3, { buttons: Button.use, each: (g) => { const p = g.s.players[0]; healed = Math.max(healed, p.health - was); p.health = was = 60; } });
  assert.equal(said(e, 'life/kite/used'), 1);
  assert.ok(healed >= 20, `${healed}`);
  e = stand(g, near_, 40);
  assert.equal(said(e, 'life/kite/lifts'), 0, 'it still lifts him');
  shoot(g, KITE, 8);
  assert.ok(told(g, 'life/kite/free'));
  const flew = () => JSON.parse(drawn(g).get('life/kite')!)[1] as Vec3;
  let last: Vec3 | undefined;
  stand(g, near_, FLIES + 2, { each: (g) => { const at = flew(); if (last) assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) < 0.9, `the kite jumps from ${last} to ${at}`); last = at; } });
  assert.ok(flat(last!, LANDS) < 0.1 && Math.abs(last![1] - LANDS[1]) < 0.1);
  assert.equal(living(g, 'life/kite').length, 0, 'they stand there for ever');
  g = start(); g.s.next = 'gold';
  const out = track(roads.out);
  e = drive(g, 125, 160, 18, { road: out });
  assert.equal(said(e, 'life/kite/pulls'), 1);
});

test('light: a battery there and a battery back, held for you, and out while somebody shoots', () => {
  const g = start(), by: Vec3 = [DRIVE[0] + 9, DRIVE[1], DRIVE[2] + 6], seen_ = new Set<string>();
  let last: number[] | undefined, dark = 0;
  const e = stand(g, by, 61, { each: (g) => { const d = drawn(g), n = JSON.parse(d.get('life/bearer')!); seen_.add(n[5]); if (last) assert.ok(Math.hypot(n[1][0] - last[0], n[1][2] - last[2]) < 0.12, 'he jumps'); last = n[1]; if (!d.has('life/string')) dark++; } });
  assert.equal(said(e, 'life/light/swaps'), 1);
  assert.ok(seen_.has('carry') && seen_.has('work') && seen_.has('cold'));
  assert.ok(dark > 30 && dark < 75, `${dark / 30} s dark`);
  shoot(g, DRIVE, 6);
  stand(g, by, 1);
  assert.ok(!drawn(g).has('life/string') && /cower/.test(drawn(g).get('life/bearer')!));
  stand(g, by, 13);
  assert.doesNotMatch(drawn(g).get('life/bearer')!, /cower/);
  same(g, (g) => stand(g, by, 9), 'the light');
  // The hunt may hit whoever stands there, in the very same tick as well. So all he has gained and lost in that time, and what the blows took from him given back.
  let healed = 0, was = g.s.players[0].health;
  const blows = stand(g, [DRIVE[0] + 1.6, DRIVE[1], DRIVE[2]], 4, { buttons: Button.use, each: (g) => { const p = g.s.players[0]; healed += p.health - was; p.health = was = 60; } });
  for (const b of blows) if (b.type === 'playerHurt' && b.player === 0) healed += b.amount;
  assert.ok(told(g, 'life/light/used'), 'nobody has carried anything');
  assert.ok(healed >= 20, `${healed}`);
  stand(g, by, 60, { each: (g) => assert.ok(drawn(g).has('life/string'), 'it goes out again') });
});

test('two are faster than one: at the drum, at the kite and at the light', () => {
  const long = (players: number, id: string) => {
    const g = start(players); let n = 0;
    while (!g.s.told.some((t) => t.id === id) && n < 12) { const p = where(g, id); g.s.players.forEach((q) => (q.health = 100)); stand(g, [p[0] + 0.8, p[1], p[2] + 0.4], 0.1, { buttons: Button.use }); n += 0.1; }
    return n;
  };
  for (const id of ['life/drum', 'life/kite', 'life/light']) { const one = long(1, id), two = long(2, id); assert.ok(one < 5 && two < one * 0.75, `${id}: ${one} s and ${two} s`); }
});

test('whoever joins late sees what somebody sees who was there all the time', () => {
  const g = start(2), always = new Timeline();
  let n = 0;
  const look: Each = (g) => { const mine = drawn(g, always, g.events as SimEvent[]); if (++n % 40) return; const late = drawn(g); assert.deepEqual([...late.keys()], [...mine.keys()]); for (const [key, note] of mine) assert.equal(late.get(key), note, `${key} at ${g.s.time}`); };
  stand(g, [METER[0] + 1.6, METER[1], METER[2] - 1.2], 16, { each: look });
  drive(g, 130, 350, 20, { side: -2.4, each: look });
  drive(g, 550, 640, 20, { side: -2.4, each: look });
  drive(g, 830, 880, 20, { side: -2.4, each: look });
  drive(g, 1165, 1200, 20, { side: -2.4, each: look });
  stand(g, [KITE[0] + 20, KITE[1], KITE[2]], 8, { each: look });
  stand(g, [DRIVE[0] + 9, DRIVE[1], DRIVE[2] + 6], 8, { each: look });
  assert.ok(n > 2000, `${n} ticks`);
});

test('the three on the kerb sit from the first picture until the engine runs, whatever they hear', () => {
  const g = start(), { view: v, groups, group } = g.s.army, p = g.s.players[0];
  const crew = () => Array.from({ length: v.count }, (_, i) => i).filter((i) => groups[group[i]] === 'crew');
  for (let t = 0; t < 14 * 30; t++) {
    // He runs up and down beside them, and that is loud.
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: p.yaw + (t % 60 ? 0 : Math.PI), pitch: 0, weaponSlot: 0, buttons: Button.sprint });
    tick(g);
    assert.equal(crew().length, 3);
    for (const i of crew()) assert.ok(v.pose[i] === poses.indexOf('sit') && ANIMS[v.anim[i]] === 'kneel', `man ${i} at ${(t / 30).toFixed(1)} s: ${poses[v.pose[i]]}, ${ANIMS[v.anim[i]]}`);
  }
});
