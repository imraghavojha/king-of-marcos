import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installDive, type Diving } from '../../src/shared/dive.ts';
import { Button as B, type InputFrame } from '../../src/shared/types.ts';
import { arena, building, wall } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

// A diver on a line of 150 ms: his own machine moves him, and the server's answer must not pull him about.
const LEVEL = 10;
const water: Diving = { breath: 90, dive: [{ center: [0, 5, 0], radius: 50 }], pockets: [{ id: 'lake', at: [0, 7, 0], half: [60, 9, 60], level: LEVEL }, { id: 'bell', at: [0, 4.75, -9], half: [2, 2.25, 2], level: 4 }] };
const buildings = [building(wall([0, 4, -5], [3, 4, 0.2]), wall([4, 5, 0], [0.2, 5, 4]), wall([0, 7.15, -9], [2.4, 0.15, 2.4], { kind: 'slab' as never }))];

test('150 ms and lost packets: the server does not pull a diver about, at walls, in a bell or at the surface', async () => {
  const mission = arena({ start: [0, LEVEL - 1.24, 0], ...water } as never), e = new Evening(LINES[150], 3, { mission, buildings });
  e.watchSteps = true;
  try {
    const f = await e.arrive('arena');
    // The bench builds its own world for a stage. core/level.ts does this for a mission.
    installDive(f.level.world, water);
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
