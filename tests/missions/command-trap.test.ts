import assert from 'node:assert/strict';
import test from 'node:test';
import { areas, building, traps } from '../../content/missions/08-command-performance/places.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { common } from '../../src/client/stage/common.ts';
import { performance } from '../../src/client/stage/missions/08.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '08-command-performance', level = await levelFor(mission);
for (const [n, at] of [areas.trapWest, areas.trapEast].entries()) test(`the cast falls when trap ${n} opens and can leave the stage`, () => {
  const players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const s = new Session({ mission, seed: 1, act: 'wood', players }, level());
  const g = s.game, c = g.runtime, h = c.person('cast0')!;
  const frames = players.map(() => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }));
  s.step(frames);
  h.position = [...at.center];
  assert.equal(h.mode, 'hide');
  c.act({ collapse: building, panels: [traps[n]] });
  const [x, y, z] = h.position, floor = g.world.groundHeight(x, z, y + 0.4);
  assert.ok(y - floor > 1.5);
  let previous = y, landed = false;
  for (let k = 0; k < 30; k++) {
    const { snapshot, events } = s.step(frames);
    if (k === 6) {
      const frame = new Timeline().read(g.mission, snapshot, events);
      common(frame, null, 1);
      performance(frame);
      assert.equal(frame.notes.find((n) => n.key === 'person:cast0')?.pose, 'startle');
    }
    assert.ok(Math.abs(h.position[1] - previous) < 0.25, 'one-step drop');
    previous = h.position[1];
    if (previous <= floor + 0.01) { landed = true; break; }
  }
  assert.ok(landed, 'still suspended over the trap');
  assert.equal(h.mode, 'hide');
  for (let k = 0; k < 60; k++) s.step(frames);
  assert.ok(Math.hypot(h.position[0] - x, h.position[2] - z) > 1, 'still standing in the trap');
});
