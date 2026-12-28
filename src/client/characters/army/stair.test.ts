import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { COMMAND_WORDS } from './compute.ts';
import { Man, death, pose } from './march.ts';
import { DataUtils } from 'three/webgpu';
import { Rig } from './rig.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';
import type { ClientContext } from '../../core/context.ts';
import type { Clip, MotionData } from './data.ts';

function army() {
  const data = backup();
  const dir = new URL('../../../../assets/built/characters/army/', import.meta.url);
  if (!existsSync(new URL('motion.json', dir))) return data;
  const motion = JSON.parse(readFileSync(new URL('motion.json', dir), 'utf8'));
  const f = readFileSync(new URL('motion.bin', dir));
  data.frames = new Uint32Array(f.buffer, f.byteOffset, f.byteLength / 4);
  data.skeletons = motion.skeletons.map((s: { parents: number[]; rest: number[][] }) => ({
    parents: s.parents, rest: Float32Array.from(s.rest.flat()),
  }));
  data.clips = motion.clips;
  data.clip = new Map(data.clips.map((c: Clip) => [c.name, c]));
  return data;
}
const data: MotionData = army();
const commands = new Uint32Array(COMMAND_WORDS);
const rig = new Rig(data);
const top = (x: number, z: number) => 5.7 + 0.48 * x - 0.36 * z;
const ctx = { world: {
  floorBelow: (x: number, z: number, max: number) => top(x, z) <= max ? top(x, z) : 0,
  groundHeight: () => 10,
} } as unknown as ClientContext;

test('late join at 60 m: the last death frame lies on a 20 cm stair, under the next storey', () => {
  for (const fall of ['death_back', 'death_side', 'death_knees', 'death_sit', 'death_spin', 'death_thrown']) {
    for (let yaw = 0; yaw < 6.28; yaw += Math.PI / 4) {
      const m = new Man(data, dressUp(data, lookOf('levy', 33)), 1, 0, 33);
      m.slot = 1; m.alive = false; m.anim = death; m.elapsed = 10; m.distance = 60;
      m.position = [0, 5.7, 0]; m.yaw = yaw; m.fall = fall;
      pose({ data, commands }, m, 0, ctx, 1 / 60, 0, true, false, 0);
      assert.ok(m.frozen);
      const sx = DataUtils.fromHalfFloat(commands[16] & 65535), sz = DataUtils.fromHalfFloat(commands[16] >>> 16);
      assert.ok(Math.abs(sx - 0.48) < 0.001 && Math.abs(sz + 0.36) < 0.001);
      rig.sample(m, 0);
      for (const [i, p] of rig.p.slice(0, 28).entries()) {
        const clearance = p.y - top(p.x, p.z);
        const which = `${fall}, yaw ${yaw}, joint ${i}: ${clearance.toFixed(3)} m`;
        assert.ok(clearance >= -0.2, 'through underside: ' + which);
        assert.ok(clearance >= -0.05, 'under tread: ' + which);
      }
    }
  }
});

test('an impact that slides onto a flight samples again and then sleeps without more probes', () => {
  let queries = 0;
  const world = { floorBelow: (x: number) => { queries++; return Math.max(0, x) * 0.62; } };
  const m = new Man(data, dressUp(data, lookOf('levy', 33)), 1, 0, 33);
  m.alive = false; m.anim = death; m.slot = 3; m.position = [-2, 0, 0]; m.distance = 50;
  m.dying = { age: 3, delay: 0, rate: 1, support: 0, sleeping: false } as typeof m.dying;
  const draw = () => pose({ data, commands }, m, 0, { world } as unknown as ClientContext, 1 / 60, 0, true, false, 0);
  draw();
  assert.equal(commands[16], 0);
  m.position = [3, 1.86, 0]; m.dying!.sleeping = true;
  draw();
  assert.ok(m.frozen);
  assert.ok(Math.abs(DataUtils.fromHalfFloat(commands[16] & 65535) - 0.62) < 0.001);
  const count = queries;
  draw();
  assert.equal(queries, count);
});

test('crowd compute on the processor: joints, spear ends and shield rim stay above a 20 cm slab', async () => {
  const { shader } = await import('../../../../tools/characters/contact/wgsl.ts');
  const { poseShader } = await import('./compute.ts');
  const { BONES } = await import('./data.ts');
  const { Vector3 } = await import('three/webgpu');
  const run = shader(poseShader);
  const rest = data.skeletons.flatMap(s => Array.from({ length: BONES }, (_, i) =>
    [s.rest[3 * i], s.rest[3 * i + 1], s.rest[3 * i + 2], s.parents[i]]));
  const bones = Array.from({ length: BONES * 3 }, () => [0, 0, 0, 0]);
  const cloth = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
  const frame = { dt: 1 / 60, time: 0, count: 1, now: 0, wind: [0, 0, 0, 0], camera: [0, 0, 0, 0] };
  const draw = run({ frame, frames: data.frames, rest, commands, bones, cloth, appearance: new Uint32Array(64) });
  const check = (b: number, delta = new Vector3()) => {
    const v = delta.add(new Vector3().fromArray(rest[b]));
    const [x, y, z] = [0, 1, 2].map(k => {
      const row = bones[b * 3 + k];
      return v.x * row[0] + v.y * row[1] + v.z * row[2] + row[3];
    });
    const clearance = y - top(x, z);
    assert.ok(clearance >= -0.2, `bone ${b} through underside by ${-0.2 - clearance} m`);
    assert.ok(clearance >= -0.05, `bone ${b} below tread by ${-clearance} m`);
  };
  const normal = new Vector3(-0.73, 0.68, 0.05).normalize();
  const across = new Vector3().crossVectors(normal, new Vector3(0, 1, 0)).normalize();
  for (const fall of ['death_back', 'death_side', 'death_knees', 'death_sit', 'death_spin', 'death_thrown']) {
    for (const yaw of [0, 1.2, 2.7, 4.3]) {
      const l = lookOf('levy', 33);
      const m = new Man(data, dressUp(data, { ...l, held: 'spear', shield: 'round' }), 0, 0, 33);
      m.alive = false; m.anim = death; m.elapsed = 10; m.fall = fall; m.slot = 0; m.yaw = yaw;
      m.position = [0, 5.7, 0]; m.distance = 60;
      pose({ data, commands }, m, 0, ctx, 1 / 60, 0, true, false, 0);
      commands[35] = 0xffffffff;
      draw(0);
      for (let i = 0; i < 28; i++) check(i);
      for (const end of [-0.93, 1.71]) check(30, new Vector3(-0.38009, 0.4492, -0.80855).multiplyScalar(end));
      for (let i = 0; i < 8; i++) check(31, across.clone().multiplyScalar(0.38).applyAxisAngle(normal, i * Math.PI / 4));
    }
  }
});

test('loose kit follows the slope at impact and stops probing when at rest', async () => {
  const { Loose } = await import('../physical/soldier.ts');
  const { Vector3, Quaternion } = await import('three/webgpu');
  let calls = 0;
  const ground = { floor: (x: number, z: number) => { calls++; return top(x, z); }, near: () => 0, grip: () => 1 };
  const normal = new Vector3(-0.48, 1, 0.36).normalize();
  for (const board of [false, true]) {
    const item = new Loose();
    item.follow(new Vector3(0, 7, 0), new Quaternion(), 1 / 60);
    item.follow(new Vector3(0.06, 7, -0.04), new Quaternion(), 1 / 60);
    item.go(1.1, board, 0.4, board ? 'round' : 'spear', 1);
    for (let i = 0; i < 180; i++) item.step(1 / 60, ground);
    const n = calls;
    item.step(1 / 60, ground);
    assert.equal(calls, n);
    const axis = board ? new Vector3(-0.73, 0.68, 0.05) : new Vector3(-0.38009, 0.4492, -0.80855);
    assert.ok(Math.abs(axis.normalize().applyQuaternion(item.q).dot(normal) - Number(board)) < 0.001);
    const h = item.p.y - top(item.p.x, item.p.z);
    assert.ok(h > 0 && h < 0.08);
  }
});

test('the distant outline keeps its atlas frame and both components of the slope', async () => {
  const { rankFrame } = await import('./ranks.ts');
  const { Incline } = await import('./incline.ts');
  const bed = new Incline();
  bed.read(ctx.world, 0, 5.7, 0);
  for (let i = 0; i < 8; i++) {
    assert.equal(rankFrame(i), i);
    const packed = Math.fround(rankFrame(i, bed)), plane = Math.floor(packed / 8);
    assert.equal(packed % 8, i);
    assert.equal((plane % 256 - 128) / 100, 0.48);
    assert.equal((Math.floor(plane / 256) - 128) / 100, -0.36);
  }
});

test('an apron below its joint has a floor after skinning, without changing the kit list or facial features', async () => {
  const { Incline, clothFloor, RESTING } = await import('./incline.ts');
  const bed = new Incline(), dress = new Uint32Array(64);
  dress[43] = 0x72345678;
  const floorBelow = (x: number, z: number) => 5.7 + (x + 545) * 0.37 - (z - 7) * 0.369;
  bed.read({ floor: floorBelow }, -545, 5.7, 7);
  assert.equal(clothFloor(dress, 30, bed), false);
  assert.ok(clothFloor(dress, 20, bed));
  assert.equal(dress[20], 0);
  assert.ok(dress[43] & RESTING);
  const [dx, dz, b] = new Float32Array(dress.buffer, 29 * 4, 3);
  const x = -545.8, z = 7.3, y = floorBelow(x, z);
  assert.ok(Math.max(y - 0.4, x * dx + z * dz + b - 0.01) > y - 0.02);
  clothFloor(dress, 20);
  assert.equal(dress[43], 0x72345678);
});

test('the top of a level board beside a deep step is not a ramp', async () => {
  const { Incline } = await import('./incline.ts');
  const bed = new Incline();
  const ledge = { floor: (x: number, z: number) => x + z > 0.3 ? 1.36 : 1 };
  bed.read(ledge, 0, 1, 0);
  assert.equal(Math.hypot(bed.dx, bed.dz), 0);
  bed.read(ledge, 0.25, 1.36, 0.25);
  assert.equal(Math.hypot(bed.dx, bed.dz), 0);
  const edge = { floor: (x: number, z: number) => x > 0.05 ? -5 : 1 + 0.4 * x + 0.3 * z };
  bed.read(edge, 0, 1, 0);
  assert.ok(Math.abs(bed.dx - 0.4) + Math.abs(bed.dz - 0.3) < 1e-6);
});

test('at the edge of the library flight a grip cannot drop to the storey below and a rail cannot lift the body', () => {
  const flight = (x: number, z: number) => 1 - 0.34 * x + 0.047 * z;
  const world = {
    groundHeight: () => 12,
    floorBelow(x: number, z: number, max: number) {
      const y = flight(x, z);
      if (z >= -0.05) return y <= max ? y : 0;
      return y + 0.52 <= max ? y + 0.52 : 0.64;
    },
  };
  const m = new Man(data, dressUp(data, { ...lookOf('levy', 33), held: 'axe' }), 249, 14, 45253);
  m.anim = death; m.alive = false; m.elapsed = 10; m.fall = 'death_spin'; m.slot = 0;
  m.position = [0, 1, 0]; m.yaw = 1.913267; m.distance = 3;
  pose({ data, commands }, m, 0, { world } as unknown as ClientContext, 1 / 60, 0, true, true, 0);
  const k = m.dropped![0];
  assert.ok(k.z >= -0.05 && Math.abs(k.y - flight(k.x, k.z)) < 0.01);
  assert.ok(m.bed!.lift < 0.05);
});
