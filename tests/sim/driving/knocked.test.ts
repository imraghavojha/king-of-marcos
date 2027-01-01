// The third review, mission 1 `drive`: a sign on two thin posts took the pickup from 34 to 3 km/h. Everything that a stage draws had the same wall in it, whether cart or chair.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import mission1 from '../../../content/missions/01-quiet-hours/set.json' with { type: 'json' };
import { fallen } from '../../../src/client/stage/tipped.ts';
import { SET_ID, tipped, type SetBox, type SetThing, type StageSet } from '../../../src/shared/stage-set.ts';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

const board = (mission1 as unknown as StageSet).things.find((t) => t.model === 'turnBoard')!, foot = [3475, -32.92, -423.8];
/** The real sign, its foot at 0.5, 0, -9, its face to the car: between its posts there is room for a small one. */
const sign: SetThing = { ...board, boxes: board.boxes.map(([x, y, z, hx, hy, hz, yaw]): SetBox => { const u = x - foot[0], w = z - foot[2], c = Math.cos(-yaw), s = Math.sin(-yaw); return [u * c + w * s + 0.5, y - foot[1], w * c - u * s - 9, hx, hy, hz, 0]; }), when: [{ acts: [-1, 0] }] };
const box = (model: string, h: number, r = 0.3): SetThing => ({ key: model, model, surface: 'wood', boxes: [[0.3, h / 2, -9, r, h / 2, r, 0]], when: [{ acts: [-1, 0] }] });
function drive(thing: SetThing, kind: VehicleId, kmh: number, ticks = 45) {
  const g = new Game(config(4, 1), { mission: arena({ set: { things: [thing] }, setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0]; g.tick();
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6]; let least = Infinity; const seen: string[] = [];
  for (let t = 0; t < ticks; t++) { g.input(0, keys({ seq: t + 1, moveY: 0.3 })); g.tick(); least = Math.min(least, Math.hypot(v.velocity[0], v.velocity[2]) * 3.6); seen.push(...g.events.map((e) => e.type)); }
  return { g, v, least, seen, up: g.world.hp[g.world.panelBase(SET_ID)!] > 0 };
}
for (const kind of ['pickup', 'sedan', 'suburban', 'bus', 'golfCart'] as const) test(`${kind}: the arrow sign of mission 1 goes over, costs what it weighs, and is in nobody's way from then on`, () => {
  const kmh = kind === 'golfCart' ? 20 : 34, { g, v, least, up } = drive(sign, kind, kmh, 90);
  assert.ok(!up && g.s.tipped.length === 5, `it ${up ? 'stands' : 'is gone'}, ${g.s.tipped}`); assert.ok(v.position[2] < -11, `he came to ${v.position[2].toFixed(1)}`); assert.ok(least > kmh * (kind === 'golfCart' ? 0.55 : 0.8), `down to ${least.toFixed(0)} of ${kmh} km/h`);
  assert.ok(!g.world.blocked(0, 0, -9, 0.3, 1.7), 'one walks through where it stood');
  // 110 kg and what its posts take: half a golf cart's run, hardly anything of a pickup's.
  // A saved game knows it, and the next one that is begun does not.
  const saved = structuredClone(g.save()); g.restore(saved); g.tick(); assert.ok(!(g.world.hp[g.world.panelBase(SET_ID)!] > 0), 'after loading it still lies');
});
test('chairs, barrels and boxes fly; what weighs tons, and what a mission has not named, stops him as before; nobody pushes a sign over at a walking pace', () => {
  for (const [m, h] of [['chair', 0.9], ['keg', 0.8], ['crate', 1], ['fireBasket', 1.2]] as const) { const o = drive(box(m, h), 'pickup', 40); assert.ok(!o.up && o.least > 33, `${m}: ${o.least.toFixed(0)} km/h`); }
  for (const [m, h] of [['haywain', 2], ['rock', 1]] as const) { const o = drive(box(m, h, 0.8), 'pickup', 40); assert.ok(o.up && o.v.position[2] > -8, `${m}: he came to ${o.v.position[2].toFixed(1)}`); }
  const slow = drive(sign, 'pickup', 6, 30); assert.ok(slow.up && slow.v.position[2] > -7.5);
});
test('the picture: it falls in half a second, lies flat on the ground beside the way of the car, and its lamps lie on it', () => {
  const { g } = drive(sign, 'pickup', 34, 60), set = { things: [sign] }, [, way, at, far] = g.s.tipped;
  const see = (t: number, y: number, x = 0) => fallen({ key: 'k', model: 'arrowLamp', position: [x, y, -9], yaw: 0 }, tipped(set, g.s.tipped, at + t * 30)).position;
  assert.deepEqual(fallen({ key: 'k', model: 'arrowLamp', position: [0, 2.5, -14], yaw: 0 }, tipped(set, g.s.tipped, at + 60)).position, [0, 2.5, -14], 'what stands five metres away is left alone');
  let last = 2.5; for (let t = 0; t <= 2; t += 1 / 30) { const [, y] = see(t, 2.5); assert.ok(y <= last + 0.02, 'it only goes down'); assert.ok(last - y < 0.45, `${(last - y).toFixed(2)} m in a tick`); last = y; }
  for (const y of [0, 1.5, 3]) for (const x of [-1.2, 1.2]) { const p = see(3, y, x + 0.5); assert.ok(p[1] > -0.05 && p[1] < 0.35, `${y} m up on it is now ${p[1].toFixed(2)} m over the ground`); }
  assert.ok(far > 200 && Math.abs(Math.sin(way / 100) * far / 100) > 1, `it slid ${far} cm`);
});
