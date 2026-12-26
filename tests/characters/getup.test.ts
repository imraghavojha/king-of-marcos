// Getting up: palms, knees and feet that carry stay where they are, he never floats, and it takes as long as it takes a man (reports/critique/physical-2.md, 1).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
const rises = (go: string, n = '12', seed = '3') => { const r = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', 'tools/characters/physical/rises.mjs', n, seed], { env: { ...process.env, GO: go, JSON_: '1' }, encoding: 'utf8', timeout: 120_000 }), line = r.stdout.split('\n').find((l) => l.startsWith('ROWS ')); assert.ok(line, r.stderr.slice(0, 500)); return JSON.parse(line.slice(5)) as { to: string; time: number; gap: number; air: number; sink: number; slip: number; jump: number; palm: number; way: string; bad: string; wrong: number }[]; };
test('he gets up over hands, knees and feet that hold', { skip }, () => {
  // 24 more falls: one sample of twelve once hid that all of him jumped up to 34 cm when a knee left the ground.
  const rows = [...rises('0'), ...rises('0', '24', '1')]; assert.ok(rows.some((r) => r.way === 'hands') && rows.some((r) => r.way !== 'hands'), 'more than one way');
  for (const r of rows) { assert.equal(r.bad, ''); assert.ok(r.time >= 1.6 && r.time <= 2.4, `${r.to}: ${r.time} s`); assert.ok(r.slip < 0.03, `${r.to}: slides ${r.slip} m`); assert.ok(r.gap < 0.13 && r.air < 0.45, `${r.to}: ${r.gap} m off the ground, ${r.air} s`); assert.ok(r.sink < 0.2, `${r.to}: ${r.sink} m in the ground`); assert.ok(r.jump < 0.24, `${r.to}: a joint goes ${r.jump} m in one picture`); assert.ok(r.wrong < 0.02, `${r.to}: a knee bends the wrong way for ${r.wrong} s`); }
});
test('whoever wants to run is off within 1.2 s, and his feet do not slide before', { skip }, () => { for (const r of rises('1')) { assert.equal(r.bad, ''); assert.ok(r.time > 0.6 && r.time <= 1.2, `${r.to}: ${r.time} s`); assert.ok(r.slip < 0.04, `${r.to}: slides ${r.slip} m`); assert.ok(r.wrong < 0.02, `${r.to}: a knee bends the wrong way for ${r.wrong} s`); } });
