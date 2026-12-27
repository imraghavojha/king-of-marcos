// Whoever lies on the ground stays where he lies, however long he holds the stick. The rule against sticking to a wall took him for one who presses against it
// (he asks and does not move) and shoved him along at a walk, lying: seen by the owner as "dragged up the stairs".
import assert from 'node:assert/strict';
import test from 'node:test';
import { flatWorld, stepMovement, type MovementWorld } from '../../src/shared/movement.ts';
import type { InputFrame, PlayerState } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const lies = (stick: Partial<InputFrame>, world: MovementWorld, height: number) => {
  const g = new Game(config(3, 1), { mission: arena({ setup: [] as never }), buildings: [] });
  g.tick();
  let p: PlayerState = structuredClone(g.s.players[0]);
  p.position = [0, height, 0]; p.velocity = [0, 0, 0]; p.floored = 60;
  let most = 0;
  for (let t = 1; t <= 50; t++) {
    p = stepMovement(p, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...stick } as InputFrame, world);
    // With the stick held he is up after about a second, and never under 0.8 s. From there on he walks, and that is no dragging.
    if (!p.floored) { assert.ok(t > 24, `he stands in tick ${t}`); break; }
    most = Math.max(most, Math.hypot(p.position[0], p.position[2]));
  }
  return most;
};
const open: MovementWorld = { ...flatWorld, blocked: () => false };
const stairs: MovementWorld = { groundHeight: (_x: number, z: number, top = Infinity) => Math.min(top, Math.max(0, Math.floor(-z / 0.3) * 0.17)), blocked: () => false };

for (const [name, stick] of [['forward', { moveY: 1 }], ['back', { moveY: -1 }], ['to the side', { moveX: 1 }], ['askew', { moveX: 0.7, moveY: 0.7 }]] as const) {
  test(`whoever lies and holds the stick ${name} is not dragged over the ground`, () => {
    const far = lies(stick, open, 0);
    assert.ok(far < 0.01, `dragged ${far.toFixed(2)} m in 1.7 s`);
  });
  test(`whoever lies on a stair and holds the stick ${name} is not dragged along it`, () => {
    const far = lies(stick, stairs, 0);
    assert.ok(far < 0.01, `dragged ${far.toFixed(2)} m in 1.7 s`);
  });
}
