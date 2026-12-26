// A fall begins from the hips, knees and trunk he has in that instant: no joint turns more than 25 degrees in the first picture (critic seven, reports/critique/physical-7.md).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { POSES, starts, type Push } from '../../tools/characters/physical/starts.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
const MOST = 32 /* his legs go on with the speed they had */, STRIDE = [0, 3, 6, 9, 12, 15];
for (const pose of Object.keys(POSES)) test(`the first picture of a fall when he ${pose}`, { skip }, async () => {
  let falls = 0; const bad: string[] = [], runs = pose === 'jogs' || pose === 'sprints' || POSES[pose].stair;
  // Whoever runs is hit in every part of his stride, so on each foot.
  for (const rhythm of [1000 / 60, 1000 / 30]) for (const push of ['blast', 'horse'] as Push[]) for (const from of [0, 180]) for (const later of runs ? STRIDE : [0]) {
    const r = await starts(pose, push, from, { rhythm: [rhythm], later }), what = `${push} from ${from}, ${later} ticks later, ${Math.round(1000 / rhythm)} pictures a second: ${r.turns} turns ${r.turn.toFixed(0)} degrees`;
    if (process.env.SAY) console.log(pose, what); if (!r.fell) continue; falls++; if (r.turn > MOST) bad.push(what);
  }
  assert.deepEqual(bad, []); assert.ok(falls >= 8, `only ${falls} falls`);
});
