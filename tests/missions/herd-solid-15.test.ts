import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { COUNT, stall } from '../../content/missions/15-open-gym/herd.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const level = await levelFor('15-open-gym');
const start = (act: string) => new Session({ mission: '15-open-gym', seed: 5, act, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
type G = ReturnType<typeof start>;
const run = (g: G, ticks: number, yaw: number, ahead: number, each: () => void) => {
  for (let i = 0; i < ticks; i++) { g.s.players[0].health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: ahead, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); each(); }
};
const here = (g: G, id = 'herd') => !!g.world.course!.here(g.world.course!.def.pieces!.findIndex((p) => p.id === id));

test('on foot into every one of the horses that stand there: it stops him at its chest', () => {
  const g = start('ready'), p = g.s.players[0];
  run(g, 10, 0, 0, () => {});
  for (let k = 0; k < COUNT; k++) {
    const h = stall(k), x = -Math.sin(h.yaw), z = -Math.cos(h.yaw);
    let least = 9;
    p.position = [h.at[0] + x * 2.6, h.at[1], h.at[2] + z * 2.6]; p.velocity = [0, 0, 0]; p.stance = 'stand';
    run(g, 30, Math.atan2(x, z), 1, () => { least = Math.min(least, Math.hypot(p.position[0] - h.at[0], p.position[2] - h.at[2])); });
    // Half a horse and half a man. And he has to have come that far, or this says nothing.
    assert.ok(least > 1.2 && least < 1.9, `horse ${k}: ${least.toFixed(2)} m from its middle`);
  }
});
test('a shot stops at the horse it meets', () => {
  const g = start('ready');
  run(g, 10, 0, 0, () => {});
  for (let k = 0; k < COUNT; k++) {
    const h = stall(k), x = -Math.sin(h.yaw), z = -Math.cos(h.yaw), course = g.world.course!, hit = course.ray(h.at[0] + x * 3, h.at[1] + 1.1, h.at[2] + z * 3, -x, 0, -z, 6);
    assert.equal(course.def.pieces![hit]?.id, 'herd', `horse ${k}`);
    assert.ok(course.distance > 1.4 && course.distance < 2.4, `horse ${k}: ${course.distance}`);
  }
});
test('at a gallop into those that stand loose in the hall: no horse goes through another', () => {
  const g = start('ready'), p = g.s.players[0], c = g.runtime as unknown as MissionContext;
  run(g, 10, 0, 0, () => {});
  c.act({ vehicle: 'horse', at: [...stall(35).at] as Vec3, tag: 'try' });
  const horse = g.s.vehicles.find((v) => v.tag === 'try')!;
  let met = 0;
  for (let k = 33; k < COUNT; k++) {
    const h = stall(k), x = -Math.sin(h.yaw), z = -Math.cos(h.yaw), yaw = Math.atan2(x, z);
    horse.position = [h.at[0] + x * 5, h.at[1], h.at[2] + z * 5]; horse.yaw = yaw; horse.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; horse.velocity = [0, 0, 0]; horse.speed = 0;
    horse.occupants = [0]; p.vehicle = horse.id; delete (horse as { chassis?: unknown }).chassis;
    let least = 9;
    run(g, 45, yaw, 1, () => { least = Math.min(least, Math.hypot(horse.position[0] - h.at[0], horse.position[2] - h.at[2])); });
    if (least < 4) met++;
    assert.ok(least > 1.1, `horse ${k}: ${least.toFixed(2)} m from its middle`);
  }
  assert.ok(met >= 8, `it reached only ${met} of them`);
});
test('begun after the stampede: the stalls are empty, and before it they are full', () => {
  for (const [act, full] of [['stable', true], ['ready', true], ['stampede', true], ['ride', false], ['field', false], ['duel', false]] as const) {
    const g = start(act);
    run(g, 40, 0, 0, () => {});
    assert.equal(here(g), full, act);
    assert.equal(here(g, 'five'), full || act === 'ride', `the five loose ones, ${act}`);
    assert.equal(g.s.counters['herd/go'] === undefined, full, act);
  }
});
test('begun with the field: he sits on his horse on the grass, and it goes where he rides', () => {
  const g = start('field'), p = g.s.players[0];
  run(g, 40, 0, 0, () => {});
  const h = g.s.vehicles[p.vehicle!];
  assert.equal(h?.tag, 'ride0');
  assert.ok(Math.abs(h.position[1] - g.world.groundHeight(h.position[0], h.position[2], h.position[1] + 0.5)) < 0.15, 'its hooves are on the grass');
  const [x, , z] = h.position;
  run(g, 90, h.yaw, 1, () => {});
  assert.ok(Math.hypot(h.position[0] - x, h.position[2] - z) > 10, `it went ${Math.hypot(h.position[0] - x, h.position[2] - z).toFixed(1)} m in three seconds`);
});
