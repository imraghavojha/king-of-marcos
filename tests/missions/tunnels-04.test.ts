// Mission 4: the side walls of the four tunnels through the stands are drawn, so they are solid. One used to walk and jump through them into the wedge under the seats.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { bowl, local, yaw } from '../../content/missions/04-new-year/places.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('04-new-year'), g = new Game({ mission: '04-new-year', seed: 2, players: [{ id: 0, name: '', character: 'raghav' }] }, level()), w = g.world;
const TUNNELS = [[49, -6], [49, 46], [-49, 7], [-49, 59]] as const;
g.tick();

test('nobody gets out of a tunnel of the stadium through its walls, whatever he does', () => {
  const p = g.s.players[0], out: string[] = [];
  for (const [mx, mz] of TUNNELS) for (const u of [-5, 2]) for (const side of [-1, 1]) for (const buttons of [Button.sprint | Button.jump, Button.crouch]) {
    const at = bowl(mx + u, mz + side * 0.9), floor = w.groundHeight(at[0], at[2], at[1] + 0.8);
    Object.assign(p, { position: [at[0], floor, at[2]], velocity: [0, 0, 0], stance: 'stand', health: 100 });
    delete p.stunt; delete p.floored;
    for (let t = 0; t < 30; t++) {
      // Along the wall and into it, with the key going down again and again.
      g.input(0, { seq: g.s.time + 1, moveX: t % 20 < 10 ? 0.4 : -0.4, moveY: 1, yaw: yaw + (side < 0 ? 0 : Math.PI), pitch: 0, weaponSlot: 0, buttons: t % 12 < 3 ? buttons : buttons & Button.sprint });
      g.tick();
      const q = local(p.position);
      if (Math.abs(q[0] - mx) < 8.6 && Math.abs(q[2] - mz) > 1.46) { out.push(`${mx + u}, ${mz}, side ${side}, buttons ${buttons}: at ${q.map((v) => v.toFixed(2))}`); break; }
    }
  }
  assert.deepEqual(out, []);
});
test('and every tunnel is free as far as it was, for somebody upright and for a man in mail', () => {
  // The boards and the grilles stand at 41 and 42.4, and a low concrete block closes the far end of the ones in the west.
  for (const [mx, mz] of TUNNELS) for (let x = 43.6; x <= 55.6; x += 0.2) {
    const at = bowl(Math.sign(mx) * x, mz), floor = w.groundHeight(at[0], at[2], at[1] + 0.9);
    assert.ok(!w.blocked(at[0], floor, at[2], 0.9, 1.9), `${x}, ${mz}`);
  }
});
