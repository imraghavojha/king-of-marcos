import assert from 'node:assert/strict';
import test from 'node:test';
import { Button } from '../../src/shared/types.ts';
import { arena } from '../sim/arenas.ts';
import { Evening } from './friends.ts';

// Sample the same interpolation as the other player's body at 60 Hz, not the local predictor.
// A holds still, B runs and stops, C steps sideways and D turns while sprinting.
test('100 ms and 2% loss: remote strides stay continuous and feet follow the motion on screen', async () => {
  const e = new Evening({ ping: 100, jitter: 0, loss: 0.02 }, 1, { mission: arena() });
  try {
    await e.arrive('arena');
    for (let i = 1; i < 4; i++) await e.arrive();
    const [observer, ...others] = e.friends;
    observer.hand = () => ({});
    for (const [i, friend] of others.entries()) friend.hand = tick => {
      const phase = (tick + 13 * i) % 180;
      return {
        moveY: phase < 50 ? 1 : phase >= 78 && phase < 128 ? -1 : 0,
        moveX: i !== 1 ? 0 : phase > 50 && phase < 80 ? 1 : phase > 125 && phase < 155 ? -1 : 0,
        buttons: phase < 50 ? Button.sprint : 0, yaw: i === 2 ? Math.sin(tick * 0.06) : 0,
      };
    };
    const trails = others.map(() => ({ frames: 0, distance: 0, jerk: 0, glide: 0, x: 0, z: 0, dx: 0, dz: 0 }));
    observer.drawn = (_, alpha) => {
      for (const [i, friend] of others.entries()) {
        const current = observer.snapshot?.players.find(p => p.id === friend.net.playerId);
        const old = observer.previous?.players.find(p => p.id === friend.net.playerId);
        if (!current || !old) continue;
        const tr = trails[i];
        const x = old.position[0] + (current.position[0] - old.position[0]) * alpha;
        const z = old.position[2] + (current.position[2] - old.position[2]) * alpha;
        const dx = x - tr.x, dz = z - tr.z;
        if (tr.frames > 1) {
          const step = Math.hypot(dx, dz);
          tr.distance += step;
          tr.jerk = Math.max(tr.jerk, Math.hypot(dx - tr.dx, dz - tr.dz));
          if (Math.hypot(current.velocity[0], current.velocity[2]) < 0.1) tr.glide = Math.max(tr.glide, step);
        }
        Object.assign(tr, { x, z, dx, dz, frames: tr.frames + 1 });
      }
    };
    await e.run(20);
    for (const tr of trails) {
      assert.ok(tr.frames > 1100 && tr.distance > 30, JSON.stringify(tr));
      assert.ok(tr.jerk < 0.05, 'a visible jump between frames: ' + JSON.stringify(tr));
      assert.ok(tr.glide < 0.018, 'feet stopped while the body moved: ' + JSON.stringify(tr));
    }
  } finally { e.end(); }
});

test('150 ms, uneven, and 4% loss: a friend flies one arc in every jump, without a halt in the air or a sharp top', async () => {
  for (const seed of [1, 2, 4]) {
    const e = new Evening({ ping: 150, jitter: 30, loss: 0.04 }, seed, { mission: arena() });
    try {
      await e.arrive('arena');
      for (let i = 1; i < 4; i++) await e.arrive();
      const [observer, ...others] = e.friends;
      observer.hand = () => ({});
      for (const [i, friend] of others.entries()) friend.hand = tick => {
        const phase = tick % 60, on = Math.floor(tick / 60) % 2 ? -1 : 1;
        return { moveY: i ? on : 0, moveX: i === 1 ? on * 0.5 : 0, buttons: (phase === 12 + 7 * i ? Button.jump : 0) | (i === 2 ? Button.sprint : 0) };
      };
      const trails = others.map(() => [] as { tick: number; y: number; air: boolean }[]);
      let seen = -1;
      observer.drawn = () => {
        const { snapshot } = observer;
        if (!snapshot || snapshot.tick === seen) return;
        seen = snapshot.tick;
        for (const [i, friend] of others.entries()) { const p = snapshot.players.find(q => q.id === friend.net.playerId); if (p) trails[i].push({ tick: seen, y: p.position[1], air: p.stance === 'air' }); }
      };
      await e.run(20);
      for (const [i, t] of trails.entries()) {
        let jumps = 0;
        for (let k = 2; k < t.length - 1; k++) {
          const [a, b, c, d] = t.slice(k - 2, k + 2);
          if (d.tick - a.tick !== 3) continue;
          if (b.air && !a.air) jumps++;
          // Nobody falls faster than a jump of his own ends, give or take a landing.
          assert.ok(b.y - c.y < 0.26, `seed ${seed}, friend ${i} drops ${b.y - c.y} m in tick ${c.tick}`);
          if (!(a.air && b.air && c.air && d.air)) continue;
          const bend = (c.y - b.y) - (b.y - a.y);
          assert.ok(bend < 0.01 && bend > -0.09, `seed ${seed}, friend ${i} changes his speed by ${bend} m a tick in the air at ${c.tick}`);
        }
        assert.ok(jumps >= 7, `${jumps} jumps seen`);
      }
    } finally { e.end(); }
  }
});
