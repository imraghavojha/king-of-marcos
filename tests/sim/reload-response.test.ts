import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { driveTick } from '../../src/sim/drive.ts';
import { TEAM } from '../../src/sim/manner.ts';
import { arena, building, config, wall } from './arenas.ts';

function sent(reloading: boolean, scene = '') {
  const g = new Game(config(), { mission: arena({
    setup: [{ spawn: { unit: 'spearman', contingent: 'pilgrims', at: [0, 0, scene === 'far' ? -17 : -12], fixed: true } }],
  }), capacity: 32, buildings: scene === 'wall' ? [building(wall([0, 1.5, -6]))] : [] });
  g.tick();
  const { s } = g, a = s.army;
  s.time = 32;
  s.players[0].reloading = reloading;
  s.hosts[TEAM.pilgrims] = { first: 12, peak: 3, now: 2, last: 32, half: scene === 'loss' ? 22 : 0, line: 0, base: 0 };
  if (scene === 'rescue') s.kit[0].rescue = 1;
  a.cast[0] = a.sent[0] = 0;
  driveTick(g);
  return a.sent[0];
}

test('a visible reload releases one foot soldier during his usual hesitation', () => {
  assert.equal(sent(false), 0);
  assert.equal(sent(true), 32);
  for (const scene of ['far', 'wall', 'loss', 'rescue']) assert.equal(sent(true, scene), 0, scene);
});
