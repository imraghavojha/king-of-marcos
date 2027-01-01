import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { B } from './data.ts';
import { Body } from './index.ts';
import { BALLS } from './outline.ts';

test('the lens is told where he is drawn, seen from where he stands for the game, also while a blow has pushed him aside', () => {
  // It reckons from where he stands. Told from his drawn feet it made room for a head up to 0.4 m beside the real one, and was in that.
  const p = new Float32Array(200 * 3), q = new Float32Array(200 * 4); for (let i = 3; i < q.length; i += 4) q[i] = 1; p[B.head * 3 + 1] = 1.5; p[B.head * 3 + 2] = -0.1;
  for (const aside of [0, 0.37]) {
    const group = new Group(), drawn: Vec3 = [10 + aside, 2, 5], me = { position: [10, 2, 5] as Vec3, state: { vehicle: null }, down: undefined as undefined | { head: Vec3; outer?: number[] } }; group.position.fromArray(drawn);
    const his = Object.assign(Object.create(Body.prototype), { shown: { position: drawn, seat: null }, flesh: { falls: false }, group }) as { tells(me: object, a: object): void }; his.tells(me, { yaw: 0, floor: 0, pose: { p, q } });
    assert.ok(Math.abs(me.down!.head[0] - aside) < 1e-6, `${me.down!.head}`); const k = BALLS.findIndex(([b]) => b === B.head) * 4; assert.ok(Math.abs(me.down!.outer![k] - aside) < 1e-4, 'and so are his arms, his pack and his head for what keeps off him');
  }
});
