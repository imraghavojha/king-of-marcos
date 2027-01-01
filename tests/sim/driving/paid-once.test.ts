// The second independent review: one crash was paid again and again. A suburban that pushed a parked pickup went from 92 to 41 health in a sixth of a second at 9 km/h, a golf cart lost 12 more
// at a wall with W held, a pickup with a parked bike before it paid thirty times, 100 to 1. Every change of speed was added up, and what is pushed judders.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

/** `a` runs into `what`, 16 m ahead, at `kmh`, and keeps its foot down for eight seconds. Every payment: when, how much, and how fast it went before. */
export function crash(a: VehicleId, what: VehicleId | 'wall', kmh: number, x = 0.4) {
  const cars = what === 'wall' ? [] : [{ vehicle: what, at: [x, 0, -16], yaw: Math.PI / 2 }];
  const g = new Game(config(2, 1), { mission: arena({ setup: [{ vehicle: a, at: [0, 0, 0] }, ...cars] } as never), buildings: what === 'wall' ? [building(wall([0, 1.5, -16], [12, 1.5, 0.3], { health: 1e6 } as never))] : [] } as never), [p] = g.s.players, [v] = g.s.vehicles;
  p.vehicle = 0; p.stance = 'driving'; v.occupants = [p.id]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  const pays: { t: number; lost: number; pace: number }[] = [];
  for (let t = 0, had = p.health, fast = 0; t < 240 && p.vehicle !== null; t++) {
    g.input(p.id, keys({ seq: t + 1, moveY: 1 })); fast = Math.max(Math.hypot(v.velocity[0], v.velocity[2]), fast * 0.9); g.tick();
    if (p.health < had) pays.push({ t, lost: had - p.health, pace: fast * 3.6 });
    had = p.health;
  }
  return { pays, health: p.health, first: pays[0]?.t ?? 0 };
}
const told = (r: ReturnType<typeof crash>) => `${r.health} left: ${r.pays.slice(0, 12).map((q) => `${q.t}: ${q.lost} at ${q.pace.toFixed(0)}`).join(', ')}`;
for (const a of ['pickup', 'suburban', 'sedan', 'bus', 'golfCart'] as const) test(`${a}: pushing a parked car or bike along costs nothing, and the crash before it is paid once`, () => {
  const wrong: string[] = [];
  for (const what of ['sedan', 'pickup', 'dirtBike'] as const) for (const kmh of a === 'golfCart' ? [0, 20] : [0, 25, 60]) {
    const r = crash(a, what, kmh);
    // One crash comes in over a few steps of the engine: all of it within a fifth of a second, and he never pays for pushing.
    if (r.pays.some((q) => q.t > r.first + 6) || r.health < (kmh === 60 ? 70 : 88)) wrong.push(`${what} at ${kmh}: ${told(r)}`);
  }
  assert.deepEqual(wrong, []);
});
test('with W held at a wall nothing more is taken from him after the crash, and nothing at walking pace', () => {
  const wrong: string[] = [];
  for (const a of ['pickup', 'suburban', 'sedan', 'bus', 'golfCart'] as const) for (const kmh of [0, 20, 60]) {
    if (a === 'golfCart' && kmh === 60) continue;
    const r = crash(a, 'wall', kmh);
    if (r.pays.some((q) => q.t > r.first + 6 || q.pace < 25)) wrong.push(`${a} at ${kmh}: ${told(r)}`);
  }
  assert.deepEqual(wrong, []);
});
test('the harder the crash the more it costs, and a hard one still hurts', () => {
  const at = [30, 60, 90].map((kmh) => crash('pickup', 'wall', kmh).health);
  assert.ok(at[0] > at[1] + 5 && at[1] > at[2] + 5 && at[1] < 92 && at[2] > 40, at.join());
});
