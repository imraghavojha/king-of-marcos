import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

test('a second death after a cold start returns to the loaded checkpoint', () => {
  const start = () => new Game(config(), { mission: arena(), capacity: 16 });
  const original = start();
  original.s.players[0].position = [30, 0, 5];
  original.s.time = 1240;
  const disk = original.save();
  const fresh = start();
  fresh.resumeFrom(disk);
  disk.state.players[0].position[0] = 999;
  assert.deepEqual(fresh.s.players[0].position, [30, 0, 5]);
  for (let retry = 0; retry < 2; retry++) {
    fresh.s.time += 130;
    fresh.s.players[0].position[2] = 40;
    fresh.restore();
    assert.equal(fresh.s.time, 1240);
    assert.deepEqual(fresh.s.players[0].position, [30, 0, 5]);
  }
  assert.throws(() => fresh.resumeFrom({ ...disk, mission: 'another' }), /mismatch/);
});
