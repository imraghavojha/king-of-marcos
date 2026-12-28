import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { PILE, TOW } from '../../content/missions/07-high-water/posts.ts';
import { wedges } from '../../content/missions/07-high-water/places.ts';

test('the dam lights distinguish the next wedge, timber or tow, and a loose chain stays dark', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '07-high-water', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'dam', seed: 1, players }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const bus = snapshot.vehicles.find(v => v.kind === 'bus')!;
  function lit(target: typeof bus.position, chain = true) {
    const props = snapshot.props?.map(p => p.id === 'wedge' + TOW ? { ...p, active: chain } : p);
    const f = new Stage(highWater).read(s.game, { ...snapshot, props, objective: { ...snapshot.objective!, target } }, []);
    return (id: string) => f.notes.find(n => n.key === id)?.cd ?? 0;
  }
  for (const [i, at] of wedges.entries()) {
    const light = lit(at);
    assert.ok(light('wedgeLight' + i) > light('wedgeLight' + ((i + 1) % 3)));
    assert.equal(light('towLamp'), 0);
  }
  assert.ok(lit(PILE)('pileLampfire') > lit(wedges[0])('pileLampfire'));
  assert.ok(lit(bus.position)('towLamp') > 0);
  assert.equal(lit(bus.position, false)('towLamp'), 0);
});
