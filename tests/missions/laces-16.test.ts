import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/16-first-day/index.ts';
import { BENCH } from '../../content/missions/16-first-day/life.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { life } from '../../src/client/stage/missions/16-life.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';

for (const event of ['quad/rise', 'life/laces/spoiled', 'life/laces/used']) {
  test('at the bench both walk through the change at ' + event, () => {
    const cues = new Map<string, number>(), previous = new Map<string, Vec3>();
    let nearest = Infinity;
    for (let tick = 1; tick <= 1800; tick++) {
      if (tick === (event === 'quad/rise' ? 981 : 1101)) cues.set(event, tick);
      const f = new Frame(mission, { tick, players: [{ position: BENCH }] } as Snapshot, cues, 'wall', tick / 30);
      life(f);
      for (const key of ['life/laces/boy', 'neighbour']) {
        const p = f.notes.find(n => n.key === key)!.position, before = previous.get(key);
        if (before) assert.ok(Math.hypot(p[0] - before[0], p[2] - before[2]) <= 0.14, key + ' jumped at ' + tick);
        previous.set(key, p);
      }
      const a = previous.get('neighbour')!, b = previous.get('life/laces/boy')!;
      nearest = Math.min(nearest, Math.hypot(a[0] - b[0], a[2] - b[2]));
    }
    assert.ok(nearest > 0.6, 'the two came within ' + nearest);
  });
}
