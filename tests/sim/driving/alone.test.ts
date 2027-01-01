// The second independent review, 7, 8 and 9: a car on its side stood up by itself, an empty one braked from 25 km/h to 0 in 1.2 s, whoever got out at speed slid through his own open door, and off a bike between walls he stood behind the wall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIELDS } from '../../../src/shared/car-grid.ts';
import type { InputFrame, VehicleId } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

function set(kind: VehicleId, { walls = [] as ReturnType<typeof wall>[], driver = true, kmh = 0, yaw = 0 } = {}) {
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0], yaw }] } as never), buildings: walls.length ? [building(...walls)] : [] }), p = g.s.players[0], v = g.s.vehicles[0];
  p.position = [30, 0, 30]; let seq = 0;
  const go = (n: number, frame: Partial<InputFrame> = {}, each: (t: number) => void = () => {}) => { for (let t = 0; t < n; t++) { g.input(0, keys({ seq: ++seq, ...frame })); g.tick(); each(t); } };
  go(5); if (driver) { p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; go(2); }
  if (kmh) { v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [-Math.sin(v.yaw) * v.speed, 0, -Math.cos(v.yaw) * v.speed]; go(3, { moveY: 0.4 }); }
  return { g, p, v, go };
}
const ROLL = FIELDS.findIndex(([name]) => name === 'roll');
/** How far it leans to a side, degrees. */
const leans = (v: { chassis?: number[] }) => Math.abs(v.chassis![ROLL] / FIELDS[ROLL][1]) * 57.3;
/** Onto its side, and time to come to rest there. */
const topples = (v: { chassis?: number[]; position: number[] }, go: (n: number) => void) => { v.position[1] += 1; v.chassis![ROLL] = Math.round(1.5 * FIELDS[ROLL][1]); go(25); };
for (const kind of ['pickup', 'sedan', 'suburban'] as const) test(`${kind} on its side stays there until whoever sits in it rocks it over with the keys for left and right`, () => {
  const a = set(kind); topples(a.v, a.go); const at = leans(a.v); assert.ok(at > 55, `${at}`);
  a.go(240); assert.ok(leans(a.v) > 55, `after eight seconds without a key it leans ${leans(a.v).toFixed(0)} degrees`);
  let up = -1; a.go(240, { moveX: 1 }, (t) => { if (up < 0 && leans(a.v) < 12) up = t; }); assert.ok(up > 25 && up < 200, `with the key held it stood after ${up} ticks`);
  // Whoever is not at the wheel, but the computer, still comes out of every ditch.
  const b = set(kind, { driver: false }); b.v.route = [[0, 0, -200]]; b.v.waypoint = 0; topples(b.v, b.go); b.go(300); assert.ok(leans(b.v) < 20, `the one on its route leans ${leans(b.v).toFixed(0)}`);
});
for (const kind of ['pickup', 'sedan', 'bus'] as const) test(`${kind}: nobody at the wheel, it rolls out and does not brake`, () => {
  const { g, p, v, go } = set(kind, { kmh: 27 }); exit(g, p, true); const from = [...v.position], was = v.speed; let rests = -1; go(300, {}, (t) => { if (rests < 0 && Math.abs(v.speed) < 0.2) rests = t / 30; });
  const far = Math.hypot(v.position[0] - from[0], v.position[2] - from[2]); assert.ok(rests > 2 && rests < 6 && far > 8 && far < 22, `from ${(was * 3.6).toFixed(0)} km/h it stood after ${rests.toFixed(1)} s and ${far.toFixed(1)} m`);
});
for (const kind of ['pickup', 'sedan', 'suburban'] as const) test(`${kind}: whoever gets out at speed falls behind his door, never through it`, () => {
  for (const kmh of [27, 40, 54, 80]) {
    const { g, p, v, go } = set(kind, { kmh }); exit(g, p, true); let ahead = -9; const o = outline[kind];
    const fore = () => -(p.position[0] - v.position[0]) * Math.sin(v.yaw) - (p.position[2] - v.position[2]) * Math.cos(v.yaw), first = fore();
    go(45, {}, () => { const out = Math.abs((p.position[0] - v.position[0]) * Math.cos(v.yaw) - (p.position[2] - v.position[2]) * Math.sin(v.yaw)); if (out < o.wide + 1.3) ahead = Math.max(ahead, fore() - first); });
    assert.ok(ahead < 0.15, `${kmh} km/h: ${ahead.toFixed(2)} m ahead of where he got out, and there the open door is`);
  }
});
test('between four walls nobody gets off a bike through the wall: he stays on it, and gets off where there is room', () => {
  let stays = 0, off = 0;
  for (const gap of [0.1, 0.25, 0.4, 0.5, 0.7, 1]) for (const yaw of [0, 0.35, 0.8]) for (const looks of [0, 1.5, 3]) {
    const o = outline.dirtBike, w = Math.max(o.wide, 0.3) + gap, l = Math.max(o.front, o.back) + gap, W = yaw ? Math.max(w, l) : w, T = 0.2, h = { health: 1e9 };
    const { g, p, v, go } = set('dirtBike', { yaw, walls: [wall([W + T / 2, 1.5, 0], [T, 3, 2 * l + 1], h), wall([-W - T / 2, 1.5, 0], [T, 3, 2 * l + 1], h), wall([0, 1.5, l + T / 2], [2 * W + 1, 3, T], h), wall([0, 1.5, -l - T / 2], [2 * W + 1, 3, T], h)] });
    p.yaw = looks; exit(g, p, true); const name = `gap ${gap}, turned ${yaw}, looks ${looks}: ${p.position.map((q) => q.toFixed(2))}`;
    if (p.vehicle === null) { off++; assert.ok(Math.abs(p.position[0]) < W - 0.2 && Math.abs(p.position[2]) < l - 0.2, name); assert.ok(!g.world.blocked(p.position[0], p.position[1], p.position[2], 0.25, 1.6), name); } else stays++;
    go(10); assert.ok(Math.abs(p.position[0]) < W && Math.abs(p.position[2]) < l, name);
  }
  assert.ok(stays > 5 && off > 5, `${stays} stay, ${off} get off`);
});
