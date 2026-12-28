import assert from 'node:assert/strict';
import test from 'node:test';
import { at, fireCourse, FIVE, FOUR, SEVEN } from '../../content/missions/12-quiet-floor/well.ts';
import { Course } from '../../src/shared/course.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { stepStunt, swept } from '../../src/shared/stunts.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';

// Positions and timing at each lip in a four-player run, seed 5.
function descent(line: 'cloth' | 'jump', starts: Vec3[], ticks: number[], floor: number) {
  const course = new Course(fireCourse), on = fireCourse.lines!.findIndex((l) => l.id === line);
  const players = starts.map((position, id) =>
    ({ id, motion: newMotion(), position, velocity: [0, 0, 0], health: 100, vehicle: null, stance: 'stand' } as PlayerState));
  for (let tick = 0; tick < 180; tick++) {
    course.now = tick;
    for (const p of players) {
      if (tick === ticks[p.id]) {
        course.state.sweeps = [{ at: tick, on, radius: 1.6 }];
        assert.ok(swept(p, course));
      }
      if (p.stunt?.kind !== 'swept') continue;
      stepStunt(p, { seq: tick, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }, 0,
        { x: 0, z: 0, strength: 0 }, course, () => true);
    }
    for (const p of players) for (const q of players.slice(0, p.id)) {
      if (p.stunt?.kind !== 'swept' || q.stunt?.kind !== 'swept') continue;
      const distance = Math.hypot(...p.position.map((v, i) => v - q.position[i]));
      assert.ok(distance > 0.58, `players ${p.id} and ${q.id} are ${distance.toFixed(2)} m apart at tick ${tick}`);
    }
  }
  for (const p of players) {
    assert.ok(Math.abs(p.position[1] - floor) < 0.1);
    for (const q of players.slice(0, p.id)) {
      const distance = Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]);
      assert.ok(distance > 0.58, `players ${p.id} and ${q.id} land ${distance.toFixed(2)} m apart`);
    }
  }
}

test('two pairs sliding down the library banner stay apart through the drop and landing', () => {
  descent('cloth', [at(1.2, -8.4, SEVEN), at(0.3, -9.2, SEVEN), at(0.5, -8.1, SEVEN), at(0.5, -8.1, SEVEN)], [33, 0, 33, 0], FIVE);
});

test('three jumping together onto the sheet clear each other as they turn towards the bell', () => {
  descent('jump', [at(-2, 3.3, FIVE), at(-0.7, 4, 15.1), at(-2, 2.7, FIVE), at(-1.4, 2.8, FIVE)], [19, 0, 19, 19], FOUR);
});
