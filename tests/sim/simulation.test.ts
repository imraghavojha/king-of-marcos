import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { explode, hurt, ignite, shoot, wound } from '../../src/sim/combat.ts';
import { anim, engines } from '../../src/sim/state.ts';
import { Button as B, type InputFrame, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { UNITS, VEHICLES, WEAPONS } from '../../src/shared/constants.ts';
import { WEAPON_STATS, damageAt } from '../../src/shared/weapons.ts';
import { arena, config, wall, building } from './arenas.ts';
import { gait, later, PACE, told } from './clock.ts';

const frame = (buttons = 0, moveY = 0, weaponSlot = 0): InputFrame => ({
  seq: 1,
  buttons,
  moveY,
  moveX: 0,
  weaponSlot,
  yaw: 0,
  pitch: 0,
});
function advance(g: Game, n: number, f?: InputFrame) {
  if (f) g.input(0, f);
  for (let i = 0; i < n; i++) g.tick();
}
const one = (unit: UnitId, at: Vec3 = [0, 0, -5]) =>
  new Game(config(), { capacity: 10, mission: arena({ setup: [{ spawn: { unit, at, yaw: Math.PI } }] }) });

test('input prediction is pure and matches authoritative movement across held actions', () => {
  const g = one('levy', [0, 0, -100]);
  let predicted = g.s.players[0];
  for (const b of [B.sprint, B.sprint | B.crouch, 0, B.jump, 0, B.dive, 0]) {
    for (let i = 0; i < 15; i++) {
      const f = frame(b, 1),
        before = structuredClone(predicted),
        after = stepMovement(predicted, f);
      assert.deepEqual(predicted, before);
      advance(g, 1, f);
      assert.deepEqual(g.s.players[0], after);
      predicted = after;
    }
  }
});
test('sprint slide, dive, roll and jump settle with no repeated jump on hold', () => {
  const g = new Game(config()),
    p = g.s.players[0];
  advance(g, gait.on ? 75 : 8, frame(B.sprint, 1));
  assert.ok(p.velocity[2] < (gait.on ? -PACE.sprint * 0.92 : -7));
  advance(g, 1, frame(B.sprint | B.crouch, 1));
  assert.equal(p.stance, 'slide');
  advance(g, 31, frame());
  advance(g, 1, frame(B.dive, 1));
  assert.equal(p.stance, 'dive');
  advance(g, 13, frame());
  assert.equal(p.motion?.action, 'roll');
  advance(g, 20, frame());
  advance(g, 4, frame(B.jump));
  assert.ok(p.position[1] > 0.4);
  advance(g, 35);
  assert.equal(p.position[1], 0);
});
test('stairs, vault and mantle respect headroom, ladder climbs and water slows', () => {
  for (const height of [0.32, 0.95, 1.7]) {
    const g = new Game(config(), { buildings: [building(wall([0, height / 2, -1.5], [2, height / 2, 1]))] });
    advance(g, 1, frame(height > 0.4 ? B.jump : 0, 1));
    if (height > 0.4) assert.equal(g.s.players[0].motion?.action, height > 1 ? 'climb' : 'vault');
    // He pulls himself up as a man does, with both hands: a wall of 1.7 m takes a second and not half of one.
    if (height > 0.4) for (let t = 0; t < 40 && g.s.players[0].position[1] < height - 0.01; t++) advance(g, 1);
    else for (let t = 0; t < 30 && g.s.players[0].position[1] < height - 0.01; t++) advance(g, 1, frame(0, 1));
    assert.ok(Math.abs(g.s.players[0].position[1] - height) < 0.01);
  }
  const g = new Game(config(), { mission: arena({ ladders: [{ foot: [0, 0, 0], height: 3 }] }) });
  advance(g, 10, frame(0, 1));
  assert.ok(g.s.players[0].position[1] > 1);
  const p = new Game(config()).s.players[0];
  let wet = p, dry = p;
  for (let t = 0; t < later(40) - 39; t++) {
    wet = stepMovement(wet, frame(B.sprint, 1), { groundHeight: () => 0, waterHeight: () => 0.7 });
    dry = stepMovement(dry, frame(B.sprint, 1));
  }
  assert.ok(Math.abs(wet.velocity[2]) < Math.abs(dry.velocity[2]));
});
test('every weapon has a usable close range and damage drops at distance', () => {
  for (const id of WEAPONS) {
    const w = WEAPON_STATS[id];
    assert.ok(w.rpm > 0 && w.magazine > 0 && w.recoil.length);
    assert.ok(damageAt(w, 1) > damageAt(w, w.range));
    assert.equal(damageAt(w, w.range + 1), 0);
  }
});
test('armor, visor, shield sectors and bullet pass-through', () => {
  const g = one('knight');
  shoot(g, 'pistol', [0, 1.2, 0], [0, 0, -1]);
  // Stopped by the plate, and still felt as a blow.
  assert.ok(g.s.army.hp[0] < 112 && g.s.army.hp[0] > 90);
  assert.ok(g.events.some((e) => e.type === 'soldierHit' && e.armor === 'deflect'));
  shoot(g, 'pistol', [0, 1.61, 0], [0, 0, -1]);
  assert.equal(g.s.kills, 1);
  const h = one('manAtArms');
  shoot(h, 'pistol', [0.1, 1.15, 0], [0, 0, -1]);
  assert.notEqual(h.s.army.view.shield[0], 15);
  assert.equal(h.s.army.hp[0], 100);
  const line = one('levy');
  for (let i = 1; i <= 3; i++) line.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -5 - i] } });
  shoot(line, 'huntingRifle', [0, 1.2, 0], [0, 0, -1]);
  assert.equal(line.s.kills, 3);
});
test('intact wall absorbs blast, thin glass passes a rifle round and openings pass rays', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -3] } }] }),
    buildings: [building(wall([0, 1.5, -2], undefined, { surface: 'glass', opening: [0.7, -1.5, 2, 1] }))],
  });
  assert.equal(g.world.ray(1, 1, 0, 0, 0, -1, 6), -1);
  assert.equal(g.world.blocked(1.3, 0, -2, 0.3, 1.7), false);
  explode(g, [0, 1, -1], 4, 'grenade', 40);
  assert.equal(g.s.army.hp[0], 80);
  shoot(g, 'huntingRifle', [0, 1.1, 0], [0, 0, -1]);
  assert.equal(g.s.kills, 1);
  assert.equal(g.world.hp[0], 0);
});
test('a wall missing at setup and its unsupported roof stay silent on arrival and retry', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ collapse: 6, panels: [0] }] }),
    buildings: [building(wall([0, 1.5, -3]), wall([0, 3, -5], [3, 0.1, 3], { kind: 'roof', supports: [0] }))],
  });
  const retry = g.save();
  for (const start of [true, false]) {
    if (!start) g.restore(retry);
    const { events } = g.tick();
    assert.deepEqual([...g.world.hp.slice(0, 2)], [0, 0]);
    assert.equal(g.s.falls.length, 0);
    assert.ok(!events.some(e => e.type === 'panelBreak' || e.type === 'collapse' || e.type === 'collapseWarning'));
    if (start) assert.deepEqual(events.filter(e => e.type === 'walls'), [{ type: 'walls', building: 6, gone: [0, 1], back: [] }]);
  }
});
test('support graph collapses a roof, crushes a soldier and changes paths', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -5] } }] }),
    buildings: [building(wall([0, 1.5, -3]), wall([0, 3, -5], [3, 0.1, 3], { kind: 'roof', supports: [0] }))],
  });
  const f = g.crowd.flows[0];
  f.update(g.world, 0, 0, 0);
  const first = f.cost.slice();
  g.world.damage(g, 0, 200, [0, 0, -1], [0, 1, -3]);
  f.update(g.world, 0, 0, 0);
  assert.notDeepEqual(first, f.cost);
  let fell = false;
  // He stays where he is. Whoever walks has time to get out from under it.
  for (let i = 0; i < 70; i++) { g.s.army.view.z[0] = -5; g.tick(); fell ||= g.events.some((e) => e.type === 'collapse' && e.panels[0] === 1); }
  assert.ok(fell);
  assert.equal(g.s.kills, 1);
  assert.equal(g.world.blocked(0, 0, -3, 0.3, 1.7), false);
});
test('fire jumps between adjacent wooden panels and leaves persistent damage', () => {
  const g = new Game(config(), {
    buildings: [building(...[-4, -7].map((z) => wall([0, 1, z], undefined, { surface: 'wood' })))],
  });
  ignite(g, [0, 1, -3]);
  advance(g, 61);
  assert.ok(g.s.fires.length >= 3);
  assert.ok(g.world.hp[1] < 125);
});
test('reload inserts one shell and can be interrupted', () => {
  const g = new Game(config(), { mission: arena({ weapons: ['pumpShotgun'] }) }),
    p = g.s.players[0];
  p.ammo = 0;
  advance(g, 18);
  assert.equal(p.ammo, 1);
  advance(g, 1, frame(B.fire));
  assert.equal(p.ammo, 0);
  assert.equal(p.reloading, false);
});
test('melee is telegraphed and only a few soldiers swing together', () => {
  for (const [difficulty, most] of [['regular', 2], ['hard', 3]] as const) {
  const g = new Game(config(), { mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -1], count: 8 } }] }) });
  const a = g.s.army;
  g.s.difficulty = difficulty;
  a.delay.fill(0);
  a.view.x.fill(0);
  a.view.z.fill(-1);
  g.tick();
  assert.equal(a.wind.filter((n) => n > 0).length, 1);
  assert.equal(g.s.players[0].health, 100);
  assert.ok(a.view.anim.includes(anim.attackHigh));
  advance(g, 10);
  assert.equal(g.s.players[0].health, 100);
  let peak = 0;
  for (let t = 0; t < 120; t++) {
    peak = Math.max(peak, a.wind.filter((n) => n > 0).length);
    g.tick();
  }
  assert.ok(peak >= 1 && peak <= most, difficulty + ' ' + peak);
  assert.ok(g.s.players[0].health < 100);
  }
});
test('loss of bearer triggers flight, penitent keeps charging, priest rallies', () => {
  const g = one('bearer');
  for (const unit of ['levy', 'penitent', 'priest'] as const) g.runtime.act({ spawn: { unit, at: [1, 0, -7] } });
  wound(g, 0, 120, [0, 0, 1], 'bullet');
  g.tick();
  assert.ok(g.s.army.panic[1]);
  assert.equal(g.s.army.panic[2], 0);
  advance(g, 91);
  assert.equal(g.s.army.panic[1], 0);
});
test('revives require uninterrupted use and solo rescue is spent until checkpoint', () => {
  const g = new Game(config()),
    p = g.s.players[0];
  hurt(g, p, 100, [1, 0, 0]);
  advance(g, 10, frame(B.use));
  advance(g, 1, frame());
  advance(g, 59, frame(B.use));
  assert.equal(p.health, 0);
  g.tick();
  assert.ok(p.health > 0);
  hurt(g, p, 100, [0, 0, 0]);
  // Alone and without a rescue he has two seconds, unless somebody comes.
  advance(g, 50);
  assert.equal(p.health, 0);
  g.join(config(1, 2).players[1]);
  g.input(1, frame(B.use));
  advance(g, 43);
  assert.ok(p.health > 0);
});
test('all vehicle kinds drive, allow exit and passenger shoots from pickup', () => {
  for (const kind of VEHICLES) {
    const g = new Game(config(1, 2), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] }) });
    // Both walk to their doors and sit down first.
    advance(g, 1, frame(B.use));
    // On the deck of a boat both walk to their places, and whoever is there first steers (boat-helm.test.ts). Here the first one is to.
    if (kind !== 'glassBoat') g.input(1, frame(B.use));
    for (let t = 0; t < 90 && (g.s.players[0].vehicle === null || g.s.vehicles[0].settles); t++) advance(g, 1, frame());
    assert.equal(g.s.players[0].vehicle, 0, `${kind}: he sits in it`);
    if (kind === 'pickup') {
      for (let t = 0; t < 90 && g.s.players[1].vehicle === null; t++) advance(g, 1, frame());
      g.input(1, frame(B.fire));
      advance(g, 1, frame());
      assert.ok(g.events.some((e) => e.type === 'shot' && e.shooter === 1));
    }
    advance(g, 45, frame(0, 1));
    assert.ok(g.s.vehicles[0].position[2] < -1, kind);
    advance(g, 1, frame(B.use));
    assert.equal(g.s.players[0].vehicle, null);
  }
});
test('stealth failure branches, timed triggers and checkpoints survive a roster change', () => {
  const g = new Game(config(), {
    mission: arena({
      areas: { a: { center: [0, 0, -5], radius: 1 } },
      objectives: [
        { id: 'quiet', kind: 'stealth', area: 'a', failTo: 'delay', next: 'complete' },
        {
          id: 'delay',
          kind: 'survive',
          seconds: 1,
          checkpoint: true,
          triggers: [{ after: 0.5, actions: [{ weather: 'storm' }] }],
        },
      ],
    }),
  });
  advance(g, 1, frame(B.fire));
  assert.equal(g.s.objective?.id, 'delay');
  advance(g, 15, frame());
  assert.equal(g.s.weather, 'storm');
  advance(g, 15);
  assert.equal(g.s.objective, null);
  g.addPlayer(config(1, 2).players[1]);
  g.removePlayer(0);
  g.restore();
  assert.equal(g.s.players.length, 1);
  assert.equal(g.s.players[0].id, 1);
  assert.equal(g.s.weather, undefined);
  assert.equal(g.runtime.id, 'delay');
});
test('checkpoint replays identical soldiers, projectiles, weapon state, events and random sequence', () => {
  const g = new Game(config(5, 2), {
    mission: arena({ setup: [...UNITS, ...engines].map((unit, i) => ({ spawn: { unit, at: [i - 9, 0, -15] } })) }),
  });
  advance(g, 43, frame(B.fire));
  const save = g.save();
  const run = () => {
    const events = [];
    for (let i = 0; i < 120; i++) {
      const f = frame(i === 3 ? B.throwItem : B.fire | B.aim, 0, 2);
      f.yaw = Math.sin(i / 30) * 0.22;
      g.input(0, f);
      events.push(...g.tick().events.filter((e) => e.type !== 'mission' || e.phase !== 'restore'));
    }
    return { events, state: g.save() };
  };
  const a = run();
  g.restore(save);
  assert.deepEqual(run(), a);
});

test('thin walls route a squad to an end of the barricade without clipping', () => {
  const g = new Game(config(), {
    capacity: 8,
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -9], count: 8 } }] }),
    buildings: [building(wall([0, 1.5, -3.4]))],
  });
  for (let n = 0; n < 240; n++) {
    g.s.players[0].health = 100;
    g.tick();
    const b = g.s.army.view;
    for (let i = 0; i < 8; i++) assert.ok(!g.world.blocked(b.x[i], b.y[i], b.z[i], 0.25, 1.6));
  }
  // Round it, or far enough out to one side to see over to the player.
  const v = g.s.army.view,
    q = g.s.players[0].position;
  for (let i = 0; i < 8; i++) assert.ok(v.z[i] > -3.4 || !g.world.covered(v.x[i], 1.6, v.z[i], q[0], 1.4, q[2]), `man ${i}`);
});
test('a spent checkpoint restores geometry, guns and weather without losing the restore event', () => {
  const g = new Game(config(), {
    mission: arena({ objectives: [{ id: 'fight', kind: 'script' }] }),
    buildings: [building(wall([1, 1.5, -3]))],
  });
  advance(g, 1, frame(B.fire));
  g.runtime.act({ weather: 'rain' });
  g.world.collapse(g, 6);
  assert.equal(g.world.hp[0], 0);
  g.restore();
  assert.equal(g.s.weather, undefined);
  assert.equal(g.world.hp[0], 125);
  assert.equal(g.s.players[0].ammo, 15);
  assert.ok(g.tick().events.some((e) => e.type === 'mission' && e.phase === 'restore'));
});
test('use captures a trebuchet and fires a real projectile', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [{ spawn: { unit: 'trebuchet', at: [0, 0, -2] } }],
      objectives: [{ id: 'Seize it', kind: 'clear' }],
    }),
  });
  advance(g, 1, frame(B.use));
  assert.ok(g.events.some((e) => e.type === 'projectile' && e.kind === 'boulder'));
  assert.equal(g.s.objective, null);
  assert.ok(g.s.army.view.flags[0] & 16);
});
test('boss thresholds trigger once, hook jumps, defense counts only occupied ticks, reward can be picked up', () => {
  const g = new Game(config(), {
    mission: arena({
      areas: { ring: { center: [0, 0, 0], radius: 2 } },
      objectives: [
        {
          id: 'first',
          kind: 'script',
          update(ctx) {
            if (ctx.tick === 1) ctx.act({ goto: 'duel' });
          },
        },
        {
          id: 'duel',
          kind: 'boss',
          start: [{ spawn: { unit: 'boss', at: [0, 0, -10] } }],
          triggers: [{ bossBelow: 0.5, actions: [{ signal: 'phase-two' }] }],
        },
        { id: 'hold', kind: 'defend', area: 'ring', seconds: 1, finish: [{ reward: 'carbine', at: 'ring' }] },
      ],
    }),
  });
  g.tick();
  wound(g, 0, 195, [0, 0, 0], 'bullet');
  g.tick();
  assert.ok(g.events.some((e) => e.type === 'mission' && e.phase === 'phase-two'));
  g.tick();
  assert.equal(g.events.length, 0);
  wound(g, 0, 200, [0, 0, 0], 'bullet');
  g.tick();
  g.s.players[0].position[0] = 3;
  advance(g, 15);
  assert.equal(g.s.objective?.progress, 0);
  g.s.players[0].position[0] = 0;
  advance(g, 30);
  assert.equal(g.s.objective, null);
  advance(g, 1, frame(B.use));
  assert.ok(g.s.kit[0].guns.includes('carbine'));
});
test('escort and chase distinguish a nearby player from a rider', () => {
  const g = new Game(config(), {
    mission: arena({
      areas: { stop: { center: [0, 0, 0], radius: 2 } },
      setup: [{ vehicle: 'bus', tag: 'ride', at: 'stop' }],
      objectives: [
        { id: 'escort', kind: 'escort', area: 'stop', vehicle: 'ride' },
        { id: 'chase', kind: 'chase', area: 'stop', vehicle: 'ride' },
      ],
    }),
  });
  advance(g, 2);
  assert.equal(g.runtime.id, 'chase');
  advance(g, 1, frame(B.use));
  assert.equal(g.s.objective, null);
});
test('pickup throws levy but nearly stops at a braced spear', () => {
  for (const unit of ['levy', 'spearman'] as const) {
    const g = new Game(config(), {
      mission: arena({
        setup: [{ vehicle: 'pickup', at: [0, 0, 0] }, { spawn: { unit, at: [0, 0, -3], yaw: Math.PI } }],
      }),
    });
    g.s.vehicles[0].speed = 17;
    advance(g, 1, frame(B.use, 1));
    if (unit === 'levy')
      assert.ok(g.events.some((e) => e.type === 'soldierDeath' && e.cause === 'vehicle' && e.impulse[1] > 5));
    // The spear breaks on it. A little of its speed is left, see vehicles.ts.
    else {
      assert.ok(g.events.some((e) => e.type === 'mission' && e.phase === 'spear/breaks'));
      // With tyres it loses it over half a second and not at once.
      let least = 99;
      for (let i = 0; i < 20; i++) { advance(g, 1); least = Math.min(least, g.s.vehicles[0].speed); }
      assert.ok(least <= 5, String(least));
    }
  }
});
test('co-op scales future waves and does not multiply bosses or fixed spawns', () => {
  const g = new Game(config(1, 4), {
    mission: arena({
      setup: [
        { spawn: { unit: 'levy', at: [0, 0, -11], count: 10 } },
        { spawn: { unit: 'boss', at: [1, 0, -15] } },
        { spawn: { unit: 'knight', count: 4, fixed: true, at: [4, 0, -12] } },
      ],
    }),
  });
  assert.equal(g.s.army.view.count, 32);
  assert.equal(g.join({ id: 9, character: 'mohit', name: '' }), false);
});

test('a crossbow telegraphs a shot, penetrates thin cover once and respects stone', () => {
  for (const surface of ['wood', 'limestone'] as const) {
    const g = new Game(config(), {
      mission: arena({ setup: [{ spawn: { unit: 'crossbowman', at: [0, 0, -12] } }] }),
      buildings: [building(wall([0, 1.5, -6], undefined, { surface, health: 1000 }))],
    });
    g.s.army.delay[0] = 0;
    advance(g, 1);
    if (surface === 'wood') {
      assert.equal(g.s.army.view.anim[0], anim.shoot);
      advance(g, told(28));
      assert.equal(g.s.players[0].health, 100);
      advance(g, 12);
      assert.ok(g.s.players[0].health < 100);
      assert.equal(g.world.hp[0], 932);
    } else {
      advance(g, told(41));
      assert.equal(g.s.players[0].health, 100);
    }
  }
});
test('longbow shots land at the committed location and a moving player escapes', () => {
  const g = one('longbowman', [0, 0, -17]);
  g.s.army.delay[0] = 0;
  advance(g, 1);
  assert.ok(g.s.army.wind[0] > 0);
  advance(g, told(74), { ...frame(), moveX: 1 });
  assert.equal(g.s.players[0].health, 100);
  assert.equal(g.s.missiles.length, 0);
});
test('mid-mission join at capacity and a downed player using a sidearm', () => {
  const g = new Game(config(), { mission: arena({ weapons: ['carbine', 'pistol'] }) });
  advance(g, 20, frame(0, 1));
  const z = g.s.players[0].position[2];
  assert.ok(g.join(config(3, 2).players[1]));
  assert.equal(g.s.players[1].position[2], z);
  hurt(g, g.s.players[0], 100, [0, 0, -3]);
  advance(g, 1, frame(B.fire, 1));
  assert.equal(g.s.players[0].weapon, 'pistol');
  assert.equal(g.s.players[0].ammo, 14);
  assert.equal(g.s.players[0].stance, 'downed');
});
test('rifle shot uses the server rewind position but damages the living actor', () => {
  const g = one('levy', [8, 0, -5]);
  g.lag = {
    rewind: (owner, id, out) => {
      assert.equal(owner, 0);
      assert.equal(id, 1);
      out.set([0, 0, -5, 0]);
      return true;
    },
  };
  shoot(g, 'huntingRifle', [0, 1.2, 0], [0, 0, -1], 0);
  assert.equal(g.s.kills, 1);
});
test('infantry climbs a low barricade before attacking', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -6] } }] }),
    buildings: [building(wall([0, 0.4, -3], [12, 0.4, 0.08]))],
  });
  let up = false;
  for (let j = 0; j < 90; j++) {
    g.tick();
    if (g.s.army.view.anim[0] === anim.climb) up = true;
  }
  assert.ok(up);
  assert.ok(g.s.army.view.z[0] > -3);
});
