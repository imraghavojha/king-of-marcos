import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { Frame, face } from '../../src/client/stage/score.ts';
import { stillWater } from '../../src/client/stage/missions/05.ts';
import { ROAD } from '../../content/missions/05-still-water/call.ts';
import { LAKE } from '../../content/missions/05-still-water/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('each ferry passenger steps over the side from their own seat, then down to the bank', async () => {
  const mission = '05-still-water';
  const s = new Session({ mission, act: 'call', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const bow = face(ROAD.at(-2)!, ROAD.at(-1)!), [x, , z] = ROAD.at(-1)!;
  const previous = new Map<string, Vec3>(), crossed = new Set<string>();
  const cues = new Map([['call/home', snapshot.tick]]);
  for (let t = 0; t <= 11 * 30; t++, snapshot.tick++) {
    const f = new Frame(s.game.mission, snapshot, cues, 'call', t / 30);
    stillWater(f);
    for (const key of ['ferried', 'skipper']) {
      const person = f.notes.find(n => n.key === key)!;
      const at = person.position, last = previous.get(key);
      if (person.pose === 'walk') assert.ok(person.ground, key + ' needs the bank underfoot');
      if (last) assert.ok(Math.hypot(...at.map((v, k) => v - last[k])) < 0.09, key + ' jumped on tick ' + t);
      const side = (at[0] - x) * Math.cos(bow) - (at[2] - z) * Math.sin(bow);
      if (Math.abs(side + 0.68) < 0.08) {
        assert.equal(person.pose, 'vault');
        assert.ok(at[1] > LAKE + 0.32, key + ' in the hull on tick ' + t);
        crossed.add(key);
      }
      previous.set(key, at);
    }
  }
  assert.equal(crossed.size, 2);
});
