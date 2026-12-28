import assert from 'node:assert/strict';
import test from 'node:test';
import { court, HALL, inHall, seat } from '../../content/missions/06-home-court/places.ts';
import { apart, slabTick } from '../../src/sim/slabs.ts';
import { Session } from '../../src/lab/session.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('the whole path from the landing to the bridge uses the treads we see, clear of yellow seat backs', async () => {
  const mission = '06-home-court', level = await levelFor(mission);
  const run = new Session({ mission, act: 'board', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const g = run.game, c = g.world.course!, i = c.piece('upperAisle');
  assert.deepEqual(c.taken[i], [292], 'only the bank above the south landing should be replaced');
  assert.ok(c.def.pieces![i].from?.replace);
  assert.ok(c.state.starts[i] > 0, 'the original seats were left visible');
  for (const z of [2.75, 4.2, 5.21, 6.52]) {
    c.now = 120;
    const position = court(-18.45, 3.85, z);
    let p = structuredClone(g.s.players[0]);
    Object.assign(p, { clock: c.now, position, stance: 'stand', velocity: [0, 0, 0] });
    for (let seq = 1; seq <= 160 && inHall(p.position)[0] > -25; seq++) {
      const y = p.position[1], [x, , across] = inHall(p.position);
      // The steel stairs at the head of the aisle have a solid side above
      // z = 5.15. Turn towards the opening beneath the landing.
      const yaw = HALL + (x > -21.5 ? Math.PI / 2 : Math.atan2(x + 25.4, across - 4.0));
      p = stepMovement(p, { seq, moveY: 1, moveX: 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }, g.world);
      assert.equal(p.stance, 'stand');
      assert.ok(Math.abs(p.position[1] - y) < 0.22, 'jump or drop at ' + [z, seq, ...inHall(p.position), p.position[1] - y]);
    }
    const [x, y, side] = inHall(p.position);
    assert.ok(x <= -25 && y > 7.2 && Math.abs(side - 4) < 0.4, 'stopped at ' + [x, y, side]);
  }
});

test('the upper aisle stays connected to the court when the clock starts', async () => {
  const mission = '06-home-court', level = await levelFor(mission);
  const run = new Session({ mission, act: 'dark', seed: 3, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  const g = run.game, c = g.world.course!, p = g.s.players[0], at = seat(-21.4, 5);
  for (let i = 0; i < 60; i++) {
    p.position = [...at];
    g.tick();
  }
  assert.equal(c.under(p.position, g.s.time), c.piece('upperAisle'));
  assert.ok(g.land.near(p.position, 1) >= 0, 'the map lost the supporting slab');
  slabTick(g);
  const soldier = g.s.army.aboard.findIndex((on, i) => !on && g.s.army.hp[i] > 0);
  assert.ok(soldier >= 0);
  assert.equal(apart(g, soldier, 0), false, 'the stairs are part of the stand, with no gap to jump');
});
