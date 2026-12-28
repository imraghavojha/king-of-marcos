import test from 'node:test';
import assert from 'node:assert/strict';
import { wall } from '../../content/missions/16-first-day/night.ts';
import { towerWays } from '../../content/missions/16-first-day/places.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('a hit before the signal cannot send a tower into the other file or make it roll twice', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  g.s.players[0].position = [-343, -3.7, 45];
  g.tick();
  const a = g.s.army, v = a.view;
  const towers = towerWays.map((_, k) => a.group.indexOf(a.groups.indexOf('tower' + k)));
  for (const i of towers) a.hp[i] -= 20;
  for (let t = 0; t < 45; t++) {
    g.tick();
    towers.forEach((i, k) => {
      const [x, , z] = towerWays[k][0];
      assert.ok(Math.hypot(x - v.x[i], z - v.z[i]) < 0.01, 'tower ' + k + ' moved before the signal at tick ' + t);
    });
  }
});

test('both rolling towers clear the stakes and porch even if the pushers stop at the bend', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  g.s.players[0].position = [-343, -3.7, 45];
  g.s.counters.lamps = g.s.time - 79 * 30;
  g.tick();
  const { army: a, counters } = g.s, v = a.view;
  const towers = towerWays.map((_, k) => a.group.indexOf(a.groups.indexOf('tower' + k)));
  const before = towers.map((i) => v.yaw[i]);
  let stopped = false;
  for (let t = 0; t < 1500; t++) {
    g.s.time++;
    if (v.x[towers[0]] < -270.5 && !stopped) {
      a.hp[towers[0]] -= 100;
      stopped = true;
    }
    wall(g.runtime);
    towers.forEach((i, k) => {
      assert.ok(Math.abs(v.yaw[i] - before[k]) < 0.009, 'tower turns abruptly');
      before[k] = v.yaw[i];
      if (counters['tower' + k + '/here'] !== undefined) return;
      const c = Math.cos(v.yaw[i]), s = Math.sin(v.yaw[i]);
      for (const side of [-2.15, 0, 2.15]) for (const end of [-2.6, 0, 2.6]) {
        const x = v.x[i] + side * c - end * s, z = v.z[i] - side * s - end * c;
        assert.ok(!g.world.blocked(x, v.y[i] + 0.45, z, 0.02, 0.7, true), 'tower ' + k + ' blocked at ' + x + ', ' + z);
      }
    });
    if (counters['tower1/here'] !== undefined) break;
  }
  assert.ok(stopped && counters['tower0/here'] && counters['tower1/here']);
});
