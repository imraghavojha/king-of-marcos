import assert from 'node:assert/strict';
import test from 'node:test';
import { stepMovement, newMotion } from '../../src/shared/movement.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { towerWays } from '../../content/missions/16-first-day/places.ts';
import { wall } from '../../content/missions/16-first-day/night.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('before docking, the two moving tower bases stop bodies and pause with their crews', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  g.s.players[0].position = [-343, -3.7, 45];
  g.s.counters.lamps = g.s.time - 79 * 30;
  g.tick();
  const { army: a, counters } = g.s, v = a.view, course = g.world.course!;
  const towers = towerWays.map((_, k) => a.group.indexOf(a.groups.indexOf('tower' + k)));
  const stopped = [false, false], passed = [false, false];
  for (let t = 0; t < 1600; t++) {
    course.now = ++g.s.time;
    towers.forEach((i, k) => {
      if (!stopped[k] && v.x[i] < -282) { stopped[k] = true; a.hp[i] -= 100; }
    });
    wall(g.runtime);
    towers.forEach((i, k) => {
      if (t < 20 || counters['tower' + k + '/here'] !== undefined) return;
      const x = v.x[i], z = v.z[i], y = v.y[i];
      assert.ok(course.overlap(x, y, z, 0.32, 1.7) > 0, 'no solid base under tower ' + k + ' at ' + x);
      const pose = course.pose(course.found);
      assert.ok(Math.hypot(pose.p[0] - x, pose.p[2] - z) < 0.06, 'wheels left base at ' + x);
      assert.ok(Math.abs(pose.r[0] - Math.cos(v.yaw[i])) < 0.015, 'base turned away from wheels at ' + x);
      if (x < (k ? -294.09 : -305.02)) passed[k] = true;
    });
    if (counters['tower1/here'] !== undefined) break;
  }
  assert.ok(stopped.every(Boolean) && passed.every(Boolean));
});

test('a tower rolls a standing player ahead of it instead of passing through him in the field', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  const course = g.world.course!, k = course.piece('axle0');
  // At -305.02, 27.43 the cloud run had more than two metres inside the engine.
  const x = -305.02, z = 27.43;
  course.state.starts[k] = 1;
  let p: PlayerState = { ...g.s.players[0], clock: 1149, position: [x, g.world.groundHeight(x, z, -6), z], motion: newMotion() };
  for (let t = 1150; t <= 1225; t++) {
    assert.equal(p.clock, t - 1);
    const was = p.position[0];
    p = stepMovement(p, { seq: t, yaw: 0, pitch: 0, moveX: 0, moveY: 0, weaponSlot: 0, buttons: 0 }, g.world);
    assert.ok(course.overlap(...p.position, 0.28, 1.3) < 0.035, 'through the base at ' + t);
    assert.ok(Math.abs(p.position[0] - was) < 0.1, 'snapped at ' + t);
  }
  assert.ok(p.position[0] < x - 1.4, 'player stayed at ' + p.position);
});
