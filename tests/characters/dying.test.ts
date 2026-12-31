// Whoever bleeds out sinks where he lies. He used to leap up from the floor to his feet within 0.2 s and fall a second time, because the recorded deaths begin standing (31 December).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { dying } from '../../tools/characters/physical/dying.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
for (const crawls of [false, true]) test(`he dies ${crawls ? 'crawling' : 'lying'}: nothing of him goes up again, no joint leaps, and he lies still`, { skip }, async () => {
  for (const [ms, most] of [[1000 / 60, 0.09], [1000 / 30, 0.12], [50, 0.16]] as const) {
    const r = await dying({ crawls, rhythm: [ms] }), what = `${Math.round(1000 / ms)} pictures a second: ${JSON.stringify(r)}`; if (process.env.SAY) console.log(what);
    assert.ok(r.hips < 0.05 && r.head < 0.1, what); assert.ok(r.leap < most, what); assert.ok(r.deep < 0.03 && r.stirs < 0.02 && r.rests < 1.5, what);
  }
});
