import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import { truckAt } from '../../content/missions/02-toll-road/places.ts';
import { lines } from '../../content/missions/02-toll-road/lines.ts';

test('the flare taper is visible from the cab and the first call does not summon cavalry', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '02-toll-road', players = [{ id: 0, name: '', character: 'raghav' as const }];
  const s = new Session({ mission, players, seed: 1 }, (await levelFor(mission))());
  const { game } = s, { snapshot, events } = s.step([]);
  const frame = new Stage(tollRoad).read(game, snapshot, events);
  const [x, y, z] = truckAt;
  for (const k of [3, 4, 5]) {
    const light = frame.notes.find(n => n.key === 'flareLight' + k)!;
    const [a, b, c] = light.position;
    assert.ok(!game.world.covered(x, y + 1.55, z, a, b, c));
    assert.ok(Math.abs(game.world.groundHeight(a, c, b + 0.6) - b) < 0.65);
  }
  const act = s.mission.acts![0], ctx = game.runtime;
  const turn = act.beats!.find(b => b.id === 'first/turn')!;
  game.s.time = 28 * 30;
  game.events.length = 0;
  turn.when(ctx);
  turn.when(ctx);
  assert.equal(game.events.length, 1);
  assert.deepEqual(game.events[0], { type: 'line', speaker: 'player', id: 'line' in lines.idleLine && lines.idleLine.line });
  const later = act.nudge!(ctx)!;
  assert.equal(later.length, 1);
  assert.ok('send' in later[0]);
  assert.deepEqual(later[0].send, ['cavalry', 'cavalry']);
});
