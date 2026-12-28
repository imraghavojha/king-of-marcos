import test from 'node:test';
import assert from 'node:assert/strict';
import { bolt } from '../../src/client/stage/missions/04-horse.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { RING, ringed, things } from '../../content/missions/04-new-year/camp.ts';
import { stands } from '../../src/sim/mover.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';

test('wherever the Champion falls, his horse gets out by the south gate in bends, through nothing, and stays there', async () => {
  const level = (await levelFor('04-new-year'))(), g = new Game({ mission: '04-new-year', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  const solid = things.filter((t) => (t.kind === 'wreck' || t.kind === 'stakes') && ringed(t.x, t.z) < 0.85), wrong: string[] = [];
  for (let a = 0; a < 6.2; a += 0.7) for (const r of [0.15, 0.7]) for (const look of [0, 2.1, 4.2]) {
    const X = RING.x + Math.cos(a) * RING.rx * r, Z = RING.z + Math.sin(a) * RING.rz * r;
    if (solid.some((t) => Math.hypot(t.x - X, t.z - Z) < 3.6)) continue;
    const from = bowl(X, Z), path = bolt(from, [from[0] - Math.sin(look) * 3, from[1], from[2] - Math.cos(look) * 3]), end = path[path.length - 1], [ex, , ez] = local([end.x, 0, end.z]);
    let y = from[1], bad = 0;
    path.forEach((p, k) => {
      const q = path[k + 1];
      if (q) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 0.25 && Math.abs(q.yaw - p.yaw) < 0.07, 'no jump and no spin');
      y = g.world.groundHeight(p.x, p.z, y + 0.6);
      if (k % 3 === 0 && stands(g, p.x, y, p.z, p.yaw)) bad++;
    });
    if (bad || path.length > 30 * 30 || ringed(ex, ez) < 1.05) wrong.push(`${X.toFixed(0)},${Z.toFixed(0)} ${look}: ${bad} in something, ${(path.length / 30).toFixed(0)} s, ends ${ex.toFixed(0)},${ez.toFixed(0)}`);
  }
  assert.deepEqual(wrong, []);
});
