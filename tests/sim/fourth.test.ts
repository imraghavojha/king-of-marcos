import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { stepVehicle } from '../../src/shared/vehicle.ts';
import { Button as B, type InputFrame } from '../../src/shared/types.ts';
import { VEHICLES } from '../../src/shared/constants.ts';
import { config, arena, wall, building } from './arenas.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { shoot } from '../../src/sim/combat.ts';
import { later } from './clock.ts';
const f: InputFrame = { buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, seq: 0 };
test('driving replay follows the host without mutating a received vehicle', () => {
  for (const kind of VEHICLES) {
    const g = new Game(config(), { capacity: 1, mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] }) });
    g.input(0, { ...f, buttons: B.use });
    g.tick();
    // On a boat he walks along the deck to the wheel first.
    for (let t = 0; t < 90 && g.s.players[0].vehicle === null; t++) { g.input(0, f); g.tick(); }
    assert.equal(g.s.players[0].vehicle, 0, kind);
    const car = g.s.vehicles[0];
    let pred = structuredClone(car);
    for (let t = 0; t < 120; t++) {
      const frame = {
        ...f,
        moveY: t > 90 ? -1 : 1,
        moveX: Math.sin(t * 0.065),
        buttons: t > 70 && t < 86 ? B.crouch : 0,
      };
      const prev = structuredClone(pred);
      const next = stepVehicle(pred, frame, g.world);
      assert.deepEqual(prev, pred);
      g.input(0, frame);
      g.tick();
      assert.ok(Math.hypot(next.position[0] - car.position[0], next.position[2] - car.position[2]) < 1e-9, kind);
      pred = next;
    }
  }
});
test('dead motor has steering and coast, no throttle across a restore', () => {
  const mission = arena({ id: '05-still-water', setup: [{ vehicle: 'glassBoat', tag: 'glass', at: [0, 0, 0] }] });
  const g = new Game(config(), { mission });
  g.input(0, { ...f, buttons: B.use, moveY: 1 });
  for (let i = 0; i < 90 && g.s.players[0].vehicle === null; i++) g.tick();
  for (let i = 0; i < 40; i++) g.tick();
  g.runtime.act({ signal: 'motor/dead' });
  const save = g.save();
  const speed = g.s.vehicles[0].speed;
  g.input(0, { ...f, moveX: 0.8, moveY: 1 });
  g.tick();
  const v = g.s.vehicles[0];
  assert.ok(v.steer > 0 && v.speed > 0 && v.speed < speed);
  g.runtime.act({ signal: 'motor/start' });
  const slow = v.speed;
  g.tick();
  assert.ok(v.speed > slow);
  g.restore(save);
  assert.equal(g.s.vehicles[0].throttleLocked, true);
});
test('patrol moves a crewed boat and controls survive saves', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [
        { vehicle: 'glassBoat', tag: 'watch', at: [0, 0, 0] },
        { spawn: { unit: 'levy', deck: 'watch', at: [0, 0, 0], pose: 'guard' } },
        {
          patrol: 'watch',
          route: [
            [0, 0, -10],
            [0, 0, 0],
          ],
        },
      ],
    }),
  });
  for (let i = 0; i < 90; i++) g.tick();
  assert.ok(g.runtime.vehicle('watch')!.position[2] < -5);
  assert.equal(g.s.army.view.water[0], 4);
});
test('drift cannot put a player or soldier inside a raised bank', () => {
  const g = new Game(config());
  const world = { groundHeight: (_x: number, z: number) => (z > 0.09 ? 1 : 0), wavePush: () => 6 };
  const p = stepMovement(g.s.players[0], f, world);
  assert.equal(p.position[2], 0);
  g.world.ground = {
    heightAt: world.groundHeight,
    waterLevel: () => 0.7,
    wavePush: () => 6,
    nearby: () => [],
  } as unknown as import('../../src/shared/height.ts').HeightField;
  g.runtime.act({ spawn: { unit: 'levy', at: [1, 0, 0], pose: 'guard' } });
  g.tick();
  assert.equal(g.s.army.view.z[0], 0);
});
test('a mission brings its own walls, exactly once, and breaking them changes cover', () => {
  const palisade = { ...building(wall([0, 1.5, -5]), wall([7, 1.5, -5])), id: 900_001 },
    mission = arena({ structures: [palisade] });
  // The host may already have them in its list.
  for (const buildings of [[], [palisade]]) {
    const g = new Game(config(), { mission, buildings });
    assert.equal(g.world.boxes.length, 2);
    const p = palisade.panels[1];
    assert.ok(g.world.blocked(...p.center, 0.3, 1));
    g.runtime.act({ collapse: palisade.id });
    assert.ok(!g.world.blocked(...p.center, 0.3, 1));
  }
});
test('saved counters, moving targets and nonlethal exits do not create a death', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [{ spawn: { unit: 'levy', at: [0, 0, -2] } }],
      props: [{ id: 'cart', via: 'use', at: [1, 0, 0], actions: [] }],
      objectives: [{ id: 'cart', kind: 'script' }],
    }),
  });
  g.runtime.counters.haul = 5;
  g.runtime.act({ moveProp: 'cart', at: [0, 0, -3] });
  g.runtime.act({ target: [0, 0, -4] });
  const save = g.save();
  g.runtime.counters.haul = 2;
  g.restore(save);
  assert.equal(g.runtime.counters.haul, 5);
  assert.equal(g.runtime.prop('cart')?.position[2], -3);
  assert.equal(g.s.objective?.target?.[2], -4);
  assert.ok(g.runtime.retire(1));
  assert.equal(g.runtime.remaining(), 0);
  assert.equal(g.s.kills, 0);
  assert.ok(!g.events.some((e) => e.type === 'soldierDeath'));
});
test('shots from behind an unbroken wall cannot trigger actors', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -8] } }] }),
    buildings: [building(wall([0, 1.5, -4]))],
  });
  shoot(g, 'pistol', [0, 1, 0], [0, 0, -1]);
  assert.equal(g.s.army.hp[0], 80);
});
test('stuck distant ranks find space around a barricade instead of walking in place', () => {
  const g = new Game(config(), {
    capacity: 8,
    mission: arena({ setup: [{ spawn: { unit: 'levy', count: 4, at: [0, 0, -45] } }] }),
    buildings: [building(wall([0, 1.5, -40], [4, 1.5, 0.1]))],
  });
  for (let i = 0; i < 360; i++) g.tick();
  // Along the wall, or by a way worked out in advance.
  assert.ok((g.s.counters['sim/flank'] ?? 0) + (g.s.counters['sim/replan'] ?? 0) > 0);
  assert.ok(g.s.army.view.z.slice(0, 4).every((z) => z > -40));
});
test('formation orders and stationary support units do not trigger the watchdog', () => {
  const g = new Game(config(), {
    capacity: 4,
    mission: arena({
      setup: [
        { spawn: { unit: 'priest', at: [0, 0, -6] } },
        { spawn: { unit: 'levy', pose: 'guard', at: [0, 0, -3] } },
      ],
    }),
  });
  for (let i = 0; i < 150; i++) g.tick();
  assert.equal(g.s.counters['sim/flank'], undefined);
});
test('running across a broken roof gap requires a clear arc and a solid landing', () => {
  for (const kind of ['gap', 'blocked', 'edge', 'drop']) {
    const panels = [
      wall([0, 3, 0], [2, 0.1, 2], { kind: 'roof' }),
      wall([0, 3, -3.75], [2, 0.1, 1.75], { kind: 'roof' }),
    ];
    if (kind !== 'edge') panels.push(wall([0, 3, -8.5], [2, 0.1, 3], { kind: 'roof' }));
    if (kind === 'blocked') panels.push(wall([0, 5.1, -3.75], [2, 0.2, 1], { kind: 'floor' }));
    const g = new Game(config(), { mission: arena({ start: [0, 3.1, 0] }), buildings: [building(...panels)] });
    g.world.collapse(g, 6, [1]);
    g.input(0, { ...f, moveY: 1, buttons: kind === 'drop' ? B.crouch : 0 });
    let high = 0;
    for (let t = 0; t < later(48); t++) {
      g.tick();
      high = Math.max(high, g.s.players[0].position[1]);
    }
    assert.equal(high > 3.6, kind === 'gap', kind);
    if (kind === 'gap') assert.ok(g.s.players[0].position[2] < -5.5 && g.s.players[0].position[1] >= 3);
    else assert.ok(g.s.players[0].position[1] < 2);
  }
});
test('the named rider turns at the end of a pass without respawning at the new mark', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'boss', role: 'mounted', boss: 'champion', at: [0, 0, -10] } }] }),
  });
  g.runtime.act({ spawn: { unit: 'boss', role: 'mounted', boss: 'champion', at: [12, 0, -10] } });
  assert.equal(g.s.army.view.x[0], 0);
  for (let j = 0; j < later(25); j++) g.tick();
  assert.ok(g.s.army.view.x[0] > 1);
  assert.equal(g.s.army.view.count, 1);
});
test('projectile ownership matches the event and the shooter', () => {
  const g = new Game(config(1, 2));
  g.input(1, { ...f, buttons: B.throwItem });
  g.tick();
  const e = g.events.find((e) => e.type === 'projectile');
  assert.ok(e);
  assert.equal(g.runtime.projectiles[0].id, e.id);
  assert.equal(g.runtime.projectiles[0].owner, 1);
});
test('an attached prop is reachable from its face but not through the wall', () => {
  const g = new Game(config(), { buildings: [building(wall([0, 1.4, -2], [1.5, 1.4, 0.21]))] });
  assert.equal(g.world.covered(0, 1, 0, 0, 1, -1.9), false);
  assert.equal(g.world.covered(0, 1, -4, 0, 1, -1.9), true);
  assert.equal(g.world.covered(0, 1, 0, 0, 1, -3), true);
});
test('a passive boss does not fight a scripted move toward another player', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'boss', boss: 'king', at: [0, 0, -0.2], passive: true } }] }),
  });
  for (let i = 0; i < 60; i++) g.tick();
  assert.ok(g.s.army.passive[0]);
  // Set down in him he stands before him, as close as two bodies can.
  const { x, z } = g.s.army.view, p = g.s.players[0].position, apart = Math.hypot(x[0] - p[0], z[0] - p[2]);
  assert.ok(apart > 0.4 && apart < 0.9, `${apart}`);
  assert.equal(g.s.players[0].health, 100);
});

test('friends on the deck of a boat do not stand in each other, offline and online, and nobody is moved over the side', () => {
  for (const online of [false, true]) for (const [x, z] of [[0, 0.5], [1.05, 2.2], [-1.2, -2.9]]) {
    const g = new Game(config(5, 4), { mission: arena({ setup: [{ vehicle: 'glassBoat', tag: 'glass', at: [0, 0, 0] }] }) });
    g.tick();
    const boat = g.s.vehicles[0], four = g.s.players;
    for (const p of four) { p.position = [x + p.id * 0.05, 0.45, z]; p.velocity = [0, 0, 0]; p.deck = boat.id; p.stance = 'stand'; }
    let fast = 0;
    for (let t = 0; t < 120; t++) {
      const was = four.map((p) => [...p.position]);
      // As a room does it: the higher number gives way in its own step.
      if (online) { g.lag = { depth: () => 0, rewind: () => null } as never; }
      for (const p of four) g.input(p.id, { ...f, seq: t + 2 });
      g.tick();
      for (const [i, p] of four.entries()) fast = Math.max(fast, Math.hypot(p.position[0] - was[i][0], p.position[2] - was[i][2]));
    }
    for (const p of four) {
      assert.equal(p.deck, boat.id, `${p.id} has left the deck`);
      for (const q of four) if (q.id < p.id) { const d = Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]); assert.ok(d > 0.5, `${online ? 'online' : 'offline'} at ${x}, ${z}: ${p.id} and ${q.id} are ${d.toFixed(2)} m apart`); }
    }
    assert.ok(fast < 0.13, `${fast.toFixed(2)} m in a tick`);
  }
});
