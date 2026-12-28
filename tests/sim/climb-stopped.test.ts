import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

test('whoever is stopped at the top of a climb comes down again and does not fight on in the air', () => {
  // A wall right behind the box he is climbing: he is up at its height and cannot go over.
  const g = new Game(config(5), { capacity: 8, buildings: [building(wall([0, 1.5, -0.5], [2, 1.5, 0.1]))], mission: arena({ start: [0, 0, 1.4], setup: [{ spawn: { unit: 'levy', at: [0, 0, 0], fixed: true } }] }) }),
    a = g.s.army, v = a.view;
  g.tick();
  v.x[0] = 0; v.z[0] = 0; v.y[0] = 0.72;
  a.climb[0] = 7; a.aimX[0] = 0; a.aimY[0] = 0.72; a.aimZ[0] = -0.84;
  let up = 0;
  for (let t = 0; t < 60; t++) {
    g.s.players[0].health = 100;
    g.tick();
    if (v.y[0] > 0.45) up++;
  }
  assert.ok(up < 8, `${up} ticks in the air`);
  assert.ok(a.hp[0] > 0, 'and it does not hurt him');
});

test('whoever comes at a rail aslant gets over it and does not stop on top of it', () => {
  // A rail as high as his chest and ten centimetres wide, at every angle between him and the player.
  for (let k = 0; k < 9; k++) {
    const turn = -1 + k * 0.25, at: [number, number, number] = [Math.sin(turn) * 5, 0, Math.cos(turn) * 5],
      g = new Game(config(5 + k), { capacity: 8, buildings: [building(wall([0, 0.6, 0], [14, 0.6, 0.05]))], mission: arena({ start: at, setup: [{ spawn: { unit: 'levy', at: [-at[0] * 0.5, 0, -at[2] * 0.5], fixed: true } }] }) }),
      v = g.s.army.view;
    let up = 0, longest = 0, over = false;
    for (let t = 0; t < 400; t++) {
      g.s.players[0].health = 100;
      g.tick();
      up = v.y[0] > 0.45 && !g.s.army.climb[0] ? up + 1 : 0;
      longest = Math.max(longest, up);
      over ||= v.z[0] > 0.4;
    }
    assert.ok(over, `${turn}: he never gets over it`);
    assert.ok(longest < 12, `${turn}: ${longest} ticks above the floor`);
  }
});
