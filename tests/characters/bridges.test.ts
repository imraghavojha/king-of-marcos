// One in fifty of the soldiers who died slowly stayed propped up on his knees, his hands and his forehead, or on hands and feet, as stiff as a bridge: no two parts of his trunk were low, so he never counted as landed, and nothing that lays
// the dead down began. Seen in the film for critic six beside the player whom a grenade had thrown down.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { bridges } from '../../tools/characters/physical/bridges.ts';

const skip = existsSync('assets/built/characters/army/motion.json') ? false : 'the army is not built here';
for (const [cause, near, clip, seed] of [['explosion', 0.3, 'idle', 128], ['melee', 0.2, 'idle', 448], ['blast', 0.4, 'attackHigh', 2200]] as const) test(`the dead lie down: ${cause}`, { skip }, async () => {
  const rows = await bridges(64, cause, near, clip, seed); assert.ok(rows.length > 55, `only ${rows.length} died by a body`);
  for (const r of rows) assert.ok(r.hips < 0.3 && r.chest < 0.45, `man ${r.id} from ${r.from}: hips ${r.hips.toFixed(2)} m, chest ${r.chest.toFixed(2)} m over the ground ${r.late.toFixed(1)} s after his death`);
});
test('and at 30, 20 and 15 pictures a second', { skip }, async () => {
  for (const rate of [30, 20, 15]) for (const r of await bridges(24, 'explosion', 0.3, 'idle', 128, 0, rate)) assert.ok(r.hips < 0.3 && r.chest < 0.45, `${rate} a second, man ${r.id}: hips ${r.hips.toFixed(2)} m, chest ${r.chest.toFixed(2)} m`);
});
