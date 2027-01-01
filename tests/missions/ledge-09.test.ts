import assert from 'node:assert/strict';
import test from 'node:test';
import { HALF, inTower, levels, spot } from '../../content/missions/09-top-down/places.ts';
import { topDown } from '../../src/client/stage/missions/09.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { built, crownless, tower, toward } from './tower.ts';

test('the guard gets his feet above the eighth-floor lip before he crosses it', built, async () => {
  const t = await tower(4), { g } = t, n = g.s.counters;
  crownless(t);
  g.s.players.forEach((p, i) => t.put(p, spot(8, -5.6, 3.8 + i * 0.75)));
  const guard = g.runtime.person('guard')!;
  n['guard/follows'] = g.s.time;
  // Nobody sends him to the boards: this test puts him at the lip itself. Which way he took from nine depended on every chair up there,
  // and on some of them he was across before the lip was level.
  n['lean/guard/boards'] = g.s.time;
  const stage = new Stage(topDown, null);
  let caught = false, braced = false, slipped = false;
  for (let k = 0; k < 30 * 24 && n['lean/guard/over'] === undefined; k++) {
    if (!caught && g.runtime.piece('half') >= 7.86) {
      caught = true;
      guard.mode = 'wait';
      delete g.s.errands.guard;
      guard.position = [140.46, -8.76, 63.8];
    }
    const before = [...guard.position];
    if (!caught) { t.step(p => ({ yaw: toward(p, spot(8, 2, 4)) })); continue; }
    const { snapshot, events } = g.tick(), frame = stage.read(g, snapshot, events);
    braced ||= frame.notes.some(q => q.key === 'guard' && q.pose === 'vault' && !!q.leftHand && !!q.rightHand);
    slipped ||= frame.notes.some(q => q.key === 'person:mason' && q.pose === 'trip');
    const [x] = inTower(guard.position[0], guard.position[2]);
    assert.ok(Math.hypot(...guard.position.map((v, i) => v - before[i])) < 0.17);
    if (x >= HALF.crack) assert.ok(guard.position[1] >= levels[7] - 0.04, 'feet at ' + guard.position);
  }
  assert.ok(caught && n['lean/guard/over']);
  assert.ok(braced, 'guard grips the lip');
  assert.ok(slipped, 'mason loses his footing');
});
