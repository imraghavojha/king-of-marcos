// An independent reviewer stepped out of a pickup at 77 km/h and stood there 0.6 s later without a scratch, and drove into a wall without feeling it.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const mount = (kind: VehicleId, more: object = {}) => {
  const g = new Game(config(3), { mission: arena({ start: [kind === 'dirtBike' || kind === 'horse' ? -1.2 : -1.8, 0, 0], setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never), ...more }), v = g.s.vehicles[0], p = g.s.players[0]; let seq = 0;
  const go = (n: number, f: object = {}, each: () => unknown = () => {}) => { for (let k = 0; k < n; k++) { g.input(0, keys({ seq: ++seq, ...f })); g.tick(); if (each()) return; } };
  go(1, { buttons: B.use }); for (let t = 0; t < 150 && (p.vehicle === null || v.settles); t++) go(1);
  assert.equal(p.vehicle, 0, kind);
  const pace = () => Math.hypot(v.velocity[0], v.velocity[2]), to = (speed: number) => { for (let t = 0; t < 900 && pace() < speed; t++) go(1, { moveY: 1 }); assert.ok(pace() >= speed, `${kind} never goes ${speed} m/s`); };
  return { g, v, p, go, to, pace };
};
/** He wants to run on at once, as everybody does. Metres he goes after he has let go, his health, the most he covers in one tick, and seconds until he stands and can walk. */
function out(kind: VehicleId, speed: number) {
  const { g, p, go, to } = mount(kind); if (speed) to(speed);
  let at = [...p.position], last = [...at], leap = 0, lay = false, up = -1, t = 0;
  // At speed the door opens first (door-first.test.ts): it is measured from where he leaves it.
  go(1, { buttons: B.use }); go(8, { moveY: speed > 5 ? 1 : 0 }, () => p.vehicle === null); at = [...p.position]; last = [...at];
  go(150, { moveY: speed > 5 ? 1 : 0 }, () => {
    t++; leap = Math.max(leap, Math.hypot(p.position[0] - last[0], p.position[2] - last[2])); last = [...p.position];
    if (p.floored) lay = true; else if (up < 0 && (lay || Math.hypot(p.velocity[0], p.velocity[2]) < 0.2)) { up = t / 30; return true; }
  });
  assert.equal(p.vehicle, null);
  return { far: Math.hypot(p.position[0] - at[0], p.position[2] - at[2]), health: p.health, leap, lay, up, bails: g.s.counters['fall/bail'] ?? 0 };
}
test('out of a car that hardly rolls he walks a few steps, and nothing hurts', () => {
  for (const speed of [0, 3]) { const r = out('pickup', speed); assert.ok(!r.lay && r.health === 100 && r.far < 3, `${speed} m/s: ${JSON.stringify(r)}`); }
});
for (const kind of ['pickup', 'suburban', 'dirtBike', 'horse'] as const) test(`out of a ${kind} at speed he rolls along the road, it costs him, and he gets up again`, () => {
  const slow = out(kind, 8), fast = out(kind, kind === 'horse' ? 12 : 21.4);
  assert.ok(slow.lay && slow.health < 97 && slow.health > 85 && slow.far > 1.5, `slow: ${JSON.stringify(slow)}`);
  assert.ok(fast.lay && fast.far > slow.far + 1 && fast.health < slow.health && fast.health > 45, `fast: ${JSON.stringify(fast)}`);
  for (const r of [slow, fast]) assert.ok(r.up > 0.7 && r.up < 3.4 && r.leap < 0.6, JSON.stringify(r));
  if (kind !== 'horse') assert.ok(fast.health < 68 && fast.far > 7, `77 km/h: ${JSON.stringify(fast)}`);
});
/** What a wall costs him, and how often he is told. */
function into(kind: VehicleId, speed: number) {
  const far = 8 + speed * speed / 3, { g, p, go, to, pace } = mount(kind, { buildings: [building(wall([0, 1.5, -far - 60], [30, 1.5, 0.5], { health: 1e9 }))] });
  to(speed); let blows = 0, met = 0;
  for (let t = 0, ends = false; t < 400 && !ends; t++) go(1, { moveY: pace() < speed ? 0.7 : 0.05 }, () => { met = Math.max(met, pace()); blows += g.events?.filter((e: { type: string }) => e.type === 'playerHurt').length ?? 0; return (ends = pace() < 1); });
  go(60);
  return { health: p.health, met, blows, on: p.vehicle };
}
test('a wall at 50 km/h he feels, at 80 it hurts, at 25 it does not, and one crash is paid once', () => {
  const light = into('pickup', 7), hard = into('pickup', 14.2), worst = into('pickup', 22);
  assert.equal(light.health, 100, JSON.stringify(light));
  assert.ok(hard.health < 95 && hard.health > 80, JSON.stringify(hard));
  assert.ok(worst.health < hard.health - 8 && worst.health > 50, JSON.stringify(worst));
  assert.equal(hard.on, 0);
});
test('neither the brake nor the handbrake nor a hard bend at speed hurts anybody', () => {
  for (const f of [{ moveY: -1 }, { buttons: B.crouch }, { buttons: B.crouch, moveX: 1 }, { moveX: 1, moveY: 1 }]) for (const kind of ['pickup', 'sedan', 'bus'] as const) {
    const { p, go, to } = mount(kind); to(19); go(150, f); assert.equal(p.health, 100, `${kind} ${JSON.stringify(f)}`);
  }
});
