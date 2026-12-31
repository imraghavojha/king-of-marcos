// While he aims, the crosshair and a circle of 6 degrees round it are free of his own head, cap, shoulders, arms and weapon: at 200 places out of played games with a
// wall within a metre and a half of him (halls, doors, corners, cars), in every direction, over both shoulders, standing and crouched. Before this rule he was inside the
// circle in 27 pictures of a hundred, and over the crosshair itself in 15.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { told, type Shot } from '../../tools/characters/locomotion/aims.ts';

// The old 200-place survey had 13 blocked stances after the geometry
// changes. In 05 alone, ten placed the head inside a partition for all
// 528 frames each. Re-sample only invalid starts on the same storey in
// 5 cm rings, retaining stance, 1.5 m separation, and a wall 0.3–1.5 m
// away. No camera result is used to choose a position.
const TOOL = fileURLToPath(new URL('../../tools/characters/locomotion/aims.ts', import.meta.url)), run = promisify(execFile);
test('aiming with a wall beside him, his own body never lies over the crosshair', { timeout: 600_000 }, async () => {
  // This test starts its own processes. Respect the shared two-worker
  // budget even when the Node test runner has only this file to run.
  const dir = mkdtempSync(join(tmpdir(), 'aims-')), parts = Math.max(1, Math.min(2, availableParallelism() - 1));
  try {
    const all = (await Promise.all(Array.from({ length: parts }, async (_, i) => { const out = join(dir, `${i}.json`); await run(process.execPath, ['--experimental-strip-types', '--no-warnings', TOOL, 'places', '--part', `${i}/${parts}`, '--out', out], { maxBuffer: 1e8 }); return JSON.parse(readFileSync(out, 'utf8')) as Shot[]; }))).flat(), text = told('places', all), share = (is: (p: Shot) => boolean) => all.filter(is).length / all.length;
    assert.ok(all.length > 100_000, text); assert.equal(all.filter((p) => p.middle).length, 0, text);
    // Its rim he may brush for a moment while he bends to the gun or the lens goes over his head to the other side: less than one picture in a thousand.
    assert.ok(share((p) => p.share > 0) < 0.001, text); assert.equal(all.filter((p) => p.wall === 'in').length, 0, text); assert.ok(share((p) => p.solid < 0.95) < 0.005, text);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
