import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { startAt } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { tellWay, wayFrom } from '../../src/sim/way.ts';

// A blind player ran about for 230 seconds here, because the mark stood behind walls. Whoever does nothing but run at the mark has to get there: no jump, no step aside.
// Nobody else is about, so that only the way is asked for. The list over all missions: tools/lab/ways.ts.
const built = existsSync('assets/built/' + INDEX_PATH), skip = built ? false : 'the city is not built here: tools/cloud/setup.sh';
async function follow(act: string, at: Vec3, seconds: number) {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const g = new Game({ seed: 3, mission: '06-home-court', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('06-home-court'))());
  startAt(g, act);
  for (let t = 0; t < 20; t++) g.tick();
  const goal: Vec3 = [...g.s.objective!.target!], w = g.world;
  w.soldiers = w.people = undefined;
  let p = { ...structuredClone(g.s.players[0]), position: [...at], velocity: [0, 0, 0] } as PlayerState;
  delete p.way; delete p.far;
  for (let t = 0; t < seconds * 30; t++) {
    if (t % 10 === 0) {
      let way = wayFrom(g, p, goal);
      for (let n = 0; !way && n < 60; n++) { tellWay(g); way = wayFrom(g, p, goal); }
      if (way?.at) p.way = way.at; else delete p.way;
      if (way) p.far = way.far; else delete p.far;
    }
    const to = p.way ?? goal;
    p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, buttons: B.sprint, weaponSlot: 0 } as InputFrame, w);
    if (Math.hypot(p.position[0] - goal[0], p.position[2] - goal[2]) < 3) return;
  }
  assert.fail(`after ${seconds} s he stands at ${p.position.map((v) => v.toFixed(1))}`);
}
test('in 6 the mark leads from the corridor round the railing into the arena, and not through the wall', { skip }, () => follow('doors', [599.3, -36.1, 62.5], 40));
test('in 6 the mark leads past the end of the cheek wall under the stands, and not against it', { skip }, () => follow('doors', [561.5, -36.7, 56.5], 60));
