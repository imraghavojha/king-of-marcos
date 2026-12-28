import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { LAKE, STRINGS, walk } from '../../content/missions/05-still-water/places.ts';
import { SIDE } from '../../content/missions/05-still-water/walk.ts';
import { alongside } from '../../content/missions/05-still-water/reeds.ts';

test('the four swimmers stop beside their bells without swimming through the lamp stands', async () => {
  const mission = '05-still-water', level = await levelFor(mission);
  const players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'reeds', seed: 2, players }, level()).game;
  g.tick();
  const a = g.s.army, v = a.view;
  const swimmers = STRINGS.map((s, i) => {
    const j = a.group.indexOf(a.groups.indexOf('reed' + i));
    assert.ok(j >= 0 && a.hp[j] > 0);
    g.s.counters['reed/' + i] = s - 2;
    [v.x[j], v.y[j], v.z[j]] = walk(s - 2, SIDE[i] * 4.3, LAKE - 1.24).at;
    g.s.players[i].position = walk(s + 2).at;
    g.s.players[i].velocity = [1, 0, 0];
    return j;
  });
  for (let t = 0; t < 60; t++) {
    g.s.time++;
    alongside(g.runtime);
    for (const j of swimmers) assert.ok(!g.world.blocked(v.x[j], v.y[j], v.z[j], 0.28, 1.6), `swimmer ${j} hit a stand at tick ${t}`);
  }
  STRINGS.forEach((s, i) => assert.ok(Math.abs(g.s.counters['reed/' + i] - s) < 0.5, 'must still reach the bell'));
});
