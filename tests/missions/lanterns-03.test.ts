import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { watched } from '../../src/sim/entrance.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { room, yaw } from '../../content/missions/03-dine-in/places.ts';

// "Her keys": the men with the lanterns come along the front of the house. Nobody sees them come out of nothing, no two of them
// begin in one place, and none of them hangs on a pillar of the porch while the hall waits for him.
const skip = !existsSync('assets/built/' + INDEX_PATH), level = skip ? null : await levelFor('03-dine-in');
const LOOKS = [0, Math.PI / 2, -Math.PI / 2, Math.PI];
for (const [name, where] of Object.entries({ 'one who stands outside beside the way': [[-10, -12]], 'four who are everywhere': [[0, -8], [-9, -12], [10, -12], [0, 2]] })) {
  test('keys: the lanterns come unseen and get in, with ' + name, { skip }, () => {
    const g = new Game({ seed: 1, mission: '03-dine-in', players: CHARACTERS.slice(0, where.length).map((character, id) => ({ id, character, name: '' })) }, level!());
    g.tick();
    enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'keys'));
    const a = g.s.army, v = a.view, n = g.s.counters;
    const party = () => [...Array(v.count).keys()].filter((i) => a.groups[a.group[i]] === 'party' && a.hp[i] > 0);
    let came = -1;
    for (let k = 0; k < 30 * 45 && n['party/in'] === undefined; k++) {
      g.s.players.forEach((p, i) => { p.position = room(where[i][0], where[i][1]); p.health = 100; p.yaw = yaw + LOOKS[i]; });
      g.tick();
      if (came >= 0 || n['party/at'] === undefined) continue;
      came = k;
      const men = party();
      assert.equal(men.length, Math.min(4, 2 + where.length));
      men.forEach((i, j) => {
        assert.ok(!watched(g, v.x[i], v.y[i], v.z[i]), 'one of them appears in sight');
        for (const o of men.slice(0, j)) assert.ok(Math.hypot(v.x[i] - v.x[o], v.z[i] - v.z[o]) > 1, 'two of them in one place');
      });
    }
    assert.ok(came >= 0, 'nobody comes');
    assert.ok(n['party/in'] !== undefined, 'the one with the lantern never gets in');
  });
}
