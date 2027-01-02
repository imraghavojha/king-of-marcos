import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import { seat, Seats } from '../../src/client/stage/folk/seat.ts';

/** A floor at 0 and a block `high` metres high, half a metre deep round the middle. */
const room = (high: number) => ({ groundHeight: (x: number, z: number, top: number) => (high > 0 && Math.abs(x) < 0.25 && Math.abs(z) < 0.25 && high <= top ? high : 0) }) as never;
const stage = (high: number, size = 0.45) => { const g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(size, 0.04, size), new T.MeshBasicMaterial()); m.position.y = high - 0.02; g.add(m); g.updateMatrixWorld(true); return g; };

test('without anything under him he sits on the floor', () => assert.deepEqual(seat(room(0), undefined, [], [0, 0, 0], 0, 1), { floor: 0, high: 0, way: 'floor' }));
test('a step is a kerb and a chair is a chair', () => {
  assert.equal(seat(room(0.22), undefined, [], [0, 0, 0], 0, 1)!.way, 'kerb'); assert.deepEqual(seat(room(0.45), undefined, [], [0, 0, 0], 0, 1), { floor: 0, high: 0.45, way: 'chair' });
});
test('put with his soles on the seat he comes down to the floor before it (16, the classroom)', () => {
  assert.deepEqual(seat(room(0.46), undefined, [], [0, 0.46, 0], 0, 1), { floor: 0, high: 0.46, way: 'chair' });
});
test('a stool that only the stage has counts as it is drawn, a book on it does not', () => {
  const s = seat(room(0), stage(0.43), [], [0, 0, 0], 0, 1)!; assert.equal(s.way, 'chair'); assert.ok(Math.abs(s.high - 0.43) < 1e-6);
  assert.equal(seat(room(0), stage(0.43, 0.15), [], [0, 0, 0], 0, 1)!.way, 'floor');
});
test('whoever rides in something stays where he was put', () => {
  assert.equal(seat(room(0), undefined, [{ kind: 'bus', position: [0, 0, 0], rotation: [0, 0, 0, 1], health: 1 }] as never, [0, 0.6, 0], 0, 1), null);
});
test('a chair that is taken away is noticed, and the place is the floor before it', () => {
  const s = new Seats(); let high = 0.45; const world = { groundHeight: (x: number, z: number, top: number) => room(high as number) && (room(high) as unknown as { groundHeight(x: number, z: number, t: number): number }).groundHeight(x, z, top) } as never;
  assert.equal(s.place('a', world, undefined, [], [0, 0.45, 0], 0, 1, 0)[1], 0); assert.equal(s.of('a')!.way, 'chair'); high = 0;
  for (let t = 0.1; t < 6; t += 0.1) s.place('a', world, undefined, [], [0, 0, 0], 0, 1, t); assert.equal(s.of('a')!.way, 'floor');
});
