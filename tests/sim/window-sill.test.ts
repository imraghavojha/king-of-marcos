// A window or shop front without its glass: the sill is a step or a ledge, from both sides and on every floor, and nobody stands or falls inside its wall.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Button, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

/** A wall across the way at z = 0, its floor behind it, `up` above the street and ending in the middle of the wall. */
const house = (up: number, sill: number) =>
  new Game(config(), {
    mission: arena(),
    buildings: [building(wall([0, up + 1.5, 0], [3, 1.5, 0.15], { opening: [-1.2, -1.5 + sill, 1.2, 1.2] }), wall([0, up - 0.06, 3], [3, 0.06, 3], { kind: 'floor' }))],
  });
function goes(g: Game, at: Vec3, yaw: number, turn: number, ticks: number, buttons: (t: number) => number) {
  let p: PlayerState = { ...structuredClone(g.s.players[0]), position: at, motion: newMotion(), yaw };
  const way: Vec3[] = [];
  for (let t = 1; t < ticks; t++) {
    p = structuredClone(stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: yaw + (t > 24 ? turn : 0), pitch: 0, weaponSlot: 0, buttons: buttons(t) }, g.world));
    way.push([...p.position]);
  }
  return way;
}
const GAITS: Record<string, (t: number) => number> = {
  walks: () => 0, runs: () => Button.sprint, dives: (t) => Button.sprint | (t > 7 && t < 11 ? Button.dive : 0), hops: (t) => Button.sprint | (t % 9 < 2 ? Button.jump : 0),
};

test('over a low sill he comes in and goes out', () => {
  for (const sill of [0.1, 0.22, 0.3]) {
    const g = house(0.12, sill);
    for (const [name, buttons] of Object.entries(GAITS)) for (const out of [true, false]) for (const x of [-0.7, 0, 0.5]) {
      const way = goes(g, [x, out ? 0.12 : 0, out ? 2.2 : -2.2], out ? 0 : Math.PI, 0, 100, buttons), end = way.at(-1)![2] * (out ? -1 : 1);
      assert.ok(end > 1, `${name} ${out ? 'out' : 'in'} over ${sill} m at ${x}: after 3.3 s he is ${end.toFixed(2)} m past the wall`);
    }
  }
});
test('off the sill of an upper floor he falls outside the wall and not inside it', () => {
  let out = 0;
  for (const sill of [0.5, 0.95]) {
    const g = house(3, sill);
    for (const x of [-0.8, 0, 0.5]) for (const turn of [0, 0.5, -0.9]) for (const every of [9, 20, 31]) {
      const way = goes(g, [x, 3, 2.2], 0, turn, 150, (t) => Button.sprint | (t % every < 2 ? Button.jump : 0));
      for (const [k, p] of way.entries()) assert.ok(!(Math.abs(p[2]) < 0.14 && p[1] < 3 + sill - 0.1 && p[1] > 0.1 && Math.abs(p[0]) < 3), `sill ${sill}, x ${x}, turn ${turn}: tick ${k} at ${p.map((v) => v.toFixed(2))} inside the wall`);
      if (way.at(-1)![2] < -0.5) out++;
    }
  }
  assert.ok(out > 5, `${out} got out`);
});
