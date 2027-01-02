import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { Button, type SimEvent } from '../../src/shared/types.ts';
import { down, who } from '../../content/missions/10-epiphany/captain.ts';
import { DOME } from '../../content/missions/10-epiphany/places.ts';

// Begun at the court itself, so that it takes seconds. The whole duel, with the ring before it, is in epiphany.test.ts.
const level = await levelFor('10-epiphany');
test('the captain is on his knee: the first hand that holds on to the key at his belt has it, and nobody is pushed off', () => {
  const g = new Game({ seed: 1, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'court');
  const c = g.runtime, n = g.s.counters, p = g.s.players[0], v = g.s.army.view, seen: SimEvent[] = [];
  let i = -1, stood = 0, knee = -1;
  // An act begun by itself leaves him on his chair in the street. In the game he stands in the hall by now, and fights.
  n.captain = 4; n['captain/at'] = g.s.time; n['mo/done'] = g.s.time; n['ring/down'] = g.s.time;
  const at = who(c); [v.x[at], v.y[at], v.z[at]] = DOME;
  for (let t = 0; t < 30 * 30 && !c.used('belt'); t++) {
    i = who(c);
    if (i >= 0) {
      // He goes down once, as a hit in the hollow of his knee puts him down.
      if (knee < 0 && t > 30) { knee = n['captain/knee'] = g.s.time; delete n['captain/long']; }
      const x = v.x[i] + Math.sin(v.yaw[i]) * 1.5, z = v.z[i] + Math.cos(v.yaw[i]) * 1.5;
      if (knee < 0) { p.position = [x, v.y[i], z]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const dx = v.x[i] - p.position[0], dz = v.z[i] - p.position[2];
      p.yaw = Math.atan2(-dx, -dz);
      if (knee >= 0) { stood = Math.max(stood, Math.hypot(dx, dz)); assert.ok(down(c), 'he stands up under the hand that holds the key'); }
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: -0.35, weaponSlot: 0, buttons: knee >= 0 ? Button.use : 0 });
    }
    g.tick();
    seen.push(...g.events);
  }
  assert.ok(knee >= 0, 'he never goes down');
  assert.ok(c.used('belt'), 'the first grab does not count');
  assert.ok(seen.some((e) => e.type === 'mission' && e.phase === 'captain/grips'), 'he says nothing to it');
  assert.ok(stood < 1.9, `pushed off: ${stood.toFixed(2)} m`);
});

/** The court begun by itself, with him in the hall and the iron down. He stands 5 m from the player, who takes nothing from a blow. */
function hall() {
  const g = new Game({ seed: 1, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  startAt(g, 'court');
  const c = g.runtime, n = g.s.counters, p = g.s.players[0], v = g.s.army.view, seen: string[] = [], i = who(c);
  n.captain = 4; n['captain/at'] = n['mo/done'] = n['ring/down'] = g.s.time;
  [v.x[i], v.y[i], v.z[i]] = DOME;
  /** Stands beside him, or 5 m away from him, and holds the key or not. */
  const tick = (far: number, use: boolean) => {
    p.health = 100; p.velocity = [0, 0, 0];
    p.position = far < 2 ? [v.x[i] + Math.sin(v.yaw[i]) * far, v.y[i], v.z[i] + Math.cos(v.yaw[i]) * far] : [DOME[0], DOME[1], DOME[2] - far];
    p.yaw = Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i]);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: -0.35, weaponSlot: 0, buttons: use ? Button.use : 0 });
    g.tick();
    for (const e of g.events) if (e.type === 'mission') seen.push(e.phase);
  };
  return { c, n, seen, tick };
}
test('whoever lets go of the key finds him up again, and has it when he leans on his sword', () => {
  const { c, n, seen, tick } = hall();
  for (let t = 0; t < 30; t++) tick(5, false);
  n['captain/knee'] = n['captain/last'] = c.tick; delete n['captain/long'];
  for (let t = 0; t < 90 && !seen.includes('captain/grips'); t++) tick(1.5, true);
  assert.ok(seen.includes('captain/grips') && down(c) && c.prop('belt')!.active && !c.used('belt'), 'the key goes away at the first grab');
  for (let t = 0; t < 40 * 30 && !seen.includes('captain/leans'); t++) tick(5, false);
  assert.ok(seen.includes('captain/swing') && seen.includes('captain/leans') && !seen.includes('captain/yields') && !c.used('belt'));
  for (let t = 0; t < 90 && !c.used('belt'); t++) tick(1.5, true);
  assert.ok(c.used('belt'), 'the second grab does not count');
});
test('nobody takes the key: the third time he is down he gives up', () => {
  const { seen, tick } = hall();
  for (let t = 0; t < 70 * 30 && !seen.includes('captain/yields'); t++) tick(5, false);
  assert.ok(seen.includes('captain/swing') && seen.includes('captain/leans') && seen.includes('captain/yields'));
});
