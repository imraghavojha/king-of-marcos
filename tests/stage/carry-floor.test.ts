import assert from 'node:assert/strict';
import test from 'node:test';
import { course as tower } from '../../content/missions/09-top-down/places.ts';
import { Course, toWorld } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { CourseBed } from '../../src/client/world/buildings/carry.ts';

test('Kellam floor bins match a scan of the same blocks through tipping and rewind', () => {
  const course = new Course(tower), bed = new CourseBed(course);
  const which = tower.pieces!.findIndex((p) => p.id === 'half'), half = tower.pieces![which];
  course.state.starts[which] = 1;
  // Each small group takes the unbinned path. All have the original pose.
  const parts: CourseBed[] = [];
  for (let i = 0; i < half.blocks.length; i += 8) {
    const small = new Course({ pieces: [{ ...half, blocks: half.blocks.slice(i, i + 8) }] });
    const part = new CourseBed(small);
    part.pose = () => bed.pose(which);
    parts.push(part);
  }
  let hits = 0;
  for (const tick of [0.5, 1.1, 49.2, 98.4, 185.6, 279.4, 0.5]) {
    bed.clock = tick;
    const pose = bed.pose(which);
    for (const block of half.blocks) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const at: Vec3 = toWorld(pose, [block.at[0] + dx * block.half[0], block.at[1], block.at[2] + dz * block.half[2]]);
      at[1] += 16;
      let hit: ReturnType<CourseBed['face']> = null;
      for (const [j, part] of parts.entries()) {
        const found = part.face(0, at);
        if (found && (!hit || found.top > hit.top)) {
          found.face.block += j * 8;
          hit = found;
        }
      }
      assert.deepEqual(bed.face(which, at), hit);
      if (hit) {
        hits++;
        assert.deepEqual(bed.face(which, at, hit.top), hit);
        assert.equal(bed.face(which, at, hit.top + 0.001), null);
      }
    }
  }
  assert.ok(hits > 100);
});

test('the two centimetre upper margin and the first of two tied blocks survive', () => {
  const blocks = Array.from({ length: 20 }, () => ({ at: [0, 0, 0] as Vec3, half: [8, 1, 8] as Vec3 }));
  const bed = new CourseBed(new Course({ pieces: [{ id: 'floor', at: [0, 0, 0], blocks, keys: [] }] }));
  assert.equal(bed.face(0, [0, 0.981, 0])?.face.block, 0);
  assert.equal(bed.face(0, [0, 0.979, 0]), null);
});

test('a vertical ray lands on the same sloped face after the floor turns', () => {
  const yaw = 0.41, pitch = -0.33;
  const block = { at: [3, 0.7, -1] as Vec3, half: [1.2, 0.25, 2] as Vec3, yaw, pitch };
  const course = new Course({ pieces: [{ id: 'ramp', at: [147, -12, 66], yaw: 2.1, blocks: [block], keys: [{ t: 2, turn: [0.2, 0.1, -0.32] }] }] });
  course.state.starts[0] = 1;
  const bed = new CourseBed(course);
  const up = [Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)];
  for (const tick of [1, 12.75, 39.5, 61, 12.75]) {
    bed.clock = tick;
    const centre = block.at.map((v, k) => v + block.half[1] * up[k]) as Vec3;
    const [x, y, z] = toWorld(bed.pose(0), centre);
    const hit = bed.face(0, [x, y + 2, z]);
    assert.ok(hit && Math.abs(hit.top - y) < 1e-10);
    assert.deepEqual(hit.face, { block: 0, axis: 1, sign: 1 });
    assert.equal(bed.face(0, [x, y + 2, z], y + 0.0001), null);
  }
});

test('rubble checks the full vertical range again when a stacked floor moves or rewinds', () => {
  const blocks = [-3, 5].map(y => ({ at: [0, y, 0] as Vec3, half: [2, 0.25, 2] as Vec3 }));
  const bed = new CourseBed(new Course({ pieces: [{ id: 'stack', at: [0, 0, 0], blocks, keys: [] }] }));
  const start = bed.pose(0);
  for (const height of [0, 40, -40, 0]) {
    const pose = { ...start, p: [0, height, 0] as Vec3 };
    bed.pose = () => pose;
    const top = height + 5.25, bottom = height - 2.75;
    assert.equal(bed.face(0, [0, top + 1, 0], top)?.face.block, 1);
    assert.equal(bed.face(0, [0, top + 1, 0], top + 0.1), null);
    assert.equal(bed.face(0, [0, bottom - 0.019, 0])?.face.block, 0);
    assert.equal(bed.face(0, [0, bottom - 1, 0]), null);
  }
});
