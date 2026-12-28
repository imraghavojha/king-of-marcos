import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';

test('the roof lights alternate between the handset and aerial, including the return call', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '09-top-down', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  for (const next of ['radio', 'mast', 'answer', 'stay']) {
    const props = snapshot.props!.map(p => ['radio', 'mast', 'answer', 'stay'].includes(p.id) ? { ...p, active: p.id === next } : p);
    const f = new Stage(topDown).read(s.game, { ...snapshot, props }, []);
    const radio = next === 'radio' || next === 'answer';
    assert.equal(f.notes.some(n => n.key === 'radioGlow'), radio, next);
    assert.equal(f.notes.some(n => n.key === 'radioLed'), radio, next);
    if (radio) {
      const [x, y, z] = snapshot.players[0].position;
      const glow = f.notes.find(n => n.key === 'radioGlow')!;
      assert.ok(!s.game.world.covered(x, y + 1.55, z, ...glow.position), next);
      const at = s.game.point('radio');
      assert.ok(Math.hypot(at[0] - glow.position[0], at[2] - glow.position[2]) < 1.5);
    }
    assert.equal(f.notes.find(n => n.key === 'ways/mastLight')!.radius, radio ? 3 : 5, next);
  }
});
