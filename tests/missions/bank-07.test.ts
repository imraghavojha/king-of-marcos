import { levelFor } from '../../tools/lab/level.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import mission from '../../content/missions/07-high-water/index.ts';
import { ebb, DOWN } from '../../content/missions/07-high-water/lakeside.ts';
import { lake, RISE } from '../../content/missions/07-high-water/basin.ts';
import { BOOTMAN, highWater } from '../../src/client/stage/missions/07.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('the mechanic settles onto the bank as the lake drains and only tips the boot in the quiet afterwards', async () => {
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission.id))());
  const { snapshot } = g.tick(), cues = new Map([['lake/jam', 0]]);
  let last: Vec3 | undefined;
  for (let tick = 0; tick <= (DOWN + 14) * 30; tick += 3) {
    const t = tick / 30, after = t - DOWN - 1.5;
    const flood = lake(RISE * ebb(t));
    const f = new Frame(g.mission, { ...snapshot, tick, flood }, cues, after < 0 ? 'drift' : 'after', after < 0 ? t : after);
    highWater(f);
    const him = f.notes.find(n => n.key === 'bootman');
    assert.ok(him, 'missing at ' + tick);
    if (last) assert.ok(Math.hypot(...him.position.map((x, i) => x - last![i])) < 0.08);
    last = him.position;
    if (after >= 0) assert.deepEqual(last, BOOTMAN);
    assert.equal(f.notes.some(n => n.key === 'hisWater'), after > 9 && after < 13);
  }
});
