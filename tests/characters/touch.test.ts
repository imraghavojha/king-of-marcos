// A hand that is laid on a wall or a railing takes its fingers along. It once left them behind, and the forearm was torn half a metre long.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import type { Animator } from '../../src/client/characters/players/animator.ts';
import { BONES } from '../../src/client/characters/players/data.ts';
import { Pose } from '../../src/client/characters/players/skeleton.ts';
import { Actor } from '../../src/client/stage/film/actor.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const folder = 'assets/built/characters/players';
test('no bone is further from its joint than at rest after touch()', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { rig } = await (await import('../../tools/characters/physical/course.ts')).ready(folder);
  const length = (p: ArrayLike<number>, b: number) => { const a = rig.parent[b]; return Math.hypot(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]); };
  for (const S of ['L', 'R'] as const) for (const yaw of [0, 2.1]) for (const k of [0.1, 0.5, 1]) for (const [ahead, high] of [[0.35, 1.1], [0.05, 0.9], [0.55, 1.5]]) {
    const pose = new Pose(), side = S === 'L' ? -1 : 1, c = Math.cos(yaw), n = Math.sin(yaw), turn = (x: number, y: number, z: number): Vec3 => [x * c + z * n, y, -x * n + z * c];
    for (let i = 0; i < BONES; i++) pose.local.set([0, 0, 0, 1], i * 4);
    rig.solve(pose);
    new Actor().touch({ pose, yaw } as Animator, rig, [0, 0, 0], S, turn(side * 0.45, high, -ahead), turn(-side, 0, 0), turn(0, 0, -1), k, 1);
    for (let b = 1; b < BONES; b++) if (rig.parent[b] >= 0) assert.ok(Math.abs(length(pose.p, b) - length(rig.rest, b)) < 0.001, `${S}, ${k} of the way: bone ${b} is ${(length(pose.p, b) * 100).toFixed(1)} cm from its joint, at rest ${(length(rig.rest, b) * 100).toFixed(1)}`);
  }
});
