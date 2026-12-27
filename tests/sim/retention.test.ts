import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { open, close } from '../../src/sim/slots.ts';
import { arena, building, config, wall } from './arenas.ts';

test('capacity pressure protects nearby and recent casualties and takes the farthest eligible row', () => {
  const g = new Game(config(3, 2), { mission: arena({ start: [0, 0, 0] }),
    buildings: [building(wall([0, 3, -100], [100, 3, .25]))] });
  const a = g.s.army, v = a.view;
  g.s.time = 10000;
  v.count = Math.floor(v.id.length / 4) + 1;
  a.hp.fill(1);
  for (let i = 0; i < 64; i++) {
    a.hp[i] = 0;
    v.id[i] = i + 1;
    v.z[i] = -130-i;
    v.phase[i] = 1;
    a.fallen[i] = g.s.time-10;
  }
  const allocate = () => { const start = open(g,['levy']); close(g); return start; };
  assert.equal(allocate(), v.count, 'fewer than three minutes');
  a.fallen.fill(1,0,60);
  assert.equal(allocate(), v.count, 'the sixty nearest');
  a.fallen.fill(1,60,64);
  assert.equal(allocate(),63,'farthest first');
  g.s.players[1].position = [0,0,-194];
  assert.equal(allocate(), v.count, 'a second player on the far side of the wall');
});
