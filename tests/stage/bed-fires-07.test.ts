import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { loadScore } from '../../src/client/stage/missions.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';

const built = { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' };

test('mission 7: the fire of every basket in the bed and on the banks burns in the basket and not under the gravel', built, async () => {
  // A basket finds the ground by itself, its flame stands where the list says: on 28 December three gave light and showed no fire.
  const level = (await levelFor('07-high-water'))(), g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level), stage = new Stage((await loadScore('07-high-water'))!);
  startAt(g, 'bed'); let notes: { key: string; position: readonly number[] }[] = [];
  for (let t = 0; t < 10; t++) { const out = g.tick(); notes = stage.read(g, out.snapshot, out.events).notes; }
  const fires = notes.filter((n) => n.key.startsWith('fireBlaze')); assert.ok(fires.length >= 8, `${fires.length} fires`);
  // The basket has a body since 31 December, and its rim is not the ground it stands on: the things of the stage are left out.
  for (const { key, position: [x, y, z] } of fires) { const up = y - g.world.groundHeight(x, z, y + 1.4, false, 0.4, SET_ID); assert.ok(up > 1.05 && up < 1.4, `${key} burns ${up.toFixed(2)} m above the ground, the basket holds its coals at 1.2`); }
});
