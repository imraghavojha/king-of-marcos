import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/01-quiet-hours/index.ts';
import { shy } from '../../content/missions/01-quiet-hours/dropped.ts';
import { ahead, progress, road } from '../../content/missions/01-quiet-hours/places.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { Action, Mission } from '../../src/sim/mission.ts';

const M = mission as unknown as Mission;

test('once out of the gate, the way never points backwards', () => {
  let reached = 1,
    seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let last = -1;
  for (let i = 1; i + 1 < road.length; i++)
    for (let k = 0; k < 40; k++) {
      // Wanders across the road and back along it, up to 25 m each way.
      const t = Math.min(1, Math.max(0, k / 40 + (roll() - 0.5) * 0.5));
      const p: Vec3 = [
        road[i][0] + (road[i + 1][0] - road[i][0]) * t + (roll() - 0.5) * 50,
        road[i][1],
        road[i][2] + (road[i + 1][2] - road[i][2]) * t + (roll() - 0.5) * 50,
      ];
      reached = progress(p, reached);
      const now = road.indexOf(ahead(p, reached));
      if (now >= 0) {
        assert.ok(now >= last, `${now} after ${last}`);
        last = now;
      }
    }
  assert.equal(last, road.length - 1);
});

test('the loose horse shies from whoever is near, even when no way leads from them to it', () => {
  const horse = { position: [3575.4, -31.9, -346], health: 100, occupants: [] } as { position: number[]; health: number; occupants: number[]; route?: number[][] };
  const player = (x: number, health = 100) => ({ health, vehicle: null, stance: 'stand', position: [x, -31.9, -346] });
  const c = { vehicle: () => horse, counters: {}, tick: 1000, g: { s: { counters: {} } }, players: [player(3574, 0), player(3581), player(3578)], nearest: () => undefined, act: () => {} };
  shy(c as unknown as Parameters<typeof shy>[0]);
  assert.ok(horse.route, 'it goes');
  delete horse.route;
  c.players = [player(3574, 0)];
  c.counters = {};
  shy(c as unknown as Parameters<typeof shy>[0]);
  assert.equal(horse.route, undefined, 'nobody alive is near');
});
test('text stays rare: four words at most for a goal, and never the same goal twice', () => {
  const goals = M.acts!.flatMap((a) => (a.goal ? [a.goal] : []));
  assert.ok(goals.every((g) => g.split(' ').length <= 4));
  assert.equal(new Set(goals).size, goals.length);
  assert.equal(M.acts![0].goal, undefined, 'nothing is explained before the horn');
});

test('nobody starts with a gun, three lie about, and the first one stands behind the door that opens for whoever ran', () => {
  assert.deepEqual(M.weapons, []);
  const guns = (list: Action[] = []) => list.flatMap((a) => ('reward' in a && !['ammo', 'heal', 'repair'].includes(a.reward) ? [a.reward] : [])).sort();
  assert.deepEqual(guns(M.setup), ['doubleBarrel', 'pistol', 'pumpShotgun']);
  const door = M.acts!.flatMap((a) => a.big?.steps ?? []).filter((s) => guns(s.actions).length);
  assert.deepEqual(door.map((s) => [s.id, guns(s.actions)]), [['quiet', ['huntingRifle']]]);
});

const built = existsSync('assets/built/' + INDEX_PATH);
for (const who of ['jumper', 'thief'])
  test(`on the real level, the ${who} still gets to the overpass`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const { play } = await import('./m1/play.ts');
    const r = play(who, 1);
    assert.equal(r.end, 'finished', JSON.stringify(r));
    assert.ok(r.acts.run !== undefined || r.acts.armed !== undefined, 'the horn went');
  });

// A film once ended after a minute and a half in the stairwell, with nothing happening. Wherever somebody stands, the morning goes on.
const SPOTS: Record<string, Vec3> = { bedroom: [3517.8, -25.36, -294.5], living: [3520.2, -25.36, -297], balcony: [3517.4, -25.36, -300], stairwell: [3508.6, -31.86, -278.8], laundry: [3512.9, -31.86, -282.6], hedge: [3505.5, -32.6, -313.5] };
for (const [name, at] of Object.entries(SPOTS))
  test(`from the ${name} the run begins within a sensible time, and then somebody knows where to`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const { Game } = await import('../../src/sim/index.ts'), { level } = await import('./m1/level.ts');
    const g = new Game({ mission: M.id, seed: 3, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: M, ...level(M), capacity: 3000 });
    let t = 0, heard = 0, target = false;
    for (; t < 30 * 175 && g.s.objective?.id !== 'run'; t++) {
      if (t === 20 * 30) g.s.players[0].position = [...at];
      for (const e of g.tick().events) if (e.type === 'mission' && /cranks|moment\/|life\//.test(e.phase)) heard = t;
    }
    assert.equal(g.s.objective?.id, 'run', 'still at home after ' + t / 30 + ' s');
    assert.ok(t / 30 < 150, `${name}: ${(t / 30).toFixed(0)} s`);
    assert.ok(heard > 0 && t - heard < 45 * 30, `${name}: nothing to hear for ${((t - heard) / 30).toFixed(0)} s`);
    for (let k = 0; k < 90 && !target; k++) target = !!g.tick().snapshot.objective?.target;
    assert.ok(target, 'nobody shows the way');
  });

test('the dust of both falls starts on the ground, and that of the wing reaches the shutter', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { Course } = await import('../../src/shared/course.ts'), { starts } = await import('../../src/shared/gust.ts'), { course } = await import('../../content/missions/01-quiet-hours/run.ts'), { PORCH } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { World } = await import('../../src/sim/world.ts'), { level } = await import('./m1/level.ts'), l = level(mission), w = new World(l.buildings, l.ground, []), c = new Course(course);
  for (const id of ['corner', 'wing']) {
    const i = course.pieces!.findIndex((p) => p.id === id), [front] = course.pieces![i].fronts!;
    c.state.starts[i] = 1;
    const at = starts(c, i, front);
    assert.ok(Math.abs(at[1] - w.groundHeight(at[0], at[2], at[1] + 0.6)) < 0.25, `${id}: starts at ${at.map((v) => v.toFixed(2))}`);
    if (id === 'wing') assert.ok(Math.hypot(at[0] - PORCH[0], at[2] - PORCH[2]) < front.far - 3);
  }
});
