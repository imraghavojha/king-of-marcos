import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

/** Two players, one lies there. Six men with swords and four crossbows round them. How many blows and shots at the other one begin while he helps, or while he only stands there? */
function begun(helps: boolean) {
  let blows = 0, up = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const g = new Game(config(seed, 2), { capacity: 32, mission: arena({ setup: [
      { spawn: { unit: 'manAtArms', at: [0, 0, -5], yaw: Math.PI, fixed: true, count: 6, group: 'near' } }, { spawn: { unit: 'crossbowman', at: [0, 0, -18], yaw: Math.PI, fixed: true, count: 4, group: 'far' } }] }) }), [p, q] = g.s.players, a = g.s.army, v = a.view;
    const before = new Map<number, number>();
    for (let t = 0; t < 600; t++) {
      q.position = [0, 0, 0]; q.velocity = [0, 0, 0]; q.health = 100; p.position = [0.9, 0, 0.2];
      // Again and again, each time as if it had only just begun.
      if (t > 120) { p.stance = 'downed'; p.health = 0; g.s.kit[0].bleed = 900; if (g.s.kit[0].rescue > 38) g.s.kit[0].rescue = 1; }
      g.input(1, { seq: t + 1, moveX: 0, moveY: 0, yaw: 0, pitch: -0.6, weaponSlot: 0, buttons: helps && t > 120 ? Button.use : 0 });
      for (const e of g.tick().events) if (e.type === 'playerRevived') up++;
      for (let i = 0; i < v.count; i++) { if (t > 135 && a.hp[i] > 0 && a.wind[i] > 0 && !before.get(i) && a.target[i] === q.id) blows++; before.set(i, a.wind[i]); }
    }
  }
  return { blows, up };
}
test('nobody begins a blow or a shot at somebody who is helping a friend up', () => {
  const stands = begun(false), helps = begun(true);
  if (process.env.TELL) console.log({ stands, helps });
  assert.ok(stands.blows >= 12, `${stands.blows} while he only stands there`);
  assert.ok(helps.blows <= 1, `${helps.blows} while he helps`);
});

test('alone he gets up by himself, and nobody begins a blow or a shot at him for the two seconds in which he does', () => {
  let ups = 0;
  for (const seed of [1, 2, 3]) {
    const g = new Game(config(seed), { capacity: 32, mission: arena({ setup: [
      { spawn: { unit: 'manAtArms', at: [0, 0, -5], yaw: Math.PI, fixed: true, count: 4, group: 'near' } }, { spawn: { unit: 'crossbowman', at: [0, 0, -18], yaw: Math.PI, fixed: true, count: 2, group: 'far' } }] }) }), p = g.s.players[0], a = g.s.army;
    for (let t = 0; t < 90; t++) { p.health = 100; g.tick(); }
    p.stance = 'downed'; p.health = 0; g.s.kit[0].bleed = 900; g.s.kit[0].self = true;
    let up = -1;
    const was = new Map<number, number>();
    for (let t = 0; t < 160 && (up < 0 || t < up + 58); t++) {
      g.input(0, { seq: t + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use });
      if (g.tick().events.some((e) => e.type === 'playerRevived')) { up = t; ups++; }
      for (let i = 0; i < a.view.count; i++) { assert.ok(up < 0 || up === t || !a.wind[i] || was.get(i), `a blow begins ${t - up} ticks after he is up`); was.set(i, a.wind[i]); }
    }
  }
  assert.equal(ups, 3);
});
