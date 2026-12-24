import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installUnder, type Waters } from '../../src/shared/under.ts';
import { Button as B, type InputFrame, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, wall } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

// Somebody under water on a line of 150 ms: his own machine moves him, and the server's answer must not pull him about.
const LEVEL = 10;
const water: Waters = { breath: 90, under: [{ center: [0, 5, 0], radius: 50 }], pockets: [{ id: 'lake', at: [0, 7, 0], half: [60, 9, 60], level: LEVEL }, { id: 'bell', at: [0, 4.75, -9], half: [2, 2.25, 2], level: 4 }] };
const buildings = [building(wall([0, 4, -5], [3, 4, 0.2]), wall([4, 5, 0], [0.2, 5, 4]), wall([0, 7.15, -9], [2.4, 0.15, 2.4], { kind: 'slab' as never }))];

test('150 ms and lost packets: the server does not pull him about under water, at walls, in a bell or at the surface', async () => {
  const mission = arena({ start: [0, LEVEL - 1.24, 0], ...water } as never), e = new Evening(LINES[150], 3, { mission, buildings });
  e.watchSteps = true;
  try {
    const f = await e.arrive('arena');
    // The bench builds its own world for a stage. core/level.ts does this for a mission.
    installUnder(f.level.world, water);
    let under = 0, low = Infinity;
    f.hand = (t): Partial<InputFrame> => {
      const p = f.mirror!.predictor.current!;
      if (p.under) under++;
      low = Math.min(low, p.position[1]);
      const beat = t % 420;
      return { moveY: beat < 60 ? 0 : 1, moveX: Math.sin(t / 50) * 0.5, yaw: Math.sin(t / 130) * 3, pitch: Math.sin(t / 45) * 0.7, buttons: beat < 60 ? B.crouch : beat > 330 ? B.jump : t % 200 < 100 ? B.sprint : 0 };
    };
    await e.run(60);
    const worst = Math.max(0, ...f.pulls.map((p) => p.metres));
    assert.ok(under > 600 && low < 4, `under for ${under} ticks, down to ${low.toFixed(1)}`);
    assert.ok(worst < 0.05, `pulled ${f.pulls.length} times, by up to ${worst.toFixed(3)} m: ${f.pulls[0]?.why}`);
    assert.ok(e.stepped > 1000, String(e.stepped));
    assert.deepEqual([...e.unlike], []);
    assert.equal(f.jerks.foot, 0, 'the picture jerks');
  } finally { e.end(); }
});

test('150 ms: a slab that sinks takes him down with it, a lift takes him up, and nobody is in it', async () => {
  // Two slabs under water: one comes down on him from 7 m to 2.4 m, the other rises beside it.
  const course = { pieces: [
    { id: 'roof', at: [0, 7, 0] as Vec3, blocks: [{ at: [0, 0, 0] as Vec3, half: [3, 0.2, 3] as Vec3 }], keys: [{ t: 3, move: [0, 0, 0] as Vec3 }, { t: 8, move: [0, -4.6, 0] as Vec3 }, { t: 12, move: [0, 0, 0] as Vec3 }] },
    { id: 'lift', at: [8, 1, 0] as Vec3, blocks: [{ at: [0, 0, 0] as Vec3, half: [3, 0.2, 3] as Vec3 }], keys: [{ t: 12, move: [0, 0, 0] as Vec3 }, { t: 18, move: [0, 5, 0] as Vec3 }] },
  ] };
  const mission = arena({ start: [0, 4, 0], ...water, course, setup: [{ piece: 'roof', do: 'start' }, { piece: 'lift', do: 'start' }] } as never), e = new Evening(LINES[150], 5, { mission });
  e.watchSteps = true;
  try {
    const f = await e.arrive('arena');
    installUnder(f.level.world, water);
    let pressed = Infinity, deepest = 0, off = 0;
    f.hand = (t): Partial<InputFrame> => {
      const p = f.mirror!.predictor.current!, [x, y] = p.position, w = f.level.world;
      if (t > 30) { const c = w.course!; c.now = p.clock ?? c.now; deepest = Math.max(deepest, c.overlap(...p.position, 0.31, 0.89)); if (x < 3) pressed = Math.min(pressed, y); }
      off = Math.max(off, x);
      // First he swims up against the roof, then across to the lift and down on to it.
      return t < 330 ? { buttons: B.jump } : x < 7.5 ? { moveY: 1, yaw: -Math.PI / 2, buttons: y > 4 ? B.crouch : 0 } : { buttons: B.crouch };
    };
    await e.run(24);
    const worst = Math.max(0, ...f.pulls.map((p) => p.metres));
    if (process.env.SHOW) console.log({ pressed, deepest, off, worst, unlike: [...e.unlike], end: e.game.s.players[0].position, stance: e.game.s.players[0].stance });
    assert.equal(e.game.s.players[0].health, 100, 'crushed with room to spare');
    assert.ok(pressed < 1.25, `the roof pressed him down to ${pressed}`);
    assert.ok(deepest < 0.12, `${deepest} m inside a slab`);
    assert.ok(worst < 0.12, `pulled by ${worst}`);
    assert.ok(e.game.s.players[0].position[1] > 5.5, `the lift left him at ${e.game.s.players[0].position}`);
  } finally { e.end(); }
});
