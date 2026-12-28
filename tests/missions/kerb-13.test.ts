import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import loop from '../../content/missions/13-bus-loop/index.ts';
import { groups, queueSlot } from '../../content/missions/13-bus-loop/places.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { busLoop } from '../../src/client/stage/missions/13.ts';

test('the ballroom group clears the steel posts and each other while joining the bus queue', () => {
  const g = new Game({ seed: 2, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] },
    { mission: { ...loop, structures: [], heroSets: undefined }, capacity: 400 });
  const s = structuredClone(g.tick().snapshot), lead = s.people!.find((p) => p.id === 'ballroom')!;
  lead.position = [...groups.ballroom.way.at(-1)!];
  const cues = new Map([['found/ballroom', 1], ['queue/ballroom', 500]]);
  // The four columns nearest the queue, building 51. The first student
  // stands where the route ends while the others take their places.
  const posts = [[-576.13, -37.63], [-574.09, -34.07], [-576.88, -36.88], [-579.67, -39.7]];
  const last = new Map<string, number[]>();
  for (let tick = 0; tick <= 150; tick++) {
    s.tick = 500 + tick;
    const f = new Frame(g.mission, s, cues, 'queue', tick / 30);
    busLoop(f);
    const row = f.notes.filter((n) => /^ballroom\d+$/.test(n.key));
    assert.equal(row.length, 8);
    const people = [[lead.position[0], lead.position[2]]];
    for (const { key, position } of row) {
      const [x, , z] = position, prev = last.get(key);
      for (const [u, v] of posts) assert.ok(Math.hypot(x - u, z - v) > 0.45, key + ' reached a post at ' + tick);
      for (const [u, v] of people) assert.ok(Math.hypot(x - u, z - v) > 0.6, key + ' crossed another student at ' + tick);
      if (prev) assert.ok(Math.hypot(x - prev[0], z - prev[1]) < 0.16, key + ' jumped at ' + tick);
      if (tick === 150) assert.deepEqual(position, queueSlot('ballroom', Number(key.slice(-1))));
      people.push([x, z]);
      last.set(key, [x, z]);
    }
  }
});
