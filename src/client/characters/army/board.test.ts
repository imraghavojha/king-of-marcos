import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { lookOf } from '../../../shared/look.ts';
import { dressUp } from './outfit.ts';
import { Man } from './march.ts';
import { Rig } from './rig.ts';
import { backup } from './standin.ts';
import { AIR, flies, HOLDS, launch } from '../../../../content/missions/11-last-mile/jumpers.ts';
import { board } from './board.ts';

test('truck jumper loads and extends, folds his legs, then supports himself on the cab with his right hand', () => {
  const data = backup(), m = new Man(data, dressUp(data, lookOf('manAtArms', 0)), 7, 1, 0);
  const rig = new Rig(data), { p, q, rest, parents } = rig, h = m.outfit.look.height;
  const frame = (tick: number) => {
    m.anim = 16;
    m.phase = (tick + 1) / 46;
    rest.forEach((r, i) => { p[i].copy(r).multiplyScalar(h); q[i].identity(); });
    board(rig, m);
    for (let i = 1; i < p.length; i++)
      assert.ok(Math.abs(p[i].distanceTo(p[parents[i]]) - h * rest[i].distanceTo(rest[parents[i]])) < 1e-5);
    return p.map((v) => v.y / h);
  };
  // The reference point arcs below the soles while the knees are folded.
  for (const aim of [HOLDS.roof, HOLDS.roof2]) {
    const foot: [number, number, number] = [Math.sign(aim[0]) * 2.44, -0.24, aim[2] + 2.35];
    const speed = launch(foot, aim);
    for (let i = 1; i <= AIR; i++) {
      const [x, y] = flies(foot, speed, i), pose = frame(i + 10);
      if (Math.abs(x) < 1) assert.ok(y + Math.min(pose[23], pose[27]) * h >= aim[1], 'both boots over the cab');
    }
  }
  const load = frame(5), push = frame(10), apex = frame(21), landed = frame(34);
  assert.ok(push[0] - load[0] > 0.2);
  assert.ok(apex[22] > 0.46 && apex[26] > 0.3);
  assert.ok(push[0] - landed[0] > 0.45);
  assert.ok(landed[16] > 0 && landed[16] < 0.09);
  for (const f of [load, push, landed]) for (const i of [23, 27]) assert.ok(Math.abs(f[i]) < 0.02);
});

test('both boots planted across compression, guard, overhead cut and recovery on a moving cab at 60 Hz', () => {
  const data = backup();
  const rig = new Rig(data), truck = new Matrix4(), inv = new Matrix4(), prev = new Quaternion();
  const local = (i: number) => rig.p[i].clone().applyMatrix4(inv);
  for (const place of [HOLDS.roof, HOLDS.roof2]) {
    const m = new Man(data, dressUp(data, lookOf('manAtArms', 0)), 7, 1, 0);
    let high = 0, contact = 0;
    for (let f = 0; f <= 240; f++) {
      const tick = f / 2;
      truck.makeRotationY(tick / 25).multiply(new Matrix4().makeRotationX(0.17 * Math.sin(tick / 8))).setPosition(tick / 4, 2, 1);
      inv.copy(truck).invert();
      new Vector3(...place).applyMatrix4(truck).toArray(m.position);
      m.yaw = tick / 25 + (place[0] > 0 ? 0.66 : -0.76);
      m.anim = tick < 15 ? 16 : tick < 60 || tick >= 101 ? 14 : tick < 91 ? 3 : 5;
      m.phase = tick < 15 ? (32 + tick) / 46 : 0;
      m.elapsed = (tick - (tick < 91 ? 60 : 91)) / 30;
      board(rig, m, truck);
      if (f) assert.ok(prev.angleTo(rig.q[0]) < Math.PI / 12);
      prev.copy(rig.q[0]);
      for (const i of [23, 27]) {
        const toe = local(i), roof = 1.83 - 0.045 * (toe.x / 0.73) ** 2 - 0.045 * Math.abs(toe.z + 0.046);
        assert.ok(Math.abs(toe.y - roof) < 0.03 && Math.abs(toe.x) < 0.73);
      }
      if (tick === 4) assert.ok(Math.abs(local(16).y - 1.82) < 0.085);
      if (tick === 91) high = local(16).y;
      if (tick === 96) contact = local(16).y;
    }
    assert.ok(high - contact > 0.5);
  }
});

test('the two side jumpers keep both boots on the tread as the pickup suspension moves', () => {
  const data = backup(), truck = new Matrix4(), inv = new Matrix4(), rig = new Rig(data);
  for (const place of [HOLDS.left, HOLDS.right]) {
    const m = new Man(data, dressUp(data, lookOf('manAtArms', 0)), 7, 1, 0);
    for (let f = 0; f <= 120; f++) {
      const yaw = f / 60;
      truck.makeRotationY(yaw).multiply(new Matrix4().makeRotationX(Math.sin(f / 10) * 0.13)).setPosition(f / 6, 2, 1);
      new Vector3(...place).applyMatrix4(truck).toArray(m.position);
      truck.elements[13] -= 0.1 * Math.sin(f / 8);
      inv.copy(truck).invert();
      m.yaw = yaw + Math.sign(place[0]) * Math.PI / 2;
      m.anim = f < 30 ? 16 : 14;
      m.phase = f < 30 ? (32 + f / 2) / 46 : 0;
      m.elapsed = Math.max(0, (f - 30) / 60);
      board(rig, m, truck);
      for (const i of [23, 27]) {
        const toe = rig.p[i].clone().applyMatrix4(inv);
        assert.ok(Math.abs(toe.y - place[1]) < 0.03, `boot height ${toe.y} at frame ${f}`);
        assert.ok(Math.abs(toe.x - place[0]) < 0.22 && Math.abs(toe.z - place[2]) < 0.66, `boot outside tread at ${toe.toArray()}`);
      }
    }
  }
});
