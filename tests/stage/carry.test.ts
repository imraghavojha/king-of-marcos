import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Carry, coverMs } from '../../src/client/core/carry.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const open = { raycast: () => null } as never, wall = { raycast: () => ({ point: [0, 0, 0] }) } as never, dt = 1 / 60;
const from: Vec3 = [0, 0, 0], ledge: Vec3 = [2.5, 2, 0];
function fetched(world: never, to: Vec3 | null, at: Vec3 = ledge) {
  const c = new Carry(), view = { yaw: 3, pitch: 0.4 };
  c.show(dt, from, from, view, world);
  c.ask(-3);
  const first = c.show(dt, at, to, view, world), seen: Vec3[] = [[...first.at]];
  for (let i = 0; i < 40; i++) seen.push([...c.show(dt, at, to, view, world).at]);
  return { open: first.open, seen, view };
}
test('up a ledge that is near he is seen making the step, no faster than he runs: no leap, over the edge and not through it, and he looks where he should', () => {
  const { open: seenAll, seen, view } = fetched(open, ledge);
  assert.ok(seenAll);
  let last = from;
  for (const p of seen) { assert.ok(Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.25, 'a leap'); assert.ok(p[1] / 2 > p[0] / 2.5 - 1e-9, 'through the ledge'); last = p; }
  assert.deepEqual(seen.at(-1), ledge);
  assert.ok(Math.abs(Math.atan2(Math.sin(view.yaw + 3), Math.cos(view.yaw + 3))) < 1e-6 && Math.abs(view.pitch) < 1e-6);
  assert.ok(Math.abs(view.yaw - 3) < 0.3, 'the short way round');
});
test('through a wall, too far or into a car the picture closes, and he is there at once', () => {
  for (const [world, to, at] of [[wall, ledge, ledge], [open, [6, 0, 0], [6, 0, 0]], [open, null, ledge]] as [never, Vec3 | null, Vec3][]) {
    const { open: seenAll, seen, view } = fetched(world, to, at);
    assert.ok(!seenAll);
    assert.deepEqual(seen[0], at);
    assert.equal(view.yaw, -3);
  }
});
test('a mission that says it in every tick does not hold him up: he is there in time and keeps up with it', () => {
  const c = new Carry(), view = { yaw: 0, pitch: 0 };
  c.show(dt, from, from, view, open);
  let at: Vec3 = [3, 0, 0], shown: Vec3 = from;
  for (let i = 0; i < 40; i++) { at = [3 + i * 0.05, 0, 0]; c.ask(1); const { at: now, open: seenAll } = c.show(dt, at, at, view, open); assert.ok(seenAll && now[0] - shown[0] < 0.5 && now[0] >= shown[0], `picture ${i}`); shown = [...now]; }
  assert.ok(Math.hypot(at[0] - shown[0]) < 0.2, `${(at[0] - shown[0]).toFixed(2)} m behind`);
  assert.ok(Math.abs(view.yaw - 1) < 0.05);
});
test('moved without a word he keeps looking where he looked, and after a checkpoint the picture closes', () => {
  const c = new Carry(), view = { yaw: 1, pitch: 0.3 };
  c.show(dt, from, from, view, open); c.ask(null);
  for (let i = 0; i < 40; i++) assert.ok(c.show(dt, ledge, ledge, view, open).open);
  assert.ok(Math.abs(view.yaw - 1) < 1e-9 && Math.abs(view.pitch - 0.3) < 1e-9);
  c.forget(); c.ask(null);
  assert.ok(!c.show(dt, from, from, view, open).open);
});

test('the breach shows the haul when clear and covers a blocked step for at most 150 ms including the fade', () => {
  assert.equal(coverMs(fetched(open, ledge).open, true), 0);
  const blocked = coverMs(fetched(wall, ledge).open, true);
  assert.ok(blocked > 0 && blocked <= 150);
  assert.equal(coverMs(fetched(wall, ledge).open, false), 420);
});

test('the breach only covers an obstruction and cannot flash again for two seconds', () => {
  const c = new Carry(), view = { yaw: 0, pitch: 0 }, far: Vec3 = [4, 2, 0];
  c.show(dt, from, from, view, open);
  c.ask(null);
  assert.ok(c.show(dt, far, far, view, open, true).open);
  assert.equal(coverMs(false, true, 1999), 0);
  assert.equal(coverMs(false, true, 2000), 150);
  assert.equal(coverMs(false, false, 500), 420);
});

test('missing positions in the breach are no reason to flash the cover', () => {
  const c = new Carry(), view = { yaw: 0, pitch: 0 };
  c.ask(null);
  const start = c.show(dt, ledge, ledge, view, open, true);
  assert.ok(start.open);
  assert.deepEqual(start.at, ledge);
  c.ask(null);
  assert.ok(c.show(dt, from, null, view, open, true).open);
});
