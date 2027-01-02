// What somebody lets go of falls and lies on the ground. Until 1 January the beam of mission 7 was gone from his shoulder in the picture in which he fired a shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Falls, type Lay } from '../../src/client/stage/falls.ts';
import type { Note } from '../../src/client/stage/score.ts';

const dt = 1 / 60, LAY: Lay = { position: [0.3, 1.5, 0], turn: [0, 0, 0], low: 0.13 };
function play(mine: Partial<Note>, floor: (x: number, y: number, z: number) => number, seconds = 3) {
  const falls = new Falls(), player = { id: 0, position: [0, 0, 0], velocity: [0, 0, -3], vehicle: null }, all: Note[][] = [];
  for (let i = 0; i < seconds / dt; i++) {
    const notes = (i < 30 ? [{ key: 'timber0', model: 'propBeam', position: [0, 0, 0], yaw: 0, carrier: 0, ...mine }] : []) as Note[], f = { notes, s: { players: [player] } };
    falls.apply(f as never, dt, () => LAY, floor); all.push(f.notes);
  }
  return all;
}
test('a beam he lets go of falls from his shoulder to the ground without a jump, keeps some of his speed, and lies there', () => {
  const all = play({ falls: true }, () => 0), free = all.slice(30).map((n) => n.find((o) => o.key.startsWith('timber0/'))!);
  assert.ok(all.slice(0, 30).every((n) => n.length === 1) && free.every(Boolean), 'it is gone');
  assert.ok(Math.hypot(...free[0].position.map((v, i) => v - LAY.position[i])) < 0.05, 'it begins somewhere else');
  const last = free.at(-1)!, lands = free.findIndex((n) => n.position[1] < 0.15) * dt; assert.ok(Math.abs(last.position[1] - 0.13) < 1e-6 && last.carrier === undefined, `${last.position}`); assert.ok(lands > 0.45 && lands < 0.6, `down after ${lands.toFixed(2)} s`);
  assert.ok(last.position[2] < -0.6 && last.position[0] > 0.4, `${last.position}`); assert.ok(free.every((n) => n.position[1] > 0.129), 'into the ground');
});
test('on a slope it lies along it', () => {
  const last = play({ falls: true }, (_, __, z) => -0.3 * z).at(-1)![0], [x, y, z] = last.position, p = last.pitch ?? 0; void x;
  for (const end of [1, -1]) assert.ok(Math.abs(y - Math.sin(p) * end * 0.8 - 0.13 - -0.3 * (z + end * 0.8 * Math.cos(p))) < 0.03, 'an end is in the ground or over it');
});
test('what he puts away or hands over does not fall', () => assert.ok(play({}, () => 0).at(-1)!.length === 0));
