// Seen in the film of mission 7: the glass boat drove through a mare that swam in its way. A boat and everything that is not one did not know of each other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

const LEVEL = 1.2;
/** How deep the box of the one is in the box of the other, metres. */
function deep(a: { position: number[]; yaw: number; kind: 'glassBoat' | 'horse' }, b: typeof a) {
  const box = (v: typeof a) => { const o = outline[v.kind], s = Math.sin(v.yaw), c = Math.cos(v.yaw), m = (o.back - o.front) / 2, nose = v.kind === 'glassBoat' ? 1.6 : 0; return { x: v.position[0] + (m + nose / 2) * s, z: v.position[2] + (m + nose / 2) * c, ax: [[c, -s], [s, c]], h: [o.wide, (o.front + o.back - nose) / 2] }; };
  const p = box(a), q = box(b); let least = Infinity;
  for (const [x, z] of [...p.ax, ...q.ax]) { const r = (o: typeof p) => o.h[0] * Math.abs(o.ax[0][0] * x + o.ax[0][1] * z) + o.h[1] * Math.abs(o.ax[1][0] * x + o.ax[1][1] * z); least = Math.min(least, r(p) + r(q) - Math.abs((p.x - q.x) * x + (p.z - q.z) * z)); }
  return least;
}
function meet(speed: number, { yaw = Math.PI / 2, off = 0, rides = false } = {}) {
  const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'glassBoat', at: [0, LEVEL, 0] }, { vehicle: 'horse', at: [off, LEVEL - 1.2, -9], yaw }] } as never) }), p = g.s.players[0], [boat, mare] = g.s.vehicles;
  (g.world as { waterHeight: unknown }).waterHeight = () => LEVEL;
  g.tick(); const own = rides ? mare : boat; p.vehicle = own.id; p.stance = 'driving'; own.occupants = [0]; boat.position = [0, LEVEL, 0]; mare.position = [off, LEVEL - 1.2, -9];
  if (!rides) { boat.speed = speed; boat.velocity = [0, 0, -speed]; }
  let most = 0, at = 0; const z = mare.position[2];
  for (let t = 0; t < 150; t++) {
    if (rides) boat.speed = 0; else if (speed < 3) boat.speed = speed;
    g.input(0, keys({ seq: t + 1, yaw: rides ? Math.PI : 0, moveY: rides ? 1 : speed > 3 ? 1 : 0 })); g.tick();
    const d = deep(boat as never, mare as never); if (d > most) { most = d; at = t; }
  }
  return { most, at, moved: Math.hypot(mare.position[0] - off, mare.position[2] - z), boat: boat.position.map((n) => n.toFixed(1)).join(' '), mare: mare.position.map((n) => n.toFixed(1)).join(' '), health: mare.health };
}
for (const speed of [1.5, 5, 13]) for (const [name, yaw] of [['across its way', Math.PI / 2], ['with her tail to it', 0]] as const) test(`a boat at ${speed} m/s does not go through a mare that stands ${name}: she gives way`, () => {
  const o = meet(speed, { yaw }); assert.ok(o.most < 0.12, `${o.most.toFixed(2)} m in each other at ${o.at}; boat ${o.boat}, mare ${o.mare}`); assert.ok(o.moved > 0.5, `she stands where she stood, boat ${o.boat}`);
});
test('a rider does not ride through a boat that lies there', () => { const o = meet(0, { yaw: Math.PI, rides: true }); assert.ok(o.most < 0.12, `${o.most.toFixed(2)} m in each other; boat ${o.boat}, mare ${o.mare}`); });
