import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUALITY } from '../../src/client/render/quality.ts';

/** Inner width as render/index.ts works it out for a 16:10 screen of this width. */
const across = (tier: 'medium' | 'high', width: number, scale = 1): number => {
  const q = QUALITY[tier], out = Math.min(width, Math.sqrt(q.outputPixels * 1.6)), share = Math.min(1, Math.sqrt(q.internalPixels / (out * out / 1.6)));
  return Math.round(Math.ceil(out * share / 8 - 1e-9) * 8 * scale / 8) * 8;
};

test('High draws 1408 across on a 2560 screen and never falls below the 1248 it always had', () => {
  assert.equal(across('high', 2560), 1408);
  assert.equal(across('high', 2560, QUALITY.high.minScale), 1248);
});
test('a small window is still drawn whole', () => { assert.equal(across('high', 1280), 1280); });
