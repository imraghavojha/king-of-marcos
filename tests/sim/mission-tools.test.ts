import { car as tyres } from '../../src/shared/car.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { launch, melee, shoot, wound } from '../../src/sim/combat.ts';
import { Button as B } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { told } from './clock.ts';
function run(g: Game, t: number) {
  while (t--) g.tick();
}

test('a truce needs authored release, 2000 spectators do not starve the active ranks', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [
        { spawn: { unit: 'levy', group: 'stands', pose: 'spectate', count: 2000, at: [0, 0, -35] } },
        { spawn: { unit: 'knight', group: 'mess', pose: 'eat', at: [1, 0, -1] } },
        { spawn: { unit: 'levy', at: [0, 0, -9] } },
      ],
      objectives: [
        {
          id: 'test',
          kind: 'script',
          triggers: [
            { posture: 'aim', actions: [{ group: 'mess', pose: 'join' }] },
            { melee: true, actions: [{ group: 'stands', pose: 'flee' }] },
          ],
        },
      ],
    }),
  });
  g.tick();
  assert.equal(g.crowd.count, 1);
  assert.equal(g.runtime.remaining(), 1);
  g.s.kit[0].frame.buttons = B.aim;
  g.tick();
  assert.equal(g.runtime.remaining(), 2);
  g.s.kit[0].frame.buttons = B.melee;
  g.tick();
  assert.ok(g.runtime.melee());
  assert.equal(g.s.army.view.pose[0], 7);
  run(g, 10);
  g.runtime.act({ group: 'stands', pose: 'join' });
  g.tick();
  assert.equal(g.crowd.count, 800);
});
test('champion keeps health and changes look while dismounting and respawning by name', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at: [0, 0, -10] } }] }),
  });
  const v = g.s.army.view,
    seed = v.look[0];
  assert.ok(v.flags[0] & 8);
  wound(g, 0, 43, [0, 0, 0], 'bullet');
  g.runtime.act({ boss: 'champion', role: 'foot' });
  assert.equal(v.flags[0] & 8, 0);
  g.runtime.act({ spawn: { unit: 'boss', boss: 'champion', at: [0, 0, -7] } });
  assert.equal(v.count, 1);
  assert.notEqual(seed, v.look[0]);
  assert.deepEqual(g.runtime.boss('champion'), { id: 1, health: 297, role: 'foot' });
});
test('solid walls and stacked floors change the closest player for hooks and soldiers', () => {
  for (const floor of [false, true]) {
    const g = new Game(config(3, 2), {
      buildings: [
        building(floor ? wall([0, 2.9, 0], [8, 0.1, 8], { kind: 'floor' }) : wall([0, 1.5, -1], [4, 1.5, 0.08])),
      ],
    });
    const at: [number, number, number] = [0, 0, -2];
    g.s.players[0].position = [0, floor ? 3 : 0, 0];
    g.s.players[1].position = [5, 0, -2];
    g.runtime.act({ spawn: { unit: 'levy', fixed: true, at } });
    g.tick();
    assert.equal(g.crowd.near[0], 1);
    assert.equal(g.runtime.nearest(at)?.id, 1);
    g.world.collapse(g, 6);
    g.s.players[0].position = [0, 0, 0];
    g.tick();
    assert.equal(g.crowd.near[0], 0);
  }
});
test('a named ladder can fall independently and is restored from the checkpoint', () => {
  const g = new Game(config(), {
    mission: arena({
      ladders: [
        { id: 'rail', foot: [0, 0, 0], height: 4 },
        { id: 'rear', foot: [3, 0, 0], height: 2 },
      ],
    }),
  });
  const save = g.save();
  g.runtime.act({ ladder: 'rail', state: 'topple' });
  assert.equal(g.world.ladder(0, 1, 0), false);
  assert.equal(g.world.ladder(3, 1, 0), true);
  g.restore(save);
  assert.ok(g.world.ladder(0, 1, 0));
});
test('wounded are carried, dropped, and followers find a hideout', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [
        { person: 'hurt', kind: 'wounded', at: [1, 0, 0] },
        { person: 'guest', kind: 'neighbour', at: [4, 0, 0], hideAt: [6, 0, 0] },
        { person: 'guest', mode: 'follow' },
      ],
    }),
  });
  const f = g.s.kit[0].frame;
  f.buttons = B.use;
  f.moveY = 1;
  // Long enough for somebody who has to get going first, with a man on his shoulders.
  run(g, 30);
  assert.equal(g.s.players[0].carrying, 'hurt');
  assert.ok(g.runtime.person('hurt')!.position[2] < -1);
  assert.ok(g.runtime.person('guest')!.position[0] < 3);
  g.runtime.act({ person: 'guest', mode: 'hide' });
  f.buttons = 0;
  g.tick();
  f.buttons = B.use;
  run(g, 50);
  assert.equal(g.runtime.person('hurt')!.mode, 'wait');
  assert.ok(g.runtime.person('guest')!.position[0] > 5);
});
test('each player has a rolling limit of two incoming ranged impacts per second', () => {
  const g = new Game(config(3, 2));
  const volley = () => {
    for (const p of g.s.players)
      for (let i = 0; i < 5; i++) launch(g, 'bolt', [p.position[0], 1, -0.5], [0, 0, 30], true, 10, 0);
    g.tick();
  };
  volley();
  assert.deepEqual(
    g.s.players.map((p) => p.health),
    [80, 80],
  );
  run(g, 28);
  volley();
  assert.equal(g.s.players[0].health, 80);
  volley();
  assert.equal(g.s.players[0].health, 60);
});
test('even a rear crossbow emits a warning well before release', () => {
  const g = new Game(config(), { mission: arena({ setup: [{ spawn: { unit: 'crossbowman', at: [0, 0, 12] } }] }) });
  let cue = -1,
    attack = -1;
  for (let i = 0; i < told(50); i++)
    for (const e of g.tick().events) {
      if (e.type === 'rangedWarning') cue = i;
      if (e.type === 'projectile') attack = i;
    }
  assert.ok(cue >= 0 && attack - cue >= 20);
});
test('knife silently finishes rear and staggered knights', () => {
  for (const rear of [true, false]) {
    const g = new Game(config(), {
      mission: arena({
        weapons: ['knife'],
        setup: [{ spawn: { unit: 'knight', at: [0, 0, -1.4], yaw: rear ? 0 : Math.PI } }],
      }),
    });
    if (!rear) melee(g, g.s.players[0], false);
    g.s.kit[0].frame.buttons = B.fire;
    g.tick();
    assert.equal(g.s.kills, 1);
    assert.equal(g.s.noise, 0);
    assert.ok(g.runtime.melee());
  }
});
test('propane can be placed, rolled or thrown, then shot', () => {
  for (const b of [B.crouch | B.aim, B.crouch, 0]) {
    const g = new Game(config(), { mission: arena({ weapons: ['propane'] }) });
    g.s.kit[0].frame.buttons = B.fire | b;
    run(g, 8);
    const p = g.s.tanks[0].position;
    if (!b) assert.ok(p[1] > 1);
    else if (b & B.aim) assert.ok(p[2] > -1);
    else assert.ok(p[2] < -1.5);
    shoot(g, 'pistol', [0, p[1], 1], [0, 0, -1]);
    assert.equal(g.s.tanks.length, 0);
    assert.ok(g.events.some((e) => e.type === 'explosion' && e.kind === 'propane'));
  }
});
test('a driver turns a boat under walking passengers and a guard on deck', () => {
  const g = new Game(config(9, 2), {
    mission: arena({
      setup: [
        { vehicle: 'glassBoat', tag: 'ferry', at: [0, 0, 0] },
        { spawn: { unit: 'levy', pose: 'guard', deck: 'ferry', fixed: true, at: [0, 0, -1] } },
      ],
    }),
  });
  const p = g.s.players[1];
  p.position = [0.3, 0.45, 1.3];
  const f = g.s.kit[0].frame;
  f.buttons = B.use;
  f.moveY = 1;
  // He goes along the deck to the wheel first.
  for (let i = 0; i < 90 && g.s.players[0].vehicle === null; i++) run(g, 1);
  f.moveX = 0.25;
  g.s.kit[1].frame.moveY = 0.25;
  run(g, 30);
  g.s.kit[1].frame.moveY = 0;
  run(g, 30);
  assert.equal(p.deck, 0);
  assert.ok(p.position[2] < -4);
  assert.equal(g.s.army.view.water[0], 4);
  assert.ok(g.s.army.view.z[0] < -4);
  assert.ok(Math.abs(p.position[1] - 0.45) < 1e-3, String(p.position[1]));
});
test('swimmers float, divers surface on cue, and plate sinks', () => {
  const g = new Game(config(), {
    mission: arena({
      setup: [
        { spawn: { unit: 'knight', at: [0, 0, -4], pose: 'guard' } },
        { spawn: { unit: 'levy', group: 'scout', at: [0, 0, -6], pose: 'guard', diver: true, submerged: true } },
      ],
    }),
  });
  g.world.ground = {
    heightAt: () => 0,
    waterLevel: () => 4,
    wavePush: () => 0,
    nearby: () => [],
  } as unknown as import('../../src/shared/height.ts').HeightField;
  run(g, 30);
  assert.equal(g.s.players[0].swimming, true);
  assert.ok(g.s.players[0].position[1] > 2.5);
  assert.equal(g.s.army.view.water[1], 2);
  g.runtime.act({ divers: 'scout', submerged: false });
  run(g, 150);
  assert.equal(g.s.army.hp[0], 0);
  assert.equal(g.s.army.view.water[1], 1);
  assert.ok(g.s.army.view.y[1] > 2.5);
});
test('handbrake generates sideways slip and a truck can break a wood fence without reversing', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }),
    buildings: [building(wall([0, 0.8, -3], [6, 0.8, 0.08], { kind: 'rail', surface: 'wood', health: 90 }))],
  });
  const f = g.s.kit[0].frame,
    v = g.s.vehicles[0];
  f.buttons = B.use;
  g.tick();
  f.buttons = 0;
  for (let t = 0; t < 90 && (g.s.players[0].vehicle === null || v.settles); t++) g.tick();
  v.speed = 18;
  v.velocity[0] = 0; v.velocity[2] = -18;
  run(g, 5);
  assert.equal(g.world.hp[0], 0);
  assert.ok(v.speed > 10);
  f.moveX = 1;
  f.buttons = B.crouch;
  // With a real weight behind it (shared/car.ts) the tail takes half a second to come round.
  run(g, tyres.on ? 18 : 10);
  assert.ok(Math.abs(v.slip!) > 1);
});

test('a ram or falcon mark keeps the crossbows to one wind-up', () => {
  for (const ram of [true, false]) {
    const g = new Game(config());
    g.runtime.act({ spawn: { unit: 'crossbowman', at: [0, 0, -12], count: 6 } });
    if (ram) g.runtime.act({ spawn: { unit: 'ram', at: [0, 0, -18] } });
    else g.s.players[0].markedTicks = 60;
    g.s.army.delay.fill(0);
    g.tick();
    assert.equal(g.s.army.wind.filter((v) => v > 0).length, 1);
  }
});
test('a pavise takes more speed than a levy and a dragged soldier stays with the bumper', () => {
  const results = [];
  for (const unit of ['levy', 'pavise'] as const) {
    const g = new Game(config(), {
      mission: arena({
        setup: [{ vehicle: 'pickup', at: [0, 0, 0] }, { spawn: { unit, at: [0, 0, -3], yaw: Math.PI } }],
      }),
    });
    const v = g.s.vehicles[0],
      a = g.s.army;
    v.speed = 22;
    if (unit === 'pavise') {
      a.view.shield[0] = 15;
      a.deployed[0] = 1;
    }
    g.tick();
    assert.ok(a.drag[0]);
    run(g, 4);
    // With tyres the loss comes in over some steps.
    assert.ok(a.view.z[0] < -4);
    run(g, 8);
    results.push(v.speed);
  }
  assert.ok(results[1] < results[0] * 0.8, results.join(' '));
});
test('swimming and submerged ranks survive save and restore with the same current', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', pose: 'spectate', at: [0, 0, -4] } }] }),
  });
  const flood = { startZ: 0, endZ: 20, frontZ: 0, drawdown: 0, crest: 1 };
  g.world.ground = {
    flood,
    heightAt: () => 0,
    waterLevel: () => 4,
    wavePush: () => 3 * flood.crest,
    nearby: () => [],
  } as unknown as import('../../src/shared/height.ts').HeightField;
  g.s.flood = flood;
  const save = g.save();
  run(g, 15);
  const after = g.save();
  assert.ok(after.state.army.view.z[0] > -3);
  assert.ok(after.state.players[0].position[2] > 1);
  g.runtime.act({ flood: { crest: 0 } });
  g.restore(save);
  run(g, 15);
  assert.deepEqual(g.save(), after);
});
