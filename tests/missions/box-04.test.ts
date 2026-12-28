import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { local } from '../../content/missions/04-new-year/places.ts';
import { newYear } from '../../src/client/stage/missions/04.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the king walks to the rail, turns back and takes the opposite wing from the herald on solid boards', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const g = new Game({ mission: mission.id, seed: 2, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, (await levelFor(mission.id))());
  const { snapshot } = g.tick(), love = snapshot.props!.find((p) => p.id === 'love')!, cues = new Map<string, number>();
  const last = new Map<string, Vec3>();
  for (let tick = 0; tick <= 375; tick += 3) {
    love.position[0] = tick >= 3 && (tick < 78 || tick >= 108) ? 24 : 0;
    if (tick === 177) { cues.set('king/leaves', tick); cues.set('stadium/salvo', tick); }
    const f = new Frame(mission, { ...snapshot, tick }, cues, 'The tower', tick / 30);
    newYear(f);
    for (const key of ['king', 'herald']) {
      const a = f.notes.find((n) => n.key === key);
      if (key === 'herald' && tick >= 357) { assert.ok(!a); continue; }
      assert.ok(a, key);
      const p = a.position, [x, y, z] = p, before = last.get(key);
      assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.4) - y) < 0.05, key + ' off the deck at ' + tick);
      if (before) assert.ok(Math.hypot(x - before[0], z - before[2]) < 0.21, key + ' jumped at ' + tick);
      if (tick === 75 && key === 'king') assert.ok(local(p)[0] > -43.3);
      if (tick === 354) assert.ok(local(p)[0] < -46.7 && (key === 'king' ? local(p)[2] > 30 : local(p)[2] < 24));
      last.set(key, p);
    }
  }
});
