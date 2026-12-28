import test from 'node:test';
import assert from 'node:assert/strict';
import { BRIDGES } from '../../content/missions/16-first-day/places.ts';
import { Game } from '../../src/sim/index.ts';
import { stepMovement, newMotion } from '../../src/shared/movement.ts';
import { Button, type PlayerState } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('both docked tower bases stop a runner, with a clear way around and space above for the bridge', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  const w = g.world, course = w.course!;
  g.s.players[0].position = [-343, -3.7, 45];
  g.s.counters.lamps = g.s.time - 79 * 30;
  for (let t = 0; t < 45; t++) {
    if (t === 7) g.s.counters.tower0 = g.s.counters.tower1 = 999;
    g.tick();
  }
  // The route through the first wagon in the film at 2:35.
  const x = -313.45, z = 26.25;
  let p: PlayerState = { ...g.s.players[0], position: [x, w.groundHeight(x, z, -6), z], yaw: -Math.PI / 2, motion: newMotion() };
  let far = x;
  for (let t = 0; t < 45; t++) {
    p = stepMovement(p, { yaw: -Math.PI / 2, pitch: 0, moveX: 0, moveY: 1, seq: t + 1, weaponSlot: 0, buttons: Button.sprint }, w);
    far = Math.max(far, p.position[0]);
    assert.ok(course.overlap(...p.position, 0.28, 1.3) < 0.035, String(p.position));
  }
  assert.ok(far > -312.8 && far < -311.6, 'furthest x ' + far);
  for (const [k, { dock: [u, y, v], hinge }] of BRIDGES.entries()) {
    assert.ok(w.blocked(u, y, v, 0.32, 1.7));
    assert.equal(course.found, course.piece('wagon' + k));
    assert.equal(course.overlap(u, y, v - 3.2, 0.32, 1.7), 0);
    assert.equal(course.overlap(...hinge, 0.32, 1.7), 0);
  }
  g.s.next = 'breach';
  for (let t = 0; t < 30; t++) g.tick();
  assert.ok(course.begun(course.piece('burning')));
  assert.ok(course.state.gone.includes(course.piece('wagon0')));
  assert.ok(course.overlap(...BRIDGES[1].dock, 0.32, 1.7) > 0);
});
