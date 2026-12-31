import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import type { Difficulty } from '../../src/sim/pressure.ts';
import { arena, config } from './arenas.ts';

/** One crossbowman 20 m away, and somebody who jogs past him: straight on, or with a change of direction a quarter of a second after each call. */
function jog(does: 'on' | 'turns', difficulty: Difficulty = 'regular') {
  let shots = 0, hurt = 0, short = 99;
  // Forty games: with four of them there were 28 shots, and one bolt more or less decided about six in a hundred.
  for (let seed = 1; seed <= 40; seed++) {
    const g = new Game({ ...config(seed), difficulty }, { capacity: 32, mission: arena({ setup: [{ spawn: { unit: 'crossbowman', at: [0, 0, -20], yaw: Math.PI, fixed: true } }] }) }),
      p = g.s.players[0], f = g.s.kit[0].frame;
    let way = 1, turn = -1;
    for (let t = 0; t < 40 * 30; t++) {
      p.health = 100;
      g.s.ease = {};
      f.yaw = 0;
      if (Math.abs(p.position[0]) > 14 && turn < t - 20) way = -Math.sign(p.position[0]);
      if (t === turn) way = -way;
      [f.moveX, f.moveY] = [way, 0];
      for (const e of g.tick().events) {
        if (e.type === 'rangedWarning') { shots++; short = Math.min(short, e.ticks); if (does === 'turns') turn = t + 8; }
        if (e.type === 'playerHurt') hurt++;
      }
    }
  }
  return { shots, hurt, short };
}
test('whoever jogs straight on past a crossbow is hit now and then, and whoever turns after the call is not', () => {
  const on = jog('on'), turns = jog('turns'), easy = jog('on', 'easy');
  assert.ok(on.short >= 28, `${on.short} ticks of warning`);
  assert.ok(on.hurt > on.shots * 0.2 && on.hurt < on.shots * 0.6, `on: ${on.hurt} of ${on.shots}`);
  assert.ok(turns.hurt <= turns.shots * 0.06, `turns: ${turns.hurt} of ${turns.shots}`);
  assert.ok(easy.hurt <= easy.shots * 0.06, `easy: ${easy.hurt} of ${easy.shots}`);
});
