import assert from 'node:assert/strict';
import { test } from 'node:test';
import { at, CLOTH, FIVE, SEVEN } from '../../content/missions/12-quiet-floor/well.ts';
import { fire } from '../../src/client/stage/missions/12-fire.ts';
import { Frame } from '../../src/client/stage/score.ts';
import type { Mission } from '../../src/sim/mission.ts';
import type { Snapshot } from '../../src/shared/types.ts';

function falling(age: number, slide = -1, clear = -1) {
  const tick = 1200, s = { tick, players: [{ position: at(0, -7, SEVEN), health: 100 }] } as unknown as Snapshot;
  const cues = new Map([['fire/line', 1], ['fire/out', 300], ['fire/far', 900], ['fire/near', tick - age * 30]]);
  if (slide >= 0) cues.set('fire/slide', tick - slide * 30);
  if (clear >= 0) cues.set('fire/clear', tick - clear * 30);
  return new Frame({ objectives: [] } as unknown as Mission, s, cues, 'fire', 40);
}

test('the banner has no rigid curtain segments and its hem still catches fire', () => {
  const f = falling(2.4);
  fire(f);
  assert.ok(f.notes.some(n => n.key.startsWith('fire/hem')));
  assert.ok(!f.notes.some(n => n.model === 'curtain'));
});

test('one continuous banner opens onto the course, holds its width and burns from the top', async () => {
  const { LibraryBanner } = await import('../../src/client/stage/missions/12-banner.ts');
  const banner = new LibraryBanner(), { geometry } = banner.mesh, points = geometry.getAttribute('position');
  const open = (age: number, slide = -1, clear = -1) => {
    const state = falling(age, slide, clear);
    state.t = age;
    banner.update(state);
    return geometry.drawRange.count;
  };
  const held = open(0), fallingCount = open(1.6), full = open(2);
  assert.ok(held > 0 && held < fallingCount && fallingCount < full);
  assert.equal(full, geometry.index!.count);
  const across = 24;
  for (const [x, y, z] of CLOTH) {
    let best = Infinity;
    for (let j = across / 2; j < points.count; j += across + 1)
      best = Math.min(best, Math.hypot(x - points.getX(j), y - 0.08 - points.getY(j), z - points.getZ(j)));
    assert.ok(best < 0.001, 'the hand line still runs through every bend');
  }
  const fold = points.getZ(5);
  open(2.4);
  assert.notEqual(points.getZ(5), fold);
  for (let j = 0; j < points.count; j += across + 1) {
    const k = j + across;
    assert.ok(Math.abs(Math.hypot(points.getX(j) - points.getX(k), points.getZ(j) - points.getZ(k)) - 1.988) < 0.025);
  }
  let row = 0;
  assert.equal(open(12, 8), full, 'wait for the last rider');
  for (let i = 1; i < CLOTH.length; i++) {
    const a = CLOTH[i - 1], [dx, dy, dz] = CLOTH[i].map((v, k) => v - a[k]);
    const n = Math.ceil(Math.hypot(dx, dy, dz) / 0.15), flat = Math.hypot(dx, dz);
    for (let j = i === 1 ? 0 : 1; j <= n; j++, row++) for (const side of [-1, 1]) {
      const v = row * (across + 1) + (side + 1) * across / 2, span = 0.994 * side / flat;
      assert.ok(Math.abs(points.getX(v) - (a[0] + dx * j / n + dz * span)) < 0.0001);
      assert.ok(Math.abs(points.getY(v) - (a[1] + dy * j / n - 0.08)) < 0.0001);
      assert.ok(Math.abs(points.getZ(v) - (a[2] + dz * j / n - dx * span)) < 0.0001);
    }
  }
  assert.equal(row * (across + 1), points.count);
  assert.ok(open(12, 8, 1) < full && geometry.drawRange.start > 0);
  assert.equal(open(15, 11, 5), 0);
  assert.equal(banner.mesh.visible, false);
  assert.equal(open(0), held, 'rewinding brings it back');
});

test('after the last hand lets go the hem gathers on five, chars unevenly and goes out with the last thread', async () => {
  const { LibraryBanner } = await import('../../src/client/stage/missions/12-banner.ts');
  const banner = new LibraryBanner(), g = banner.mesh.geometry, p = g.getAttribute('position');
  const pose = (clear: number) => {
    const f = falling(14, 10, clear);
    f.t = clear + 14;
    fire(f);
    banner.update(f);
    return f.notes.filter(n => n.key === 'fire/tail' && n.model === 'torchFire');
  };
  const last = p.count - 25;
  assert.equal(pose(-1).length, 0);
  const before = Array.from(p.array);
  let remaining = g.drawRange.count;
  for (const age of [0.65, 1.3, 2.1, 2.5]) {
    const tail = pose(age);
    assert.equal(tail.length, 1);
    assert.ok(tail[0].height! < tail[0].size! * 0.6);
    assert.ok(Math.abs(tail[0].roll!) > 0.1);
    assert.ok(g.drawRange.count > 0 && g.drawRange.count < remaining);
    remaining = g.drawRange.count;
    const first = g.drawRange.start / 144 * 25;
    const d = (i: number, j: number) => Math.hypot(p.getX(i) - p.getX(j), p.getZ(i) - p.getZ(j));
    const [x, y, z] = tail[0].position;
    assert.ok(Math.hypot(p.getX(first + 12) - x, p.getY(first + 12) - y, p.getZ(first + 12) - z) < 0.16);
    if (age === 2.1) {
      const lengths = Array.from({ length: 25 }, (_, i) => d(first + i, last + i));
      assert.ok(Math.max(...lengths) - Math.min(...lengths) > 0.12, 'the burn front breaks up');
      for (let i = first; i < p.count; i++) assert.ok(p.getY(i) > FIVE && p.getY(i) < FIVE + 0.11);
    }
  }
  assert.equal(pose(3).length, 0);
  const coal = (age: number) => {
    const f = falling(14, 10, age);
    fire(f);
    return f.notes.find(n => n.key === 'fire/coal');
  };
  const hot = coal(2.96)!, dim = coal(3.9)!;
  assert.ok(hot.size! > dim.size! && dim.size! > 0);
  assert.ok(hot.position[1] > FIVE && hot.position[1] < FIVE + 0.1);
  assert.deepEqual(hot.position, dim.position);
  assert.equal(coal(3.96), undefined);
  assert.equal(banner.mesh.visible, false);
  pose(-1);
  assert.deepEqual(Array.from(p.array), before);
});

test('the lower rider takes up slack above his hands, leaving the loose end free', async () => {
  const { LibraryBanner } = await import('../../src/client/stage/missions/12-banner.ts');
  const banner = new LibraryBanner(), f = falling(4, 2), p = banner.mesh.geometry.getAttribute('position');
  banner.update(f);
  const free = Array.from(p.array);
  const rider = (u: number) => ({ ...f.s.players[0], stunt: { kind: 'belay', u, on: 0, n: 1, t: 20, face: 0 } });
  Object.assign(f.s, { players: [rider(9), rider(1)] });
  banner.update(f);
  let above = 0, below = 0;
  for (let v = 0; v < p.count; v++) {
    const delta = Math.hypot(p.getX(v) - free[v * 3], p.getY(v) - free[v * 3 + 1], p.getZ(v) - free[v * 3 + 2]);
    if (v % 25 <= 2 || v % 25 >= 22 || v % 25 === 12) assert.equal(delta, 0);
    if (v < 40 * 25) above = Math.max(above, delta);
    if (v > p.count - 30 * 25) below = Math.max(below, delta);
  }
  assert.ok(above > 0.01);
  assert.equal(below, 0);
  Object.assign(f.s, { players: [rider(1)] });
  banner.update(f);
  assert.deepEqual(Array.from(p.array.slice(30 * 75)), free.slice(30 * 75));
});
