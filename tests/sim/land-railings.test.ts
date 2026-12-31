import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// A railing is twenty centimetres wide and half a metre high. The walking map looked for walls every 25 to 35 cm along a step, so some of its ways led across one.
// Whoever took such a way ran against it for good: two of the frightened in mission 10 never got home (seed 1, [-220, 757.6] and [-223, 735.7]).
for (const id of (process.env.LAND ?? '10-epiphany').split(','))
  test(`${id}: no way of the walking map leads over a railing`, async () => {
    const g = new Game({ seed: 3, mission: id, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(id))()), { land: l, world: w } = g;
    let over = 0, first = '', near = 0;
    for (let i = 0; i < l.count; i++) {
      if (l.y[i] > 1e5 || !w.ground?.nearby(l.x[i], l.z[i]).length) continue;
      for (let o = i * 8; o < i * 8 + 8; o++) {
        const j = l.links[o];
        if (j < 0) continue;
        near++;
        // Every two centimetres, with his body and not with a point.
        for (let k = 1; k < 50; k++) {
          const t = k / 50, x = l.x[i] + (l.x[j] - l.x[i]) * t, z = l.z[i] + (l.z[j] - l.z[i]) * t, y = l.y[i] + (l.y[j] - l.y[i]) * t, h = w.groundHeight(x, z, y + 0.42);
          if (!w.blocked(x, Math.max(h, y), z, 0.02, 1.6) || w.stopped >= 0 || w.post >= 0) continue;
          over++;
          first ||= `${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`;
          break;
        }
      }
    }
    console.log('LAND', id, 'squares', l.count, 'parts', new Set([...l.part.subarray(0, l.count)]).size, 'links near', near, 'over a railing', over, first);
    assert.equal(over, 0, `the first at ${first}`);
  });
