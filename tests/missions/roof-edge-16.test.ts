import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';

function board(u: number, v: number): Vec3 {
  const [x, , z] = areas.walk.center, cs = Math.cos(0.133), sn = Math.sin(0.133);
  return [x + cs * u + sn * v, 23.22, z - sn * u + cs * v];
}

test('the ridge holds a runner going straight on from the ladder, bench, rope and both sides of the hatch', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  g.tick();
  const p = g.s.players[0];
  function step(yaw: number) {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: Button.sprint });
    const { events } = g.tick();
    assert.ok(!events.some((e) => e.type === 'brought'), 'ordinary running needed the safety catch');
  }
  for (const [u, v, turn] of [[14.7, -0.23, -1], [-8.6, 0, 1], [-4.8, 0, 2], [0, -1.6, 0], [0, 1.6, 2], [3, 0, 1]]) {
    p.position = board(u, v);
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    p.stance = 'stand';
    for (let i = 0; i < 75; i++) {
      step(0.133 + turn * Math.PI / 2);
      assert.ok(p.position[1] >= 22.9, `ran off at ${p.position} from ${u},${v}`);
    }
  }
});

test('a fall after committing to the bench never teleports either player or resets the farewell', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [
    { id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'dhruv' },
  ] }, level);
  startAt(g, 'king');
  const [p, friend] = g.s.players;
  // He goes his round alone, comes up and asks. Until then there is no bench to sit on, and nobody leaves before he is there.
  for (let i = 0; i < 100 * 30 && !g.runtime.prop('bench')!.active; i++) { p.position = [...areas.bench.center]; p.velocity = [0, 0, 0]; g.tick(); }
  assert.ok(g.runtime.prop('bench')!.active && g.s.counters.asked !== undefined, 'he never asks');
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use });
  g.tick();
  const sat = g.s.counters.sits;
  assert.ok(sat !== undefined);
  for (const [u, v] of [[0, 0], [-6, 3.6], [17.1, 0]]) {
    p.position = board(u, v);
    p.position[1] = 22.88;
    p.velocity = [0, -3.4, 0];
    const events = g.tick().events;
    assert.ok(!events.some((e) => e.type === 'brought' && e.player === 0));
    assert.equal(g.s.counters.sits, sat);
    const [x, , z] = board(u, v);
    assert.ok(Math.hypot(p.position[0] - x, p.position[2] - z) < 0.3, 'no return to the middle of the deck');
    assert.ok(friend.position[1] < 1);
  }
  for (let i = 0; i < 45 * 30 && g.s.objective?.id === 'king'; i++) g.tick();
  assert.equal(g.s.objective?.id, 'class');
});

test('whoever falls off the ridge lies hurt where he fell and gets up by himself; he can walk back to the ladder, or one more jump ends at the checkpoint', async () => {
  const level = (await levelFor('16-first-day'))();
  for (const [u, side, roof] of [[-4.8, 1, true], [-4.8, -1, false], [8, 1, false], [8, -1, false]] as const) {
    const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level), turn = 0.133, at = `from ${u}, side ${side}: `;
    startAt(g, 'king');
    g.tick();
    const p = g.s.players[0];
    p.position = board(u, 3.2 * side);
    p.position[1] = 22.6;
    p.velocity = [Math.sin(turn) * side * 4, 0, Math.cos(turn) * side * 4];
    p.motion = newMotion();
    let fell = false, back = 0;
    for (let i = 0; i < 9 * 30; i++) for (const e of g.tick().events) { if (e.type === 'body' && e.player && e.what === 'fall') fell = true; if (e.type === 'brought' || e.type === 'moved') back++; }
    assert.ok(fell && !back, at + 'he falls, and nobody puts him back');
    assert.ok(p.stance === 'stand' && !p.floored && p.health > 0 && p.health < 50, at + `${p.stance}, ${p.health}`);
    if (roof) {
      // A roof beside the house, 13 m up, with no way down but the next jump. He is not left there.
      assert.ok(p.position[1] > 12 && p.position[1] < 14, at + p.position);
      let again = false;
      for (let i = 0; i < 12 * 30 && !again; i++) {
        g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.PI + turn, pitch: 0, weaponSlot: 0, buttons: i % 20 ? 0 : Button.jump });
        g.tick();
        again = g.s.retry;
      }
      assert.ok(again, at + 'no way on from the roof');
    } else {
      const land = g.land!, start = land.near(p.position, 3), foot = land.near([10.5, 0.02, -12.75], 3);
      assert.ok(start >= 0 && foot >= 0, at + p.position);
      land.spread(start, 260);
      assert.ok(land.cost(foot) > 0, at + `no way from ${p.position} to the ladder`);
    }
  }
});
