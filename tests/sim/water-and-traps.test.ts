import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { arena, config, building, wall } from './arenas.ts';
import { GROUND_PATH, loadHeight } from '../../src/shared/height.ts';
import { INDEX_PATH, tilePath, heroId, cutGround, loadCityTile } from '../../src/shared/city-load.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
const frame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, seq: 1 };
const installed = existsSync('assets/built/' + INDEX_PATH) && existsSync('assets/built/' + GROUND_PATH);
function load(slug: string) {
  const data = (name: string) => {
    const b = readFileSync('assets/built/' + name);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  };
  const cityIndex = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
  const id = heroId(cityIndex, slug),
    ground = loadHeight(data(GROUND_PATH));
  cutGround(ground, cityIndex.cuts);
  const buildings = loadCityTile(data(tilePath(cityIndex.buildings[id].tile))).buildings;
  return { cityIndex, ground, buildings };
}
test('Arba pool follows the visual outline and water height without wetting the deck', () => {
  const g = new Game(config());
  assert.equal(g.world.waterHeight(3541.43, -344.29), -32);
  assert.equal(g.world.waterHeight(3540, -333.6), -Infinity);
  assert.equal(g.world.waterHeight(3540.5, -352), -Infinity);
});
test('real clubhouse pool supports swimming and the beach leads out', { skip: installed ? false : 'the city is not built here: tools/cloud/setup.sh' }, () => {
  const g = new Game(config(), { mission: arena({ start: [3541.43, -32, -344.29] }), ...load('arba-club') });
  const p = g.s.players[0];
  for (let i = 0; i < 40; i++) {
    const next = stepMovement(p, frame, g.world);
    g.tick();
    assert.equal(p.swimming, next.swimming);
  }
  assert.equal(p.swimming, true);
  assert.ok(p.position[1] >= -33.11);
  p.position = [3530.13, -31.86, -354.58];
  g.tick();
  assert.equal(p.swimming, false);
});
// A blind player spent a minute in it: against the edge, with the jump key, between the rails. Only the shallow corner let him out.
test('out of the clubhouse pool he pulls himself up at the rim, whichever way he swims, with and without the jump key', { skip: installed ? false : 'the city is not built here: tools/cloud/setup.sh' }, () => {
  const g = new Game(config(), { mission: arena({ start: [3541.43, -32, -344.29] }), ...load('arba-club') }), p = g.s.players[0];
  const stuck: string[] = [];
  let seq = 0, climbs = 0;
  const go = (input: Partial<typeof frame>) => {
    const next = { ...frame, ...input, seq: ++seq };
    g.input(0, next);
    const told = stepMovement(p, next, g.world);
    g.tick();
    assert.equal(p.swimming, told.swimming);
    assert.equal(p.motion!.action, told.motion!.action);
    assert.ok(Math.hypot(...p.position.map((v, i) => v - told.position[i])) < 0.02, 'the player sees what the host has');
  };
  for (const jumps of [false, true]) for (let k = 0; k < 16; k++) {
    const yaw = (k * Math.PI) / 8;
    p.position = [3541.43, -32, -344.29];
    p.velocity = [0, 0, 0];
    p.health = 100;
    for (let i = 0; i < 20; i++) go({ yaw });
    assert.ok(p.swimming, 'he begins in the water');
    let out = false, climbed = false;
    for (let i = 0; i < 360 && !out; i++) {
      go({ yaw, moveY: 1, buttons: jumps && i % 20 === 0 ? Button.jump : 0 });
      climbed ||= p.motion!.action === 'climb';
      out = !p.swimming && p.stance === 'stand' && p.position[1] > -32.15;
    }
    // On the beach he has ground under his feet again, up to his thighs in the water. Its rim is higher than a step: there he jumps, like at every other edge.
    if (!out && !p.swimming) for (let i = 0; i < 90 && !out; i++) {
      go({ yaw, moveY: 1, buttons: i % 30 === 0 ? Button.jump : 0 });
      out = p.stance === 'stand' && p.position[1] > -32.15;
    }
    if (climbed) climbs++;
    if (!out) stuck.push(`${jumps ? 'jumping' : 'swimming'} ${k * 22.5}: ${p.position.map((v) => v.toFixed(2))}`);
  }
  assert.deepEqual(stuck, []);
  assert.ok(climbs >= 24, `${climbs} of 32 over the rim`);
});
test('after a small deck gives way, a follower climbs onto the intact lip', () => {
  const g = new Game(config(), {
    mission: arena({
      start: [0, 1.62, -4],
      setup: [
        { person: 'guest', kind: 'prisoner', at: [0, 0, 0] },
        { person: 'guest', mode: 'follow' },
      ],
    }),
    buildings: [
      building(
        wall([0, 0.81, 0], [1, 0.81, 1], { kind: 'floor' }),
        wall([0, 0.81, -3], [3, 0.81, 2], { kind: 'floor' }),
      ),
    ],
  });
  g.world.collapse(g, 6, [0]);
  const q = g.s.people[0];
  for (let t = 0; t < 60; t++) g.tick();
  assert.ok(q.position[1] > 1.5 && q.position[2] < -2);
});
test('both theatre traps release players, companions and soldiers without teleporting', { skip: installed ? false : 'the city is not built here: tools/cloud/setup.sh' }, () => {
  const assets = load('theatre-center');
  for (const center of [
    [142.463, -33.67, 258.479],
    [150.379, -33.67, 257.323],
  ] as Vec3[]) {
    const [x, y, z] = center;
    const stage = assets.buildings.find((b) => b.id === heroId(assets.cityIndex, 'theatre-center'))!;
    const trap = stage.panels.findIndex(
      (p) => p.kind === 'floor' && Math.hypot(x - p.center[0], z - p.center[2]) < 0.05,
    );
    assert.ok(trap >= 0);
    const at: Vec3 = [x, y - 1.62, z];
    const g = new Game(config(), {
      mission: arena({
        start: [x, y, z - 3],
        setup: [
          { collapse: stage.id, panels: [trap] },
          { spawn: { unit: 'levy', at, fixed: true } },
          { person: 'ally', kind: 'neighbour', at },
          { person: 'ally', mode: 'follow' },
        ],
      }),
      ...assets,
    });
    for (let i = 0; i < 50; i++) g.tick();
    assert.ok(g.s.people[0].position[1] > y - 0.1, 'companion exits');
    assert.ok(g.s.army.view.y[0] > y - 0.1, 'soldier exits');
    const p = g.s.players[0];
    p.position = [...at];
    g.input(0, { ...frame, moveY: 1 });
    let climbed = false;
    // 1.62 m on his own arms take him a second, after half a second of walking to the edge.
    for (let i = 0; i < 44; i++) {
      const before = [...p.position];
      const prediction = stepMovement(p, { ...frame, moveY: 1 }, g.world);
      g.tick();
      assert.deepEqual(p.position, prediction.position);
      assert.ok(Math.hypot(...p.position.map((v, i) => v - before[i])) < 0.4);
      if (p.stance === 'mantle') climbed = true;
    }
    assert.ok(climbed && p.position[1] > y - 0.1, 'forward movement reaches the stage');
  }
});

test('walking through an open side of a damaged deck does not force a climb', () => {
  const g = new Game(config(), {
    mission: arena({ start: [0, 0, 0] }),
    buildings: [
      building(
        wall([0, 0.81, 0], [1, 0.81, 1], { kind: 'floor' }),
        wall([0, 0.81, 3], [3, 0.81, 2], { kind: 'floor' }),
      ),
    ],
  });
  g.world.collapse(g, 6, [0]);
  g.input(0, { ...frame, moveY: 1 });
  // Until he is well out from under it, however long he takes to get going. Two seconds are plenty for two metres.
  for (let i = 0; i < 60 && g.s.players[0].position[2] >= -2; i++) {
    const p = g.tick().snapshot.players[0];
    assert.equal(p.position[1], 0);
    assert.notEqual(p.stance, 'mantle');
  }
  assert.ok(g.s.players[0].position[2] < -2, `he gets out: ${g.s.players[0].position[2]}`);
});
