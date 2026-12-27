import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missionFor } from '../../content/missions/campaign.ts';
import { blowsOf, type Blow } from '../../src/shared/blow.ts';
import { Course, toWorld, type Piece } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { drawBreaks, drawPiece } from '../../src/client/stage/heave-look.ts';
import { breaks, breaksUp, cracks, lain, lies, order, partOf, reachOf, roomUnder, split } from '../../src/client/stage/landing.ts';

// A piece that strikes breaks across, and nothing of it is lost or left hanging. Without a graphics chip.
const slab: Piece = { id: 'slab', at: [0, 0, 0], blocks: [{ at: [0, 0, 0], half: [7, 0.2, 4] }], keys: [] };
const size = reachOf(slab.blocks)!, at = cracks('slab', size.min, size.max)!;
const blow = (hit: number, force = 1) => ({ kind: 'above', hit, rest: hit, force, radius: 8 }) as Blow;
const area = (p: Float32Array, index: ArrayLike<number>) => { let sum = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((n) => p[index[i + k] * 3 + n])), u = b.map((v, n) => v - a[n]), w = c.map((v, n) => v - a[n]); sum += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } return sum; };

test('fourteen metres break at three places, unequal, and a short one does not', () => {
  assert.equal(at.axis, 0); assert.equal(at.cuts.length, 3);
  const long = [-7, ...at.cuts, 7].map((v, i, all) => v - (all[i - 1] ?? v)).slice(1);
  assert.ok(Math.min(...long) > 1.5 && Math.max(...long) - Math.min(...long) > 0.3, long.join());
  assert.equal(cracks('x', [-1, 0, -1], [1, 1, 1]), null);
});
test('the parts are the whole: no surface is lost, none is there twice, and the edge has teeth', () => {
  const data = drawPiece(slab), cut = split(data, 4, (p) => partOf(at, p)), whole = area(data.position, data.index), sum = cut.parts.reduce((n, p) => n + area(cut.data.position, p), 0);
  assert.ok(Math.abs(sum / whole - 1) < 1e-4, `${sum} of ${whole}`); assert.ok(cut.parts.every((p) => p.length));
  assert.equal(area(cut.data.position, data.index), whole, 'its own index still fits'); assert.equal(cut.from.length, cut.data.position.length / 3 - data.position.length / 3);
  let least = Infinity, most = -Infinity;
  for (const i of cut.parts[0]) { const x = cut.data.position[i * 3]; if (Math.abs(x - at.cuts[0]) < 0.8) { least = Math.min(least, x); most = Math.max(most, x); } }
  assert.ok(most - least > 0.3, 'no clean edge');
  assert.ok(cut.parts.reduce((n, p) => n + p.length, 0) < data.index.length + 12000, 'and it stays small');
});
test('before the blow it is whole, then the end that struck first gives first, and all of it sinks and nothing rises', () => {
  const struck = [{ blow: blow(100), own: [6.5, 0, 0] as Vec3, down: [0, -1, 0] as Vec3 }];
  assert.equal(lies(at, struck, 99.9), null);
  const late = order(at, struck[0].own); assert.equal(late[3], 0); assert.ok(late[0] > late[2]);
  let was = [0, 0];
  for (let t = 100; t < 140; t += 0.5) {
    const parts = lies(at, struck, t)!, ends = [lain(parts[0], [-7, 0, 0])[1], lain(parts[3], [7, 0, 0])[1]];
    ends.forEach((y, n) => assert.ok(y <= was[n] + 1e-6 && was[n] - y < 0.12, `tick ${t}: ${y}`)); was = ends;
  }
  assert.ok(was.every((y) => y < -0.15 && y > -0.5), was.join());
  const parts = lies(at, struck, 200)!;
  for (let k = 0; k < 3; k++) { const own: Vec3 = [at.cuts[k], 0, 0], a = lain(parts[k], own), b = lain(parts[k + 1], own); assert.ok(b[0] - a[0] > 0 && Math.hypot(...a.map((v, n) => v - b[n])) < 0.6, 'a gap, and nobody falls into it'); }
});
test('down is down, also for a piece that lies on its back', () => {
  const up = lies(at, [{ blow: blow(0), own: [0, 0, 0], down: [0, 1, 0] }], 60)!; assert.ok(lain(up[3], [7, 0, 0])[1] > 0.15);
});
test('the pieces of the missions: whatever breaks has parts and edges, in little time', async (t) => {
  for (const id of ['06-home-court', '09-top-down', '16-first-day']) {
    const def = (await missionFor(id)).course!, c = new Course(def); c.state.starts = def.pieces!.map(() => 400);
    for (const [i, p] of def.pieces!.entries()) {
      const size = p.vehicle ? null : reachOf(p.blocks), where = size && cracks(p.id, size.min, size.max), hard = breaks(blowsOf(c, i));
      if (!where || !hard.length) continue;
      const t0 = performance.now(), data = drawPiece(p), t1 = performance.now(), cut = split(data, where.cuts.length + 1, (q) => partOf(where, q)), edges = drawBreaks(p, where), t2 = performance.now();
      t.diagnostic(`${id} ${p.id}: ${where.cuts.length} breaks over ${(where.high - where.low).toFixed(1)} m, ${data.index.length / 3} triangles, +${cut.from.length} vertices, edges ${edges.map((e) => e.index.length / 3).join('/')}, blows ${hard.map((b) => ((b.hit - 400) / 30).toFixed(1)).join(' ')}, ${(t2 - t1).toFixed(0)} ms (drawing it: ${(t1 - t0).toFixed(0)})`);
      if (data.index.length) assert.ok(Math.abs(cut.parts.reduce((n, q) => n + area(cut.data.position, q), 0) / area(data.position, data.index) - 1) < 1e-3, p.id);
      assert.ok(edges.every((e) => e.position.every(Number.isFinite)));
    }
  }
});
test('it breaks when it is struck hard, and never if its author says that it stays whole', () => {
  const hard: Piece = { ...slab, cues: [{ t: 1, what: 'hit', energy: 0.5 }] };
  assert.equal(breaksUp(hard)!.cuts.length, 3);
  assert.equal(breaksUp({ ...hard, whole: true }), null);
  assert.equal(breaksUp({ ...slab, cues: [{ t: 1, what: 'hit', energy: 0.4 }] }), null);
  assert.equal(breaksUp(slab), null);
});
test('on the ground it breaks and does not sink into it, over a hole it goes all the way', () => {
  const pose = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], p: [0, 0.2, 0] } as never, s = { blow: blow(10), own: [-6, 0, 0] as Vec3, down: [0, -1, 0] as Vec3 };
  const ground = roomUnder(at, s, slab.blocks, pose, () => 0), hole = roomUnder(at, s, slab.blocks, pose, () => -9), half = roomUnder(at, s, slab.blocks, pose, (x) => (x > 0 ? -9 : 0));
  assert.deepEqual(hole, [1, 1, 1, 1]); assert.ok(half[0] < 0.7 && half[3] === 1, half.join());
  let deep = 0; const lie = lies(at, [{ ...s, room: ground }], 9999)!, ends = [at.low, ...at.cuts, at.high];
  for (let k = 0; k < 4; k++) for (const x of [ends[k], ends[k + 1]]) for (const z of [-4, 4]) deep = Math.min(deep, toWorld(pose, lain(lie[k], [x, -0.2, z]))[1]);
  assert.ok(deep > -0.14 && deep < -0.02, `${deep.toFixed(2)} m, a third of 40 cm at most`);
});
