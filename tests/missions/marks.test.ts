import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { startAt } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { tellWay, wayFrom } from '../../src/sim/way.ts';

// 6: a blind player ran about for 230 seconds here, because the mark stood behind walls. Whoever does nothing but run at the mark has to get there: no jump, no step aside.
// Nobody else is about, so that only the way is asked for. The list over all missions: tools/lab/ways.ts.
const built = existsSync('assets/built/' + INDEX_PATH), skip = built ? false : 'the city is not built here: tools/cloud/setup.sh';
/** `there`: a place on the way, where the goal itself is minutes away. */
async function follow(mission: string, act: string, at: Vec3, seconds: number, there?: Vec3) {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const g = new Game({ seed: 3, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
  startAt(g, act);
  for (let t = 0; t < 20; t++) g.tick();
  const goal: Vec3 = [...g.s.objective!.target!], w = g.world, end = there ?? goal;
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
    // Not a floor below it.
    if (Math.hypot(p.position[0] - end[0], p.position[2] - end[2]) < 3 && Math.abs(p.position[1] - end[1]) < 3.5) return;
  }
  assert.fail(`after ${seconds} s he stands at ${p.position.map((v) => v.toFixed(1))}`);
}
test('in 6 the mark leads from the corridor round the railing into the arena, and not through the wall', { skip }, () => follow('06-home-court', 'doors', [599.3, -36.1, 62.5], 40));
test('in 6 the mark leads past the end of the cheek wall under the stands, and not against it', { skip }, () => follow('06-home-court', 'doors', [561.5, -36.7, 56.5], 60));
// The mark took turns with itself: a corner with the next one, the finer net with the map, the door with the place behind it. And a screen made the map forget a stair.
test('in 9 the mark leads past the end of the cloth in the cellar to the stair', { skip }, () => follow('09-top-down', 'door', [141.5, -7.4, 47.5], 60));
test('in 10 the mark leads from the star to the court, and not to and fro below it', { skip }, () => follow('10-epiphany', 'court', [-154.2, -21, 661.1], 90));
test('in 15 whoever has been at the gate of the lift is not called back to it', { skip }, () => follow('15-open-gym', 'ride', [-1111.3, 21.1, 45.1], 60));
// The map takes what soldiers climb, 47 cm, and looks at one point of the ground. He takes 41 and is 62 cm wide.
test('in 6 the mark leads round the chest in the front hall, and not over the foot of the stairs beside the door post', { skip }, () => follow('06-home-court', 'yard', [637.5, -36.1, 86.5], 60));
test('in 14 the mark leads along the slabs, and not into the groove between them that is narrower than he is', { skip }, async () => {
  for (const at of [[-624.5, -5.3, 220.5], [-625.4, -5.3, 223.1], [-632.5, -5.3, 228.5]] as Vec3[]) await follow('14-office-hours', 'site', at, 12, [-646, -5.3, 240]);
});
