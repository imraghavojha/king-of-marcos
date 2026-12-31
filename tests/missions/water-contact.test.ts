import assert from 'node:assert/strict';
import test from 'node:test';
import type { Game } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { looks } from '../fixtures/looks.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { MEN } from '../../content/missions/07-high-water/bed.ts';
import { down, inBed } from '../../content/missions/07-high-water/places.ts';
import { crew, DECK, spots } from '../../content/missions/07-high-water/lakeside.ts';
import { slot, where } from '../../content/missions/07-high-water/lake.ts';
import { berth, LONG } from '../../content/missions/07-high-water/pontoon.ts';
import { pull } from '../../content/missions/07-high-water/dam.ts';
import { part, things } from '../../content/missions/07-high-water/lanes.ts';

// docs/CONTACT.md in mission 7: nobody stands in the bus, climbs a wagon in one step, or is in the boat all at once.
const level = await levelFor('07-high-water');
const start = (act: string) => new Session({ mission: '07-high-water', seed: 5, act, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
function run(g: Game, seconds: number, each: () => void, at?: Vec3, buttons = 0, /** The prop he looks at: the key takes what one looks at. */ look?: string) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const p = g.s.players[0];
    p.health = 100;
    if (at) { p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]]; p.velocity = [0, 0, 0]; }
    const to = look && g.s.props.find((q) => q.id === look)!.position;
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...(!to && buttons & Button.use ? looks(g, p) : { yaw: to ? Math.atan2(p.position[0] - to[0], p.position[2] - to[2]) : 0, pitch: 0 }), weaponSlot: 0, buttons });
    events.push(...g.tick().events);
    each();
  }
  return events;
}

test('the bus in the bed: the files part around it, nobody stands in it and nobody climbs it in one step', () => {
  const g = start('drum'), a = g.s.army, v = a.view, bus = g.s.vehicles.find((o) => o.tag === 'gate')!, s = 34, d = down(s), at = inBed(s, -2.6), yaw = Math.atan2(-d.dx, -d.dz);
  const hold = () => { bus.position = [at[0], g.world.groundHeight(at[0], at[2], -43, true), at[2]]; bus.yaw = yaw; bus.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; bus.velocity = [0, 0, 0]; bus.speed = 0; };
  const long = new Map<number, number>(), was = new Float32Array(MEN);
  let worst = 0, climbs = 0;
  hold();
  run(g, 1, hold, [464.2, -43.8, 47.4]);
  for (let i = 0; i < MEN; i++) was[i] = v.y[i];
  run(g, 30, () => {
    hold();
    for (let i = 0; i < MEN; i++) {
      if (a.hp[i] > 0 && v.pose[i] === 8 && !a.vy[i]) {
        const n = withinVehicle(bus, v.x[i], v.z[i], 0) && v.y[i] < bus.position[1] + 2 ? (long.get(i) ?? 0) + 1 : 0;
        long.set(i, n);
        worst = Math.max(worst, n);
        if (v.y[i] - was[i] > 0.5) climbs++;
      }
      was[i] = v.y[i];
    }
  }, [464.2, -43.8, 47.4]);
  assert.ok(worst < 15, `somebody stood in the bus for ${(worst / 30).toFixed(1)} s`);
  assert.equal(climbs, 0, 'up on something in one step');
});
test('somebody drives the bus slowly into them: they go out of its way, a step at a time', () => {
  const g = start('drum'), a = g.s.army, v = a.view, p = g.s.players[0], bus = g.s.vehicles.find((o) => o.tag === 'gate')!, slow = 0.8, long = new Map<number, number>(), was = new Float32Array(MEN * 2);
  // In the middle of them, and clear of the war wagon: at the beginning of this act the first of them is still fifty metres from the dam.
  let s = 80, worst = 0, most = 0, met = 0;
  const drive = () => {
    const d = down(s), at = inBed(s, -2.6), yaw = Math.atan2(-d.dx, -d.dz);
    s -= slow / 30;
    bus.position = [at[0], g.world.groundHeight(at[0], at[2], -43, true), at[2]]; bus.yaw = yaw; bus.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; bus.velocity = [-d.dx * slow, 0, -d.dz * slow]; bus.speed = slow;
    // A driven car remembers its place in its chassis too.
    delete bus.chassis;
    bus.occupants = [p.id]; p.vehicle = bus.id;
  };
  // At the drum the pin it pulled is long out. With the chain still on it, it was back at the dam in every tick, for everybody but this test.
  pull(ctx(g), 'wedge1');
  drive();
  // The first second they find room: he was put down among them.
  run(g, 1.5, drive);
  for (let i = 0; i < MEN; i++) { was[2 * i] = v.x[i]; was[2 * i + 1] = v.z[i]; }
  run(g, 12, () => {
    drive();
    for (let i = 0; i < MEN; i++) {
      if (a.hp[i] > 0 && v.pose[i] === 8 && !a.vy[i] && !a.stun[i]) {
        const n = withinVehicle(bus, v.x[i], v.z[i], 0) && v.y[i] < bus.position[1] + 2 ? (long.get(i) ?? 0) + 1 : 0;
        long.set(i, n);
        if (withinVehicle(bus, v.x[i], v.z[i], 0.6)) met++;
        worst = Math.max(worst, n);
        most = Math.max(most, Math.hypot(v.x[i] - was[2 * i], v.z[i] - was[2 * i + 1]));
      }
      was[2 * i] = v.x[i]; was[2 * i + 1] = v.z[i];
    }
  });
  assert.ok(met > 30, `it met nobody (${met})`);
  assert.ok(worst < 15, `somebody was in the bus for ${(worst / 30).toFixed(1)} s`);
  assert.ok(most < 0.6, `${most.toFixed(2)} m in one tick`);
});
test('six files past a thing: in their order, beside it, and none in another', () => {
  const g = start('drum'), list = [{ ...things(g)[0], a: -3.2, b: -0.6 }], row = [-2.05, -1.23, -0.41, 0.41, 1.23, 2.05];
  part(list, 57, 6.5, row);
  row.forEach((x, k) => { assert.ok(x < -3.5 || x > -0.3, `${x} is in it`); if (k) assert.ok(x - row[k - 1] > 0.4, `${row}`); });
});
test('into the boat over the rail and not all at once', () => {
  const g = start('lake'), v = g.s.army.view, spot = spots.find((s) => s.id === 'table')!, p = g.s.players[0];
  run(g, 1, () => {});
  const b = g.s.vehicles.find((o) => o.kind === 'glassBoat')!;
  const moor = () => { const [x, , z] = where(ctx(g), spot); b.position = [x + 2.6, -39.6, z + 1.4]; b.velocity = [0, 0, 0]; b.speed = 0; b.occupants.length = 0; };
  moor(); p.vehicle = null; p.stance = 'stand'; p.deck = b.id; p.position = [b.position[0], b.position[1] + 0.5, b.position[2] - 0.6];
  const k = slot(ctx(g), crew.findIndex((m) => m.spot === 'table'));
  let was: Vec3 | null = null, most = 0;
  const events = run(g, 16, () => { moor(); const now: Vec3 = [v.x[k], v.y[k], v.z[k]]; if (was) most = Math.max(most, Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2])); was = now; }, undefined, Button.use, 'save/table');
  assert.ok(events.some((e) => e.type === 'mission' && e.phase === 'lake/aboard/table'), 'he is not aboard');
  assert.ok(most < 0.6, `${most.toFixed(2)} m in one tick`);
});
test('their pontoon does not turn round at the end of the way', () => {
  for (let s = LONG - 8; s < LONG + 12; s += 0.25) { const p = berth(s), q = berth(s + 0.25), turn = Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw)); assert.ok(Math.abs(turn) < 0.2 && Math.hypot(p.x - q.x, p.z - q.z) < 0.6, `at ${s.toFixed(1)} of ${LONG.toFixed(1)}`); }
});
test('the men on the timber bridge stand on its planks', () => {
  const g = start('tide'), a = g.s.army, v = a.view;
  run(g, 3, () => {});
  const men = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'holdouts');
  assert.ok(men.length >= 12, `${men.length}`);
  for (const i of men) assert.ok(Math.abs(v.y[i] - g.world.groundHeight(v.x[i], v.z[i], DECK.y + 0.5)) < 0.1, `${v.y[i] - g.world.groundHeight(v.x[i], v.z[i], DECK.y + 0.5)} above them`);
});
test('the men of the lake are put there once, and not in every tick', () => {
  for (const act of ['water', 'lake', 'tide']) {
    const g = start(act), a = g.s.army;
    run(g, 3, () => {});
    const n = [...Array(a.view.count).keys()].filter((i) => a.groups[a.group[i]] === 'lake').length;
    assert.ok(n <= crew.length && (act === 'water' || n > 0), `${act}: ${n} of ${crew.length}`);
  }
});

test('west bank of the dam: a shoulder catches the bridge before the head is under it', () => {
  const w = start('dam').world, course = w.course!;
  for (const [x, y, z] of [[451.93, -41.75, 39.61], [454.01, -42.07, 37.97], [455.76, -42.66, 37.48], [455.68, -42.63, 34.24]]) {
    assert.ok(course.overlap(x, y, z, 0.31, 1.75) > 0.03, 'shoulder at ' + [x, z]);
    assert.ok(w.blocked(x, y, z, 0.31, 1.75));
    assert.equal(course.overlap(x, y, z, 0.31, 1.75, true), 0, 'camera sees the original ground');
    assert.equal(course.top(x, z, -39), -Infinity, 'no second floor');
  }
  for (const [x, y] of [[453.03, -41.88], [453.07, -41.89]]) {
    assert.ok(course.overlap(x, y, 37.95, 0.31, 1.29) > 0.03, 'crouching at the road lip');
    assert.equal(course.overlap(x, y, 38.35, 0.31, 1.29), 0, 'room to turn back');
  }
  for (const [x, y, z] of [[452, -41.7, 38.8], [454, -40.48, 40.43], [454, -40.48, 34.3], [464, -43.8, 37]]) {
    assert.equal(course.overlap(x, y, z, 0.31, 1.75), 0, 'free at ' + [x, z]);
  }
});

test('both low bridges stop a standing or crouching player at every obstructed deck and girder edge', () => {
  const w = start('dam').world, ground = w.ground!, course = w.course!;
  // The actual deck and girder rectangles are independent of the added body checks.
  const solids = new Set<number>(), r = 0.31;
  for (let x = 448; x <= 460; x += 2) for (let z = 22; z <= 42; z += 2)
    for (const p of ground.nearby(x, z)) if (ground.solids[p + 13] === 0 || ground.solids[p + 13] === 8) solids.add(p);
  const a = ground.solids;
  let short = 0, tall = 0;
  for (const p of solids) for (let i = 0; i < 4; i++) {
    const u = p + 3 * i, v = p + 3 * ((i + 1) % 4);
    const steps = Math.ceil(Math.hypot(a[u] - a[v], a[u + 2] - a[v + 2]) / 0.04);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, x = a[u] + t * (a[v] - a[u]), z = a[u + 2] + t * (a[v + 2] - a[u + 2]);
      if (x < 448.7 || x > 459.5 || z < 22.5 || z > 42) continue;
      const y = ground.terrainHeight(x, z), top = a[u + 1] + t * (a[v + 1] - a[u + 1]), gap = top - a[p + 12] - y;
      for (const h of [1.29, 1.75]) {
        if (top <= y + 0.39 || gap >= h) continue;
        const depth = course.overlap(x, y, z, r, h);
        assert.ok(depth > 0.03, `missed solid ${p / 16} at ${x}, ${z} for height ${h}`);
        if (h === 1.29) short++; else tall++;
      }
    }
  }
  assert.ok(short > 8000 && tall > 10000, 'sampled both bridges on the west bank');
  // A player can pass between the spans and under both of them in deep water.
  for (let x = 449; x <= 458; x += 0.1) {
    const z = 38.72 - (x - 454) * 0.096;
    for (const h of [1.29, 1.75]) assert.equal(course.overlap(x, ground.terrainHeight(x, z), z, r, h), 0);
  }
  for (let z = 23; z <= 42; z += 0.1)
    for (const h of [1.29, 1.75]) assert.equal(course.overlap(460, ground.terrainHeight(460, z), z, r, h), 0);
});
