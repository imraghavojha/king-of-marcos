// The third review of driving (5 and 7, `lake`): E at the boat, and W before he stood at the wheel: with the camera turned astern he walked overboard. And from behind her stern the mark offered her and the key did nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

for (const mission of ['05-still-water', '07-high-water']) {
  const level = (await levelFor(mission as never))();
  const open = () => {
    const S = new Session({ mission, seed: 1, act: 'lake', players: [{ id: 0, character: 'raghav', name: '' }] } as never, level), { s, world: W } = S.game, p = s.players[0]; S.do({ do: 'god', on: true } as never);
    const step = (f: object = {}) => S.step([{ seq: 0, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: 0, ...f }] as never);
    for (let i = 0; i < 20; i++) step();
    const v = s.vehicles.find((o) => o.tag === 'glass')!;
    return { s, W, p, v, step };
  };
  /** Metres to the right of her middle and ahead of it. */
  const at = (v: { position: Vec3; yaw: number }, right: number, ahead: number): [number, number] => [v.position[0] + right * Math.cos(v.yaw) - ahead * Math.sin(v.yaw), v.position[2] - right * Math.sin(v.yaw) - ahead * Math.cos(v.yaw)];
  const put = ({ W, p, v, step }: ReturnType<typeof open>, right: number, ahead: number) => {
    const [x, z] = at(v, right, ahead); p.position = [x, W.groundHeight(x, z, v.position[1] + 0.2), z]; p.velocity = [0, 0, 0];
    // Whoever has no ground under him comes up first.
    for (let i = 0; i < 45 && !(i > 8 && p.use === 'drive'); i++) step({ yaw: Math.atan2(p.position[0] - v.position[0], p.position[2] - v.position[2]) });
  };
  const places = { stern: [[0, -5.6], [1, -5.6], [-1, -5.6], [0, -6.1], [1.8, -5.2], [-1.8, -5.2]], sides: [[2.4, -3.8], [-2.4, -3.8], [2.4, 0], [-2.4, 0], [2.4, 3], [-2.4, 3]], bow: [[0, 5.6], [1, 5.2], [-1, 5.2]] };
  for (const [where, spots] of Object.entries(places)) test(`${mission}: wherever the boat is offered at her ${where}, from the water or the bank, the key brings him to her wheel`, () => {
    let offered = 0; const failed: string[] = [];
    for (const [right, ahead] of spots) {
      const o = open(), { p, v, step } = o; put(o, right, ahead);
      if (p.use !== 'drive' || p.vehicle !== null) continue;
      offered++; const from = p.position.map((n) => n.toFixed(1)); step({ buttons: B.use });
      let t = 0; for (; t < 300 && p.vehicle === null; t++) step();
      if (p.vehicle === null) failed.push(`${right} right, ${ahead} ahead (${from}): after 10 s ${p.stance}, swims ${!!p.swimming}, boards ${!!p.boards}`);
    }
    assert.ok(offered >= spots.length / 2, `offered at ${offered} of ${spots.length}`); assert.deepEqual(failed, []);
  });
  for (const first of [5, 30, 60]) test(`${mission}: ${first} ticks on the way to the wheel W breaks nothing off, wherever he looks`, () => {
    const failed: string[] = [];
    for (let k = 0; k < 8; k++) {
      const o = open(), { p, v, step } = o; put(o, 2.4, -0.5); if (p.use !== 'drive') put(o, -2.4, -0.5);
      step({ buttons: B.use }); let t = 0; const yaw = v.yaw + (k * Math.PI) / 4;
      for (; t < 300 && p.vehicle === null; t++) step(t > first ? { moveY: 1, yaw } : {});
      if (p.vehicle === null) failed.push(`W after ${first} ticks, looking ${k * 45} degrees from her bow: ${p.swimming ? 'in the water' : p.stance}`);
    }
    assert.deepEqual(failed, []);
  });
}
