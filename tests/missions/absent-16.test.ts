import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';
import { LITTER } from '../../content/missions/16-first-day/king.ts';

test('the crew below sees the crossing only when nobody on the roof has made a choice', () => {
  for (const path of ['downstairs', 'upstairs', 'tapped', 'bench']) {
    const mission = firstDay(), g = new Game({ seed: 1, mission: mission.id, players: [
      { id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'dhruv' },
    ] }, { mission, capacity: 2400 });
    g.s.next = 'king';
    for (let i = 0; i < 5; i++) g.tick();
    const c = g.s.counters;
    c.above = c.asked = c['rope/out'] = g.s.time - 61 * 30;
    if (path === 'bench') c.sits = g.s.time - 7 * 30;
    if (path === 'tapped') { c['said/hand'] = c.asked; c.idle = 12 * 30; }
    if (path === 'upstairs') g.s.players[1].position = [...areas.rope.center];
    c.pull = LITTER;
    const signals = () => g.tick().events.flatMap((e) => e.type === 'mission' ? [e.phase] : []);
    const phases = signals();
    assert.ok(phases.includes('sky/litter'), path);
    assert.equal(phases.includes('film/absent'), path === 'downstairs', path);
    assert.ok(!signals().includes('film/absent'));
  }
});
