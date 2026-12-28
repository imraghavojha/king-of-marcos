import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { heroId, INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietFloor, schoolWicks } from '../../src/client/stage/missions/12.ts';

test('the reading lights sit on the two library desk tops and leave with the desks', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const level = (await levelFor(mission))(), s = new Session({ mission, seed: 1, players }, level);
  const { snapshot } = s.step([]), { world } = s.game, id = heroId(level.cityIndex!, 'alkek');
  const base = world.boxes.find(b => b.b === id)!.base, hp = world.hp.slice();
  const view = (y: number, x = -410) => new Stage(f => {
    f.eye = [x, y, 18];
    quietFloor(f);
    schoolWicks(f, hp, base);
  }).read(s.game, snapshot, []).notes;
  const fourth = view(14.58), outside = view(14.58, -350);
  assert.ok(!fourth.some(n => n.key === 'quill0'));
  assert.ok(outside.some(n => n.key === 'quill0'));
  assert.ok(!outside.some(n => n.key.startsWith('school/')));
  assert.ok(view(27).some(n => n.key === 'quill0'));
  assert.ok(fourth.length < outside.length);
  const lamps = fourth.filter(n => n.key.startsWith('school/') && n.model === 'lamp');
  assert.equal(lamps.length, 2);
  const lights = fourth.filter(n => n.key.startsWith('school/') && n.model === 'light');
  assert.equal(lights.length, 2);
  assert.ok(lights.every(n => n.shadow === false));
  for (const lamp of lamps) {
    const panel = Number(lamp.key.split('/')[1]), desk = world.boxes[base + panel].panel;
    const [x, y, z] = lamp.position;
    assert.ok(Math.hypot(x - desk.center[0], z - desk.center[2]) < 0.01);
    assert.ok(Math.abs(y - desk.center[1] - desk.half[1]) < 0.02);
    hp[base + panel] = 0;
  }
  assert.ok(!view(14.5).some(n => n.key.startsWith('school/')));
});
