import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { Panel } from '../../../shared/city.ts';
import type { ClientContext } from '../../core/context.ts';
import { Course } from '../../../shared/course.ts';
import { TICK_RATE } from '../../../shared/constants.ts';
import { box, Frame, layerOf, MeshSink, type MeshData } from './mesh.ts';
import { fracture } from './fracture.ts';
import { contact, prepared, strikes } from './strike.ts';
import { StoneWall } from './stone.ts';

const p = { center: [0, 3, 0], half: [5, 3, 0.3], pitch: 0, yaw: 0, build: 'limestone', kind: 'wall' } as Panel;
const sink = new MeshSink();
sink.panel(0);
const cream = { tint: [0.58, 0.5, 0.42] as const, layer: layerOf('brickTan') };
const frame = new Frame(p.center, 0);
for (const [x, a, y] of [
  [-5, -1, -3],
  [1, 5, -3],
  [-1, 1, 1],
])
  box(sink, frame, [x, y, -0.3], [a, 3, 0.3], cream);
const source = sink.finish();
function skin(m: MeshData) {
  let area = 0;
  const at = (v: number) => new T.Vector3().fromArray(m.position, 3 * v);
  for (let i = 0; i < m.index.length; i += 3) {
    const [a, b, c] = m.index.subarray(i, i + 3);
    if (m.tint[a * 4 + 3] === cream.layer) area += new T.Triangle(at(a), at(b), at(c)).getArea();
  }
  return area;
}

test('every tier preserves the area, courses and opening of the original faces and caps the breaks', () => {
  let previous = Infinity;
  for (const tier of ['high', 'medium', 'low'] as const) {
    const cut = fracture(source, [0, 0, 0], p, 0, tier)!;
    assert.ok(cut.stones.length > 3 && cut.stones.length < previous);
    previous = cut.stones.length;
    assert.ok(Math.abs(skin(cut) - skin(source)) < 0.001);
    let caps = 0;
    for (let i = 0; i < cut.position.length / 3; i++) {
      const [x, y] = cut.position.subarray(i * 3, i * 3 + 2);
      assert.ok(Math.abs(x) >= 0.999 || y > 3.999);
      if (cut.tint[i * 4 + 3] === cream.layer) assert.equal(cut.tint[i * 4], source.tint[0]);
      else {
        assert.ok([layerOf('concreteBroken'), layerOf('brickOld')].includes(cut.tint[i * 4 + 3]));
        caps++;
      }
    }
    assert.ok(caps > 0);
    assert.ok(cut.stones.some(s => Math.abs(2 * s.half[2] - 0.24) < 0.001));
    assert.ok(cut.stones.every(s => s.half[2] + 0.001 >= 0.4 * Math.max(s.half[0], s.half[1])));
    assert.ok(cut.tint.some((v, i) => i % 4 === 3 && v === layerOf('brickOld')));
    assert.equal(cut.stones.at(-1)!.end, cut.position.length / 3);
  }
});

test('leading edge contacts the stone before release, then the break travels and loose stone reaches ground', () => {
  const course = new Course({
    pieces: [{ id: 'deck', at: [-3, 1, -12.3], blocks: [{ at: [0, 0, 0], half: [1, 0.2, 2] }], keys: [{ t: 2, move: [0, 0, 20], ease: 'linear' }] }],
  });
  course.state.starts[0] = 1;
  const hit = contact(course, 1 + TICK_RATE * 0.87, [p])!;
  assert.ok(Math.abs(hit.tick - (1 + TICK_RATE)) < 0.001);
  const cut = fracture(source, [0, 0, 0], p, 0, 'high')!;
  const wall = new StoneWall(2, cut, p, new T.MeshStandardMaterial());
  const ctx = { level: { world: { around: () => [] } }, world: { groundHeight: () => 0 } } as unknown as ClientContext;
  let reveals = 0,
    dust = 0;
  const draw = (seconds: number) => wall.update(hit.tick + seconds * TICK_RATE, ctx, () => dust++);
  wall.start(hit, () => reveals++, ctx);
  draw(-0.03);
  assert.ok(!wall.mesh.visible && !reveals && !dust);
  draw(0);
  assert.ok(wall.mesh.visible);
  const pos = wall.mesh.geometry.attributes.position.array;
  assert.deepEqual(pos, cut.position);
  draw(0.1);
  const moved = cut.stones.filter((s) => pos[s.first * 3] !== cut.position[s.first * 3]);
  assert.ok(moved.length && moved.length < cut.stones.length);
  for (let i = 4; i <= 45; i++) draw(i / 30);
  const settled = pos.slice();
  for (let i = 46; i < 120; i++) draw(i / 30);
  assert.deepEqual(pos, settled);
  assert.equal(reveals, 1);
  assert.ok(dust > 0 && !draw(5));
  for (const stone of cut.stones) {
    let low = Infinity;
    for (let i = stone.first; i < stone.end; i++) low = Math.min(low, pos[i * 3 + 1]);
    assert.ok(Math.abs(low) < 0.001);
  }
  wall.reset();
  assert.ok(!wall.mesh.visible);
  assert.deepEqual(pos, cut.position);
});

test('the first and second crane blows replace ground spray only on their scripted events', () => {
  const course = new Course({
    pieces: [{ id: 'deck', at: [-3, 1, -12.3], blocks: [{ at: [0, 0, 0], half: [1, 0.2, 2] }], keys: [{ t: 2, move: [0, 0, 20], ease: 'linear' }] }],
  });
  course.state.starts[0] = 1;
  const ctx = { alpha: 1, snapshot: { players: [{ clock: 1 + 0.87 * TICK_RATE }] },
    level: { mission: { id: '14-office-hours' }, world: { course, panelBase: () => 0, boxes: [{ panel: p }] } } } as unknown as ClientContext;
  prepared(ctx, 7, 0);
  const panel = { type: 'panelBreak' as const, building: 7, panel: 0, point: p.center, impulse: [0, -10, 0] as [number, number, number], seed: 4 };
  const blast = { type: 'explosion' as const, kind: 'boulder' as const, position: [-3, 1, 0] as [number, number, number], radius: 3, seed: 7 };
  const batch = [panel, blast];
  const result = strikes(batch, ctx);
  assert.equal(result.get(panel), result.get(blast));
  assert.ok(Math.abs(result.get(panel)!.tick - (1 + TICK_RATE)) < 0.001);
  assert.equal(strikes(batch, ctx), result);
  const door = { ...blast, position: [-655, -4.4, 236.4] as [number, number, number] };
  const sheet = { ...panel, panel: 2, point: door.position };
  assert.equal(strikes([sheet, door], ctx).size, 2);
  assert.equal(strikes([{ ...sheet, impulse: [2, -10, 0] }, door], ctx).size, 0);
  assert.equal(strikes([door], ctx).size, 0);
});

test('Low keeps the garage opening fitted with fewer chunks, never a single long plank', () => {
  const garage = { ...p, center: [0, 0.55, 0], half: [2.625, 0.55, 0.14], build: 'concrete' } as Panel;
  const slab = new MeshSink();
  slab.panel(0);
  box(slab, new Frame(garage.center, 0), [-2.625, -0.55, -0.14], [2.625, 0.55, 0.14], cream);
  const m = slab.finish();
  const high = fracture(m, [0, 0, 0], garage, 0, 'high')!;
  const low = fracture(m, [0, 0, 0], garage, 0, 'low')!;
  assert.ok(low.stones.length > 3 && low.stones.length < high.stones.length);
  for (const cut of [low, high]) {
    assert.ok(Math.abs(skin(cut) - skin(m)) < 0.001);
    assert.ok(cut.tint.some((v, i) => i % 4 === 3 && v === layerOf('concreteBroken')));
  }
});

test('rubble cannot slide off a step and hang at its former height', () => {
  const cut = fracture(source, [0, 0, 0], p, 0, 'high')!;
  const wall = new StoneWall(2, cut, p, new T.MeshStandardMaterial());
  const floor = (_x: number, z: number) => z > 1 ? -1 : 0;
  const ctx = { level: { world: { around: () => [] } }, world: { groundHeight: floor, floorBelow: floor } } as unknown as ClientContext;
  const idle = () => {};
  wall.start({ at: [0, 1, 0], direction: [0, 0, 1], tick: 0 }, idle, ctx);
  for (let i = 0; i <= 180; i++) wall.update(i * TICK_RATE / 60, ctx, idle);
  const pos = wall.mesh.geometry.attributes.position.array;
  let below = 0;
  for (const stone of cut.stones) {
    let bottom = Infinity, back = Infinity, front = -Infinity;
    for (let i = stone.first; i < stone.end; i++) {
      bottom = Math.min(bottom, pos[i * 3 + 1]);
      back = Math.min(back, pos[i * 3 + 2]);
      front = Math.max(front, pos[i * 3 + 2]);
    }
    if (back > 1) {
      assert.ok(Math.abs(bottom + 1) < 0.001);
      below++;
    } else if (front < 1) assert.ok(Math.abs(bottom) < 0.001);
  }
  assert.ok(below > 0);
});
