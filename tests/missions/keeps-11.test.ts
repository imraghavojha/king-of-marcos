import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { Button, type SimEvent } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { HALVES } from '../../content/missions/11-last-mile/places.ts';
import { nearest, THIEF, track } from '../../content/missions/11-last-mile/wheel.ts';
import { IN } from '../../content/missions/11-last-mile/into.ts';
import { at, GAP, moment } from '../../content/missions/11-last-mile/garage.ts';
import { toLocal, toWorld } from '../../src/shared/course.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { newMotion } from '../../src/shared/movement.ts';

// The truck keeps what happens to it, and the lens has an opinion. On an empty plain, without houses.
function start(act: string) {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  for (const v of g.s.vehicles) v.position[1] = 0;
  if (act !== 'load') g.s.next = act;
  return g;
}
function run(g: Game, seconds: number, each: (events: SimEvent[]) => void = () => {}) {
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players[0].health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    each(g.tick().events);
  }
}
const truckOf = (g: Game) => g.s.vehicles.find((v) => v.tag === 'truck')!;
/** You sit in their truck, at that point of their way. */
function riding(from: number) {
  const g = start('load'), t = track(IN);
  run(g, 1);
  g.s.counters.engine = g.s.time;
  g.s.next = 'chase';
  const events: SimEvent[] = [];
  g.s.counters.engine = g.s.time - 30;
  for (let i = 0; i < 40 * 30 && g.s.counters.stolen === undefined; i++) { g.s.next = i ? g.s.next : 'load'; run(g, 1 / 30, (e) => events.push(...e)); }
  run(g, 9);
  const car = truckOf(g), p = g.s.players[0];
  if (p.vehicle !== null) exit(g, p);
  [car.position, car.yaw, car.speed] = [[t.x[from], 0, t.z[from]], Math.atan2(t.x[from] - t.x[from + 1], t.z[from] - t.z[from + 1]), 16];
  g.s.counters['truck/at'] = from;
  p.position = [...car.position];
  assert.ok(enter(g, p));
  return { g, car };
}

test('at every half wagon on their way something of the truck stays behind, each of them once', () => {
  const { g, car } = riding(262), t = track(IN), on = HALVES.map(([x, , z]) => nearest(t, x, z)).filter((n, k) => Math.hypot(t.x[n] - HALVES[k][0], t.z[n] - HALVES[k][2]) < 6 && n > 270), told: string[] = [];
  assert.equal(car.occupants[0], THIEF);
  run(g, 75, (events) => { for (const e of events) if (e.type === 'mission' && e.phase.startsWith('truck/knock/')) told.push(e.phase); });
  assert.ok(on.length >= 3, String(on));
  assert.equal(told.length, on.length, told.join());
  assert.equal(new Set(told).size, told.length);
});

test('the lens never changes its mind twice in four seconds, and lets go of whoever gets out', () => {
  const { g } = riding(262), looks: [number, string][] = [];
  let was = '';
  run(g, 60, () => {
    const gaze = g.world.course!.state.gaze, is = gaze ? `${gaze.wider}/${gaze.back}` : '';
    if (is !== was) looks.push([g.s.time, is]);
    was = is;
  });
  assert.ok(looks.length >= 3, 'it has an opinion at all: ' + JSON.stringify(looks));
  for (let k = 1; k < looks.length; k++) assert.ok(looks[k][0] - looks[k - 1][0] >= 120, JSON.stringify(looks));
  exit(g, g.s.players[0]);
  g.s.players[0].position[0] += 60;
  run(g, 0.2);
  assert.equal(g.world.course!.state.gaze, undefined);
});

test('what comes out of the car park is the truck that went in, and it drives', () => {
  const g = start('garage'), id = truckOf(g).id, many = g.s.vehicles.length;
  // He never turns round, so the house waits for him as long as it waits for anybody.
  run(g, at.stands + 30);
  assert.equal(g.mission.acts![g.s.step].id, 'run');
  const car = truckOf(g);
  assert.equal(car.id, id);
  assert.equal(g.s.vehicles.length, many);
  assert.equal(car.held, undefined);
  assert.ok(!car.throttleLocked && car.health > 200 && car.position[1] > -50);
});

/** The bed as one sees it: half its width, its back, its floor and its boards. */
const DRAWN = { half: 0.98, back: 2.98, floor: 0.72, rail: 1.13 };
const SIDES = [[1, 0], [-1, 0], [0, 1]] as const, WAYS = [0, Button.sprint, Button.jump];
/** Straight over one of the three open sides of the bed. */
function over(g: Game, side: number, way: number, tick: number) {
  const p = g.s.players[0], { r } = g.world.course!.pose(g.world.course!.piece('bed'), g.s.time), [x, z] = SIDES[side], X = r[0] * x + r[6] * z, Z = r[2] * x + r[8] * z;
  p.health = 100;
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(-X, -Z), pitch: 0, weaponSlot: 0, buttons: WAYS[way] === Button.jump ? (tick % 12 === 2 ? Button.jump : 0) : WAYS[way] });
  const { events } = g.tick();
  return { events, at: toLocal(g.world.course!.pose(g.world.course!.piece('bed'), g.s.time), p.position) };
}
test('while the truck drives nobody goes over the side of its bed, and nobody stands on anything but its floor', () => {
  const g = start('garage'), k = g.world.course!, p = g.s.players[0], bed = k.piece('bed'), wrong: string[] = [];
  // It starts a moment after the act has begun, and then they stand on it.
  for (let i = 0; i < 600 && !(k.state.starts[bed] && g.s.time > k.state.starts[bed] + 12); i++) run(g, 1 / 30);
  let still = 0, cases = 0;
  for (let i = 0; g.s.time - k.state.starts[bed] < (at.lip - 1.3) * 30; i++) {
    const n = Math.floor(i / 34) % 9, { events, at: q } = over(g, Math.floor(n / 3), n % 3, i % 34), told = JSON.stringify({ n, i, q: q.map((v) => +v.toFixed(2)), stance: p.stance });
    cases = Math.max(cases, i / 34);
    if (events.some((e) => e.type === 'brought')) wrong.push('put back: ' + told);
    if (Math.abs(q[0]) > DRAWN.half || q[2] > DRAWN.back) wrong.push('over the side: ' + told);
    still = Math.abs(p.velocity[1]) < 0.2 && p.stance !== 'air' ? still + 1 : 0;
    if (still > 5 && q[1] > DRAWN.floor + 0.12) wrong.push('on something nobody sees: ' + told);
  }
  assert.equal(wrong.length, 0, `${wrong.length}: ${wrong.slice(0, 12).join('\n')}`);
  assert.ok(cases >= 9, String(cases));
});
test('once the truck stands he gets over its boards as high as they are drawn, and never stands on air beside them', () => {
  for (const side of [0, 1, 2]) {
    const g = start('garage'), k = g.world.course!, p = g.s.players[0], [truck, bed, sides] = ['truck', 'bed', 'sides'].map((id) => k.piece(id));
    run(g, 0.3);
    for (let i = 0; i < 300 && !k.state.starts[truck]; i++) run(g, 1 / 30);
    run(g, 1);
    // The ride is over at once.
    for (const i of [truck, bed, sides]) k.state.starts[i] = g.s.time - Math.ceil(at.stands * 30) - 1;
    run(g, 0.2);
    let out = 0;
    for (const way of [0, 1, 2]) {
      delete p.stunt;
      p.position = toWorld(k.pose(bed, g.s.time), [0, DRAWN.floor + 0.01, 1.75]);
      p.velocity = [0, 0, 0]; p.motion = newMotion(); p.stance = 'stand'; p.vehicle = null;
      let still = 0, high = 0, last = [0, 0, 0];
      for (let i = 0; i < 42; i++) {
        const { at: q } = over(g, side, way, i), told = JSON.stringify({ side, way, i, q, stance: p.stance });
        high = Math.max(high, q[1]); last = q;
        still = Math.abs(p.velocity[1]) < 0.2 && p.stance === 'stand' ? still + 1 : 0;
        if (still > 3) assert.ok(q[1] < DRAWN.rail + 0.06 && (q[1] < DRAWN.floor + 0.12 || q[2] < DRAWN.back + 0.05 && Math.abs(q[0]) < DRAWN.half + 0.05), 'on air: ' + told);
      }
      if (WAYS[way] !== Button.jump) assert.ok(high < DRAWN.rail + 0.06, `higher than the boards without a jump: ${side} ${way} ${high}`);
      out += +(Math.abs(last[0]) > DRAWN.half || last[2] > DRAWN.back);
    }
    assert.ok(out > 0, 'and he gets off: ' + side);
  }
});

test('the car park falls when he has looked at it, storey after storey from the top, and it does not wait for ever', () => {
  const went = (yaw: number | null) => {
    const g = start('garage'), k = g.world.course!, looks = (p: { position: number[] }) => Math.atan2(p.position[0] - GAP[0], p.position[2] - GAP[2]);
    let stands = 0, falls = 0;
    for (let i = 0; i < (at.stands + 30) * 30 && !falls; i++) {
      const p = g.s.players[0];
      p.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: yaw ?? looks(p), pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      if (!stands && k.state.starts[k.piece('truck')] && g.s.time - k.state.starts[k.piece('truck')] > at.stands * 30) stands = g.s.time;
      if (k.state.starts[k.piece('deck3a')]) falls = g.s.time;
    }
    return { g, k, waits: (falls - stands) / 30 };
  };
  const seen = went(null), blind = went(0);
  assert.ok(seen.waits > 0.5 && seen.waits < 2, String(seen.waits));
  assert.ok(blind.waits > seen.waits && blind.waits < 5, String(blind.waits));
  // How far each deck has come down in its middle, second by second.
  const { k } = seen, low = (id: string, t: number) => { const i = k.piece(id), s = k.state.starts[i], at = (n: number) => toWorld(k.poseAt(i, n), [12.6, 0, 0])[1]; return at(s) - at(s + t * 30); };
  assert.ok(low('deck3a', 0.5) > 0.3 && low('deck3a', 0.5) < 0.8, 'first it sags');
  assert.ok(low('deck3a', 1.7) > 1.5 && low('deck2a', 1.7) < 0.3, 'the roof is on its way and the next one still stands');
  assert.ok(low('deck2a', 2.4) > 1.5 && low('deck1a', 2.4) < 0.3, 'and so on');
  assert.ok(low('deck1a', 3.4) > 2.5, 'to the last');
  // None goes through the one below it.
  for (let t = 0; t < 4.5; t += 0.1) for (const [a, b] of [['deck3a', 'deck2a'], ['deck2a', 'deck1a']]) assert.ok(low(a, t) - low(b, t) < 3.62, `${a} at ${t.toFixed(1)}`);
});

const file = join(import.meta.dirname, '../../assets/built/vegetation/trunks.bin'), there = existsSync(file);
test('he takes their truck over the grass between the trees, whichever way he sways', { skip: !there }, () => {
  const b = readFileSync(file), all: number[][] = [], t = track(IN);
  for (let i = 0; i < b.readUInt32LE(4); i++) { const [x, , z, r] = [0, 1, 2, 3].map((k) => b.readFloatLE(16 + i * 24 + k * 4)); if (r > 0.05) all.push([x, z, r]); }
  for (const from of [940, 960, 972]) {
    const { g, car } = riding(from);
    let fast = 0;
    for (let k = 0; k < 30 * 13; k++) {
      run(g, 1 / 30);
      const [x, , z] = car.position, s = Math.sin(car.yaw), q = Math.cos(car.yaw), { width, length } = handling.pickup;
      fast = Math.max(fast, car.speed);
      for (const [a, c, r] of all) {
        if (Math.abs(a - x) > 9 || Math.abs(c - z) > 9) continue;
        const air = Math.hypot(Math.max(0, Math.abs((a - x) * q - (c - z) * s) - width), Math.max(0, Math.abs((a - x) * s + (c - z) * q) - length)) - r;
        assert.ok(air > 0.2, `from ${from}: ${air.toFixed(2)} m to the trunk at ${a.toFixed(1)}, ${c.toFixed(1)}, point ${nearest(t, x, z)}, ${car.speed.toFixed(0)} m/s`);
      }
    }
    assert.ok(fast > 20, `${fast} m/s is no flight`);
  }
});

test('garage: the bed and the flight grips leave a missing friend on his own road until he actually arrives', () => {
  const g = start('garage'), k = g.world.course!, p = g.s.players[0], bed = k.piece('bed');
  for (let i = 0; i < 600 && !k.state.starts[bed]; i++) run(g, 1 / 30);
  assert.ok(k.state.starts[bed]);
  // Four players, seed 3, tick 5679. The shared arrival waits while the bed is in sight.
  const road: [number, number, number] = [-238.2, -25.5, 536.3];
  for (const ride of [0.1, 1, at.lip, at.lands + 0.4]) {
    for (const id of ['bed', 'truck', 'sides']) k.state.starts[k.piece(id)] = g.s.time - Math.ceil(ride * 30);
    p.position = [...road];
    const first = g.events.length;
    moment(g.runtime);
    assert.deepEqual(p.position, road, 'moved onto the bed at ' + ride);
    assert.equal(p.stunt, undefined, 'given a grip across town');
    assert.ok(!g.events.slice(first).some((e) => e.type === 'brought'));
  }
  for (const id of ['bed', 'truck', 'sides']) k.state.starts[k.piece(id)] = g.s.time - Math.ceil(at.lip * 30);
  p.position = toWorld(k.pose(bed, g.s.time), [0, 0.73, 1.75]);
  moment(g.runtime);
  assert.equal(p.stunt?.kind, 'climb', 'a friend who has arrived must hold on');
});
