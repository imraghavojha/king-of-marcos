import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SnapshotEncoder, SnapshotDecoder, WorldFrame } from '../../src/shared/codec.ts';
import { Game } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { shoot, launch, explode, ignite } from '../../src/sim/combat.ts';
import { bumpParked } from '../../src/sim/parked-combat.ts';
import { parkedForMission, type ParkedFile } from '../../src/shared/parked.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { stepVehicle } from '../../src/shared/vehicle.ts';
import { arena, config, building, wall } from './arenas.ts';
import { later } from './clock.ts';

const frame = { moveY: 1, moveX: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, seq: 1 };
const file = (yaw = Math.PI / 2, flags = 0): ParkedFile => ({
  models: ['midsize00'],
  cars: [[0, 0, 0, yaw, 372, flags]],
});
function game(start: Vec3 = [0, 0, 6], yaw = Math.PI / 2, flags = 0) {
  return new Game(config(), { mission: arena({ start }), parked: file(yaw, flags) });
}
function run(g: Game, n: number) {
  while (n-- > 0) g.tick();
}
test('tier-independent density prefix, stable source ids and overlapping mission areas', () => {
  const f = file();
  f.cars = Array.from({ length: 20 }, (_, i) => [0, i * 200, 0, 0, i, 0]);
  const m = arena({
    areas: {
      goal: { center: [800, 0, 0], radius: 120 },
      also: { center: [762, 0, 0], radius: 15 },
      late: { center: [1800, 0, 0], radius: 50 },
    },
  });
  assert.deepEqual(parkedForMission(f, m), [0, 3, 4, 5]);
  assert.equal(new Game(config(), { mission: m, parked: f }).world.lot?.bodies.size, 4);
});
test('compound rotated cover protects a torso but leaves the air over the hood clear', () => {
  const g = game(),
    w = g.world;
  assert.ok(w.blocked(0, 0, 0, 0.31, 1.75));
  assert.ok(w.covered(0, 1.2, 5, 0, 1.2, -5));
  assert.ok(!w.covered(-1.95, 1.2, 5, -1.95, 1.2, -5));
  assert.ok(w.covered(-1.95, 0.75, 5, -1.95, 0.75, -5));
  assert.ok(!w.covered(0, 1.6, 5, 0, 1.6, -5));
  g.runtime.act({ spawn: { at: [0, 0, -2], unit: 'levy' } });
  shoot(g, 'fiftyCal', [0, 1.2, 6], [0, 0, -1]);
  assert.equal(g.s.army.hp[0], 80);
  assert.ok(g.s.parked[0].health < 100);
  assert.ok(g.events.some((e) => e.type === 'impact' && e.surface === 'metal'));
});
test('arrows and explosions respect parked cover and nearer masonry wins', () => {
  const g = game([0, 0, -2]);
  launch(g, 'bolt', [0, 1.15, 2], [0, 0, -60], true, 34, 0);
  run(g, 3);
  assert.equal(g.s.players[0].health, 100);
  assert.ok(g.s.parked[0].health < 100);
  explode(g, [0, 1, 2.5], 6, 'grenade', 100);
  assert.equal(g.s.players[0].health, 100);
  const g2 = new Game(config(), { mission: arena(), parked: file(), buildings: [building(wall([0, 1, 3]))] });
  shoot(g2, 'pistol', [0, 1, 6], [0, 0, -1]);
  assert.equal(g2.s.parked.length, 0);
});
test('a player vaults the car and the predictor matches through the landing', () => {
  const g = game([0, 0, 1.26]),
    mirror = new World();
  mirror.installParked(file(), g.mission);
  let p = structuredClone(g.s.players[0]),
    peak = 0;
  for (let t = 0; t < 55; t++) {
    const f = { ...frame, buttons: t === 0 ? B.jump : 0 };
    p = stepMovement(p, f, mirror);
    g.input(0, f);
    g.tick();
    peak = Math.max(peak, p.position[1]);
    assert.deepEqual(p.position, g.s.players[0].position);
  }
  assert.ok(peak >= 1.4);
  assert.ok(p.position[2] < -2);
});
test('truck shoves move the collider, replay matches, and corrections reset old rows', () => {
  const g = game([0, 0, 6]);
  g.runtime.act({ vehicle: 'pickup', at: [0, 0, 6] });
  g.input(0, { ...frame, buttons: B.use });
  g.tick();
  // To its door, and sit down.
  for (let t = 0; t < 90 && (g.s.players[0].vehicle === null || g.s.vehicles[0].settles); t++) { g.input(0, { ...frame, moveY: 0 }); g.tick(); }
  const mirror = new World();
  mirror.installParked(file(), g.mission);
  const baseline = g.save();
  for (let t = 0; t < 45; t++) {
    const expected = stepVehicle(g.s.vehicles[0], frame, mirror);
    g.input(0, frame);
    const { snapshot } = g.tick();
    // The engine solves in another order when it has another past: a hair, and less than one step on the wire.
    snapshot.vehicles[0].position.forEach((v, k) => assert.ok(Math.abs(v - expected.position[k]) < 1e-3));
    mirror.syncParked(snapshot.parked!);
  }
  assert.ok(g.s.parked[0].z < -1);
  const save = g.save();
  run(g, 30);
  const end = structuredClone(g.s.parked);
  g.restore(save);
  run(g, 30);
  assert.deepEqual(g.s.parked, end);
  g.restore(baseline);
  mirror.syncParked([]);
  assert.equal(mirror.lot!.bodies.get(0)!.state.z, 0);
  assert.equal(g.world.lot!.bodies.get(0)!.state.z, 0);
});
test('a parked car that is shoved slantwise against a wall slides along it and never goes in', () => {
  const g = new Game(config(), { mission: arena({ start: [0, 0, 12] }), parked: file(0), buildings: [building(wall([0, 1.5, -5.2], [12, 3, 0.2]))] });
  bumpParked(g, 0, 7, -12, 25);
  let turned = 0;
  for (let i = 0; i < 90; i++) {
    g.tick();
    const p = g.s.parked[0], body = g.world.lot!.bodies.get(0)!;
    turned = Math.max(turned, Math.abs(p.yaw));
    for (const h of body.hulls) for (const x of [-h.width, h.width]) for (const z of [h.front, h.back]) {
      const at = p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw);
      assert.ok(at > -5.1 - 0.02, `${i}: a corner is ${(-5.1 - at).toFixed(3)} m in the wall`);
    }
  }
  const p = g.s.parked[0];
  assert.ok(p.x > 1.5, `it stuck after ${p.x.toFixed(2)} m`);
  assert.equal(g.s.shoves.size, 0);
});
test('a burning car warns, explodes once, hurts exposed people and leaves solid cover', () => {
  const g = game([0, 0, 3]);
  ignite(g, [0, 0.3, 1.2]);
  run(g, 10);
  assert.ok(g.s.parked[0].burn > 0);
  g.s.fires.length = 0;
  const save = g.save();
  let blasts = 0;
  for (let i = 0; i < 100; i++) if (g.tick().events.some((e) => e.type === 'explosion')) blasts++;
  assert.equal(blasts, 1);
  assert.equal(g.s.parked[0].health, 0);
  assert.ok(g.s.players[0].health < 100);
  assert.ok(g.world.blocked(0, 0, 0, 0.31, 1.75));
  g.restore(save);
  assert.ok(g.s.parked[0].burn > 0);
  run(g, 80);
  assert.equal(g.s.parked[0].health, 0);
});
test('a burnt row stays spent. A shove across a cell seam removes its former cover', () => {
  const g = game([0, 0, 9], 0, 8);
  shoot(g, 'carbine', [0, 1, 5], [0, 0, -1]);
  assert.equal(g.s.parked.length, 0);
  bumpParked(g, 0, 46, 0, 25);
  run(g, 90);
  assert.equal(g.s.parked[0].burn, 0);
  assert.ok(!g.world.blocked(0, 0, 0, 0.31, 1.7));
  assert.ok(g.world.blocked(g.s.parked[0].x, 0, 0, 0.31, 1.7));
});
test('an ordinary rank routes around the bumper and a penitent charges across the roof', () => {
  for (const unit of ['levy', 'penitent'] as const) {
    const g = game();
    g.runtime.act({ spawn: { unit, at: [0, 0, -4] } });
    let side = 0,
      top = 0;
    for (let i = 0; i < later(170); i++) {
      g.tick();
      const b = g.s.army.view;
      side = Math.max(side, Math.abs(b.x[0]));
      top = Math.max(top, b.y[0]);
    }
    if (unit === 'levy') {
      assert.ok(side > 2);
      assert.equal(top, 0);
    } else assert.ok(top > 1.2);
    assert.ok(g.s.army.view.z[0] > 2);
  }
});
test('a reloading marksman ducks behind a car and leaves cover to shoot', () => {
  const g = game([0, 0, 12]);
  g.runtime.act({ spawn: { unit: 'crossbowman', at: [0, 0, -3] } });
  const a = g.s.army;
  a.delay[0] = 90;
  run(g, 40);
  assert.ok(a.carUntil[0] > g.s.time);
  assert.ok(a.view.z[0] > -2);
  run(g, 60);
  assert.ok(a.carUntil[0] <= g.s.time);
});
test('looking around at an ambush does not spend its timer or trigger the wave', () => {
  const g = new Game(config(), {
    mission: arena({
      objectives: [
        {
          id: 'Look around',
          kind: 'script',
          holdForInput: true,
          triggers: [{ after: 1, actions: [{ goto: 'complete' }] }],
        },
      ],
      setup: [{ spawn: { unit: 'levy', at: [0, 0, -4] } }],
    }),
  });
  g.input(0, { ...frame, moveY: 0, yaw: 2 });
  run(g, 1800);
  assert.equal(g.s.players[0].health, 100);
  assert.equal(g.runtime.elapsed, 0);
  g.input(0, frame);
  run(g, 30);
  assert.equal(g.s.objective, null);
});
test('blocked solo approach highlights the ladder without moving the authored finish', () => {
  const g = new Game(config(), {
    mission: arena({
      areas: { roof: { center: [0, 5, -3], radius: 1, height: 1 } },
      ladders: [{ foot: [3, 0, 0], height: 5 }],
      objectives: [{ id: 'up', kind: 'reach', area: 'roof' }],
    }),
    buildings: [building(wall([0, 1, -1], [1, 1, 0.1]))],
  });
  g.input(0, frame);
  run(g, 110);
  assert.deepEqual(g.tick().snapshot.objective?.target, [3, 0, 0]);
  assert.deepEqual(g.s.objective?.target, [0, 5, -3]);
});
test('building panels can be reordered without changing car identity or obstruction', () => {
  const a = wall([-10, 1, -10]),
    b = wall([16, 1, -5]);
  const make = (reversed: boolean) =>
    new Game(config(), {
      mission: arena({ start: [0, 0, 6] }),
      parked: file(),
      buildings: [reversed ? building(b, a) : building(a, b)],
    });
  const x = make(false),
    y = make(true);
  for (const g of [x, y]) shoot(g, 'carbine', [0, 1, 4], [0, 0, -1]);
  assert.deepEqual(x.s.parked, y.s.parked);
  assert.equal(x.s.parked.length, 1);
});
test('joining and resyncing transmit the moved pose, including after a dropped packet', () => {
  const g = game(),
    mirror = new World(),
    encoder = new SnapshotEncoder(4),
    decoder = new SnapshotDecoder(4),
    packet = new WorldFrame();
  mirror.installParked(file(), g.mission);
  const save = g.save();
  bumpParked(g, 0, 4, -6, 12);
  for (let t = 0; t < 22; t++) {
    const { snapshot } = g.tick();
    packet.update(snapshot);
    const bytes = encoder.encode(packet, {
      tolerance: new Float32Array(0),
      budget: 8192,
      events: [],
      ref: [0, 0, 0],
      stamp: t,
      echo: { stamp: t, held: 0 },
    });
    if (t === 4) continue;
    const received = decoder.decode(bytes)!;
    encoder.acknowledge(decoder.ack!);
    mirror.syncParked(received.world.parked ?? []);
    // The wire carries millimetres.
    const there = mirror.lot!.bodies.get(0)!.state,
      here = g.world.lot!.bodies.get(0)!.state;
    for (const key of ['x', 'y', 'z', 'yaw', 'health', 'burn'] as const) assert.ok(Math.abs(there[key] - here[key]) <= 0.0006, key);
    if (t === 16) g.restore(save);
  }
});
