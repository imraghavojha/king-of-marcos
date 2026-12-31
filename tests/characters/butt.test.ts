// The stock of every long gun went through his shoulder and came out on his back, standing, at a jog and crouched: 5 to 9 cm deep in him, his hand 11 to 15 cm from his own shoulder joint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { STOCK } from '../../src/client/characters/mover/arms.ts';
import { butts, LONG } from '../../tools/characters/locomotion/butt.ts';
import { gun } from '../../tools/characters/locomotion/gun.ts';

const skip = existsSync('assets/built/characters/players/motion.clean.json') || existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
test('every stock ends where the arms think it does', { skip }, async () => {
  for (const id of LONG) { const { p } = await gun(id), back = Math.max(...p.filter((_, i) => i % 3 === 2)); assert.ok(Math.abs(back - STOCK) < 0.02, `${id}: its butt is ${back.toFixed(3)} m behind the grip`); }
});
for (const id of LONG) test(`${id}: its stock stands before his shoulder and not in it, whatever he does`, { skip }, async () => {
  const wrong: string[] = [];
  for (const r of await butts(id)) { const said = `${r.leg}: ${(100 * r.deep).toFixed(1)} cm in him, once ${(100 * r.most).toFixed(1)}, butt ${(100 * r.gap).toFixed(1)} off him, hand ${(100 * r.fold).toFixed(0)} cm from his shoulder`; if (r.deep > 0.03 || r.most > 0.045 || r.gap > 0.05 || r.fold < 0.2) wrong.push(said); }
  assert.deepEqual(wrong, []);
});
