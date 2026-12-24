import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/01-quiet-hours/index.ts';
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
