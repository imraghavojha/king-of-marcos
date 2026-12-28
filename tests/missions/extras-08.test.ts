import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { stagePoint } from '../../content/missions/08-command-performance/machines.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';

test('a player looking away from the wings does not gain an extra beside him', async () => {
  const mission = '08-command-performance', players = CHARACTERS.map((character, id) => ({ id, character, name: '' }));
  const s = new Session({ mission, act: 'wood', players, seed: 1 }, (await levelFor(mission))());
  const g = s.game, a = g.s.army, v = a.view, seen = new Set<number>();
  for (let t = 0; t < 65; t++) {
    for (const p of g.s.players) p.position = stagePoint(-5.6 + p.id * 0.84, -5.2);
    s.step(players.map(() => ({ seq: 0, moveX: 0, moveY: 0, yaw: t < 30 ? 0 : Math.PI / 2, pitch: 0, buttons: 0, weaponSlot: 0 })));
    for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'extras' && !seen.has(v.id[i])) {
      for (const p of g.s.players) assert.ok(Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 6);
      seen.add(v.id[i]);
    }
  }
  assert.ok(seen.size >= 3);
});
