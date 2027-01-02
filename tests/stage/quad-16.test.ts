import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('the Quad camps carry the light from the breach to the signal fire', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '16-first-day';
  const s = new Session({ mission, act: 'quad', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const { notes } = new Stage(firstDay).read(s.game, snapshot, []);
  let from: Vec3[] = [[-286, -10, 30], [-291, -9, 32], [-282, -9, 33]];
  for (const key of ['quadPowderfire', 'quadCooksfire', 'engineLight', 'quadSmithsfire', 'far/signal']) {
    const light = notes.find(n => n.key === key)!;
    const [a, b, c] = light.position, h = world.groundHeight(a, c, b + 0.2);
    for (const [x, y, z] of from) {
      assert.ok(Math.hypot(x - a, z - c) < 42, key);
      assert.ok(!world.covered(x, y + 1.55, z, a, b, c), key);
    }
    if (key.startsWith('quad')) {
      assert.ok(Math.abs(b - h - 0.18) < 0.04, key);
      assert.ok(!world.blocked(a, h + 0.04, c, 0.3, 1.65), key);
    }
    from = [[a, h, c]];
  }
});

test('the crew says each Quad route once whether the pause or the landmark comes first', async () => {
  const { firstDay } = await import('../../content/missions/16-first-day/index.ts');
  const quad = firstDay().acts!.find(a => a.id === 'quad')!;
  for (const name of ['engine', 'round']) {
    const line = quad.beats!.find(b => b.id === name)!;
    const counters = {}, beats = { ['quad/' + name]: false };
    // The engine stands: whoever has shot it to pieces hears nothing more about it.
    const army = { groups: ['', 'gun'], group: [1], hp: [1], view: { count: 1 } };
    const c = { counters, tick: 3000, elapsed: 100, g: { s: { counters, acts: { beats }, army } },
      near: (which: string) => which === name } as unknown as Parameters<NonNullable<typeof quad.nudge>>[0];
    assert.ok(line.when(c));
    army.hp[0] = 0;
    assert.equal(line.when(c), name === 'round', 'a broken engine');
    army.hp[0] = 1;
    beats['quad/' + name] = true;
    assert.equal(quad.nudge!(c), undefined);
    beats['quad/' + name] = false;
    assert.deepEqual(quad.nudge!(c), line.actions);
    assert.equal(quad.nudge!(c), undefined);
    assert.ok(!line.when(c));
  }
});

test('the open side of the engine leads as far as the gate without a jump or a detour', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '16-first-day';
  const s = new Session({ mission, act: 'quad', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const f = new Stage(firstDay).read(s.game, snapshot, []);
  let starts = [[-286, 30], [-291, 32], [-282, 33]];
  for (const key of ['quadPowderfire', 'quadCooksfire', 'engineLight', 'quadSmithsfire', 'stockade']) {
    const [a, , c] = key === 'stockade' ? f.at(key) : f.notes.find(n => n.key === key)!.position;
    for (const [x, z] of starts) {
      const y = world.groundHeight(x, z, -8), b = world.groundHeight(a, c, -8);
      let last = y;
      for (let k = 0; k <= 200; k++) {
        const t = k / 200, u = x + (a - x) * t, v = z + (c - z) * t, h = world.groundHeight(u, v, y + 0.5 + (b - y) * t);
        assert.ok(Math.abs(h - last) < 0.31 && !world.blocked(u, h + 0.04, v, 0.32, 1.65), [key, u, v].join(' '));
        last = h;
      }
    }
    starts = [[a, c]];
  }
});

test('from the rubble of the breach the first lamp shows the line to the camps, and each the next', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '16-first-day';
  const s = new Session({ mission, act: 'quad', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game, f = new Stage(firstDay).read(s.game, snapshot, []);
  // Where somebody without the way stood for nine minutes.
  let eyes = [[-311, 39], [-313, 40], [-309, 38]].map(([x, z]) => [x, world.groundHeight(x, z, -5) + 1.55, z]);
  for (const key of ['quadFootfire', 'quadLinefire', 'engineLight']) {
    const [a, b, c] = f.notes.find(n => n.key === key)!.position;
    for (const [x, y, z] of eyes) assert.ok(!world.covered(x, y, z, a, b, c), `${key} from ${x},${z}`);
    eyes = [[a, b + 1.2, c]];
  }
});

test('beyond the camps no lamp behind outshines the one ahead, but a friend further back still has his', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '16-first-day', players = [0, 1].map(id => ({ id, name: '', character: 'raghav' as const }));
  const s = new Session({ mission, act: 'quad', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]), stage = new Stage(firstDay);
  const read = (...x: number[]) => { x.forEach((v, i) => { snapshot.players[i].position = [v, -9.9, 17]; }); return (key: string) => stage.read(s.game, snapshot, []).notes.find(n => n.key === key)!.cd!; };
  const passed = read(-186, -188), ahead = passed('quadSmithsfire');
  for (const key of ['quadFootfire', 'quadLinefire', 'quadPowderfire', 'quadCooksfire', 'engineLight']) assert.ok(passed(key) * 3 < ahead, key);
  const late = read(-186, -285);
  for (const key of ['quadLinefire', 'quadPowderfire', 'quadCooksfire']) assert.ok(late(key) > 300, key);
});
