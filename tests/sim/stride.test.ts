import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { UNITS } from '../../src/shared/constants.ts';
import { gait, PACE } from '../../src/shared/gait.ts';
import { arrive, build, crept, fit, GEARS, gearOf, glimpse, heed, HORSE, horsey, LIMP, nudge, PUSH, runOut, storm, stretch, stride, swing, unfit, WAS, type Gear } from '../../src/shared/stride.ts';
import { Button as B, type UnitId } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { onWay } from '../../src/sim/legs.ts';
import { arena, config } from './arenas.ts';

const was = gait.on;
before(() => { gait.on = true; });
after(() => { gait.on = was; });
const dt = 1 / 30, close = (a: number, b: number, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} for ${b}`);

test('a number written for the old player means the same beside the new one, and a walk stays a walk', () => {
  close(fit(WAS.jog), PACE.jog); close(fit(WAS.sprint), PACE.sprint); close(fit(1.2), (1.2 * PACE.walk) / WAS.walk);
  for (let v = 0; v < 12; v += 0.1) { close(unfit(fit(v)), v, 1e-9); assert.ok(fit(v + 0.1) > fit(v)); }
  gait.on = false;
  try {
    for (const v of [0.5, 3, 6.4, 9]) assert.deepEqual([fit(v), unfit(v), crept(v), stretch(v), nudge(v), horsey(v), storm(v, 0, GEARS.mail)], [v, v, v, v, v, v, v]);
    assert.equal(heed(), 0); assert.equal(glimpse(7, false), 1);
  } finally { gait.on = true; }
});

/** Straight on from a stand: seconds and metres to nine tenths of what he can, then metres to stand still. */
function run(gear: Gear, left = 1) {
  const v: [number, number] = [0, 0], most = PACE.sprint * gear.top * left;
  let t = 0, way = 0, back = 0;
  while (v[0] < most * 0.9 && t < 20) { stride(v, 99, 0, gear, left, dt); t += dt; way += v[0] * dt; }
  while (v[0] > 0.01) { stride(v, 0, 0, gear, left, dt); back += v[0] * dt; }
  return { t, way, back, most };
}
/** Radius of the bend he runs at full speed. */
function bend(gear: Gear) {
  const v: [number, number] = [PACE.sprint * gear.top, 0];
  let turned = 0, way = 0, yaw = 0;
  for (let t = 0; t < 60; t++) { const a = Math.atan2(v[1], v[0]) + 1.2; stride(v, Math.cos(a) * 99, Math.sin(a) * 99, gear, 1, dt); const now = Math.atan2(v[1], v[0]); turned += Math.abs(Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw))); yaw = now; way += Math.hypot(...v) * dt; }
  return way / turned;
}
test('the heavier, the later he is at his speed, the longer he runs out, the wider he turns', () => {
  const kinds = [GEARS.light, GEARS.mail, GEARS.plate, GEARS.wall].map((g) => ({ ...run(g), g }));
  for (let k = 1; k < kinds.length; k++) {
    assert.ok(kinds[k].most < kinds[k - 1].most);
    assert.ok(kinds[k].g.start < kinds[k - 1].g.start && runOut(4, kinds[k].g) > runOut(4, kinds[k - 1].g) && swing(3, kinds[k].g, dt) < swing(3, kinds[k - 1].g, dt));
  }
  // Nobody is there within a step, and nobody needs longer than a man in plate does on film.
  // He stands within 0.58 to 1.04 m: in a fight soldiers brake 1.6 times as hard as on the way (PUSH.hurry), as a player who aims. It was 0.93 m at least.
  for (const { t, way, back } of kinds) assert.ok(t > 0.4 && t < 3 && way > 1 && back > 0.5 && back < 4, JSON.stringify({ t, way, back }));
  // Nobody of them runs as fast as the player, and in mail not 6.4 m/s.
  for (const g of [GEARS.light, GEARS.mail, GEARS.plate, GEARS.wall]) assert.ok(PACE.sprint * g.top < PACE.sprint);
  assert.ok(run(GEARS.mail).most < 5.1);
  assert.ok(bend(GEARS.horse) > 2 * bend(GEARS.light), `${bend(GEARS.horse)} ${bend(GEARS.light)}`);
});
test('a horse walks, trots, canters or gallops, and has a bend for each that grip allows', () => {
  for (const [name, v] of [['walk', fit(1.9)], ['gallop', fit(9.4)]] as const) assert.ok(v >= HORSE[name][0] && v <= HORSE[name][1], `${name} ${v}`);
  for (let v = 0; v < 10; v += 0.05) { const now = horsey(v); assert.ok(now <= HORSE.walk[1] || now >= HORSE.trot[0], `${v}: ${now}`); }
  // Six tenths of its weight (Tan and Wilson 2011).
  assert.ok(PUSH.bend * GEARS.horse.bend < 0.62 * 9.81);
});
test('wounded he is slower in everything, not only at the end', () => {
  const well = run(GEARS.light), hurt = run(GEARS.light, LIMP);
  close(hurt.most, well.most * LIMP); assert.ok(hurt.way < well.way * 1.1 && hurt.t > well.t * 0.9);
});
test('whoever is on his way to a spot stands on it, and does not slide past', () => {
  for (const g of Object.values(GEARS)) {
    let left = 12, v = 0;
    for (let t = 0; t < 400; t++) { v = Math.min(build(v, PACE.sprint * g.top, g, dt), arrive(left, g)); left -= v * dt; assert.ok(left > -0.05); }
    assert.ok(left < 0.05, `${left}`);
  }
});
test('an errand gets going, waits when it is held back, and ends at the end of the way', () => {
  const walk = { way: [0, 0, 0, 6, 0, 0, 6, 0, 6], done: 0 }, gone: number[] = [];
  for (let t = 0; t < 600; t++) {
    if (t >= 45 && t < 105) walk.done -= fit(4.3) / 30;
    const at = onWay(walk, 4.3);
    if (at === null) break;
    gone.push(at);
  }
  assert.ok(gone[0] < 0.03 && gone.at(-1)! > 11.9);
  for (let t = 1; t < gone.length; t++) { const v = (gone[t] - gone[t - 1]) * 30; assert.ok(v >= 0 && v < fit(4.3) * 1.11, `${v}`); }
  close(gone[104], gone[95], 0.02);
});
test('stopping, starting and glancing cost as much of the way as before', () => {
  assert.ok(heed() >= 6 && heed() <= 14);
  close(stretch(100), 100 * (WAS.sprint / PACE.sprint) * 1.06);
  // The same way past an eye gathers the same.
  close(glimpse(PACE.sprint, false) / PACE.sprint, 1 / WAS.sprint); close(glimpse(PACE.jog, false) / PACE.jog, 1 / WAS.jog);
  assert.equal(glimpse(0, false), 1); assert.equal(glimpse(0.5, true), 1);
});
test('an assault on somebody who stands is as fast as it was, on somebody who runs it is in proportion', () => {
  close(storm(6, PACE.jog, GEARS.light), fit(6)); assert.ok(storm(5, 0, GEARS.light) >= 5);
  assert.ok(storm(9, 0, GEARS.mail) <= Math.max(fit(9), PACE.sprint * GEARS.mail.top));
});

/** Three of a kind six metres behind somebody. The speeds one of them has, tick by tick, and how the way of his bends. */
function follow(unit: UnitId, turns: boolean) {
  const g = new Game(config(3), { capacity: 20, mission: arena({ setup: [{ spawn: { unit, count: 1, at: [0, 0, 9], fixed: true } }] }) }), b = g.s.army.view, f = g.s.kit[0].frame;
  let x = b.x[0], z = b.z[0], vx = 0, vz = 0, jump = 0, top = 0;
  for (let t = 0; t < 240; t++) {
    g.s.players[0].health = 100;
    Object.assign(f, { yaw: turns && t > 90 ? Math.PI / 2 : 0, moveY: 1, buttons: B.sprint });
    g.tick();
    const u = (b.x[0] - x) * 30, w = (b.z[0] - z) * 30;
    // Close beside him a horse is pushed aside by his body, and that is no matter of legs.
    const p = g.s.players[0].position, beside = unit === 'cavalry' && Math.hypot(p[0] - x, p[2] - z) < 1.7;
    if (t > 2) { if (!beside) jump = Math.max(jump, Math.hypot(u - vx, w - vz)); top = Math.max(top, Math.hypot(u, w)); }
    x = b.x[0]; z = b.z[0]; vx = u; vz = w;
  }
  return { jump, top };
}
test('in a game nobody jumps to his speed or turns on a coin, and what he wears is his limit', () => {
  for (const unit of ['levy', 'manAtArms', 'knight', 'cavalry', 'dog'] as const) for (const turns of [false, true]) {
    const { jump, top } = follow(unit, turns), gear = gearOf[UNITS.indexOf(unit)];
    // The old way was the whole speed within one tick: 5 to 9 m/s.
    assert.ok(jump < 2.2, `${unit}: ${jump} m/s within a tick`);
    assert.ok(top < PACE.sprint * gear.top * 1.08 + (unit === 'cavalry' ? 1 : 0.2) && top > 1, `${unit}: ${top}`);
  }
});
test('the same game twice ends with the same digits', () => {
  const end = () => { const g = new Game(config(8), { capacity: 40, mission: arena({ setup: [{ spawn: { unit: 'manAtArms', count: 8, at: [0, 0, 12], fixed: true } }, { spawn: { unit: 'cavalry', count: 2, at: [9, 0, 20], fixed: true } }] }) }), f = g.s.kit[0].frame; for (let t = 0; t < 300; t++) { Object.assign(f, { yaw: t / 60, moveY: 1, buttons: t % 80 < 50 ? B.sprint : 0 }); g.tick(); } const a = g.s.army; return [...a.view.x, ...a.view.z, ...a.goX, ...a.goZ].join(); };
  assert.equal(end(), end());
});
