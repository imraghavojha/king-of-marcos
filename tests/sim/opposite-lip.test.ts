import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Course } from '../../src/shared/course.ts';
import { slips } from '../../src/shared/stunts.ts';
import { Game } from '../../src/sim/index.ts';
import { config } from './arenas.ts';

test('a sliding body reaches only the facing lip of a narrow gap as its own floor falls away', () => {
  const p = new Game(config()).s.players[0];
  const c = new Course({
    pieces: [{ id: 'floor', at: [0, 0, 0], blocks: [], keys: [{ t: 1, move: [0, -2, 0] }] }],
    edges: [{ id: 'lip', acrossFrom: 'floor', a: [0, 0, -2], b: [0, 0, 2], out: [-1, 0] }],
  });
  p.position = [-0.8, -0.1, 0];
  p.velocity = [-1, 0, 0];
  assert.equal(slips(p, c, 0, undefined, true), false, 'moving away');
  p.velocity[0] = 1;
  p.position[1] = -0.5;
  assert.equal(slips(p, c, 0, undefined, true), false, 'too far below');
  p.position[1] = -0.1;
  assert.equal(slips(p, c, 1, undefined, true), false, 'another floor');
  assert.ok(slips(p, c, 0, undefined, true));
  assert.equal(p.stunt?.kind, 'hang');
});
