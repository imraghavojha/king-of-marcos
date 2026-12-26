import test from 'node:test';
import assert from 'node:assert/strict';
import { clock } from './clock.ts';

test('ninety seconds start with tick one and end with tick 2700, with no inserted tail', () => {
  const { lead, frames } = clock({ from: 0, to: 2700, seconds: 90 });
  assert.equal(lead, 0);
  assert.equal(frames[0].tick, 1);
  assert.equal(frames.at(-1).tick, 2700);
  assert.equal(frames.at(-1).at, 90 - 1 / 30);
});
test('a film keeps its first displayed tick, held frames and the time of a jump', () => {
  const rows = [[0, 615], [0.028, 615], [0.048, 616], [0.51, 619], [0.56, 620]];
  const { lead, frames } = clock({ from: 615, to: 620, seconds: 0.56, rows });
  assert.equal(lead, 13);
  assert.deepEqual(frames.filter(f => f.view).map(f => [Math.round(1000 * (f.at - lead)), f.tick]), [[0,615],[48,616],[510,619]]);
  assert.throws(() => clock({ from: 1, to: 10, seconds: 1, rows: [[0, 5], [0.2, 3]] }));
});
test('two updates in one Web Audio block are emitted together', () => {
  const {frames} = clock({from: 1, to: 8, seconds: 1, rows: [[0, 1], [0.001, 2], [0.04, 3]]});
  assert.deepEqual(frames.map(f => f.tick), [2, 3]);
});

test('when capture begins late the missing opening plays only in the preroll', () => {
  const {lead, frames} = clock({from: 0, to: 120, seconds: 3.5, rows: [[0,16], [.034,17], [3.5,120]]});
  assert.equal(lead, 0.5);
  assert.equal(frames[0].tick, 1);
  assert.equal(frames[15].at, lead);
  assert.equal(frames[15].tick, 16);
});
