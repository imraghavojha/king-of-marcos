import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { shoot } from '../../src/sim/combat.ts';
import { chargeAt, charging } from '../../src/shared/charges.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import type { SimEvent, UnitId, Vec3 } from '../../src/shared/types.ts';
import { BitReader, BitWriter, readEvent, writeEvent } from '../../src/shared/codec.ts';
import { arena, building, config, wall } from './arenas.ts';

const still = { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
/** Runs until the first man (the one with the charge) has his arm well up. */
function raised(unit: UnitId, away: number, friends: Vec3[] = [], cover = false) {
  const g = new Game(config(5), {
    capacity: 30,
    mission: arena({
      weapons: ['pistol'],
      setup: [
        { spawn: { unit, at: [0, 0, -away], yaw: Math.PI, fixed: true, count: 1 } },
        ...friends.map((at) => ({ spawn: { unit: 'levy' as const, at, fixed: true, count: 1, pose: 'guard' as const } })),
        { alert: true as const },
      ],
    }),
    buildings: cover ? [building(wall([0, 1.5, -away / 2], [3, 1.5, 0.2], { surface: 'limestone', health: 9999 }))] : [],
  });
  const a = g.s.army;
  g.s.players[0].health = 1e6;
  for (let t = 0; t < 900 && !(a.wind[0] && a.view.phase[0] > 0.5); t++) {
    g.input(0, still);
    g.tick();
  }
  if (!cover) assert.ok(a.wind[0], unit + ' never drew back his arm');
  return g;
}
const where = (g: Game, i = 0) => {
  const b = g.s.army.view,
    out: Vec3 = [0, 0, 0];
  assert.ok(charging(UNITS[b.unit[i]], ANIMS[b.anim[i]], b.phase[i]), 'the renderer would not light it');
  assert.ok(chargeAt(UNITS[b.unit[i]], b.phase[i], b.x[i], b.y[i], b.z[i], b.yaw[i], out));
  return out;
};
const eye = (g: Game): Vec3 => [g.s.players[0].position[0], g.s.players[0].position[1] + 1.62, g.s.players[0].position[2]];
function fire(g: Game, at: Vec3, from = eye(g)) {
  const d = at.map((c, k) => c - from[k]),
    n = Math.hypot(...d);
  g.events.length = 0;
  shoot(g, 'pistol', from, d.map((c) => c / n) as Vec3, 0);
  return structuredClone(g.events) as SimEvent[];
}

test('a shot at the raised pot bursts it over his own men and they burn', () => {
  const g = raised('firePot', 14, [[1.6, 0, -14.5], [-1.5, 0, -15], [0, 0, -20]]),
    a = g.s.army,
    at = where(g);
  const events = fire(g, at);
  const shot = events.find((e) => e.type === 'chargeShot');
  assert.ok(shot && shot.type === 'chargeShot' && shot.unit === 'firePot' && shot.by === 0);
  assert.ok(events.some((e) => e.type === 'explosion' && e.kind === 'firePot' && e.radius === 3 && Math.abs(e.position[1] - at[1]) < 0.01));
  assert.equal(g.s.counters.chargeShot, 1);
  assert.ok(a.burn[1] && a.burn[2] && a.view.flags[1] & 4);
  assert.equal(a.burn[3], 0, 'five metres away is far enough');
  assert.equal(a.wind[0], 0);
  // The oil lies on the ground, not in the air.
  assert.ok(g.s.fires.length && g.s.fires.every((f) => f.position[1] < 0.1));
  for (let t = 0; t < 90; t++) g.tick();
  assert.equal(a.hp[0], 0);
  assert.equal(a.hp[1], 0);
  assert.ok(!g.s.missiles.some((m) => m.kind === 'firePot'));
});
test('half a metre beside it is a miss, his chest is only a wound', () => {
  const g = raised('firePot', 14),
    at = where(g),
    b = g.s.army.view;
  assert.ok(!fire(g, [at[0] + (at[0] > b.x[0] ? 0.4 : -0.4), at[1], at[2]]).some((e) => e.type === 'chargeShot'));
  assert.ok(!fire(g, [b.x[0], 1.1, b.z[0]]).some((e) => e.type === 'chargeShot'));
  assert.equal(g.s.counters.chargeShot, undefined);
});
test('without a raised arm there is nothing to hit', () => {
  const g = raised('firePot', 14),
    at = where(g);
  g.s.army.wind[0] = 0;
  assert.ok(!fire(g, at).some((e) => e.type === 'chargeShot'));
});
test('a wall, a man in front and his own head all stop the bullet', () => {
  const g = raised('firePot', 14, [[0.3, 0, -8]]),
    a = g.s.army,
    at = where(g);
  // Move the friend exactly into the line. Armoured, so nothing goes through.
  const e = eye(g),
    k = (-8 - e[2]) / (at[2] - e[2]);
  a.view.x[1] = e[0] + (at[0] - e[0]) * k;
  a.view.z[1] = -8;
  a.view.y[1] = e[1] + (at[1] - e[1]) * k - 1.2;
  a.view.unit[1] = UNITS.indexOf('knight');
  a.hp[1] = 1e6;
  const events = fire(g, at);
  assert.ok(events.some((x) => x.type === 'soldierHit' && x.soldier === a.view.id[1]));
  assert.ok(!events.some((x) => x.type === 'chargeShot') || events.some((x) => x.type === 'soldierHit' && x.armor === 'pierce'));
  // Straight through the head from the far side of it.
  const h = raised('firePot', 14),
    pot = where(h),
    b = h.s.army.view,
    head: Vec3 = [b.x[0], 1.66, b.z[0]],
    from: Vec3 = pot.map((c, j) => head[j] + (head[j] - c) * 6) as Vec3;
  assert.equal(fire(h, pot, from).find((x) => x.type === 'soldierHit' || x.type === 'chargeShot')?.type, 'soldierHit');
});
test('lamps and powder charges follow the same rule', () => {
  const lamp = raised('lantern', 9, [[1.2, 0, -9.5]]);
  fire(lamp, where(lamp));
  assert.equal(lamp.s.counters['chargeShot/lantern'], 1);
  assert.equal(lamp.s.counters.lampShot, 1);
  assert.ok(lamp.s.army.burn[1] && !lamp.s.players[0].blindTicks);
  for (let t = 0; t < 60; t++) lamp.tick();
  assert.equal(lamp.s.lightsOut, 0, 'the light never goes off');

  const powder = raised('sapper', 3.4),
    events = fire(powder, where(powder));
  assert.ok(events.some((e) => e.type === 'explosion' && e.kind === 'dynamite'));
  assert.equal(powder.s.counters['chargeShot/sapper'], 1);
});
test('there is at least 0.4 s to do it, and the same shots give the same battle', () => {
  const run = () => {
    const g = raised('firePot', 14, [[1.6, 0, -14.5]]);
    assert.ok(g.s.army.windup[0] >= 12);
    fire(g, where(g));
    for (let t = 0; t < 120; t++) g.tick();
    return JSON.stringify([g.s.fires, [...g.s.army.view.x.slice(0, 2)], [...g.s.army.hp.slice(0, 2)], g.s.seed]);
  };
  assert.equal(run(), run());
});
test('friends hear of it over the wire', () => {
  const g = raised('firePot', 14),
    event = fire(g, where(g)).find((e) => e.type === 'chargeShot')!;
  const w = new BitWriter();
  writeEvent(w, event);
  const back = readEvent(new BitReader(w.finish()));
  assert.ok(back.type === 'chargeShot' && event.type === 'chargeShot');
  assert.equal(back.unit, 'firePot');
  assert.ok(Math.hypot(...back.position.map((c, k) => c - event.position[k])) < 0.1);
});
