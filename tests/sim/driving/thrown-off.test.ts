// The fourth look at driving, 11 and 15: off the bike he stood on the other side of the hedge in the next picture, upright, and only then he rolled. Off the horse the same. Nobody flew.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

type How = 'wall' | 'joust' | 'burns' | 'jumps';
/** Hips over the ground in the saddle (client/vehicles/specs.ts, client/characters/players/boarding.ts) and as he stands. */
const SEAT = { horse: 1.5, dirtBike: 0.97 }, HIP = 0.92;
function off(kind: 'horse' | 'dirtBike', how: How, kmh: number) {
  const g = new Game(config(4, 1), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never), ...(how === 'wall' && { buildings: [building(wall([0, 1.5, -14], [12, 1.5, 0.3], { health: 1e6 } as never))] }) }), v = g.s.vehicles[0], p = g.s.players[0], a = g.s.army;
  if (how === 'joust') { g.runtime.act({ spawn: { unit: 'cavalry', count: 1, at: [0, 0, -12], fixed: true, yaw: Math.PI / 2 } } as never); a.passive[0] = 1; a.view.yaw[0] = Math.PI / 2; }
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  const way: { at: number[]; fl: boolean }[] = []; let saddle = [0, 0, 0], it = [0, 0, 0];
  for (let t = 0; t < 220 && way.length < 130; t++) {
    if (how === 'joust') a.herd[0] = 1; if (how === 'burns' && t === 12) v.health = 0;
    if (p.vehicle !== null) saddle = [v.position[0], v.position[1] + SEAT[kind], v.position[2]];
    g.input(0, keys({ seq: t + 1, moveY: p.vehicle !== null ? 1 : 0, buttons: how === 'jumps' && t === 12 ? B.use : 0 })); g.tick(); if (p.vehicle === null) { if (!way.length) it = [...v.position]; way.push({ at: [p.position[0], p.position[1] + HIP, p.position[2]], fl: !!p.floored }); }
  }
  return { way, saddle, it, p, v };
}
for (const [kind, how, kmh] of [['dirtBike', 'wall', 45], ['dirtBike', 'burns', 50], ['horse', 'joust', 47], ['horse', 'burns', 40], ['dirtBike', 'jumps', 50], ['horse', 'jumps', 45]] as const) test(`${kind}, ${how}: he flies out of the saddle from where he sat, lies, and gets up`, () => {
  const { way, saddle, p } = off(kind, how, kmh), step = kmh / 3.6 / 30;
  assert.ok(way.length > 60, 'he is off'); assert.ok(way[0].fl, 'he falls from the first moment on and does not stand there first');
  const first = way[0].at, leap = Math.hypot(first[0] - saddle[0], first[2] - saddle[2]), drop = Math.abs(first[1] - saddle[1]);
  assert.ok(leap < step + 0.2, `${leap.toFixed(2)} m over the ground in the first step, he went ${step.toFixed(2)}`); assert.ok(drop < 0.25, `${drop.toFixed(2)} m up or down in the first step`);
  for (let i = 1; i < way.length; i++) { const a = way[i - 1].at, b = way[i].at, d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); assert.ok(d < step + 0.25, `step ${i}: ${d.toFixed(2)} m`); }
  const high = Math.max(...way.map((w) => w.at[1])), flies = way.findIndex((w, i) => i > 2 && w.at[1] < HIP + 0.05), far = Math.hypot(way.at(-1)!.at[0] - saddle[0], way.at(-1)!.at[2] - saddle[2]);
  assert.ok(high > saddle[1] + 0.05 && flies >= 8, `he is in the air for ${flies} ticks, up to ${high.toFixed(2)} m`); if (how !== 'wall') assert.ok(far > 2 && far < 14, `${far.toFixed(1)} m from the saddle`);
  if (how === 'wall') assert.ok(way.every((w) => w.at[2] > -14), 'and not through the wall'); assert.ok(p.health > 30 && p.health < 100 && !p.floored, `health ${p.health}, lies ${p.floored}`);
});
