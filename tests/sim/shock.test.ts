import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { explode, melee } from '../../src/sim/combat.ts';
import type { Action } from '../../src/sim/mission.ts';
import { arena, building, config, wall } from './arenas.ts';

const stage = (setup: Action[], buildings: ReturnType<typeof building>[] = []) => {
  const g = new Game(config(5), { mission: arena({ weapons: ['knife', 'pistol'], setup }), buildings, capacity: 100 });
  g.tick();
  return g;
};
const men = (unit: 'levy' | 'manAtArms', at: [number, number, number], count = 1): Action => ({ spawn: { unit, at, count, fixed: true } });
function tick(g: Game, n: number, each?: () => void) {
  while (n--) {
    g.s.players[0].health = 100;
    g.tick();
    each?.();
  }
}

test('men just outside an explosion stagger, duck and strike nobody, and come to themselves again', () => {
  const g = stage([men('manAtArms', [0, 0, -9], 6)]),
    a = g.s.army,
    b = a.view;
  explode(g, [0, 0.5, -16], 5, 'boulder', 200);
  const hp = [...a.hp.subarray(0, 6)];
  tick(g, 1);
  for (let i = 0; i < 6; i++) {
    assert.equal(a.hp[i], hp[i]);
    assert.ok(a.stun[i] > 0 && a.deaf[i] > g.s.time + 20, `man ${i}`);
  }
  let struck = 0;
  const until = Math.min(...a.deaf.subarray(0, 6));
  while (g.s.time < until - 1) tick(g, 1, () => { for (let i = 0; i < 6; i++) if (a.wind[i]) struck++; });
  assert.equal(struck, 0);
  tick(g, 900, () => { for (let i = 0; i < 6; i++) if (a.wind[i]) struck++; });
  assert.ok(struck > 0, 'afterwards they fight again');
  assert.ok(b.count === 6);
});
test('far away and behind a wall nobody feels it, and a wall of shields falls apart', () => {
  const g = stage([men('levy', [0, 0, -40]), men('levy', [0, 0, -10])], [building(wall([0, 1.5, -13], [6, 1.5, 0.2], { health: 1e6 }))]),
    a = g.s.army;
  explode(g, [0, 0.5, -16], 5, 'boulder', 200);
  tick(g, 1);
  assert.deepEqual([a.deaf[0], a.deaf[1]], [0, 0]);
  const h = stage([men('manAtArms', [0, 0, -14], 9)]);
  h.s.army.slotUntil.fill(1e6, 0, 9);
  explode(h, [0, 0.5, -22], 5, 'boulder', 200);
  tick(h, 1);
  assert.ok([...h.s.army.slotUntil.subarray(0, 9)].filter((t) => t === 0).length >= 5);
});
test('a wall of shields without a single spear strikes when it has come', () => {
  const g = stage([men('manAtArms', [0, 0, -9], 6)]);
  let hits = 0;
  tick(g, 900, () => { hits += g.events.filter((e) => e.type === 'playerHurt').length; });
  assert.ok(hits >= 3, `${hits} blows in 30 s`);
});
test('a knife in the back kills a man, and wounds a commander, who throws the player off', () => {
  for (const boss of [false, true]) {
    const g = stage([boss ? { spawn: { unit: 'boss', boss: 'champion', role: 'foot', at: [0, 0, -1.2], fixed: true, yaw: 0 } } : { ...men('manAtArms', [0, 0, -1.2]) }]),
      a = g.s.army,
      b = a.view,
      p = g.s.players[0];
    const stab = () => {
      // His back to the player.
      Object.assign(p, { yaw: 0, position: [0, 0, 0], velocity: [0, 0, 0] });
      b.x[0] = 0;
      b.z[0] = -1.2;
      b.yaw[0] = 0;
      g.events.length = 0;
      melee(g, p, false, 'knife');
    };
    stab();
    if (!boss) {
      assert.equal(a.hp[0], 0);
      continue;
    }
    const once = a.hp[0] / a.max[0];
    assert.ok(once > 0.55 && once < 0.8, `${once}`);
    assert.ok(a.stun[0] > 0 && p.velocity[2] > 3);
    assert.ok(g.events.some((e) => e.type === 'mission' && e.phase === 'boss/stabbed'));
    stab();
    assert.ok(a.hp[0] / a.max[0] > once - 0.12, 'the second at once is only a cut');
    g.s.time += 200;
    for (let n = 0; n < 6 && a.hp[0] > 0; n++) {
      stab();
      g.s.time += 200;
    }
    assert.equal(a.hp[0], 0, 'and he can die of it');
  }
});
