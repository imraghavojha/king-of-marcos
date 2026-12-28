import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGES, CLIMBS } from '../../content/missions/16-first-day/places.ts';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('16: both bridges support their crews from the tower floor to the sill', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  const a = g.s.army, v = a.view, time = new Timeline(), crossed = [0, 0];
  g.s.players[0].position = [-343, -3.7, 45];
  g.s.counters.lamps = g.s.time - 79 * 30;
  for (let t = 0; t < 150; t++) {
    if (t === 7) g.s.counters.tower0 = g.s.counters.tower1 = 999;
    const { snapshot, events } = g.tick(), f = time.read(g.mission, snapshot, events);
    if (t === 55) {
      firstDay(f);
      for (const [k, b] of BRIDGES.entries()) {
        const i = Array.from({ length: v.count }, (_, j) => j).find((j) => a.groups[a.group[j]] === 'tower' + k)!;
        assert.ok(Math.abs(v.y[i] + 6.5 - b.hinge[1]) < 0.03, 'deck and hinge line up');
        assert.ok(g.mission.siegeRamps?.some(({ dock, pitch }) => pitch === b.pitch && Math.hypot(v.x[i] - dock[0], v.z[i] - dock[2]) < 0.08));
        const plank = f.notes.find((n) => n.key === `gangway/${k}/0`)!;
        const along = Math.hypot(plank.position[0] - b.hinge[0], plank.position[2] - b.hinge[2]) / Math.cos(b.pitch);
        assert.ok(Math.abs(along + 1.27 * plank.size! - b.length) < 0.1, 'the far end reaches the sill');
        assert.equal(plank.pitch, -b.pitch);
      }
    }
    for (let i = 0; i < v.count; i++) {
      const key = 'up/' + v.id[i], k = g.s.counters[key + '/w'] - 4;
      if (!(k === 0 || k === 1)) continue;
      const { hinge, pitch, length } = BRIDGES[k], [start] = CLIMBS[k + 4].run;
      const d = g.s.counters[key] - Math.hypot(start[0] - hinge[0], start[2] - hinge[2]);
      if (d >= 0 && d < length) {
        assert.ok(Math.abs(v.y[i] - hinge[1] + Math.sin(pitch) * d) < 0.04);
        crossed[k]++;
      }
      if (k === 0 && v.x[i] < -317.65 && v.z[i] < 28.2) {
        assert.ok(!g.world.blocked(v.x[i], v.y[i] + 0.06, v.z[i], 0.18, 0.95, true), `obstruction at ${v.x[i]},${v.y[i]},${v.z[i]}`);
      }
    }
  }
  assert.ok(crossed.every((n) => n > 40), 'both towers sent men over their bridges');
});
