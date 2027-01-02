// Alone among enemies he gets himself up. Three ticks after he was up somebody pushed him, and took 3 of his 57 (06 keys, 19.37 s): nobody can answer that. Blows waited for him, pushes and grabs did not.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type InputFrame } from '../../src/shared/types.ts';
import { hurt } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const frame: InputFrame = { seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
/** Ticks from standing up to the first wound, for a start of the key after `wait` ticks on the ground. */
function up(seed: number, wait: number, unit: 'levy' | 'manAtArms' | 'spearman') {
  const g = new Game({ ...config(seed), seed }, { mission: arena({ weapons: ['pistol', 'knife'] }) }), p = g.s.players[0]; let seq = 1;
  for (const [x, z] of [[1.3, 0.4], [-1.2, 0.8], [0.3, -1.4], [0.2, 1.7]]) g.runtime.act({ spawn: { unit, at: [x, 0, z], count: 1, yaw: 0, group: 'them' } });
  const step = (buttons: number) => { g.input(0, { ...frame, seq: ++seq, buttons }); g.tick(); };
  for (let i = 0; i < 40; i++) step(0); p.health = 1; hurt(g, p, 50, [1, 0, 0]); if (p.health > 0) { p.health = 1; hurt(g, p, 500, [1, 0, 0]); } assert.equal(p.stance, 'downed');
  for (let i = 0; i < wait; i++) step(0); let n = 0; while (p.stance === 'downed' && n++ < 90) step(B.use); assert.ok(p.health > 0, `he got up: ${p.stance}`);
  const had = p.health; for (let i = 0; i < 90; i++) { step(0); if (p.health < had) return i + 1; } return 91;
}
test('who gets himself up alone has a second before anything hits him, whenever in their blows he began', () => {
  const early: string[] = []; let n = 0;
  for (const unit of ['levy', 'manAtArms', 'spearman'] as const) for (let wait = 1; wait < 60; wait += 7) for (const seed of [1, 2, 3]) { const t = up(seed, wait, unit); n++; if (t < 30) early.push(`${unit} ${seed} ${wait}: ${t} ticks`); }
  console.log(`${early.length} of ${n}`); assert.deepEqual(early, []);
});
