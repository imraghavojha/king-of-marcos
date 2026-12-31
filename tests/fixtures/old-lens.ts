import test from 'node:test';
import { LENS } from '../../src/client/core/camera.ts';
/**
 * What the walking lens before arm.ts promised and the new one does not, on purpose. The owner's review of 31 December refused what turns the view, lifts the lens, moves it for a man or a horse or cuts the
 * picture open (docs/evidence/review-camera-1.md). Whoever comes between them fades instead, see near.ts, and there are tests for that and for the four new rules (src/client/core/arm.test.ts).
 * These go when the old way goes.
 */
export const before = (name: string, run: (t: test.TestContext) => unknown): void => void test(`${name} (the lens before arm.ts)`, async (t) => { const way = LENS.way; LENS.way = 'ours'; try { await run(t); } finally { LENS.way = way; } });
