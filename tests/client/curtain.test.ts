import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { BLACK, Curtain, curtain, facing, OPENS } from '../../src/client/core/curtain.ts';

const dt = 1 / 60, up = { health: 80, use: null }, down = { health: 0, use: null }, helps = { health: 0, use: 'help' as const };
const run = (c: Curtain, seconds: number, players: Parameters<Curtain['update']>[1]) => { for (let i = 0; i < Math.round(seconds / dt); i++) c.update(dt, players); return curtain.shut; };
beforeEach(() => { curtain.shut = curtain.quiet = 0; });

test('it is black when the simulation goes back, two seconds after the last one fell, and open again within a second', () => {
  for (const crew of [[down], [down, down]]) {
    curtain.shut = 0;
    const c = new Curtain();
    assert.equal(run(c, 1.3, crew), 0, 'he sees where he lies');
    assert.ok(run(c, 0.68, crew) > 0.95);
    c.restored();
    assert.equal(run(c, BLACK - 0.05, [up]), 1);
    assert.equal(run(c, OPENS + 0.1, [up]), 0);
  }
});
// The old eight-second bleed kept solo out of play longer than the five-second retry budget.
test('the solo curtain leaves time to hold Use and opens at once on rescue', () => {
  const c = new Curtain();
  assert.equal(run(c, 3.1, [helps]), 0);
  assert.ok(run(c, 0.5, [helps]) > 0.6);
  assert.equal(run(c, 0.3, [up]), 0);
});
test('whoever is getting himself up is not shut out while he goes on, however late he began, and the time runs on when he lets go', () => {
  const c = new Curtain();
  assert.ok(run(c, 3.5, [helps]) > 0.4);
  assert.equal(run(c, 1.9, [{ ...helps, done: 0.5 }]), 0, 'black before the ring is full');
  assert.ok(run(c, 0.29, [helps]) > 0.9);
});
test('no black picture without a way out: dragged off, or a checkpoint that does not come', () => {
  assert.equal(run(new Curtain(), 12, [{ ...helps, draggedBy: 7 }]), 0);
  assert.equal(run(new Curtain(), 5, [down]), 0);
});
test('as long as one of them stands nobody sees a dark picture', () => assert.equal(run(new Curtain(), 9, [down, up, down]), 0));
test('the end of a mission takes the picture and leaves the sound, the way out takes both, also while time stands still', () => {
  const c = new Curtain();
  c.close(0.9, false); run(c, 1, [up]);
  assert.deepEqual([curtain.shut, curtain.quiet], [1, 0]);
  c.close(0.45, true); for (let i = 0; i < 30; i++) c.update(dt, [up], true);
  assert.deepEqual([curtain.shut, curtain.quiet], [1, 1]);
});
test('he comes back facing where he has to go, unless there is a wall, a stair or nothing far enough', () => {
  const free = { raycast: () => null }, wall = { raycast: () => ({}) as never };
  assert.ok(Math.abs(facing([0, 0, 0], [0, 0, -20], free, 2)!) < 1e-9);
  assert.ok(Math.abs(facing([0, 0, 0], [-20, 0, 0], free, 2)! - Math.PI / 2) < 1e-9);
  assert.equal(facing([0, 0, 0], [0, 0, -20], wall, 2), 2);
  assert.equal(facing([0, 0, 0], [0, 12, -10], free, 2), 2);
  assert.equal(facing([0, 0, 0], [0, 0, -1], free, undefined), undefined);
});
