import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, Vector3 } from 'three';
import { firstDay } from '../../src/client/stage/missions/16-first-day.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('from post to crossing, the patient lies lengthwise with his head on the pad and the bearers hold both poles', async () => {
  const level = (await levelFor('16-first-day'))();
  const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, level);
  startAt(g, 'king');
  const { snapshot } = g.tick(), timeline = new Timeline();
  for (let tick = 0; tick < 150; tick++) {
    const f = timeline.read(g.mission, { ...snapshot, tick, told: [{ id: 'rope/out', at: 0 }, { id: 'sky/litter', at: 0 }] });
    firstDay(f);
    const part = (key: string) => f.notes.find((n) => n.key === key)!;
    const bed = part('litter'), patient = part('patient'), center = new Vector3(...bed.position);
    const local = (point: Vector3) => point.sub(center).applyAxisAngle(new Vector3(0, 1, 0), -bed.yaw);
    const rotation = new Euler(patient.pitch, patient.yaw, patient.roll, 'YXZ');
    const body = (height: number) => local(new Vector3(0, height, 0).applyEuler(rotation).add(new Vector3(...patient.position)));
    const head = body(1.64), feet = body(0);
    assert.ok(Math.abs(head.x) < 0.1 && Math.abs(head.z - 0.75) < 0.12 && Math.abs(feet.x) < 0.1 && Math.abs(feet.z + 0.9) < 0.1);
    assert.ok(head.y > 0.13 && head.y < 0.29 && new Vector3(0, 0, -1).applyEuler(rotation).y > 0.99);
    for (const side of [-1, 1]) {
      const bearer = part('bearer' + side);
      for (const [i, point] of [bearer.leftHand, bearer.rightHand].entries()) {
        const hand = local(new Vector3(...point!));
        assert.ok(Math.abs(hand.y) < 0.02 && Math.abs(hand.x - (i ? 0.311 : -0.311)) < 0.02 && Math.abs(hand.z - side * 1.12) < 0.06);
      }
    }
  }
});
