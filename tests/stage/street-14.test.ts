import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';
import { TRAILS } from '../../content/missions/14-office-hours/places.ts';

test('the last torch still burns for the player halfway up the ramp to the crane', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '14-office-hours', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { snapshot } = s.step([]), { world } = s.game;
  const player = snapshot.players[0];
  for (const [i, at] of TRAILS.stair.entries()) {
    const [a, b, c] = player.position, [x, y, z] = at;
    const f = new Stage(officeHours).read(s.game, snapshot, []);
    const light = f.notes.find(n => n.key === 'wayLightstair' + i)!;
    assert.ok(light.cd! > 1000, 'dark at ' + i);
    assert.ok(!world.covered(a, b + 1.55, c, ...light.position), 'hidden at ' + i);
    assert.ok(Math.abs(world.groundHeight(x, z, y + 0.4) - y) < 0.05, 'floating at ' + i);
    assert.ok(!world.blocked(x, y + 0.04, z, 0.25, 1.7), 'blocked at ' + i);
    player.position = [...at];
  }
});
