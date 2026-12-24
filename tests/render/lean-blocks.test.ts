import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocks } from '../../src/client/lean/blocks.ts';

/** What the chip makes of the blocks. */
function read(b: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size * size * 4), v = new DataView(b.buffer, b.byteOffset); let at = 0;
  for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4, at += 8) {
    const a = v.getUint16(at, true), c = v.getUint16(at + 2, true), bits = v.getUint32(at + 4, true), P = [a, c].map((e) => [(e >> 11) * 255 / 31, (e >> 5 & 63) * 255 / 63, (e & 31) * 255 / 31]); assert.ok(a >= c, 'four colours, never the kind with black in it');
    P.push([0, 1, 2].map((k) => (2 * P[0][k] + P[1][k]) / 3), [0, 1, 2].map((k) => (P[0][k] + 2 * P[1][k]) / 3)); for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) out[((y + (i >> 2)) * size + x + (i & 3)) * 4 + k] = P[bits >>> i * 2 & 3][k];
  }
  return out;
}
test('ground pictures keep their colours, and every level is there', () => {
  const size = 64, px = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) px.set([60 + x * 2, 80 + y * 1.5 + (x % 5) * 3, 40 + (y % 7) * 4, 255], (y * size + x) * 4);
  const b = blocks(px, size); assert.equal(b.length, [64, 32, 16, 8, 4].reduce((n, s) => n + s * s / 2, 0)); const back = read(b, size); let sum = 0, worst = 0; for (let i = 0; i < px.length; i++) if (i % 4 < 3) { const d = Math.abs(px[i] - back[i]); sum += d; worst = Math.max(worst, d); }
  assert.ok(sum / (size * size * 3) < 4 && worst < 28, `off by ${sum / (size * size * 3)}, at most ${worst}`);
  const flat = read(blocks(new Uint8Array(16 * 16 * 4).fill(200), 16), 16); assert.ok(Math.abs(flat[0] - 200) < 5);
});
