import assert from 'node:assert/strict';
import test from 'node:test';
import { deck } from '../../content/missions/02-toll-road/places.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '02-toll-road', level = await levelFor(mission);

test('the last of four can keep the column from appearing by watching the bridge across the change of act', () => {
  const players = CHARACTERS.slice(0, 4).map((character, id) => ({ id, name: '', character }));
  const g = new Game({ mission, seed: 3, players }, level()), { s, runtime: c } = g;
  for (const v of s.vehicles) v.occupants = [];
  const target = deck(0, 26), eye = deck(0, -10), yaw = Math.atan2(eye[0] - target[0], eye[2] - target[2]);
  for (const p of s.players) {
    p.vehicle = null;
    p.position = p.id === 3 ? eye : [2380 + p.id, -28.1, -362];
    p.velocity = [0, 0, 0];
    p.stance = 'stand';
    p.yaw = yaw;
  }
  const step = (look: number) => {
    for (const p of s.players) g.input(p.id, { seq: s.time + 1, moveX: 0, moveY: 0, pitch: 0, yaw: look, weaponSlot: 0, buttons: 0 });
    g.tick();
  };
  const count = () => {
    const index = s.army.groups.indexOf('column');
    return s.army.group.subarray(0, s.army.view.count).filter((group) => group === index).length;
  };
  for (const id of ['stall', 'out']) {
    c.act({ goto: id });
    step(yaw); // The act changes at the end of this tick.
    step(yaw);
    assert.equal(c.id, id);
    assert.equal(c.sees(target, 140)?.id, 3);
    assert.equal(count(), 0, id);
  }
  step(yaw + Math.PI);
  assert.ok(count() > 30);
  const present = count();
  step(yaw);
  assert.equal(count(), present);
});
