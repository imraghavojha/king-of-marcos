import { car as tyres } from '../../src/shared/car.ts';
import { CARS } from '../../src/shared/car-specs.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { Button as B, type InputFrame } from '../../src/shared/types.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { handling, stepVehicle, vehicleHeight } from '../../src/shared/vehicle.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import { arena, building, config, wall } from './arenas.ts';
import { later } from './clock.ts';

const frame: InputFrame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, seq: 1, buttons: 0, weaponSlot: 0 };
function run(g: Game, n: number) {
  while (n-- > 0) g.tick();
}
test('shared overlap recovery is deterministic, short and independent of the caller', () => {
  const g = new Game(config(), { buildings: [building(wall([0, 1.5, 0], [3, 1.5, 0.11], { yaw: 0.42 }))] });
  const p = g.s.players[0];
  p.position = [0.02, 0, 0.05];
  const before = structuredClone(p);
  // He is eased out by less than 4 cm in a tick and no longer in one jump (movement.ts, SQUIRMS): this way is out in ten.
  for (let t = 0; t < 12; t++) {
    const [x, , z] = p.position, predicted = stepMovement(p, frame, g.world);
    if (!t) assert.deepEqual(p, before);
    g.input(0, frame);
    g.tick();
    assert.deepEqual(p, predicted);
    assert.ok(Math.hypot(p.position[0] - x, p.position[2] - z) < 0.041, 'no jump');
  }
  assert.ok(!g.world.blocked(...p.position, 0.31, 1.29));
  assert.ok(Math.hypot(p.position[0], p.position[2]) < 0.45);
  assert.ok(p.position[2] > 0);
});
test('a parked truck is solid for host and replay, the side door remains usable', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0], yaw: Math.PI * 0.5 }] }),
  });
  const p = g.s.players[0];
  // Out of its middle he is eased, less than 4 cm in a tick (movement.ts, SQUIRMS), so 1.3 m take a good second.
  run(g, 36);
  assert.ok(Math.abs(p.position[2]) > 1.3);
  assert.ok(g.world.blocked(0, 0, 0, 0.31, 1.75));
  p.position = [0, 0, 0.1];
  for (let t = 0; t < 36; t++) {
    const z = p.position[2], corrected = stepMovement(structuredClone(p), frame, g.world);
    g.input(0, frame);
    g.tick();
    // The host's engine and the replay on a player's own machine may differ by a hair (a millimetre here, as in parking.test.ts), never by a step anybody sees.
    for (const i of [0, 1, 2]) assert.ok(Math.abs(p.position[i] - corrected.position[i]) < 1e-3, `${p.position} and ${corrected.position}`);
    assert.ok(Math.abs(p.position[2] - z) < 0.041, 'no jump');
  }
  assert.ok(Math.abs(p.position[2]) > 1.3);
  g.input(0, { ...frame, buttons: B.use });
  g.tick();
  // He walks to the door and gets in there: a moment, and not a jump into the seat.
  for (let t = 0; t < 60 && p.vehicle === null; t++) { g.input(0, frame); g.tick(); }
  assert.equal(p.vehicle, 0);
});
test('a pedestrian cannot walk through an empty sedan, and lands on the roof from above', () => {
  const g = new Game(config(), { mission: arena({ start: [0, 0, 6], setup: [{ vehicle: 'sedan', at: [0, 0, 0] }] }) });
  const p = g.s.players[0];
  g.input(0, { ...frame, moveY: 1 });
  run(g, 54);
  assert.ok(p.position[2] > handling.sedan.length);
  p.position = [0, 4, 0];
  p.velocity = [0, 0, 0];
  g.input(0, frame);
  run(g, 40);
  assert.ok(Math.abs(p.position[1] - vehicleHeight.sedan) < 1e-3, String(p.position[1]));
});
test('soldiers route around parked vehicles and never enter the chassis', () => {
  const g = new Game(config(), {
    mission: arena({
      start: [0, 0, 5],
      setup: [{ vehicle: 'pickup', at: [0, 0, 0] }, { spawn: { unit: 'levy', at: [0, 0, -5] } }],
    }),
  });
  const b = g.s.army.view;
  for (let t = 0; t < 270; t++) {
    g.tick();
    assert.ok(!g.world.blocked(b.x[0], b.y[0], b.z[0], 0.26, 1.6));
  }
  assert.ok(b.z[0] > 2);
});
test('walk backwards away from the foot and step forward off the top without jumping', () => {
  const g = new Game(config(), { mission: arena({ ladders: [{ foot: [0, 0, 0], height: 2.1 }] }) });
  const p = g.s.players[0];
  g.input(0, { ...frame, moveY: -1 });
  run(g, later(12));
  assert.ok(p.position[2] > (later(1) > 1 ? 0.7 : 1));
  p.position = [0, 0, 0];
  g.input(0, { ...frame, moveY: 1 });
  run(g, 32);
  assert.notEqual(p.motion?.action, 'ladder');
  assert.ok(p.position[2] < -0.6);
});
test('an intact floor intercepts a collapse and warning time survives a checkpoint', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -1], pose: 'guard' } }] }),
    buildings: [
      building(
        wall([4, 3, 0], [0.1, 3, 0.1]),
        wall([0, 3, 0], [3, 0.1, 3], { kind: 'floor' }),
        wall([0, 7, 0], [3, 0.1, 3], { kind: 'roof', mass: 1200, supports: [0] }),
      ),
    ],
  });
  // The levy does not walk out from under it.
  const stay = (n: number) => { while (n-- > 0) { g.s.army.view.z[0] = -1; g.tick(); } };
  g.world.damage(g, 0, 999, [0, 0, 0], [4, 3, 0]);
  assert.ok(g.events.some((e) => e.type === 'collapseWarning' && e.ticks === 45));
  assert.ok(g.events.some((e) => e.type === 'impact' && e.normal[1] === -1 && e.position[1] < 7));
  run(g, 15);
  const save = g.save();
  run(g, 29);
  assert.ok(g.world.hp[2]);
  g.tick();
  assert.equal(g.world.hp[2], 0);
  stay(45);
  assert.equal(g.s.players[0].health, 100);
  assert.equal(g.s.kills, 0);
  g.restore(save);
  g.world.collapse(g, 6, [1]);
  // Thirty ticks of creaking are left, and seven metres take it as long again.
  stay(62);
  assert.equal(g.s.kills, 1);
  assert.equal(g.s.players[0].health, 50);
});
test('ammo on a blade goes to the last gun, or the lowest available supply', () => {
  const g = new Game(config(), { mission: arena({ weapons: ['knife', 'pistol', 'carbine'] }) });
  const k = g.s.kit[0];
  k.spare[2] = 0;
  const pickup = () => {
    g.runtime.act({ reward: 'ammo', at: [0, 0, 0] });
    g.input(0, { ...frame, buttons: B.use });
    g.tick();
  };
  pickup();
  assert.equal(k.spare[2], 3 * WEAPON_STATS.carbine.magazine);
  k.spare[1] = 0;
  g.input(0, { ...frame, weaponSlot: 1 });
  g.tick();
  g.input(0, frame);
  g.tick();
  const n = k.spare[1];
  pickup();
  assert.equal(k.spare[1], n + 3 * WEAPON_STATS.pistol.magazine);
  assert.equal(g.s.players[0].reserve, 4);
});
test('a knife-only player leaves the ammunition in the world', () => {
  const g = new Game(config(), { mission: arena({ weapons: ['knife'], setup: [{ reward: 'ammo', at: [0, 0, 0] }] }) });
  g.input(0, { ...frame, buttons: B.use });
  g.tick();
  assert.equal(g.s.pickups.length, 1);
});
test('all cars reverse slowly with high-speed steering sensitivity', () => {
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus', 'golfCart'] as const) {
    const g = new Game(config(), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] }) });
    let v = stepVehicle(g.s.vehicles[0], null);
    for (let i = 0; i < 160; i++) v = stepVehicle(v, { ...frame, moveY: -1 });
    // A car with tyres (shared/car.ts) goes backwards as fast as its reverse gear lets it.
    assert.ok(v.speed < -2 && v.speed >= -(tyres.on ? CARS[kind]!.back + 0.25 : 4.25), kind);
    if (!tyres.on) { assert.ok(Math.abs(v.yaw) > 0.0001); continue; }
    // Straight back when nobody steers, round when somebody does, and without skidding off sideways.
    assert.ok(Math.abs(v.yaw) < 0.05, `${kind} ${v.yaw}`);
    v = stepVehicle(g.s.vehicles[0], null);
    for (let i = 0; i < 90; i++) { v = stepVehicle(v, { ...frame, moveY: -1, moveX: 1 }); assert.ok(Math.abs(v.slip!) < 0.6 * Math.abs(v.speed) + 0.3, `${kind} skids backwards`); }
    assert.ok(Math.abs(v.yaw) > 0.3, `${kind} ${v.yaw}`);
  }
});
test('early completion waits for everyone, jobs, remaining enemies and scheduled beats', () => {
  const g = new Game(config(3, 2), {
    mission: arena({
      areas: { goal: { center: [0, 0, 0], radius: 2 } },
      objectives: [
        {
          kind: 'script',
          id: 'work',
          area: 'goal',
          seconds: 25,
          readyEarly: { used: ['gate'] },
          triggers: [
            { after: 1, actions: [{ signal: 'last' }] },
            { enter: 'goal', after: 25, actions: [{ goto: 'complete' }] },
          ],
          next: 'complete',
        },
      ],
      props: [{ id: 'gate', at: 'goal', via: 'use', actions: [] }],
      setup: [{ spawn: { unit: 'levy', at: [0, 0, -1], fixed: true } }],
    }),
  });
  g.s.players[1].position[0] = 4;
  run(g, 30);
  assert.ok(g.s.objective);
  g.s.players[1].position[0] = 1;
  g.tick();
  assert.ok(g.s.objective);
  g.runtime.activate(0);
  g.tick();
  assert.ok(g.s.objective);
  g.runtime.retire(1);
  g.tick();
  assert.equal(g.s.objective, null);
});
test('lowered weapons are snapshot state, optionally breakable by aiming', () => {
  const g = new Game(config(), { mission: arena({ setup: [{ weaponsLowered: true }] }) });
  assert.ok(g.tick().snapshot.weaponsLowered);
  g.input(0, { ...frame, buttons: B.aim });
  assert.equal(g.tick().snapshot.weaponsLowered, false);
  g.runtime.act({ weaponsLowered: true, allowRaise: false });
  const saved = g.save();
  g.input(0, { ...frame, buttons: B.fire | B.aim });
  const { snapshot, events } = g.tick();
  assert.ok(snapshot.weaponsLowered);
  assert.equal(snapshot.players[0].aiming, false);
  assert.ok(!events.some((e) => e.type === 'shot'));
  g.restore(saved);
  assert.ok(g.tick().snapshot.weaponsLowered);
});
test('exiting a vehicle never completes a pre-boarding vault at the original location', () => {
  const g = new Game(config(), {
    mission: arena({ start: [1.48, 0, 0], setup: [{ vehicle: 'sedan', at: [0, 0, 0] }] }),
  });
  const p = g.s.players[0];
  Object.assign(p.motion!, { action: 'climb', ticks: 2, x: 1.48, y: 1.43, z: 0 });
  g.input(0, { ...frame, buttons: B.use });
  g.tick();
  // He takes the step to the door himself.
  g.input(0, frame);
  for (let t = 0; t < 40 && p.vehicle === null; t++) g.tick();
  assert.equal(p.vehicle, 0);
  g.s.vehicles[0].position[0] = 400;
  g.input(0, frame);
  g.tick();
  g.input(0, { ...frame, buttons: B.use });
  run(g, 3);
  assert.equal(p.vehicle, null);
  assert.ok(p.position[0] > 398);
});
test('loud breakthroughs draw a hidden flank only once before the squad can reform', () => {
  const g = new Game(config(), {
    mission: arena({
      id: '08-command-performance',
      weapons: ['carbine'],
      objectives: [{ kind: 'script', id: 'hold' }],
    }),
  });
  g.s.kills = 3;
  run(g, 30);
  assert.equal(g.s.army.view.count, 0);
  const save = g.save();
  const play = () => {
    g.input(0, { ...frame, buttons: B.fire });
    g.tick();
    const v = g.s.army.view;
    assert.equal(v.count, 4);
    for (let i = 0; i < v.count; i++) {
      assert.ok(v.z[i] > 0);
      assert.ok(Math.hypot(v.x[i], v.z[i]) >= 12);
    }
    g.s.kills += 4;
    run(g, 10);
    assert.equal(v.count, 4);
    return v.x.slice(0, 4);
  };
  const before = play();
  g.restore(save);
  assert.deepEqual(play(), before);
  g.restore(save);
  g.runtime.act({ director: false });
  g.input(0, { ...frame, buttons: B.fire });
  g.tick();
  assert.equal(g.s.army.view.count, 0);
});
test('optional early exit preserves timed work and an outstanding projectile', () => {
  const g = new Game(config(), {
    mission: arena({
      areas: { post: { center: [0, 0, 0], radius: 4 } },
      objectives: [
        {
          kind: 'defend',
          id: 'post',
          area: 'post',
          seconds: 30,
          readyEarly: { after: 1, when: (c) => c.elapsed >= 1.1 },
        },
      ],
    }),
  });
  run(g, 32);
  assert.ok(g.s.objective);
  g.s.missiles.push({
    position: [0, 2, 1],
    velocity: [0, 0, 0],
    from: [0, 2, 1],
    enemy: true,
    kind: 'bolt',
    gravity: 0,
    damage: 10,
    radius: 0.1,
    ticks: 30,
    pierced: -1,
  });
  g.tick();
  assert.ok(g.s.objective);
  g.s.missiles.length = 0;
  g.tick();
  assert.equal(g.s.objective, null);
});
test('a parked body cannot trap a stationary guard when its driver dismounts', () => {
  const g = new Game(config(), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }) });
  g.input(0, { ...frame, buttons: B.use });
  g.tick();
  for (let t = 0; t < 60 && (g.s.players[0].vehicle === null || g.s.vehicles[0].settles); t++) { g.input(0, frame); g.tick(); }
  assert.equal(g.s.players[0].vehicle, 0);
  g.runtime.act({ spawn: { unit: 'levy', pose: 'guard', at: [0, 0, 0] } });
  g.input(0, frame);
  g.tick();
  g.input(0, { ...frame, buttons: B.use });
  g.tick();
  const b = g.s.army.view;
  assert.equal(g.s.players[0].vehicle, null);
  assert.ok(!g.world.blocked(b.x[0], b.y[0], b.z[0], 0.28, 1.66));
});

test('explicit restoration keeps damage while two solo wipes grant regroup time', () => {
  const g = new Game(config(), { mission: arena({ objectives: [{ id: 'test', kind: 'script' }] }) });
  g.s.players[0].health = 32;
  g.s.checkpoint = true;
  g.tick();
  const save = g.save();
  g.s.retry = true;
  g.tick();
  assert.equal(g.s.players[0].health, 32);
  g.s.retry = true;
  g.tick();
  assert.equal(g.s.players[0].health, 100);
  assert.equal(g.s.director.recovering, 2);
  g.restore(save);
  assert.equal(g.s.players[0].health, 32);
  assert.equal(g.s.director.recovering, 0);
});
