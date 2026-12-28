import assert from 'node:assert/strict';
import test from 'node:test';
import { Rig } from '../../src/client/characters/army/rig.ts';
import { backup } from '../../src/client/characters/army/standin.ts';
import type { Ground } from '../../src/client/characters/physical/ground.ts';
import { readyEngine } from '../../src/client/characters/physical/hook.ts';
import { SoldierBodies } from '../../src/client/characters/physical/soldier.ts';

// Mission 13, tick 8073: he was shot in the head, got a body that somebody else had had before him, and stayed hanging with his hips 0.7 m over the carpet.
test('a man shot in the head falls to the ground also with a body that somebody had before him', async () => {
  const api = await readyEngine(); assert.ok(api);
  const rig = new Rig(backup()), many = new SoldierBodies(api, rig, 1); many.grow();
  const s = many.pool[0], ground: Ground = { floor: () => 0, grip: () => 0.95, near: () => 0 };
  const stands = () => { for (let i = 0; i * 3 < s.want.p.length; i++) rig.rest[i].toArray(s.want.p, i * 3); for (let i = 0; i < 3; i++) s.body.watch(s.want, 1 / 60); s.gone = false; s.truth.dead = s.truth.falls = false; s.truth.acts = true; };
  try {
    // The first one is only pushed, stays on his feet and is let go again: the frame that holds a standing man is awake when his body goes back.
    stands(); s.body.bound = true; s.body.shove(s.want, 'torso', 0.8, 0, 0.3); for (let i = 0; i < 20; i++) s.step(1 / 60, ground);
    assert.equal(s.body.state, 'up'); s.body.end();
    stands(); s.die('head', 0.7, 0, -1.2); for (let i = 0; i < 110; i++) s.step(1 / 60, ground);
    const hips = s.body.out.p[1]; assert.ok(hips < 0.35, `his hips are ${hips.toFixed(2)} m over the ground two seconds after his death`);
  } finally { s.physics.world.free(); }
});
