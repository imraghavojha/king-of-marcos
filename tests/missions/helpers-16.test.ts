import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Arrivals } from '../../src/client/stage/arrivals.ts';
import { common } from '../../src/client/stage/common.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { Frame } from '../../src/client/stage/score.ts';
import mission from '../../content/missions/16-first-day/index.ts';
import { helpers, HEAP, stands } from '../../content/missions/16-first-day/friends.ts';

test('each person who helped at the gate keeps the same face and clothes when taking up arms', () => {
  const g = new Game({ seed: 1, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  const { snapshot } = g.tick(), arrivals = new Arrivals(), hands = helpers(undefined);
  const cues = new Map([['breach/hand', 1], ['breach/hold', 60]]);
  const people = hands.map((one, i) => ({ id: 'breach/' + i, kind: one.kind ?? 'neighbour' as const, position: stands(one, HEAP), mode: 'wait' as const }));
  for (const tick of [110, 111, 113]) {
    const f = new Frame(g.mission, { ...snapshot, tick, people: tick === 110 ? people : [] }, cues, 'breach', tick / 30);
    common(f, null, 1);
    firstDay(f);
    arrivals.apply(f, () => true, [[-312, -5, 42]], g.world);
    for (const one of hands) {
      const notes = f.notes.filter(n => n.key === 'friend/' + one.id);
      assert.equal(notes.length, 1, one.id + ' at ' + tick);
      assert.equal(notes[0].role, one.role);
      assert.deepEqual(notes[0].position, stands(one, HEAP));
    }
  }
});
