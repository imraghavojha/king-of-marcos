// Mission 4: at the turn into the tunnel the marker stood a step and a half ahead of him and then crept on. In a film somebody took it for "here" and stood there for twenty seconds, then walked about for fifty.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('04-new-year'), g = new Game({ mission: '04-new-year', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), w = g.world, p = g.s.players[0];
g.tick();
const put = (x: number, z: number) => {
  const at = bowl(x, z, 0.8), floor = w.groundHeight(at[0], at[2], at[1] + 0.4);
  if (w.blocked(at[0], floor + 0.05, at[2], 0.31, 1.6)) return false;
  Object.assign(p, { position: [at[0], floor, at[2]], velocity: [0, 0, 0], stance: 'stand', health: 100 });
  return true;
};
const walk = (moveY: number, to: readonly number[]) => { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
const mark = () => g.s.objective!.target!, off = () => Math.hypot(mark()[0] - p.position[0], mark()[2] - p.position[2]);

test('whoever goes to the marker, and stops when he stands at it, is through the tunnel without a stop', () => {
  const out: string[] = [];
  for (const [x, z] of [[57, 36], [57.5, 42.9], [55, 43.8], [51.5, 43.8], [47, 42], [59.2, 43.4], [62, 41], [66, 40.5], [66, 44], [61, 47], [59.3, 48.6], [56, 48.6]]) {
    if (!put(x, z)) { out.push(`${x}, ${z}: blocked`); continue; }
    walk(0, mark());
    let t = 0, still = 0;
    while (t++ < 700 && local(p.position)[0] > 44.5) { const here = off() < 2; if (here) still++; walk(here ? 0 : 1, mark()); }
    if (t >= 700 || still) out.push(`${x}, ${z}: after ${(t / 30).toFixed(1)} s at ${local(p.position).map((v) => v.toFixed(1))}, stood ${still} ticks`);
  }
  assert.deepEqual(out, []);
});
