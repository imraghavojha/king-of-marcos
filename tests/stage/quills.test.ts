// A pen that writes by itself in the air (03, 06, 09, 12, 16; films and sequences of 1 January). It goes along the line only in somebody's hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIES, quills } from '../../src/client/stage/quills.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const at = (t: number, who: Vec3 | null, writes = true) => {
  const pen = { key: 'quill', model: 'quill', position: [0, 0.85, 0], yaw: 0, roll: LIES, writes } as Note;
  const man = who && ({ key: 'person:clerk', model: 'actor', position: who, yaw: 0 } as Note);
  quills({ t, notes: man ? [pen, man] : [pen] } as unknown as Frame);
  return { pen, man };
};

test('without anybody who can reach it a pen lies still', () => {
  for (const who of [null, [0, 0, 1.35] as Vec3, [0, 4, 0.5] as Vec3]) {
    const a = at(1, who), b = at(1.4, who);
    assert.deepEqual(a.pen.position, [0, 0.85, 0]);
    assert.deepEqual(a.pen.position, b.pen.position);
    assert.equal(a.pen.roll, LIES);
    assert.equal(a.man?.rightHand, undefined);
  }
});

test('whoever sits before it has it in his hand, and the hand goes with it', () => {
  let last: Vec3 | undefined, left = Infinity, right = -Infinity;
  for (let t = 0; t < 14; t += 0.05) {
    const { pen, man } = at(t, [0.1, 0, 0.6]), hand = man!.rightHand!;
    assert.ok(Math.hypot(...hand.map((v, k) => v - pen.position[k])) < 0.09, 'the fingers are at the shaft');
    if (last) assert.ok(Math.abs(hand[0] - last[0]) < 0.02, `goes back to the next line, and does not jump there (${t.toFixed(2)})`);
    last = hand; left = Math.min(left, hand[0]); right = Math.max(right, hand[0]);
  }
  assert.ok(right - left > 0.08, 'a whole line');
});

test('a pen nobody is to use stays where it is, whoever sits there', () => {
  const { pen, man } = at(2, [0.1, 0, 0.6], false);
  assert.deepEqual(pen.position, [0, 0.85, 0]);
  assert.equal(man!.rightHand, undefined);
});
