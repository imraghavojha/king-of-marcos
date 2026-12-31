import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';

// The horn is for whoever wants it (3e5568b2e): nobody is sent there, so nothing on the floor leads to it. Until then this asked for five lights along the way.
test('the horn has a lamp of its own and no trail of lights, whatever has been taken before', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym', s = new Session({ mission, act: 'ready', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const lights = (done: string) => new Stage(openGym).read(s.game, { ...snapshot, props: snapshot.props!.map((p) => (p.id === done ? { ...p, active: false } : p)) }, []).notes.filter((n) => n.model === 'light' && /^(horn|saddles)/.test(n.key)).map((n) => n.key).sort();
  assert.deepEqual(lights(''), ['hornLamp', 'saddlesLamp']);
  assert.deepEqual(lights('saddles'), ['hornLamp']);
  assert.deepEqual(lights('horn'), ['saddlesLamp']);
});

test('the lamp over the saddles is the brighter one, and is seen from where one comes down to them', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym', s = new Session({ mission, act: 'ready', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { notes } = new Stage(openGym).read(s.game, s.step([]).snapshot, []), lamp = (key: string) => notes.find((n) => n.key === key)!, { world } = s.game;
  assert.ok(lamp('saddlesLamp').cd! > lamp('hornLamp').cd! * 3);
  for (const [x, z] of [[-1139, 53], [-1138, 50], [-1136, 47]]) assert.ok(!world.covered(x, world.groundHeight(x, z, 21.5) + 1.55, z, ...lamp('saddlesLamp').position), `${x} ${z}`);
});

test('the light from the front door leads through the lobby to the courts before the weight room', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '15-open-gym';
  const s = new Session({ mission, act: 'stable', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const { notes } = new Stage(openGym).read(s.game, snapshot, []);
  const lamp = (key: string) => notes.find(n => n.key === key)!;
  const lobby = lamp('lobbyTurn'), court = lamp('courtFloor');
  assert.ok(lamp('saddlesLamp').cd! < lobby.cd! && lobby.cd! < court.cd!);
  const path = (x: number, z: number, light: typeof lobby) => {
    const [a, b, c] = light.position;
    assert.ok(!world.covered(x, 22.64, z, a, b, c));
    for (let i = 0; i <= 50; i++) {
      const u = x + (a - x) * i / 50, v = z + (c - z) * i / 50;
      assert.ok(!world.blocked(u, world.groundHeight(u, v, 22) + 0.03, v, 0.32, 1.65));
    }
  };
  for (const [x, z] of [[-1113, 44], [-1114, 45], [-1111, 46]]) path(x, z, lobby);
  // From there on horses stand in their stalls, and they are solid: seen over their backs, and walked to round them, not much further than straight on.
  const [x, , z] = lobby.position, [X, , Z] = court.position, STEP = 0.4, key = (i: number, k: number) => i + ',' + k, far = new Map([[key(0, 0), 0]]);
  let next = [[0, 0]], there = Infinity;
  while (next.length && there === Infinity) {
    const row: number[][] = [];
    for (const [i, k] of next) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const u = x + (i + a) * STEP, v = z + (k + b) * STEP, to = key(i + a, k + b), way = far.get(key(i, k))! + Math.hypot(a, b) * STEP;
      if (far.has(to) || Math.hypot(u - x, v - z) > 60 || world.blocked(u, world.groundHeight(u, v, 22) + 0.03, v, 0.32, 1.65)) continue;
      far.set(to, way); row.push([i + a, k + b]);
      if (Math.hypot(u - X, v - Z) < 1) there = Math.min(there, way);
    }
    next = row;
  }
  assert.ok(there < Math.hypot(X - x, Z - z) * 1.25, `${there.toFixed(1)} m on foot`);
});
