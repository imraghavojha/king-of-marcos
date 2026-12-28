import { actOf } from '../../src/lab/adapter.ts';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';

test('the swimmers and the walk from the cars converge, with each step on the bank', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'shore', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const stage = new Stage((await loadScore(mission))!);
  const { snapshot, events } = s.step([]);
  const f = stage.read(s.game, snapshot, events);
  for (const prefix of ['wet', 'fled']) {
    const prints = f.notes.filter(n => n.model === 'wetPrint' && n.key.startsWith(prefix));
    assert.ok(prints.length > 25);
    for (const [i, n] of prints.entries()) {
      const [x, y, z] = n.position;
      assert.ok(Math.abs(s.game.world.groundHeight(x, z, y + 0.65) - y) < 2.5, n.key);
      if (z > -530) assert.ok(Math.cos(n.yaw) > 0, n.key + ' points back to the cars');
      if (!i) continue;
      const [a, , b] = prints[i - 1].position;
      assert.ok(Math.hypot(x - a, z - b) < 1.25, n.key + ' skips a step');
    }
  }
});

test('the second lamp leads into the slip before the trail can turn back towards the cars', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'shore', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]);
  const f = new Stage((await loadScore(mission))!).read(s.game, snapshot, events);
  const { world } = s.game;
  const flame = f.notes.find(n => n.key === 'bankShoesfire')!.position;
  const [x, y, z] = f.notes.find(n => n.key === 'bankShoes')!.position;
  for (const [a, b] of [[891, -499], [887, -505], [884, -508]]) {
    assert.ok(!world.covered(a, world.groundHeight(a, b, -36) + 1.55, b, ...flame));
  }
  // A walker stopping two metres short should already hear the next scene.
  const p = s.game.s.players[0];
  p.position = [x, y, z + 2];
  for (let i = 0; i < 4; i++) s.step([]);
  assert.equal(actOf(s.step([]).snapshot), 'coats');
});

test('the wet trail goes around the obstructions from the slip to the hill door', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'coats', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]);
  const { world } = s.game;
  const stage = new Stage((await loadScore(mission))!);
  for (const [a, b] of [[883, -535], [864, -566]]) {
    snapshot.players[0].position = [a, world.groundHeight(a, b, -27), b];
    const prints = stage.read(s.game, snapshot, events).notes.filter(n => n.model === 'wetPrint' && n.key.startsWith('wet') && n.position[2] <= -515);
    assert.ok(prints.length > 25);
    for (const n of prints) {
      const [x, y, z] = n.position;
      const h = world.groundHeight(x, z, y + 0.8);
      assert.ok(!world.blocked(x, h + 0.04, z, 0.32, 1.65), n.key + ' blocked at ' + n.position);
    }
  }
});

test('from the slip the wet footprints stay lit around the bank towards the hill', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'coats', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]);
  const { notes } = new Stage((await loadScore(mission))!).read(s.game, snapshot, events);
  const { world } = s.game;
  let [x, y, z] = notes.find(n => n.key === 'bankShoes')!.position;
  for (const key of ['bankReeds', 'bankSlope']) {
    const lamp = notes.find(n => n.key === key + 'fire')!;
    const [a, b, c] = notes.find(n => n.key === key)!.position;
    assert.ok(c < z && Math.abs(world.groundHeight(a, c, b + 0.4) - b) < 0.05);
    assert.ok(!world.covered(x, y + 1.55, z, ...lamp.position));
    assert.ok(!world.covered(x, y + 1.55, z + 2, ...lamp.position));
    for (let i = 0; i <= 100; i++) {
      const u = x + (a - x) * i / 100, v = z + (c - z) * i / 100;
      assert.ok(!world.blocked(u, world.groundHeight(u, v, -34) + 0.04, v, 0.32, 1.65), key);
    }
    [x, y, z] = [a, b, c];
  }
});

test('from the slope lamps lead round to the terrace and in, the ones behind burn low, and from the shore they are out', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'coats', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage((await loadScore(mission))!);
  const read = (x: number, y: number, z: number) => { snapshot.players[0].position = [x, y, z]; return stage.read(s.game, snapshot, []).notes; };
  let eye: number[] = [881, -35, -561];
  const notes = read(881, -35, -561);
  for (const i of [0, 1, 2]) {
    const [a, b, c] = notes.find(n => n.key === `terrace${i}fire`)!.position;
    assert.ok(!world.covered(eye[0], world.groundHeight(eye[0], eye[2], eye[1] + 0.6) + 1.55, eye[2], a, b, c), `${i}`);
    assert.ok(notes.find(n => n.key === `terrace${i}fire`)!.cd! > 380);
    eye = [a, b, c];
  }
  // Nothing at the water calls back somebody who is already round.
  assert.ok(read(857, -35.2, -543).every(n => !/^bank.*fire$/.test(n.key) || n.cd! < 60));
  assert.ok(read(883, -37.8, -515).some(n => n.key === 'bankReedsfire' && n.cd! > 380));
  // Below the wall, where a lamp up there held somebody for nineteen minutes.
  for (const [x, y, z] of [[874, -39, -531], [883, -38, -528]]) assert.ok(!read(x, y, z).some(n => /^terrace.fire$/.test(n.key)));
});
