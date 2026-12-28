import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLIMB, over, STEP } from '../../src/shared/over.ts';

// Mission 12, out of the pit of the candles: he passed the edge while his arms were still pulling, and with the key held he floated on for 1.5 m, half a metre over the floor.
test('up on a broad ledge the last of the pull does not float him on above it', () => {
  const ways = { top: (_x: number, z: number, limit: number) => (z <= 0.2 && limit >= -0.01 ? 0 : -1.4), blocked: () => false };
  for (let low = 0.02; low < 0.2; low += 0.02)
    for (const rise of [0.5, 0.9, 1.3, 2]) for (const pace of [1, 2.2, 3]) {
      const m = { action: 'climb', x: 0, y: 0, z: 0 }, pos = [0, -low, pace / 60], v = [0, rise, -pace];
      let high = -1, how = 'on', t = 0;
      for (; t < 40 && how === 'on'; t++) { how = over(ways, m, pos, v, pace, 1 / 30, true); high = Math.max(high, pos[1]); }
      assert.equal(how, 'up', `${low.toFixed(2)} ${rise} ${pace}: still ${how} at ${pos}`);
      assert.ok(high < 0.1 && t <= 8, `${low.toFixed(2)} ${rise} ${pace}: ${high.toFixed(2)} m over it, ${t} ticks`);
      assert.equal(pos[1], 0);
    }
});
test('up a steep bank of earth he climbs in front of it and not inside it', () => {
  // Earth is found from above and from below alike, and nothing of it counts as a wall.
  for (const [steep, high] of [[3.7, 1.9], [2.2, 1.6], [8, 1.8]]) {
    const top = (_x: number, z: number) => Math.max(0, Math.min(high, (-z - 0.3) * steep)), ways = { top, blocked: () => false };
    const at = -0.3 - high / steep - 0.3, m = { action: 'climb', x: 0, y: high, z: at }, pos = [0, 0, 0], v = [0, 0, 0];
    let deep = 0, jump = 0, how = 'on';
    for (let t = 0; t < CLIMB && how === 'on'; t++) {
      const y = pos[1];
      how = over(ways, m, pos, v, 2.6, 1 / 30);
      deep = Math.max(deep, top(0, pos[2]) - pos[1]);
      jump = Math.max(jump, pos[1] - y);
    }
    assert.equal(how, 'up', `steep ${steep}: he does not get up, ${pos.map((n) => n.toFixed(2))}`);
    assert.ok(deep < STEP + 0.02, `steep ${steep}: ${deep.toFixed(2)} m inside the bank`);
    assert.ok(jump < 0.3, `steep ${steep}: ${jump.toFixed(2)} m up in one tick`);
  }
});
