import test from 'node:test';
import assert from 'node:assert/strict';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

// A shot far off is none of a guard's business. Somebody who stands in front of him still is.
test('a guard who has heard one shot far off still recognises whoever stands in front of him', () => {
  let tried = 0, soon = 0;
  for (const far of [30, 40, 50, 60]) for (const d of [4, 8, 14]) for (let seed = 1; seed <= 6; seed++) {
    const g = new Game(config(seed), { capacity: 50, mission: arena({ weapons: ['pistol'], setup: [{ spawn: { unit: 'manAtArms', at: [0, 0, -far], count: 1, fixed: true, pose: 'guard' } }] }) }),
      v = g.s.army.view, p = g.s.players[0], frame = g.s.kit[0].frame;
    Object.assign(frame, { buttons: B.fire, pitch: 1.4 });
    g.tick();
    frame.buttons = 0;
    for (let t = 0; t < 60; t++) g.tick();
    assert.ok(v.pose[0], `a shot from ${far} m alone does not get him up`);
    tried++;
    v.yaw[0] = Math.PI;
    p.position = [0, 0, d - far];
    let t = 0;
    while (t < 90 && v.pose[0]) { g.tick(); t++; }
    if (!v.pose[0]) soon++;
  }
  assert.equal(tried, 72);
  assert.ok(soon >= 70, `${soon} of 72 get up within three seconds`);
});

test('a big host with the player in view: some come, and the others do not start up again and again', () => {
  for (const size of [60, 140]) for (let seed = 1; seed <= 3; seed++) {
    const at: Vec3 = [0, 0, 16],
      g = new Game(config(seed), { capacity: 300, mission: arena({ start: at, setup: [{ spawn: { unit: 'manAtArms', at: [0, 0, 0], count: size, fixed: true, pose: 'guard', yaw: Math.PI, group: 'host' } }] }) }),
      a = g.s.army, v = a.view, p = g.s.players[0], starts = new Array<number>(size).fill(0), was = new Array<boolean>(size).fill(false);
    for (let t = 0; t < 900; t++) {
      p.health = 100;
      p.position = [...at];
      p.velocity = [0, 0, 0];
      g.tick();
      for (let i = 0; i < size; i++) {
        const now = a.flinch[i] > 0 && v.pose[i] > 0;
        if (now && !was[i]) starts[i]++;
        was[i] = now;
      }
    }
    assert.ok(v.pose.slice(0, size).some((q) => !q), 'some of them fight');
    assert.ok(Math.max(...starts) <= 5, `${size} men, seed ${seed}: one of them starts up ${Math.max(...starts)} times in 30 s`);
  }
});
