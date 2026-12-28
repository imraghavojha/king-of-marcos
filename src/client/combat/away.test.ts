import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Euler, Quaternion, Vector3 } from 'three';
import { awayTo } from './away.ts';

test('a gun that is put away never stands upright beside him: the muzzle sinks, and a long one ends before his body', () => {
  for (const yaw of [0, 1, 3, -2]) for (const short of [false, true]) for (const aims of [-0.6, 0, 0.5]) {
    const to = awayTo(short), from = new Quaternion().setFromEuler(new Euler(aims, yaw, 0, 'YXZ')), end = new Quaternion().setFromEuler(new Euler(to.pitch, yaw + to.turn, 0, 'YXZ'));
    let last = Infinity;
    for (let k = 0; k <= 1.001; k += 0.1) {
      const muzzle = new Vector3(0, 0, -1).applyQuaternion(new Quaternion().slerpQuaternions(from, end, k));
      assert.ok(muzzle.y < Math.sin(0.5) + 0.02 && muzzle.y < last + 0.02, `yaw ${yaw}, aims ${aims}, ${k.toFixed(1)}: ${muzzle.y.toFixed(2)}`);
      last = muzzle.y;
    }
    assert.ok(last < -0.8);
    if (!short) assert.ok(to.z < -0.15 && Math.abs(to.x) < 0.1, 'before his chest, where his body covers it from behind');
  }
});
