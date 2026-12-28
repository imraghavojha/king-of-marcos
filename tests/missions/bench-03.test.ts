import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { B, grips, type Clip, type Motion } from '../../src/client/characters/players/data.ts';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import { Rig } from '../../src/client/characters/players/skeleton.ts';
import { newMotion } from '../../src/shared/movement.ts';
import type { PlayerState } from '../../src/shared/types.ts';
import { Course } from '../../src/shared/course.ts';
import { course } from '../../content/missions/03-dine-in/sign.ts';
import { BENCH, room, yaw } from '../../content/missions/03-dine-in/places.ts';

const folder = 'assets/built/characters/players';
test('at supper the guests face each other, sit on actual cushions and keep their hands above the table', {
  skip: !existsSync(folder + '/motion.bin'),
}, () => {
  const info = JSON.parse(readFileSync(folder + '/motion.json', 'utf8')), bin = readFileSync(folder + '/motion.bin');
  const motion: Motion = {
    frames: new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2),
    clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])),
    parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips,
  };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(folder + '/grips.json', 'utf8'))));
  const world = { course: new Course(structuredClone(course)), groundHeight: () => -32.29 };
  for (const on of [0, 1]) for (const depth of [-7.09, -5.79, -4.49, -3.19]) {
    const position = room(on ? BENCH.right : BENCH.left, depth);
    const p: PlayerState = {
      id: on, character: 'raghav', position, velocity: [0, 0, 0], yaw: 0.85, pitch: 0, stance: 'crouch', health: 100,
      weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0,
      motion: newMotion(), stunt: { kind: 'squeeze', face: 0, u: depth + 8.3, t: 120, n: 0, on },
    };
    const a = new Animator(rig), s = { state: p, position, yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: true, safe: true, cold: false, friend: null, watched: false } as Shown;
    for (let j = 0; j < 90; j++) a.update(1 / 60, s, world as never, null);
    const b = a.pose.p;
    const seated = !on || depth === -7.09 || depth === -3.19;
    assert.ok(Math.cos(a.yaw - yaw + (on ? -1 : 1) * Math.PI / 2) > 0.999);
    assert.ok(Math.abs(b[1] - (seated ? 0.65 : 0.91)) < 0.025);
    assert.ok(b[2] > 0.36 && b[2] < 0.52, 'hips behind the edge and clear of the backrest');
    for (const foot of [B.footL, B.footR]) assert.ok(Math.abs(b[3 * foot + 1] - 0.085) < 0.01);
    for (const hand of [B.handL, B.handR]) {
      assert.ok(b[3 * hand + 1] > 0.84 && b[3 * hand + 1] < 0.94);
      assert.ok(b[3 * hand + 2] < 0.17, 'hand over the tabletop');
    }
  }
});
