import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { locate } from '../../src/client/stage/lines.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';

const two = (m: Mission, target: Vec3) => ({
  tick: 6000, vehicles: [], soldiers: { count: 0 }, props: [], ladders: [], objective: { id: (m.acts ?? m.objectives)[0].id, target, progress: 0 },
  players: CHARACTERS.slice(0, 2).map((character, id) => ({ id, character, health: 100, position: [m.start[0] + id, m.start[1], m.start[2]] })),
}) as unknown as Snapshot;

// The sound of a line comes from where the stage says that somebody stands.
test('what a player says comes out of a player, not out of the goal', async () => {
  const wrong: string[] = [];
  for (const id of CAMPAIGN) {
    const m = (await loadMission(id)) as unknown as Mission, target: Vec3 = [m.start[0] + 150, m.start[1], m.start[2]];
    // Two of the four are playing. What the others would have said is said by one of these two.
    for (const speaker of ['player', ...CHARACTERS]) {
      const s = two(m, target), f = new Timeline().read(m, s, []), at = locate({ type: 'line', speaker, id: 'Hold on to something.' }, f).position;
      const far = Math.min(...s.players.map((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2])));
      if (far > 1) wrong.push(`${id}: ${speaker} speaks ${Math.round(far)} m from the players`);
    }
  }
  assert.deepEqual(wrong, []);
});
