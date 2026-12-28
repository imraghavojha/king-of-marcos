import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Directions, directions } from '../../src/client/audio/directions.ts';
import { specOf } from '../../src/client/audio/sounds.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';

const frame = (tick: number, x = 0, target: Vec3 | null = [20, 0, 0], id = 'street') => ({
  tick, players: [{ id: 0, position: [x, 0, 0], health: 100 }], objective: { id, target, progress: 0 },
} as Snapshot);

test('two calls at 25 and 45 seconds, including sparse snapshots, and no loop', () => {
  const route = new Directions(), calls = [];
  for (const tick of [0, 749, 750, 750, 752, 1349, 1351, 4050]) if (route.read(frame(tick), false)) calls.push(tick);
  assert.deepEqual(calls, [750, 1351]);
});

test('any living player gaining ground buys the whole party another 25 seconds', () => {
  const route = new Directions();
  const step = (tick: number, x: number, hp = 100) => {
    const s = frame(tick, 19);
    s.players.push({ ...s.players[0], id: 1, position: [x, 0, 0], health: hp });
    return route.read(s, false);
  };
  assert.equal(step(0, 0), undefined);
  assert.equal(step(745, 2), undefined);
  assert.equal(step(750, 2), undefined);
  assert.deepEqual(step(1495, 12, 0), [20, 0, 0]);
  assert.equal(step(1550, 12), undefined);
  assert.equal(step(1650, 15), undefined);
  assert.equal(step(2095, 15), undefined);
  assert.ok(step(2400, 15));
});

test('a moving goal cannot buy time and the current turn wins after speech', () => {
  const route = new Directions();
  route.read(frame(0), false);
  route.read(frame(600, 0, [6, 0, 0]), false);
  assert.equal(route.read(frame(750), true), undefined);
  assert.deepEqual(route.read(frame(760, 0, [0, 2, -8]), false), [0, 2, -8]);
  assert.equal(route.read(frame(1360, 0, null), false), undefined);
  assert.equal(route.read(frame(1600), false), undefined);
  assert.equal(route.read(frame(2380, 0, [1, 1, 0], 'next'), false), undefined);
  route.reset();
  assert.equal(route.read(frame(3380), false), undefined);
});

test('every campaign act with a route has a positional sound', async () => {
  for (const id of CAMPAIGN) {
    const m = await loadMission(id);
    for (const act of m.acts!) {
      if (id === '11-last-mile' && act.id === 'garage') { assert.equal(act.beacon, null); continue; }
      const key = directions[id]?.[act.id];
      assert.ok(key, id + '/' + act.id);
      assert.ok(['call', 'world', 'hit', 'loud'].includes(specOf(key).bus), key);
    }
  }
});

const path = 'assets/built/audio/sounds.json';
test('all calls are existing one-shot effects', { skip: !existsSync(path) }, () => {
  const bank = JSON.parse(readFileSync(path, 'utf8')).sfx;
  for (const key of new Set(Object.values(directions).flatMap(Object.values))) assert.equal(bank[key]?.loop, 0, key);
});

test('the mixer hears the new direction, including height, even on a long street', async () => {
  const { Cues } = await import('../../src/client/audio/cues.ts');
  const ctx = { snapshot: frame(0, 0, [0, 0, 90], 'line') };
  const calls: [string, number, number, number][] = [];
  const mixer = {
    now: 1, ear: { x: 0, y: 0, z: 0 },
    distance: (...p: Vec3) => Math.hypot(...p),
    play: (id: string, ...p: Vec3) => calls.push([id, p[0], p[1], p[2]]),
  };
  const cues = new Cues({ ctx, mixer, mission: '02-toll-road' } as unknown as ConstructorParameters<typeof Cues>[0]);
  cues.update();
  ctx.snapshot = frame(750, 0, [30, 40, 0], 'line');
  cues.update();
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'car.horn');
  assert.ok(Math.abs(calls[0][1] - 10.8) < 0.01 && Math.abs(calls[0][2] - 14.4) < 0.01);
  assert.equal(calls[0][3], 0);
});

test('at home a knock follows the neighbour through the gallery, alone or with friends', async () => {
  const { Cues } = await import('../../src/client/audio/cues.ts');
  for (const crew of [1, 4]) {
    const s = frame(0, 0, null, 'home');
    for (let id = 1; id < crew; id++) s.players.push({ ...s.players[0], id });
    s.people = [
      { id: 'mate', kind: 'student', mode: 'wait', position: [3, 0, -2] },
      { id: 'runner0', kind: 'student', mode: 'wait', position: [-3, 0, 2] },
    ];
    const calls: unknown[][] = [];
    const mixer = {
      now: 1, ear: { x: 0, y: 0, z: 0 },
      distance: (...p: Vec3) => Math.hypot(...p),
      play: (...args: unknown[]) => calls.push(args.slice(0, 4)),
    };
    const cues = new Cues({ ctx: { snapshot: s }, mixer, mission: '01-quiet-hours' } as unknown as ConstructorParameters<typeof Cues>[0]);
    cues.update();
    s.tick = 750;
    cues.update();
    s.people[crew === 1 ? 0 : 1].position = [6, -2, -4];
    s.tick = 1350;
    cues.update();
    assert.deepEqual(calls, [['knock', ...(crew === 1 ? [3, 0, -2] : [-3, 0, 2])], ['knock', 6, -2, -4]]);
    assert.equal(s.objective!.target, null);
  }
});
