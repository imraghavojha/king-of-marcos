// Mission 5: the dressed stone at the back of the lobby is drawn, so it is solid. A careless player used to walk into it up to his rucksack and was gone.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { HALL, hall, inHall } from '../../content/missions/05-still-water/places.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('05-still-water'), g = new Game({ mission: '05-still-water', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), w = g.world;
g.tick();
const FACE = 2.63;

test('nobody walks into the stone at the back of the lobby', () => {
  const p = g.s.players[0], out: string[] = [];
  let met = 0;
  for (const x of [-18, -14, -11, 11, 14, 15.5, 18, 22, 28]) for (const buttons of [0, Button.sprint | Button.jump, Button.crouch]) {
    const at = hall(x, 0, FACE - 0.9), floor = w.groundHeight(at[0], at[2], at[1] + 0.8);
    if (w.blocked(at[0], floor, at[2], 0.3, 1.8)) continue;
    met++;
    Object.assign(p, { position: [at[0], floor, at[2]], velocity: [0, 0, 0], stance: 'stand', health: 100 });
    delete p.stunt; delete p.floored;
    for (let t = 0; t < 30; t++) {
      // To the back of the lobby, and along the wall now and then. (The yaw looks along the hall's -z.)
      g.input(0, { seq: g.s.time + 1, moveX: t % 20 < 10 ? 0.3 : -0.3, moveY: 1, yaw: HALL + Math.PI, pitch: 0, weaponSlot: 0, buttons: t % 12 < 3 ? buttons : buttons & Button.sprint });
      g.tick();
      const q = inHall(p.position);
      if (q[2] > FACE - 0.1 && q[1] < 3.2) { out.push(`x ${x}, buttons ${buttons}: at ${q.map((v) => v.toFixed(2))}`); break; }
    }
  }
  assert.ok(met > 12, `only ${met} places to start from`);
  assert.deepEqual(out, []);
});
test('and the middle of it goes with the lobby when the hall comes down', () => {
  const at = hall(-11, 0.3, 3.2);
  assert.ok(w.blocked(at[0], at[1], at[2], 0.3, 1));
  g.runtime.run([{ setProp: 'stone', active: false }]);
  g.tick();
  assert.ok(!w.blocked(at[0], at[1], at[2], 0.3, 1));
});
