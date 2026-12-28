import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { epiphany } from '../../src/client/stage/missions/10.ts';
import { OUTSIDE } from '../../content/missions/10-epiphany/list.ts';

test('pulling past the taproom on the wrong side leaves the plug hanging over its destination', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '10-epiphany', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players, act: 'drag' }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  snapshot.players[0].position = [-164, OUTSIDE[1], 668];
  const generator = snapshot.props!.find(p => p.id === 'generator')!;
  const view = (dx: number) => {
    generator.position = [OUTSIDE[0] + dx, OUTSIDE[1], OUTSIDE[2]];
    const f = new Stage(epiphany).read(s.game, snapshot, []);
    return (key: string) => f.notes.find(n => n.key === key);
  };
  for (const dx of [5.4, -1.3]) {
    const note = view(dx);
    assert.equal(note('cablePlug')!.pitch, 0);
    const [x, , z] = note('cableEnd')!.position;
    assert.deepEqual([x, z], [OUTSIDE[0], OUTSIDE[2]]);
  }
  const connected = view(0);
  assert.equal(connected('cableEnd'), undefined);
  assert.ok(connected('cablePlug')!.pitch! < -1);
});
