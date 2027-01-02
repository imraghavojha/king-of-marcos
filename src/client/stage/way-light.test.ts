import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import type { Frame } from './score.ts';
import { WayLight } from './way-light.ts';

/** A street along z with a door every ten metres. His goal is at its end, and the next door is the one ahead of him. */
function scene(exposure = 1 / 5000) {
  const light = new WayLight(), goal = { id: 'street', goal: 'Reach the end', target: [0, 0, 60] as Vec3 }, me = { id: 0, position: [0, 0, 0], vehicle: null, stance: 'stand' } as unknown as PlayerState;
  let t = 5, lit = new Map<string, number>();
  const run = (seconds: number, speed = 0) => {
    for (let i = 0; i < seconds * 30; i++) {
      t += 1 / 30; me.position = [0, 0, me.position[2] + speed / 30];
      const next = (Math.floor(me.position[2] / 10) + 1) * 10;
      me.way = next < 60 ? [0, 0, next] : undefined; me.far = 60 - me.position[2];
      lit = new Map();
      light.read({ t, s: { objective: goal, players: [me] }, at: (v: Vec3, _x: number, y: number) => [v[0], v[1] + y, v[2]], light: (key: string, _at: Vec3, cd: number) => { if (cd > 1) lit.set(key, cd); } } as unknown as Frame, me, exposure);
    }
    return [...lit.keys()];
  };
  return { run, me, goal, cd: () => Math.max(0, ...lit.values()) };
}

test('whoever has just been told where to go sees the next door lit, and once he is on his way it is dark', () => {
  const s = scene();
  assert.deepEqual(s.run(2), ['way/0,0,10']);
  s.run(2, 4);
  assert.deepEqual(s.run(2, 4), []);
});
test('whoever stands about and comes no nearer sees it again, until he moves on', () => {
  const s = scene();
  s.run(1); s.run(4, 4);
  assert.deepEqual(s.run(5), []);
  assert.equal(s.run(8).length, 1);
  assert.deepEqual(s.run(3, 4), []);
});
test('a new task lights its way at once', () => {
  const s = scene();
  s.run(4, 4); s.goal.goal = 'Something else';
  assert.equal(s.run(2).length, 1);
});
test('at night it is a small lamp and by day a strong one, and its own light does not drive it up', () => {
  const night = scene(1 / 600), day = scene(1 / 40000);
  night.run(4); day.run(4);
  assert.ok(night.cd() < 200 && day.cd() > 5000, `${night.cd()} ${day.cd()}`);
});
test('in a car there is none', () => {
  const s = scene(); s.me.vehicle = 3;
  assert.deepEqual(s.run(3), []);
});
test('with the next turn at his feet the goal is lit, and nothing if that is far off', () => {
  const s = scene();
  s.me.position = [0, 0, 8.5];
  assert.deepEqual(s.run(3), []);
  s.goal.target = [0, 0, 28];
  s.goal.goal = 'Nearer';
  assert.deepEqual(s.run(3), ['way/0,0,28']);
});
