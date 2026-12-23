import { bossLook, stageForDay } from '../../src/shared/look.ts';
import { SnapshotEncoder, SnapshotDecoder, WorldFrame } from '../../src/shared/codec.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { arena, config, building, wall } from './arenas.ts';
import { Button as B } from '../../src/shared/types.ts';
import { startingReserve, WEAPON_STATS } from '../../src/shared/weapons.ts';
import { handling } from '../../src/shared/vehicle.ts';

const frame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, seq: 1 };
const press = { ...frame, buttons: B.use };
test('supplies stay for a full player and are automatically taken only when useful', () => {
  const g = new Game(config(), {
    mission: arena({
      weapons: ['pistol', 'carbine'],
      setup: [
        { reward: 'ammo', at: [0, 0, 0] },
        { reward: 'heal', at: [0, 0, 0] },
        { reward: 'repair', at: [0, 0, 0] },
        { vehicle: 'pickup', at: [4, 0, 0] },
      ],
    }),
  });
  const p = g.s.players[0],
    car = g.s.vehicles[0];
  g.tick();
  assert.equal(g.s.pickups.length, 3);
  p.health = 63;
  car.health -= 90;
  g.s.kit[0].spare[1] -= 4;
  const { events } = g.tick();
  assert.equal(g.s.pickups.length, 0);
  assert.equal(p.health, 100);
  assert.equal(car.health, handling.pickup.hp);
  assert.equal(g.s.kit[0].spare[1], startingReserve('carbine'));
  assert.deepEqual(
    events.filter((e) => e.type === 'supply'),
    [
      { type: 'supply', player: 0, reward: 'ammo', amount: 4, weapon: 'carbine' },
      { type: 'supply', player: 0, reward: 'heal', amount: 37 },
      { type: 'supply', player: 0, reward: 'repair', amount: 90 },
    ],
  );
  assert.equal(g.tick().events.length, 0);
});
test('no pickups through walls, while downed, or when there is no vehicle to fix', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [
        { reward: 'repair', at: [0, 0, 0] },
        { reward: 'heal', at: [0, 0, -1] },
      ],
    }),
    buildings: [building(wall([0, 1, -0.5], [1, 1, 0.05]))],
  });
  const p = g.s.players[0];
  p.health = 40;
  g.tick();
  assert.equal(p.health, 40);
  g.world.collapse(g, 6);
  p.stance = 'downed';
  p.health = 0;
  g.s.kit[0].bleed = 30;
  g.tick();
  assert.equal(p.health, 0);
  p.stance = 'stand';
  p.health = 40;
  g.tick();
  assert.equal(p.health, 100);
  assert.equal(g.s.pickups.length, 1);
});
test('a shared supply has exactly one deterministic claimant, weapons still need a press', () => {
  const g = new Game(config(11, 2), {
    mission: arena({
      weapons: ['pistol'],
      setup: [
        { reward: 'ammo', at: [0, 0, 0] },
        { reward: 'carbine', at: [0, 0, 0] },
      ],
    }),
  });
  for (const p of g.s.players) p.reserve = 0;
  const saved = g.save();
  for (let i = 0; i < 2; i++) {
    const { snapshot, events } = g.tick();
    assert.equal(events.filter((e) => e.type === 'supply').length, 1);
    assert.deepEqual(
      snapshot.players.map((p) => p.reserve),
      [WEAPON_STATS.pistol.magazine * 3, 0],
    );
    assert.equal(g.s.pickups.length, 1);
    g.input(0, press);
    g.tick();
    assert.equal(g.s.pickups.length, 0);
    g.restore(saved);
  }
});
test('E only advertises the reachable action and consumes precisely that action', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [
        { reward: 'heal', at: [0, 0, 0] },
        { reward: 'ammo', at: [0, 0, 0] },
        { reward: 'carbine', at: [0, 0, -1] },
      ],
      props: [
        { id: 'rope', via: 'use', at: [0, 0, -1], actions: [] },
        { id: 'glass', via: 'shot', at: [0, 0, 0], actions: [] },
      ],
    }),
    buildings: [building(wall([0, 1, -0.5], [2, 1, 0.06]))],
  });
  const hint = () => g.tick().snapshot.players[0].use;
  assert.equal(hint(), null);
  g.world.collapse(g, 6);
  assert.equal(hint(), 'work');
  assert.equal(g.runtime.used('rope'), false);
  g.input(0, press);
  assert.equal(hint(), 'take');
  assert.ok(g.runtime.used('rope'));
  g.input(0, frame);
  g.tick();
  g.input(0, press);
  assert.equal(hint(), null);
  assert.ok(g.events.some((e) => e.type === 'pickup' && e.weapon === 'carbine'));
});
test('help, carry, boarding, cooldowns, and objective use have no speculative side effects', () => {
  const g = new Game(config(1, 2), {
    mission: arena({
      areas: { a: { center: [0, 0, 0], radius: 2 } },
      objectives: [{ id: 'a', area: 'a', kind: 'interact' }],
    }),
  });
  const [p, q] = g.s.players;
  q.health = 0;
  q.stance = 'downed';
  g.s.kit[1].bleed = 100;
  g.tick();
  assert.equal(p.use, 'help');
  assert.equal(q.use, null);
  q.health = 100;
  q.stance = 'stand';
  g.tick();
  assert.equal(p.use, 'work');
  g.input(0, press);
  g.tick();
  assert.equal(p.use, null);
  g.runtime.act({ person: 'Sam', kind: 'wounded', at: [0, 0, 0] });
  g.input(0, frame);
  g.tick();
  assert.equal(p.use, 'carry');
  assert.equal(p.carrying, undefined);
  g.input(0, press);
  g.tick();
  assert.equal(p.carrying, 'Sam');
  assert.equal(p.use, 'carry');
  const car = new Game(config(), { mission: arena({ setup: [{ vehicle: 'pickup', at: [2, 0, 0] }] }) });
  car.tick();
  assert.equal(car.s.players[0].use, 'drive');
  assert.equal(car.s.players[0].vehicle, null);
  car.input(0, press);
  car.tick();
  assert.equal(car.s.players[0].vehicle, 0);
  assert.equal(car.s.players[0].use, 'drive');
  const siege = new Game(config(), { mission: arena({ setup: [{ spawn: { unit: 'trebuchet', at: [0, 0, 1] } }] }) });
  siege.tick();
  assert.equal(siege.s.players[0].use, 'work');
  siege.input(0, press);
  siege.tick();
  assert.equal(siege.s.players[0].use, null);
});
test('a freed follower and a person seeking shelter clear low furniture they can see over', () => {
  for (const mode of ['follow', 'hide'] as const) {
    const g = new Game(config(), {
      mission: arena({
        start: [0, 0, -4],
        setup: [
          { person: 'guest', kind: 'prisoner', at: [0, 0, 4], hideAt: [0, 0, -4] },
          { person: 'guest', mode },
        ],
      }),
      buildings: [
        building(
          wall([0, -0.1, 0], [8, 0.1, 8], {
            kind: 'floor',
            furniture: [{ center: [0, 0.38, 0], half: [2, 0.38, 0.5], surface: 'wood', yaw: 0.2 }],
          }),
        ),
      ],
    });
    const q = g.s.people[0];
    let around = 0;
    for (let t = 0; t < 180; t++) {
      g.tick();
      around = Math.max(around, Math.abs(q.position[0]));
      assert.equal(g.world.blocked(...q.position, 0.25, 1.6), false);
    }
    assert.ok(around > 2, mode);
    assert.ok(q.position[2] < -2, mode);
  }
});
test('the Champion uses the on-foot look on initial spawn, remount and dismount', () => {
  const g = new Game(config(), {
    mission: arena({ day: 9, setup: [{ spawn: { at: [0, 0, -8], unit: 'boss', boss: 'champion', role: 'foot' } }] }),
  });
  const v = g.s.army.view;
  assert.equal(v.look[0], bossLook(stageForDay(9), 'champion', true));
  g.runtime.act({ boss: 'champion', role: 'mounted' });
  assert.equal(v.look[0], bossLook(stageForDay(9), 'champion'));
  g.runtime.act({ boss: 'champion', role: 'foot' });
  assert.equal(v.look[0], bossLook(stageForDay(9), 'champion', true));
});
test('late joins and the wire preserve the real objective start tick and interaction', () => {
  const g = new Game(config(), {
    mission: arena({
      areas: { door: { center: [0, 0, 0], radius: 5 } },
      objectives: [
        { id: 'wait', kind: 'survive', seconds: 1 },
        { id: 'open', kind: 'interact', area: 'door' },
      ],
    }),
  });
  for (let t = 0; t < 90; t++) g.tick();
  g.join(config(1, 2).players[1]);
  const p = g.s.players[0];
  p.reserve -= 1;
  g.runtime.act({ reward: 'ammo', at: [0, 0, 0] });
  const { snapshot, events } = g.tick();
  assert.equal(snapshot.objective?.startTick, 30);
  assert.equal(snapshot.tick, 91);
  const wire = new WorldFrame();
  wire.update(snapshot);
  const buf = new SnapshotEncoder(1).encode(wire, {
    budget: 8192,
    stamp: 0,
    events,
    ref: [0, 0, 0],
    echo: { held: 0, stamp: 0 },
    tolerance: new Float32Array(0),
  });
  const decoded = new SnapshotDecoder(1).decode(buf)!;
  assert.equal(decoded.objective?.startTick, 30);
  assert.deepEqual(
    decoded.players.map((p) => p.use),
    ['work', 'work'],
  );
  assert.deepEqual(
    decoded.events.find((e) => e.type === 'supply'),
    { type: 'supply', reward: 'ammo', player: 0, weapon: 'pistol', amount: 1 },
  );
});
test('the rope hold remains usable at the outer edge and stops advertising after release', () => {
  const g = new Game(config(), {
    mission: arena({
      id: '16-first-day',
      props: [{ id: 'rope/handhold', at: [3, 0, 0], via: 'use', repeat: true, actions: [] }],
      objectives: [
        { kind: 'script', id: 'Hold the rope' },
        { kind: 'script', id: 'Let go' },
      ],
    }),
  });
  const p = g.s.players[0];
  g.tick();
  assert.equal(p.use, 'work');
  g.runtime.begin(1);
  g.tick();
  assert.equal(p.use, 'work');
  g.s.counters.released = 2;
  g.tick();
  assert.equal(p.use, null);
});
