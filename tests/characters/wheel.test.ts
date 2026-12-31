// The driver's hands hung in the air up to 14.5 cm above the wheel of the pickup, 11 in sedan and bus, 7 on the dirt bike: his arms are too short for most of our wheels, and his back did not come along.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { KINDS, wheel } from '../../tools/characters/locomotion/wheel.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
const RHYTHMS = { 60: [1 / 60], 30: [1 / 30], 20: [1 / 20], 15: [1 / 15], uneven: [1 / 60, 1 / 25, 1 / 60, 1 / 14] };
for (const kind of KINDS) test(`${kind}: both palms are on wheel, bars or reins from stop to stop, at any number of pictures`, { skip }, () => {
  for (const [name, rhythm] of Object.entries(RHYTHMS)) {
    const r = wheel(kind, rhythm), slow = Math.max(...rhythm) * 60;
    assert.ok(r.off < 0.01, `${name} pictures: a palm is ${(100 * r.off).toFixed(1)} cm away`);
    assert.ok(r.bend > 30, `${name} pictures: an elbow is bent by only ${r.bend.toFixed(0)} degrees`);
    assert.ok(r.step < 0.01 * slow, `${name} pictures: a shoulder jumps ${(100 * r.step).toFixed(1)} cm`);
  }
});
