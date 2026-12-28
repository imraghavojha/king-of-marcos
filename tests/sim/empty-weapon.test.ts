import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button as B } from '../../src/shared/types.ts';
import { arena, config, wall, building } from './arenas.ts';

function fight(covered = false) {
  const g = new Game(config(), { mission: arena({ weapons: ['crossbow'],
    setup: [{ spawn: { unit: 'levy', at: [0, 0, -1.45], fixed: true } }],
  }), buildings: covered ? [building(wall([0, 1, -0.75]))] : [], capacity: 16 });
  const p = g.s.players[0];
  p.ammo = p.reserve = 0;
  const step = (buttons: number) => {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot: 0 });
    return g.tick().events;
  };
  return { g, p, step };
}

test('a fresh trigger press up close with an empty weapon strikes without spending or making ammunition', () => {
  const { g, p, step } = fight();
  const before = g.s.army.hp[0], events = step(B.fire);
  assert.ok(g.s.army.hp[0] < before);
  assert.equal(events.some(e => e.type === 'shot'), false);
  assert.equal(p.ammo + p.reserve, 0);
  assert.ok((p.motion?.buttons ?? 0) & B.melee);
  const first = g.s.kit[0].meleeTick;
  for (let i = 0; i < 20; i++) step(B.fire);
  assert.equal(g.s.kit[0].meleeTick, first);
});

test('a bolt in reserve reloads, a loaded bolt fires and a wall stops an empty strike', () => {
  const reload = fight(), loaded = fight(), wall = fight(true);
  reload.p.reserve = 1;
  reload.step(B.fire);
  assert.ok(reload.p.reloading);
  assert.equal(reload.g.s.kit[0].meleeTick, -1);
  loaded.p.ammo = 1;
  assert.equal(loaded.step(B.fire).filter(e => e.type === 'shot').length, 1);
  assert.equal(loaded.g.s.kit[0].meleeTick, -1);
  const before = wall.g.s.army.hp[0];
  wall.step(B.fire);
  assert.equal(wall.g.s.army.hp[0], before);
});
