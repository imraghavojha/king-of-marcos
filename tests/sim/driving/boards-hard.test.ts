import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { Button as B, type Vec3, type VehicleId } from '../../../src/shared/types.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { outline, withinVehicle } from '../../../src/shared/vehicle.ts';
import { arena, building, config, wall } from '../arenas.ts';

// Getting in and out where it is not easy: shot at, on a slope, between two walls, and four at the same car at once.
const KINDS: VehicleId[] = ['pickup', 'sedan', 'suburban', 'golfCart', 'bus', 'horse'];
function scene(kind: VehicleId, at: Vec3[], buildings: ReturnType<typeof building>[] = [], car: Vec3 = [0, 0, 0], yaw = 0) {
  const g = new Game(config(3, at.length), { buildings, mission: arena({ start: at[0], setup: [{ vehicle: kind, at: car, yaw, tag: 'car' }] as never }) }), v = g.s.vehicles[0]; let seq = 0;
  const looks = at.map((a) => Math.atan2(a[0] - car[0], a[2] - car[2]));
  const tick = (keys: (i: number) => object = () => ({}), heals = true) => { seq++; g.s.players.forEach((p, i) => { if (heals) p.health = 100; g.input(i, { seq, moveX: 0, moveY: 0, yaw: looks[i], pitch: 0, buttons: 0, weaponSlot: 0, ...keys(i) }); }); g.tick(); };
  for (let t = 0; t < 20; t++) { g.s.players.forEach((p, i) => { p.position[0] = at[i][0]; p.position[2] = at[i][2]; if (!t) p.position[1] = at[i][1]; }); tick(); }
  return { g, v, tick };
}
/** Everybody presses at once. Ticks until all sit, the longest step of one tick, and ticks inside the car. */
function all(s: ReturnType<typeof scene>, heals = true) {
  const { g, v, tick } = s; let most = 0, inside = 0, n = 0; const last = g.s.players.map((p) => [...p.position]);
  tick(() => ({ buttons: B.use }), heals);
  while (g.s.players.some((p) => p.vehicle === null && p.health > 0) && n++ < 240) {
    tick(undefined, heals);
    g.s.players.forEach((p, i) => { if (p.vehicle === null) { most = Math.max(most, Math.hypot(p.position[0] - last[i][0], p.position[2] - last[i][2])); if (withinVehicle(v, p.position[0], p.position[2], 0.2) && Math.abs(p.position[1] - v.position[1]) < 1) inside++; } last[i] = [...p.position]; });
  }
  return { n, most, inside };
}
/** He gets out and stands on the floor, in nothing, beside the car. */
function out(s: ReturnType<typeof scene>, what: string, i = 0) {
  const { g, v, tick } = s, p = g.s.players[i]; for (let t = 0; t < 20; t++) tick();
  tick((k) => (k === i ? { buttons: B.use } : {})); for (let t = 0; t < 60 && p.vehicle !== null; t++) tick();
  assert.equal(p.vehicle, null, `${what}: not out`); for (let t = 0; t < 12; t++) tick();
  const [x, y, z] = p.position, floor = g.world.groundHeight(x, z, y + 0.5);
  assert.ok(!g.world.blocked(x, y + 0.05, z, 0.28, 1.7), `${what}: out in something solid at ${p.position}`);
  assert.ok(Math.abs(y - floor) < 0.25, `${what}: ${(y - floor).toFixed(2)} m above the floor`);
  assert.ok(!withinVehicle(v, x, z, 0.15), `${what}: out inside the car`);
}
test('hit again and again on the way he still gets in and out', () => {
  for (const kind of KINDS) {
    const o = outline[kind], s = scene(kind, [[o.wide + 1.2, 0, o.back + 0.6]]), { g } = s, p = g.s.players[0]; let hits = 0, n = 0;
    s.tick(() => ({ buttons: B.use }));
    // A bolt every fifth of a second, from both sides in turn: more than any squad of the game sends him.
    while (p.vehicle === null && n++ < 200) { if (n % 6 === 1) { const was = p.health; hurt(g, p, 9, [hits % 2 ? 14 : -14, 1.2, 2]); if (p.health < was) hits++; } s.tick(); }
    if (process.env.TELL) console.log(kind, 'under fire', { n, hits, vehicle: p.vehicle, stunt: p.stunt?.kind, floored: p.floored });
    assert.ok(hits > 2, `${kind}: only ${hits} hits`); assert.equal(p.vehicle, 0, `${kind}: not in after ${n} ticks and ${hits} hits, at ${p.position}`); out(s, `${kind} under fire`);
  }
});
test('on a slope of ten and of eighteen degrees, along it and across', () => {
  for (const degrees of [10, 18]) for (const yaw of [0, Math.PI / 2]) for (const kind of KINDS) {
    const a = (degrees * Math.PI) / 180, L = 14, slope = building(wall([0, 0, 0], [12, 0.15, L], { kind: 'stair', yaw: 0, pitch: -a } as never)); // Rises towards -z.
    const probe = scene(kind, [[0, 6, 0]], [slope], [40, 0, 0]).g.world, floor = (x: number, z: number) => probe.groundHeight(x, z, 9), at = (x: number, z: number): Vec3 => [x, floor(x, z), z];
    const o = outline[kind], r = o.wide + 1.1, what = `${kind}, ${degrees} degrees, ${yaw ? 'across' : 'along'}`;
    assert.ok(Math.abs(Math.abs(floor(0, -3) - floor(0, 3)) / 6 - Math.tan(a)) < 0.03, `the slope is one: ${floor(0, -3)} ${floor(0, 0)} ${floor(0, 3)}`);
    for (const side of [1, -1]) {
      const s = scene(kind, [yaw ? at(0, side * r) : at(side * r, 0)], [slope], at(0, 0), yaw), x0 = [...s.v.position], { n, most, inside } = all(s), p = s.g.s.players[0];
      if (process.env.TELL) console.log(what, side, { n, most: +most.toFixed(2), inside, slid: +Math.hypot(s.v.position[0] - x0[0], s.v.position[2] - x0[2]).toFixed(2) });
      assert.ok(Math.hypot(s.v.position[0] - x0[0], s.v.position[2] - x0[2]) < 0.05, `${what}: it does not stand still`); assert.equal(p.vehicle, 0, `${what}, side ${side}: not in after ${n}, at ${p.position}, use ${p.use}`); assert.ok(most < 0.35 && inside < 3, `${what}: ${most.toFixed(2)} m in a tick, ${inside} ticks inside`);
      out(s, what);
    }
  }
});
test('between two walls: he goes sideways to the door, and nobody ever stands in the car afterwards', () => {
  for (const kind of KINDS) {
    const o = outline[kind], tight = (l: number, r: number) => [building(wall([-(o.wide + l + 0.1), 1.2, 0], [0.1, 1.2, 9]), wall([o.wide + r + 0.1, 1.2, 0], [0.1, 1.2, 9]))];
    for (const [l, r] of [[1, 0.2], [0.2, 1], [0.75, 0.75], [0.3, 0.75]]) {
      // A bus has both its doors on the right.
      const s = scene(kind, [[0, 0, o.back + 0.9]], tight(l, r)), { n, most, inside } = all(s), p = s.g.s.players[0], what = `${kind}, ${l} m left and ${r} m right`, door = kind === 'bus' ? r > 0.7 : true;
      if (process.env.TELL) console.log(what, { n, most: +most.toFixed(2), inside, in: p.vehicle });
      assert.equal(p.vehicle, 0, `${what}: not in after ${n}, at ${p.position}`); assert.ok(most < 0.35, `${what}: ${most.toFixed(2)} m in a tick`); if (door) assert.ok(n > 8, `${what}: in after ${n} ticks, from behind the car`); out(s, what);
    }
  }
  // Walls right beside it on both sides, and then at its ends as well: over the boot, and at last on the roof.
  for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as VehicleId[]) for (const ends of [false, true]) {
    const o = outline[kind], w = o.wide + 0.25, sides = [wall([-w, 1.6, 0], [0.1, 1.6, 9]), wall([w, 1.6, 0], [0.1, 1.6, 9])], s = scene(kind, [[0, 0, 30]], [building(...sides, ...(ends ? [wall([0, 1.6, o.back + 0.25], [3, 1.6, 0.1]), wall([0, 1.6, -o.front - 0.25], [3, 1.6, 0.1])] : []))]), { g, v } = s, p = g.s.players[0];
    p.vehicle = 0; p.stance = 'driving'; v.occupants.push(0); for (let t = 0; t < 10; t++) s.tick(); s.tick(() => ({ buttons: B.use })); for (let t = 0; t < 30; t++) s.tick();
    const [x, y, z] = p.position, on = y - v.position[1] > o.top - 0.35; if (process.env.TELL) console.log(kind, ends ? 'walled in' : 'open ends', p.position.map((n) => +n.toFixed(2)), p.vehicle);
    assert.equal(p.vehicle, null); assert.ok(ends ? on : on || !withinVehicle(v, x, z, 0.1), `${kind}: he stands in it at ${p.position}`); assert.ok(!g.world.blocked(x, y + 0.05, z, 0.28, 1.2), `${kind}: in something solid at ${p.position}`);
  }
});
test('four press at once: all sit, each in a seat of his own, and all get out beside it and not into each other', () => {
  for (const kind of KINDS) for (const [name, at] of [['one side', (o: { wide: number; back: number }) => [0, 1, 2, 3].map((k): Vec3 => [o.wide + 0.8 + (k >> 1) * 0.9, 0, (k & 1) * 0.9 - 0.4])], ['all round', (o: { wide: number; back: number }) => [[o.wide + 0.8, 0, 0], [-o.wide - 0.8, 0, 0], [0.6, 0, o.back + 0.8], [-0.6, 0, o.back + 0.8]] as Vec3[]]] as const) {
    const s = scene(kind, at(outline[kind])), { g, v, tick } = s, seats = Math.min(4, handling[kind].seats), what = `${kind}, ${name}`, { most, inside } = all(s);
    if (process.env.TELL) console.log(what, { seats, in: v.occupants, most: +most.toFixed(2), inside });
    assert.equal(v.occupants.length, seats, `${what}: ${v.occupants} of ${seats}`); assert.equal(new Set(v.occupants).size, seats); assert.ok(most < 0.35, `${what}: ${most.toFixed(2)} m in a tick`);
    for (let t = 0; t < 20; t++) tick(); const sat = [...v.occupants]; tick(() => ({ buttons: B.use })); for (let t = 0; t < 60; t++) tick();
    const them = sat.map((i) => g.s.players[i]); assert.ok(them.every((p) => p.vehicle === null), `${what}: ${them.filter((p) => p.vehicle !== null).length} not out`);
    for (const a of them) { assert.ok(!withinVehicle(v, a.position[0], a.position[2], 0.15), `${what}: out inside it`); for (const b of them) if (a !== b) assert.ok(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) > 0.5, `${what}: two in each other at ${a.position}`); }
  }
});
