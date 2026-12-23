import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Object3D, PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { ArmyData, Clip, Part } from './data.ts';
import type { Crowd } from './crowd.ts';
import type { Support } from './support.ts';
import type { ClientContext } from '../../core/context.ts';
import type { VehicleState } from '../../../shared/types.ts';
import { MountHorse, Mounts, stadiumLoose, stadiumLook } from './mounts.ts';
import { lookOf } from '../../../shared/look.ts';
import { Game } from '../../../sim/index.ts';
import stadium from '../../../../content/missions/04-new-year/index.ts';

const dir = new URL('../../../../assets/built/characters/army/', import.meta.url);
function fixture() {
  if (!existsSync(new URL('army.json', dir))) return;
  const motion = JSON.parse(readFileSync(new URL('motion.json', dir), 'utf8'));
  const info = JSON.parse(readFileSync(new URL('army.json', dir), 'utf8'));
  const buffer = readFileSync(new URL('motion.bin', dir));
  return {
    clip: new Map(motion.clips.map((c: Clip) => [c.name, c])),
    part: new Map(info.parts.map((p: Part, id: number) => [p.name, { ...p, id }])),
    frames: new Uint32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4),
    skeletons: motion.skeletons.map((s: { parents: number[]; rest: number[][] }) => ({
      parents: s.parents,
      rest: Float32Array.from(s.rest.flat()),
    })),
  } as unknown as ArmyData;
}
const data = fixture();
const ctx = {
  alpha: 0.5,
  camera: new PerspectiveCamera(),
  environment: { wetness: 1 },
  world: { groundHeight: () => 0 },
} as unknown as ClientContext;
function horse(id = 0): VehicleState {
  return {
    kind: 'horse',
    id,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    velocity: [0, 0, 0],
    steer: 0,
    wheelSpin: 0,
    health: 150,
    occupants: [],
  };
}
test('the final tack, gait thresholds, stride, breathing, mud and falls use the packed horse', (t) => {
  if (!data) return t.skip();
  const m = new MountHorse(data, 58),
    v = horse();
  assert.deepEqual(
    m.outfit.parts.map((p) => p.name),
    ['horse_body', 'horse_mane', 'horse_tack']
  );
  assert.equal(m.outfit.look.mount?.coat, lookOf('cavalry', 58).mount?.coat);
  let frame = 0;
  const advance = (speed: number, steps: number) => {
    v.driveSpeed = speed;
    for (let i = 0; i < steps; i++) {
      v.position[2] -= speed / 60;
      m.vehicle(v, v, 1, 1 / 60, ++frame, ctx);
    }
    assert.ok(m.rows.every(Number.isFinite));
  };
  advance(0, 1);
  const top = m.rows.slice(60, 72);
  advance(0, 60);
  assert.equal(m.gait, 'idle');
  assert.notDeepEqual(m.rows.slice(60, 72), top);
  const dirt = m.outfit.dress[42] & 255;
  advance(1.7, 60);
  assert.equal(m.gait, 'walk');
  const start = m.phase;
  advance(1.75, 60);
  assert.ok(Math.abs(m.phase - start) < 0.001);
  advance(4, 60);
  assert.equal(m.gait, 'trot');
  advance(11, 100);
  assert.match(m.gait, /^gallop/);
  assert.ok((m.outfit.dress[42] & 255) > dirt);
  v.velocity[1] = 3;
  v.position[1] = 0.82;
  advance(10, 10);
  assert.ok(m.air > 0.9);
  v.velocity[1] = 0;
  v.position[1] = 0;
  advance(2.1, 60);
  advance(0, 40);
  v.health = 80;
  advance(0, 30);
  assert.equal(m.gait, 'rear');
  assert.equal(m.outfit.dress[62] & 1, 1);
  v.health = 0;
  advance(0, 120);
  assert.match(m.gait, /^death/);
  const pose = m.rows.slice();
  advance(0, 60);
  assert.deepEqual(m.rows, pose);
});
test('local prediction is used once, remote ids interpolate in any order, seats follow bone 30', (t) => {
  if (!data) return t.skip();
  const a = horse(0),
    b = horse(91),
    prev = horse(91);
  a.position = [15, 1, -7];
  a.rotation = [0, Math.sin(0.47), 0, Math.cos(0.47)];
  a.occupants = [2];
  b.position = [30, 0, -20];
  prev.position = [26, 0, -22];
  b.occupants = [3];
  const snapshot = {
    vehicles: [a, b],
    players: [
      { id: 2, vehicle: null },
      { id: 3, vehicle: 91 },
    ],
  };
  const env = {
    ...ctx,
    snapshot,
    previous: { vehicles: [prev, a] },
    transport: { playerId: 2 },
    local: { state: { vehicle: 0 } },
  } as unknown as ClientContext;
  let count = 0,
    released = 0;
  const c = {
    alloc: () => count++,
    release: () => released++,
    solid: { capacity: 300000, written: 0, add: () => true },
    cards: { add: () => true },
    shadow: { add: () => true },
    setBones: () => {},
    redress: () => {},
  } as unknown as Crowd;
  const mounts = new Mounts(data, c, undefined, {} as Support);
  const source = structuredClone(snapshot);
  mounts.update(env, 1 / 60, 1, snapshot.vehicles);
  assert.deepEqual(mounts.byId.get(0)!.position, a.position);
  assert.deepEqual(mounts.byId.get(91)!.position, [28, 0, -21]);
  const bodies = new Map<number, { group: Object3D; mount: Object3D }>();
  for (const [id, horse] of mounts.byId) {
    const group = new Object3D();
    group.position.set(0, 1.5, 0.06).applyQuaternion(horse.rotation).add(new Vector3().fromArray(horse.position));
    group.quaternion.copy(horse.rotation);
    bodies.set(id === 0 ? 2 : 3, { group, mount: group.clone() });
  }
  mounts.riders(env, bodies);
  for (const [id, horse] of mounts.byId) {
    const actor = bodies.get(id === 0 ? 2 : 3)!;
    assert.ok(actor.group.position.distanceTo(actor.mount.position) < 1e-6);
    const p = horse.rest[30],
      dst = horse.rows;
    for (let k = 0; k < 3; k++) {
      const o = 30 * 12 + k * 4;
      const expected = dst[o] * p.x + dst[o + 1] * p.y + dst[o + 2] * p.z + dst[o + 3];
      assert.ok(Math.abs(actor.group.position.getComponent(k) - expected) < 1e-5);
    }
  }
  assert.deepEqual(snapshot, source);
  mounts.update(env, 1 / 60, 2, [b]);
  assert.equal(released, 1);
  mounts.reset();
  assert.equal(mounts.byId.size, 0);
  assert.equal(released, 2);
});
test('mission 4 releases its five horses, preserving the squire and dismounting the Champion', () => {
  const game = new Game({ mission: stadium.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: stadium });
  const begin = (id: string) => game.runtime.begin(stadium.objectives.findIndex((o) => o.id === id));
  begin('Ride the lists');
  begin('Take his pennant');
  const v = game.s.army.view;
  const champion = v.unit.indexOf(16);
  assert.ok(lookOf(16, stadiumLook(v, champion)).mount);
  begin('Open the horse line');
  assert.equal(lookOf(16, stadiumLook(v, champion)).mount, null);
  const goal = stadium.objectives.find((o) => o.id === 'Open the horse line')!;
  for (const trigger of goal.triggers ?? [])
    if ('after' in trigger && trigger.after === 25) for (const action of trigger.actions) game.runtime.act(action);
  function check() {
    let total = 0,
      squires = 0;
    const remote = { ...v, pose: undefined };
    for (let i = 0; i < v.count; i++) {
      assert.equal(stadiumLoose(remote, i), stadiumLoose(v, i));
      if (stadiumLoose(v, i)) total++;
      else if (v.unit[i] === 7) squires++;
    }
    assert.equal(total, 5);
    assert.equal(squires, 1);
  }
  check();
  begin('Part the stampede');
  check();
});
test('driving prediction steers the mounted pose across the yaw seam and through reversals', async (t) => {
  if (!data) return t.skip();
  const { DrivePredictor } = await import('../../core/predict.ts');
  const drive = new DrivePredictor({ groundHeight: () => 0 }),
    v = horse(12),
    m = new MountHorse(data, 1234);
  v.occupants = [0];
  drive.answer(v, 0);
  let seq = 0;
  const step = (x: number, y: number) => {
    drive.step({ seq: ++seq, moveX: x, moveY: y, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
    const state = drive.show(1 / 30, 0.42)!;
    m.vehicle(state, state, 0.13, 1 / 30, seq, ctx);
    assert.deepEqual(m.position, state.position);
    assert.ok(m.rows.every(Number.isFinite));
    return state;
  };
  for (let i = 0; i < 10; i++) step(0, 0.62);
  assert.equal(m.gait, 'walk');
  for (let i = 0; i < 30; i++) step(0, 1);
  assert.match(m.gait, /^gallop/);
  for (let i = 0; i < 130; i++) {
    step(1, 1);
    if (i > 10) assert.ok(m.turn < -0.3);
  }
  for (let i = 0; i < 50; i++) step(0, -1);
  const phase = m.phase;
  assert.ok(step(0, -1).driveSpeed! < 0);
  assert.ok((m.phase - phase + 1) % 1 > 0.9);
});
test('WebGL retains the previous mounted pose per id, including first draw after a gap', (t) => {
  if (!data) return t.skip();
  const v = horse(1),
    h = new MountHorse(data, 19);
  let captured: Float32Array | undefined;
  const gl = {
    addHorse(_ctx: unknown, _outfit: unknown, current: Float32Array, previous: Float32Array) {
      assert.deepEqual(previous, captured ?? current);
      captured = current.slice();
      return true;
    },
  } as unknown as import('./webgl.ts').TextureCrowd;
  for (const frame of [1, 2, 3, 7, 8]) {
    v.position[2] -= 0.18;
    v.driveSpeed = 10.8;
    if (frame === 7) captured = undefined;
    h.vehicle(v, v, 1, 1 / 60, frame, ctx);
    h.draw(undefined, gl, ctx, {} as Support);
  }
});
test('without a character pack a horse vehicle uses the existing procedural animal', async () => {
  const { backup } = await import('./standin.ts'),
    { prepareBeasts } = await import('./beasts.ts');
  const motion = backup();
  prepareBeasts(motion);
  let count = 0;
  const support = {
    horseFallback(_ctx: ClientContext, h: MountHorse) {
      count++;
      assert.equal(h.speed, 3);
      assert.equal(h.outfit.look.mount?.barding, 'none');
    },
  } as unknown as Support;
  const mounts = new Mounts(motion, undefined, undefined, support);
  const v = horse();
  v.driveSpeed = 3;
  mounts.update(ctx, 1 / 60, 1, [v]);
  assert.equal(count, 1);
});
