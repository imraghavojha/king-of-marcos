import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { Button as B, type InputFrame } from '../../../src/shared/types.ts';
import { hull, shapeOf } from '../../../src/shared/vehicle.ts';
import { arena, config } from '../arenas.ts';

/** How near he gets to its middle, walking straight at it from this side. */
function near(health: number, side: number) {
  const g = new Game(config(3), { mission: arena({ start: [side * 3, 0, 0], setup: [{ vehicle: 'dirtBike', at: [0, 0, 0], tag: 'bike' }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
  v.health = health; let least = 9;
  for (let t = 0; t < 90; t++) { g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw: (side * Math.PI) / 2, pitch: 0, buttons: 0, weaponSlot: 0 } as InputFrame); g.tick(); v.health = health; least = Math.min(least, Math.abs(p.position[0]) + (Math.sign(p.position[0]) === side ? 0 : -9)); }
  return least;
}
test('a broken dirt bike lies on its side, and is as wide there as it is drawn', () => {
  for (const side of [-1, 1]) {
    const whole = near(100, side), broken = near(0, side);
    assert.ok(Math.abs(whole - (0.36 + 0.28)) < 0.05, `whole: ${whole.toFixed(2)} from side ${side}`);
    assert.ok(Math.abs(broken - (shapeOf({ kind: 'dirtBike', health: 0 }).wide + 0.28)) < 0.05, `broken: ${broken.toFixed(2)} from side ${side}`);
  }
});
test('what the key and the mark measure from is the bike as it lies: its side further out, and low', () => {
  const at = (health: number, held?: number) => hull({ kind: 'dirtBike', position: [0, 0, 0], rotation: [0, 0, 0, 1], health, held }, [2, 0, 0]), lying = shapeOf({ kind: 'dirtBike', health: 0 });
  assert.ok(Math.abs(at(0)[0] - lying.wide) < 1e-9 && at(0)[1] <= lying.top, `lying: ${at(0)}`);
  assert.ok(Math.abs(at(100)[0] - 0.36) < 1e-9 && at(100)[1] > lying.top, `whole: ${at(100)}`);
  assert.deepEqual(at(0, 3), at(100), 'one that a piece carries does not lie');
});
test('at a bike that is broken for good nothing is offered from any side, and the key does nothing but say so', () => {
  for (const health of [100, 0]) for (let k = 0; k < 8; k++) {
    const t = (k / 8) * 2 * Math.PI, x = Math.sin(t) * 1.7, z = Math.cos(t) * 1.7, g = new Game(config(3), { mission: arena({ start: [x, 0, z], setup: [{ vehicle: 'dirtBike', at: [0, 0, 0] }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
    let offered = 0, marks = 0, said = 0;
    for (let i = 0; i < 40; i++) {
      v.health = health; const was = [...p.position];
      g.input(0, { seq: i + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0], p.position[2]), pitch: 0, buttons: health === 0 && i === 10 ? B.use : 0, weaponSlot: 0 }); g.tick();
      if (p.use === 'drive') offered++; if (p.around?.some(([kind]) => kind === 'car')) marks++; if (p.no === 'wreck') said++;
      if (health === 0) assert.ok(p.vehicle === null && !p.boards && Math.hypot(...p.position.map((q, n) => q - was[n])) < 0.05, `side ${k}, tick ${i}: he goes to it`);
    }
    if (health) assert.ok(offered > 30, `side ${k}: a whole one was offered for ${offered} ticks`);
    else { assert.equal(offered + marks, 0, `side ${k}: offered for ${offered} ticks, marked for ${marks}`); assert.ok(said > 0, `side ${k}: the key said nothing`); }
  }
});
