import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';
import { TRAILS } from '../../content/missions/14-office-hours/places.ts';

test('the last torch still burns for the player halfway up the ramp to the crane', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const player = snapshot.players[0];
  for (const [i, at] of TRAILS.stair.entries()) {
    const [a, b, c] = player.position, [x, y, z] = at;
    const f = new Stage(officeHours).read(s.game, snapshot, []);
    const light = f.notes.find(n => n.key === 'wayLightstair' + i)!;
    assert.ok(light.cd! > 1000, 'dark at ' + i);
    assert.ok(!world.covered(a, b + 1.55, c, ...light.position), 'hidden at ' + i);
    assert.ok(Math.abs(world.groundHeight(x, z, y + 0.4) - y) < 0.05, 'floating at ' + i);
    assert.ok(!world.blocked(x, y + 0.04, z, 0.25, 1.7), 'blocked at ' + i);
    player.position = [...at];
  }
});

test('the top tread is visible from the far side of every return landing', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours';
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  for (let k = 0; k < 6; k++) {
    const y = -1.4 + 4.4 * k;
    snapshot.players[0].position = [-791, y, 267];
    const f = new Stage(officeHours).read(s.game, snapshot, []);
    const high = f.notes.find(n => n.key === 'stairHigh' + k)!;
    const [u, h, v] = high.position, floor = world.groundHeight(u, v, h + 0.2);
    assert.ok(floor > y + 1.7 && floor <= y + 2.25);
    assert.ok(!world.blocked(u, floor + 0.04, v, 0.29, 1.65));
    for (const [x, z] of [[-791, 267], [-792, 265], [-792, 269], [-791.8, 268.4]]) {
      assert.ok(!world.covered(x, y + 1.55, z, ...high.position), [k, x, z].join(','));
    }
  }
});

test('each half landing reveals the opposite flight, including the last climb to the roof', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours';
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  for (let k = 0; k < 6; k++) {
    const y = -1.4 + 4.4 * k;
    snapshot.players[0].position = [-797, y + 2.2, 269];
    const f = new Stage(officeHours).read(s.game, snapshot, []);
    const low = f.notes.find(n => n.key === 'stairLow' + (k + 1))!;
    const [u, h, v] = low.position, floor = world.groundHeight(u, v, h + 0.2);
    assert.ok(floor > y + 4 && floor <= y + 4.45);
    assert.ok(!world.blocked(u, floor + 0.04, v, 0.31, 1.65));
    for (const [x, z] of [[-797, 267], [-797, 269], [-796.25, 269.15], [-795, 269], [-795.5, 269]]) {
      const eye = world.groundHeight(x, z, y + 2.55) + 1.55;
      assert.ok(!world.covered(x, eye, z, ...low.position), [k, x, z].join(','));
    }
  }
});

test('from the last steps of every flight the lamp on the floor ahead can be seen, and from there the next flight', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours';
  const s = new Session({ mission, act: 'site', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(officeHours);
  for (let k = 0; k < 5; k++) {
    const y = -1.4 + k * 4.4;
    snapshot.players[0].position = [-794, y + 3.95, 267.6];
    const { notes } = stage.read(s.game, snapshot, []), land = notes.find(n => n.key === 'stairLand' + k)!;
    assert.ok(land.cd! > 1000, `${k}`);
    const eye = world.groundHeight(-794, 267.6, y + 4.6) + 1.55;
    assert.ok(eye > y + 4 && !world.covered(-794, eye, 267.6, ...land.position), `floor ${k}`);
    const on = world.groundHeight(-791.4, 268.5, y + 5);
    assert.ok(Math.abs(on - y - 4.4) < 0.1, `${k} ${on}`);
    // No more than two of them at a time, or the whole stair is lit.
    assert.ok(notes.filter(n => /^stairLand/.test(n.key) && n.cd! > 0).length <= 2);
  }
});

test('from the first half landing on, the torches one has climbed past no longer call back', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours';
  const s = new Session({ mission, act: 'site', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(officeHours);
  // Also when he takes a step or two back down.
  for (const y of [5.2, 4.4]) {
    snapshot.players[0].position = [-796, y, 269];
    const { notes } = stage.read(s.game, snapshot, []), up = notes.find(n => n.key === 'stairLow2')!;
    for (let i = 0; i < TRAILS.stair.length; i++) assert.ok(notes.find(n => n.key === 'wayLightstair' + i)!.cd! * 5 < up.cd!, `${y} ${i}`);
  }
});

test('the brighter lamp on every landing hangs where one turns, and from under it the next one shows', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours';
  const s = new Session({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  for (let k = 0; k < 6; k++) {
    const y = -1.4 + 4.4 * k;
    snapshot.players[0].position = [-792, y, 269];
    const { notes } = new Stage(officeHours).read(s.game, snapshot, []), at = (key: string) => notes.find(n => n.key === key)!;
    const turn = at('stairTurn' + k), next = at('stairLow' + (k + 1));
    assert.ok(turn.cd! > at('stairHigh' + k).cd!);
    for (const x of [-792, -793.5, -795]) assert.ok(!world.covered(x, world.groundHeight(x, 269, y + 2.3) + 1.55, 269, ...turn.position), [k, x].join(','));
    assert.ok(!world.covered(-797.1, y + 2.2 + 1.55, 268.5, ...next.position), String(k));
    assert.ok(Math.hypot(turn.position[0] - next.position[0], turn.position[2] - next.position[2]) > 3);
  }
});
