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
import { INDEX_PATH } from '../../../shared/city-load.ts';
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
  if (!data) return t.skip('No built army pack');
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
  assert.ok(m.rider.lean > 0.35 && m.rider.rise > 0.01);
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
  assert.ok(m.rider.lean > 0.55);
  assert.equal(m.outfit.dress[62] & 1, 1);
  v.health = 0;
  advance(0, 120);
  assert.match(m.gait, /^death/);
  const pose = m.rows.slice();
  advance(0, 60);
  assert.deepEqual(m.rows, pose);
});
test('local prediction is used once, remote ids interpolate in any order, seats follow bone 30', (t) => {
  if (!data) return t.skip('No built army pack');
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
      const expected = dst[o] * p.x + dst[o + 1] * (p.y + 0.135) + dst[o + 2] * p.z + dst[o + 3];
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
test('the Champion of mission 4 rides in and gets down', (t) => {
  const path = 'assets/built/' + INDEX_PATH;
  if (!existsSync(path)) return t.skip('The city is not built: tools/cloud/setup.sh');
  const cityIndex = JSON.parse(readFileSync(path, 'utf8'));
  const game = new Game({ mission: stadium.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: stadium, cityIndex });
  game.runtime.act({ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at: 'south', group: 'champion' } });
  const v = game.s.army.view,
    champion = v.unit.indexOf(16);
  assert.ok(lookOf(16, stadiumLook(v, champion)).mount);
  game.runtime.act({ boss: 'champion', role: 'foot' });
  assert.equal(lookOf(16, stadiumLook(v, champion)).mount, null);
});
test('driving prediction steers the mounted pose across the yaw seam and through reversals', async (t) => {
  if (!data) return t.skip('No built army pack');
  const { DrivePredictor } = await import('../../core/predict.ts');
  const drive = new DrivePredictor({ groundHeight: () => 0 }),
    v = horse(12),
    m = new MountHorse(data, 1234);
  v.occupants = [0];
  drive.answer(v, 0);
  let seq = 0;
  const step = (x: number, y: number, look = 0) => {
    drive.step({ seq: ++seq, moveX: x, moveY: y, yaw: look, pitch: 0, buttons: 0, weaponSlot: 0 });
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
  // Since 31 December a horse goes where its rider looks (shared/vehicle.ts, reined()): with his eyes held still it comes round once and then
  // goes straight on. He looks along with it here, as the view does, so it goes on turning as this test always wanted, right round.
  for (let i = 0, look = 0; i < 130; i++) {
    const r = step(1, 1, look).rotation;
    look = 2 * Math.atan2(r[1], r[3]);
    if (i > 10) assert.ok(m.turn < -0.3);
  }
  // It stopped from a gallop within 50 ticks, 4 m. Now it brakes with 7 m/s2, so from 13 m/s that is 56, and some more until it steps back.
  for (let i = 0; i < 70; i++) step(0, -1);
  const phase = m.phase;
  assert.ok(step(0, -1).driveSpeed! < 0);
  assert.ok((m.phase - phase + 1) % 1 > 0.9);
});
test('WebGL retains the previous mounted pose per id, including first draw after a gap', (t) => {
  if (!data) return t.skip('No built army pack');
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

test('refitted harness keeps its skin corrections inside the original packed slot at every detail level', async (t) => {
  const info = fixture();
  if (!info) return t.skip('No built army pack');
  const { gunzipSync } = await import('node:zlib');
  const { fitHorse } = await import('./tack.ts');
  const pack = JSON.parse(readFileSync(new URL('army.json', dir), 'utf8'));
  const raw = gunzipSync(readFileSync(new URL('army.bin.gz', dir)));
  info.range = pack.range;
  info.vertices = new Uint32Array(raw.buffer, raw.byteOffset, pack.vertexWords);
  info.indices = new Uint32Array(raw.buffer, raw.byteOffset + 4 * (pack.vertexWords + pack.morphWords), Math.ceil(pack.indexCount / 2));
  const tack = info.part.get('horse_tack')!,
    indices = new Uint16Array(info.indices.buffer, info.indices.byteOffset);
  const originals = tack.lods.map(([, n]) => n);
  fitHorse(info);
  const end = (tack.vertexBase + tack.vertexCount) * 6;
  let vertices = 0,
    lowest = end,
    highest = 0;
  for (const [level, [start, n]] of tack.lods.entries()) {
    assert.ok(n > 0 && n % 3 === 0 && n <= originals[level]);
    for (let i = start; i < start + n; i++) {
      const v = (tack.vertexBase + indices[i]) * 6;
      highest = Math.max(highest, v + 5);
      if (info.vertices[v + 5] >>> 31) {
        const at = info.vertices[v + 2];
        lowest = Math.min(at, lowest);
        assert.ok(at + 3 < end);
        vertices++;
      }
      let sum = 0;
      for (let k = 0; k < 32; k += 8) sum += (info.vertices[v + 4] >>> k) & 255;
      assert.equal(sum, 255);
    }
  }
  assert.ok(vertices > 1000 && lowest > highest);
});
test('both falls leave the cheek down and the front and hind hooves apart', async (t) => {
  const info = fixture();
  if (!info) return t.skip('No built army pack');
  const { settleHorses } = await import('./horse-fall.ts');
  settleHorses(info);
  for (const seed of [1, 2]) {
    const h = new MountHorse(info, seed),
      v = horse();
    v.health = 0;
    h.vehicle(v, v, 1, 1 / 60, 1, ctx);
    const joint = (b: number) => {
      const p = h.rest[b],
        point = new Vector3();
      for (let k = 0; k < 3; k++) {
        const o = 12 * b + 4 * k;
        point.setComponent(k, h.rows[o] * p.x + h.rows[o + 1] * p.y + h.rows[o + 2] * p.z + h.rows[o + 3]);
      }
      return point;
    };
    assert.ok(joint(5).y < 0.2 && joint(5).y > 0.12);
    // Mission 3: his spine lay 0.40 m up and only the widest point of the barrel touched the road, so one saw light under him.
    for (const b of [0, 1, 2, 3]) assert.ok(joint(b).y < 0.37, `joint ${b} of his back is ${joint(b).y.toFixed(3)} m up`);
    assert.ok(joint(10).distanceTo(joint(17)) > 0.45);
    assert.ok(joint(23).distanceTo(joint(27)) > 0.45);
    for (const b of [10, 17, 23, 27]) assert.ok(joint(b).y < 0.18 && joint(b).y > 0.06);
  }
});

test('the 52 and 76 bone riders keep heels planted, sleeves with arms and extra fingers on the reins', async () => {
  const { rest } = await import('./standin.ts'),
    { fitRider } = await import('./rider.ts'),
    { Matrix4 } = await import('three/webgpu');
  for (const count of [52, 76]) {
    const p = new Float32Array(3 * count),
      q = new Float32Array(4 * count),
      boneMatrices = new Float32Array(16 * count);
    p.set(rest);
    for (let i = 0; i < count; i++) {
      p[i * 3 + 1] -= 0.44;
      q[i * 4 + 3] = 1;
    }
    const group = new Object3D().add(Object.assign(new Object3D(), { skeleton: { boneMatrices } }));
    const body = { animator: { pose: { p, q } }, group, mount: new Object3D() };
    const pose = p.slice();
    for (const [rise, lean, open] of [
      [0, 0.1, 0],
      [0.052, 0.44, 0],
      [0, 1.05, 1],
    ]) {
      for (let i = 0; i < count; i++) new Matrix4().toArray(boneMatrices, i * 16);
      fitRider(body, rise, lean, false, open);
      assert.deepEqual(p, pose);
      const matrix = (i: number) => new Matrix4().fromArray(boneMatrices, 16 * i);
      const at = (i: number) => new Vector3().fromArray(p, 3 * i).applyMatrix4(matrix(i));
      assert.ok(at(21).z < at(22).z - 0.1);
      assert.ok(Math.abs(at(22).x + 0.43) < 1e-4 && Math.abs(at(22).y + 0.018) < 1e-4);
      assert.ok(matrix(48).equals(matrix(3)));
      assert.ok(matrix(46).equals(matrix(8)));
      if (count === 76) {
        for (let i = 52; i < 63; i++) assert.ok(matrix(i).equals(matrix(9)));
        for (let i = 64; i < 75; i++) assert.ok(matrix(i).equals(matrix(16)));
        assert.ok(matrix(63).equals(matrix(7)));
        assert.ok(matrix(75).equals(matrix(14)));
      }
    }
  }
});

test('a horse that throws its rider keeps its coat and armour when it becomes rideable', t => {
  if (!data) return t.skip('No built army pack');
  const v = horse(4), spare = horse(5);
  spare.position = [12, 0, 1];
  const was = { count: 1, id: [57], x: [0.25], y: [0], z: [0], look: [51], flags: [8], unit: [7] };
  const env = { ...ctx, level: { mission: { id: '15-open-gym' }, world: ctx.world }, previous: { soldiers: was, vehicles: [] },
    snapshot: { soldiers: { ...was, unit: [5], flags: [0] }, vehicles: [v, spare] } } as unknown as ClientContext;
  const mounts = new Mounts(data, undefined, undefined, { horseFallback() {} } as unknown as Support);
  mounts.update(env, 1 / 30, 1, [v, spare]);
  assert.deepEqual(mounts.byId.get(v.id)!.outfit.look.mount, lookOf('cavalry', 51).mount);
  assert.deepEqual(mounts.byId.get(spare.id)!.outfit.look.mount, new MountHorse(data, (Math.imul(spare.id + 7, 40503) ^ 0x916d) & 65535).outfit.look.mount);
});

test('the sergeant at the wash leaves the same brown mare with cloth barding', t => {
  if (!data) return t.skip('No built army pack');
  const v = horse(2);
  const was = { count: 1, id: [31], x: [0], y: [0], z: [0], look: [60], flags: [8], unit: [8] };
  const env = { ...ctx, level: { mission: { id: '03-dine-in' }, world: ctx.world }, previous: { soldiers: was, vehicles: [] },
    snapshot: { soldiers: { ...was, flags: [0], y: [1] }, vehicles: [v] } } as unknown as ClientContext;
  const mounts = new Mounts(data, undefined, undefined, { horseFallback() {} } as unknown as Support);
  mounts.update(env, 1 / 30, 1, [v]);
  assert.deepEqual(mounts.byId.get(v.id)!.outfit.look.mount, { coat: 0x5a4630, barding: 'cloth' });
});

test('a fallen mount lies on a pitched slab under another storey, on either flank', async t => {
  const info = fixture();
  if (!info) return t.skip('No built army pack');
  const { settleHorses } = await import('./horse-fall.ts');
  settleHorses(info);
  const top = (x: number, z: number) => 5.7 + 0.48 * x - 0.36 * z;
  const context = { ...ctx, world: { groundHeight: () => 12, floorBelow: top } } as unknown as ClientContext;
  for (const seed of [1, 2]) for (let i = 0; i < 8; i++) {
    const h = new MountHorse(info, seed), v = horse();
    v.rotation = [0, Math.sin(i * Math.PI / 8), 0, Math.cos(i * Math.PI / 8)];
    v.position[1] = 5.7;
    v.health = 0;
    h.vehicle(v, v, 1, 1 / 60, 1, context);
    for (let b = 0; b < 28; b++) {
      const p = h.rest[b];
      const [x, y, z] = [0, 1, 2].map(k => {
        const o = 12 * b + 4 * k;
        return h.rows[o] * p.x + h.rows[o + 1] * p.y + h.rows[o + 2] * p.z + h.rows[o + 3];
      });
      assert.ok(y >= top(x, z) - 0.05, `joint ${b} is ${top(x,z) - y} m down`);
    }
  }
});
