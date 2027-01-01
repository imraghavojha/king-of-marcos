// Two scenes in which the page said every time, on High: "Broken body: soldier 30, his physical body was lost and is made again: 1.5 m away from him, on his feet" (11, up the garage on the truck) and the same of soldier
// 195 on the side of the house that goes over (9). Thirty pictures a second, as on a busy machine. The simulation tells everything by itself.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Button } from '../../src/shared/types.ts';
import { moving } from '../../tools/characters/physical/moving.ts';

const built = { skip: existsSync('assets/built/characters/army/army.json') && existsSync('assets/built/city') ? false : 'the army or the city is not built here' };
for (const [name, mission, act, seconds, keys, least] of [
  ['who rides up the garage on the side of the truck keeps his body, and it stands as high as he does', '11-last-mile', 'garage', 36, [], 1],
  ['so do the men on the side of the house that goes over', '09-top-down', 'lean', 17, [[11, 59, Button.jump]], 6],
] as [string, string, string, number, [number, number, number][], number][]) test(name, built, async () => {
  const low = new Map<number, number>(); let worst = '', most = 0;
  const r = await moving(mission, act, seconds, { ticks: 1, keys, hook: (tick, many) => {
    for (const b of many.bodies) { const m = b.man, { body } = b; if (!m?.alive || b.gone || body.state !== 'up' || body.losing || b.up.time >= 0) continue;
      // Half a second and more with his hips far below those of his clip: he is folded, or stands in the floor.
      const d = b.want.p[1] - body.out.p[1], n = d > 0.35 ? (low.get(m.id) ?? 0) + 1 : 0; low.set(m.id, n); if (n > most) { most = n; worst = `man ${m.id}, tick ${tick}: his hips are ${d.toFixed(2)} m too low`; } }
  } });
  assert.deepEqual(r.lost, []); assert.ok(r.bodies >= least, `only ${r.bodies} had a body`); assert.ok(most < 15, `${worst}, for ${most} pictures`);
});
