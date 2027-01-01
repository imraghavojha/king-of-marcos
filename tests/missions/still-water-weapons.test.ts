import assert from 'node:assert/strict';
import test from 'node:test';
import { walk } from '../../content/missions/05-still-water/places.ts';
import { Button } from '../../src/shared/types.ts';
import { actTick } from '../../src/sim/acts.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('Still Water keeps the pistol usable on the walk and after resuming at the keeper', async () => {
  const mission = '05-still-water', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const g = new Game({ mission, seed: 27, players }, (await levelFor(mission))());
  startAt(g, 'reeds');
  g.s.players[0].position = walk(1).at;
  g.tick();
  const lowered = g.s.weaponsLowered;
  g.s.players[0].position = [587, -36.7, -155.4];
  g.s.time++;
  actTick(g);
  assert.equal(g.runtime.id, 'far');
  g.resumeFrom(g.save());
  const p = g.s.players[0], before = p.ammo;
  g.input(0, { ...g.s.kit[0].frame, seq: g.s.time + 1, buttons: Button.fire | Button.aim, yaw: Math.atan2(1.6, -2.8), pitch: -0.15 });
  g.tick();
  assert.equal(p.ammo, before - 1);
  assert.ok(!lowered);
  g.world.rest();
});
