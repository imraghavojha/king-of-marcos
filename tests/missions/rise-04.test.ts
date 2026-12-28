import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { anim } from '../../src/sim/state.ts';
import { wound } from '../../src/sim/combat.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';

test('the Champion finishes standing and turns to the player behind him without spinning on the turf',
  { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
    const level = await levelFor('04-new-year');
    const g = new Game({ mission: '04-new-year', seed: 3, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
    const c = g.s.counters, a = g.s.army, v = a.view, p = g.s.players[0];
    const step = () => {
      p.position = bowl(12, 28);
      p.health = 100;
      return g.tick().events;
    };
    for (let n = 0; n < 900; n++) if (step().some((e) => e.type === 'mission' && e.phase === 'round/1')) break;
    c['ch/now'] = c['ch/fought'] = 1;
    for (let n = 0; n < 6; n++) step();
    const i = a.boss.findIndex((b) => b > 0);
    assert.ok(i >= 0);
    g.runtime.act({ boss: 'champion', role: 'foot', at: bowl(12, 20) });
    c['ch/at'] = g.s.time;
    c['ch/mode'] = 3;
    v.yaw[i] = Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i]);
    wound(g, i, 60, [0, 0, 0], 'melee');
    assert.ok(step().some((e) => e.type === 'mission' && e.phase === 'champion/down'));
    let last = v.yaw[i], rising = 0, most = 0;
    for (let k = 1; k <= 105; k++) {
      step();
      const turn = v.yaw[i] - last;
      most = Math.max(most, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))));
      last = v.yaw[i];
      if (v.anim[i] === anim.getUp) rising++;
      if (k < 70) assert.ok(Math.abs(turn) < 0.001, 'turned while down');
      if (k < 90) assert.equal(c['ch/mode'], 4);
      if (k === 90) {
        assert.equal(c['ch/mode'], 0);
        const target = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]);
        assert.ok(Math.cos(target - last) > 0.98, 'faces the player before he takes a step');
      }
    }
    assert.ok(rising >= 57, 'only ' + rising + ' ticks to get up');
    assert.ok(most < 0.2, 'turned ' + most + ' radians in one tick');
  });
