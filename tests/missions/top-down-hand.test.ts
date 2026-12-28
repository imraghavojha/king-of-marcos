import assert from 'node:assert/strict';
import test from 'node:test';
import { HALF, spot } from '../../content/missions/09-top-down/places.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { built, tower } from './tower.ts';

test('the stage follows the hands over the actual eighth-floor edge when the mason gets up alone', built, async () => {
  const { g } = await tower(), c = g.runtime, stage = new Stage(() => {}, null);
  c.act({ person: 'mason', kind: 'neighbour', at: spot(8, HALF.crack, 4.3) });
  c.act({ course: 'reach', open: true });
  c.act({ person: 'mason', hang: 'reach' });
  const sample = () => {
    const { snapshot, events } = g.tick();
    return stage.read(g, snapshot, events).notes.find((n) => n.key === 'person:mason')!;
  };
  let before = sample();
  assert.ok(before.leftHand && before.rightHand);
  const start = before.position[1];
  g.s.counters['hang/mason'] = 900;
  for (let i = 0; i < 30; i++) {
    const next = sample();
    const d = Math.hypot(...next.position.map((x, k) => x - before.position[k]));
    assert.ok(d < 0.2, 'jumped ' + d + ' m at ' + i);
    before = next;
  }
  assert.ok(before.position[1] - start > 1.8);
  assert.equal(before.leftHand, undefined);
  assert.equal(c.person('mason')?.hang, undefined);
});
