import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { leaves } from '../../content/missions/15-open-gym/field.ts';
import { arena, config } from '../sim/arenas.ts';

/** Two bows at 34 m, and somebody who stands for the captain beside the first two. Who is shot at in half a minute. */
function shots(crew: number) {
  const starts: [number, number, number][] = [[-2, 0, 0], [2, 0, 0], [30, 0, 0], [33, 0, 0]],
    g = new Game(config(2, crew), { capacity: 32, mission: arena({ starts, setup: [
      { spawn: { unit: 'levy', group: 'captain', at: [0, 0, 6], yaw: 0, pose: 'guard', fixed: true } },
      { spawn: { unit: 'crossbowman', at: [-3, 0, -28], yaw: Math.PI, fixed: true } },
      { spawn: { unit: 'crossbowman', at: [32, 0, -28], yaw: Math.PI, fixed: true } },
    ] }) }), at = [0, 0, 0, 0];
  for (let t = 0; t < 900; t++) {
    g.s.players.forEach((p, i) => { p.health = 100; p.position = [...starts[i]]; });
    leaves({ g, tick: g.s.time } as unknown as MissionContext, 0);
    for (const e of g.tick().events) if (e.type === 'rangedWarning' && e.unit === 'crossbowman') at[g.playerIndex(e.player)]++;
  }
  return at;
}
test('with four the bows leave whoever is within his reach to the captain, and shoot at those who stay away', () => {
  const at = shots(4);
  assert.equal(at[0] + at[1], 0, String(at));
  assert.ok(at[2] + at[3] > 2, String(at));
});
test('alone they shoot at him as ever', () => assert.ok(shots(1)[0] > 2));
