import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { DeathMotion, type Fatal, type Strike } from './impact.ts';
import { Falls } from './falls.ts';
import { onFallContact, panelContact } from './land.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { Man, pose, death } from './march.ts';
import { lookOf } from '../../../shared/look.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';
import type { WeaponId, Vec3 } from '../../../shared/types.ts';
import type { Crowd } from './crowd.ts';
import type { ClientContext } from '../../core/context.ts';
const data = backup(),
  dt = 1 / 60;
const ctx = (wetness = 0) =>
  ({ camera: new PerspectiveCamera(), world: { groundHeight: () => 0 }, environment: { wetness } }) as unknown as ClientContext;
function crowd(near = 60) {
  return {
    data,
    budget: { near },
    commands: new Uint32Array(36),
    setBones: (_slot: number, rows: Float32Array) => assert.ok(rows.every(Number.isFinite)),
    redress() {},
    solid: {
      add() {
        return true;
      },
    },
    alloc() {
      return -1;
    },
  } as unknown as Crowd;
}
function soldier(id = 1) {
  const m = new Man(data, dressUp(data, lookOf('levy', 33)), id, 0, 33);
  m.position = [0, 0, -5];
  m.yaw = Math.PI;
  m.slot = id;
  m.distance = 5;
  return m;
}
function fire(m: Man, c: ClientContext, weapon: WeaponId = 'pumpShotgun', part: Strike['part'] = 'torso', seed = 4) {
  const impulse: Vec3 = [0, 0, -WEAPON_STATS[weapon].knockback];
  const contact: Strike = {
    type: 'soldierHit',
    part,
    armor: 'none',
    position: [part === 'arm' ? 0.26 : 0, 1.23, m.position[2]],
    impulse,
    soldier: m.id,
  };
  const e: Fatal = {
    type: 'soldierDeath',
    impulse,
    cause: 'bullet',
    soldier: m.id,
    look: m.seed,
    yaw: m.yaw,
    unit: 'levy',
    position: m.position,
  };
  return (m.dying = new DeathMotion(m, e, c, contact, {
    type: 'shot',
    shooter: 0,
    weapon,
    origin: [0, 1.5, 0],
    direction: [0, 0, -1],
    seed,
  }));
}
function solve(m: Man, c: ClientContext, motion: DeathMotion) {
  const renderer = crowd(),
    f = new Falls(renderer);
  f.start(m, renderer, 0, motion);
  m.alive = false;
  for (let k = 0; k < 450 && !m.frozen; k++) f.update(dt, c, renderer);
  assert.ok(m.frozen);
  return m.chest;
}
test('range, armour, struck joint and charge velocity select different launch profiles', () => {
  const c = ctx(),
    m = soldier(),
    close = fire(m, c);
  m.position[2] = -20;
  const far = fire(m, c);
  assert.ok(close.vy > far.vy && Math.abs(close.vz) > Math.abs(far.vz));
  m.position[2] = -5;
  assert.ok(fire(m, c, 'fiftyCal').vz < close.vz);
  assert.ok(fire(m, c, 'pistol').delay > 0.4);
  assert.equal(fire(m, c, 'pistol', 'head').delay, 0);
  assert.ok(fire(m, c, 'pistol', 'leg').vz > 0);
  assert.ok(Math.abs(fire(m, c, 'carbine', 'arm').spin) > 5);
  m.vz = 4.75;
  const running = fire(m, c, 'pistol');
  assert.ok(running.vz > 3);
  const end = solve(m, c, running);
  assert.ok(end[2] > -3.25 && end[2] < -1.65);
  m.unit = 5;
  m.vz = 0;
  assert.ok(Math.abs(fire(m, c).vz) < Math.abs(close.vz));
});
test('a near shotgun throws the body, wet ground lengthens the slide, gear contacts stay local', () => {
  const c = ctx(),
    sounds = new Set<string>(),
    off = onFallContact(c, (k) => sounds.add(k));
  const m = soldier();
  m.outfit.heldAt = 0;
  m.outfit.shieldAt = 1;
  const dry = solve(m, c, fire(m, c))[2];
  off();
  assert.ok(dry < -6.5 && dry > -8.2);
  assert.ok(sounds.has('shield') && sounds.has('weapon'));
  const wet = ctx(1),
    w = soldier();
  assert.ok(solve(w, wet, fire(w, wet))[2] < dry);
});
test('a blast fans outwards, with stronger lift at its centre', () => {
  const c = ctx(),
    m = soldier();
  function blast(x: number) {
    m.position[0] = x;
    return new DeathMotion(
      m,
      { type: 'soldierDeath', impulse: [0, 3, 4], cause: 'blast', soldier: 1, look: 1, yaw: 0, unit: 'levy', position: m.position },
      c,
      undefined,
      undefined,
      { type: 'explosion', kind: 'grenade', radius: 6, position: [0, 1, -5], seed: 4 }
    );
  }
  const a = blast(-0.5),
    b = blast(4);
  assert.ok(a.vx < 0 && b.vx > 0 && a.vy > b.vy && Math.abs(a.pitch) > Math.abs(b.pitch));
});
test('closest deaths occupy a bounded pool and the remaining prepared motion reaches rest', () => {
  for (const [near, limit] of [
    [60, 6],
    [120, 10],
    [220, 16],
  ]) {
    const c = ctx(),
      renderer = crowd(near),
      f = new Falls(renderer);
    const men = Array.from({ length: 21 }, (_, i) => {
      const m = soldier(i + 1);
      m.distance = 21 - i;
      fire(m, c);
      f.queue(m);
      return m;
    });
    f.launch(renderer, 0);
    assert.equal(men.filter((m) => m.physics).length, limit);
    assert.ok(men.every((m) => m.physics === m.distance <= limit));
    const m = men[0];
    m.alive = false;
    m.anim = death;
    m.fall = m.dying!.clip;
    for (let frame = 0; frame < 240 && !m.frozen; frame++) {
      m.dying!.animate(m, dt, c);
      pose(renderer, m, 0, c, dt, frame * dt, frame === 0, false, 0);
    }
    assert.ok(m.frozen && m.position[2] < -6);
    assert.equal(renderer.commands[21], 1);
    f.reset();
  }
});
test('one in eight eligible distant hits lingers, a nearby player cancels the reach', () => {
  const c = ctx(),
    m = soldier();
  m.position[2] = -20;
  m.distance = 20;
  const count = () => Array.from({ length: 64 }, (_, i) => fire(m, c, 'pistol', 'torso', i)).filter((d) => d.linger).length;
  assert.equal(count(), 8);
  c.snapshot = { players: [{ position: [0, 0, -19] }] } as unknown as ClientContext['snapshot'];
  assert.equal(count(), 0);
});
test('a rail catches a joint until broken, and the floor can fall away beneath a running body', () => {
  let active = true;
  const panel = { kind: 'wall', center: [0, 1, 0], half: [2, 0.15, 0.08] };
  const world = {
    boxes: [{ panel, minY: 0.85, maxY: 1.15, c: 1, s: 0, cp: 1, sp: 0 }],
    underfoot: () => [0],
    active: () => active,
    waterHeight: () => -1.5,
  };
  const c = ctx();
  c.level = { world } as unknown as ClientContext['level'];
  const a = new Vector3(0, 1, 0.11),
    old = new Vector3(0, 1, 0.19);
  panelContact(c, a, old, 0.09);
  assert.ok(a.z >= 0.17 - 0.0001);
  active = false;
  a.z = 0.11;
  panelContact(c, a, old, 0.09);
  assert.equal(a.z, 0.11);
  let count = 0;
  onFallContact(c, (k) => {
    if (k === 'splash') count++;
  });
  c.world.floorBelow = (_x, z) => (z < -5.5 ? -3 : 0);
  const m = soldier();
  solve(m, c, fire(m, c));
  assert.equal(count, 1);
  assert.ok(m.chest[1] < -1);
});

test('the shared collision grid supports stair treads and a broken roof drops an active fall to the floor below', async () => {
  const { World } = await import('../../../sim/world.ts');
  const panel = (kind: 'stair' | 'roof' | 'floor', centre: Vec3, half: Vec3) => ({
    kind,
    center: centre,
    half,
    yaw: 0,
    pitch: 0,
    storey: 1,
    surface: 'concrete' as const,
    build: 'slab' as const,
    health: 100,
    mass: 60,
    supports: [],
    need: 0,
    outline: null,
    opening: null,
  });
  const world = new World([
    {
      id: 1,
      hero: false,
      name: null,
      enterable: true,
      min: [-10, 0, -20],
      max: [10, 6, 0],
      panels: [
        panel('floor', [0, 0.95, -8], [10, 0.05, 8]),
        panel('roof', [0, 4.95, -8], [10, 0.05, 8]),
        panel('stair', [3, 1.2, -5], [0.8, 0.1, 0.4]),
        panel('stair', [3, 1.5, -5.8], [0.8, 0.1, 0.4]),
      ],
    },
  ]);
  const c = ctx();
  c.level = { world } as unknown as ClientContext['level'];
  c.world.floorBelow = (x, z, y) => world.groundHeight(x, z, y);
  assert.ok(Math.abs(c.world.floorBelow(3, -5, 2) - 1.3) < 0.01);
  assert.ok(Math.abs(c.world.floorBelow(3, -5.8, 2) - 1.6) < 0.01);
  const m = soldier();
  m.position[1] = 5;
  const renderer = crowd(),
    falls = new Falls(renderer);
  falls.start(m, renderer, 0, fire(m, c));
  m.alive = false;
  for (let i = 0; i < 55; i++) falls.update(dt, c, renderer);
  assert.ok(m.chest[1] > 5);
  world.hp[1] = 0;
  for (let i = 0; i < 240 && !m.frozen; i++) falls.update(dt, c, renderer);
  assert.ok(m.frozen && m.chest[1] > 1 && m.chest[1] < 1.6);
});

test('all three shotguns retain the close launch and lose shove, lift and rotation at 20 m', () => {
  const c = ctx();
  for (const gun of ['pumpShotgun', 'doubleBarrel', 'autoShotgun'] as const) {
    const m = soldier();
    const close = fire(m, c, gun);
    m.position[2] = -8;
    const edge = fire(m, c, gun);
    m.position[2] = -14;
    const middle = fire(m, c, gun);
    m.position[2] = -20;
    const far = fire(m, c, gun);
    assert.equal(close.vz, edge.vz);
    assert.ok(close.vz < middle.vz && middle.vz < far.vz);
    assert.ok(far.vy < close.vy * 0.1 && far.pitch < close.pitch * 0.3);
    assert.notEqual(far.clip, 'death_thrown');
    assert.ok(Math.abs(solve(m, c, far)[2] + 20) < 1.1);
  }
});

test('the same belt-fed charge yields repeatable prone, side and back poses, with support from other bodies', () => {
  const c = ctx(),
    clips = new Set<string>(),
    headFalls = new Set<string>();
  const renderer = crowd(),
    falls = new Falls(renderer);
  for (let i = 0; i < 30; i++) {
    const m = soldier(i + 1);
    m.vz = 4.25;
    const launch = fire(m, c, 'beltFed');
    clips.add(launch.clip);
    assert.equal(launch.clip, fire(m, c, 'beltFed').clip);
    assert.ok(launch.vz > 0);
    if (launch.clip === 'death_side') assert.ok(Math.abs(launch.roll) > 3);
    const direct = fire(m, c, 'beltFed', 'head');
    assert.equal(direct.delay, 0);
    headFalls.add(direct.clip);
  }
  assert.deepEqual(clips, new Set(['death_side', 'death_knees', 'death_back']));
  assert.deepEqual(headFalls, clips);
  const a = soldier(),
    b = soldier(2);
  fire(a, c, 'beltFed');
  fire(b, c, 'beltFed');
  falls.rest(a);
  for (let i = 0; i < 18; i++) falls.support(b, dt);
  assert.ok(b.dying!.support > 0.18 && b.dying!.support <= 0.21);
  falls.reset();
  for (let i = 0; i < 18; i++) falls.support(b, dt);
  assert.ok(b.dying!.support < 0.01);
});

test('a body on moving ground follows its place in the simulation, stays above the floor and goes with it', () => {
  let floor = 6;
  const c = { ...ctx(), world: { groundHeight: () => floor }, level: { world: { course: {}, waterHeight: () => -Infinity, panelsNear: () => [] } } } as unknown as ClientContext;
  const still = { ...c, level: { world: { waterHeight: () => -Infinity, panelsNear: () => [] } } } as unknown as ClientContext;
  for (const [place, moves] of [
    [c, true],
    [still, false],
  ] as const) {
    floor = 6;
    const sent: { y: number; both: boolean }[] = [],
      renderer = { ...crowd(), setBones: (_: number, rows: Float32Array, both: boolean) => sent.push({ y: rows[7], both }) } as unknown as Crowd,
      falls = new Falls(renderer),
      m = soldier();
    m.position = [0, 6, -5];
    falls.start(m, renderer, 0, fire(m, place));
    m.alive = false;
    for (let i = 0; i < 450 && !m.frozen; i++) falls.update(dt, place, renderer);
    assert.ok(m.frozen && m.chest[1] > 6);
    const lay = [...m.chest];
    const frame = (x: number, y: number) => {
      m.position = [x, y, -5];
      falls.ride(m, place);
      falls.update(dt, place, renderer);
    };
    frame(0, 6);
    sent.length = 0;
    frame(0, 6);
    assert.equal(sent.length, 0, 'nothing is sent while the ground stands still');
    floor = 2;
    frame(0.5, 4);
    frame(1, 2);
    frame(1, 2);
    if (!moves) {
      assert.deepEqual([...m.chest], lay);
      assert.equal(sent.length, 0);
      continue;
    }
    assert.ok(Math.abs(m.chest[0] - lay[0] - 1) < 1e-4 && Math.abs(m.chest[1] - lay[1] + 4) < 1e-4);
    // Old and new place differ while he moves, for the motion blur. Afterwards both halves hold the last one.
    assert.deepEqual(sent.map((s) => s.both), [false, false, true]);
    assert.ok(Math.abs(sent[0].y - sent[1].y - 2) < 1e-4 && sent[1].y === sent[2].y);
    assert.ok(!m.ride!.gone);
    // The simulation caught up with a body that had already dropped. It must not sink into the ground.
    m.position = [1, 1.2, -5];
    floor = 1.2;
    m.chest[1] = 1.4;
    falls.ride(m, place);
    assert.ok(m.chest[1] >= 1.29);
    frame(1, -900);
    assert.ok(m.ride!.gone);
  }
});
test('a prepared pose at rest is worked out again where the ground has taken it', () => {
  const c = { ...ctx(), level: { world: { course: {} } } } as unknown as ClientContext,
    renderer = crowd(),
    falls = new Falls(renderer),
    m = soldier();
  const motion = fire(m, c);
  motion.sleeping = true;
  [motion.x, motion.y, motion.z] = [0.4, 5, -5.6];
  m.alive = false;
  m.frozen = true;
  m.position = [0, 5, -5];
  falls.ride(m, c);
  m.position = [0, 5, -5];
  falls.ride(m, c);
  assert.ok(m.frozen);
  m.position = [0.2, 3, -5];
  falls.ride(m, c);
  assert.ok(!m.frozen && Math.abs(motion.x - 0.6) < 1e-6 && Math.abs(motion.y - 3) < 1e-6);
});

test('a bullet lifts nobody: one foot stays within 12 centimetres of the ground until his hips come down, 25 with the heaviest gun', () => {
  const rows: string[] = [], c = ctx();
  for (const gun of ['huntingRifle', 'battleRifle', 'leverAction', 'fiftyCal', 'pumpShotgun', 'doubleBarrel', 'beltFed', 'carbine'] as const)
    for (const unit of ['levy', 'knight'] as const)
      for (const pace of [0, 4.2])
        for (const part of ['torso', 'arm', 'head'] as const)
          for (const seed of [4, 9, 23]) {
            const m = soldier(seed), renderer = crowd(), falls = new Falls(renderer);
            m.outfit = dressUp(data, lookOf(unit, 33));
            m.vz = pace;
            falls.start(m, renderer, 0, fire(m, c, gun, part, seed));
            m.alive = false;
            const { p, start } = (falls as unknown as { pool: { man?: Man; p: Vector3[]; start: Vector3[] }[] }).pool.find((b) => b.man === m)!, sole = Math.min(start[22].y, start[26].y), hips = p[0].y;
            let up = 0;
            for (let k = 0; k < 60 && p[0].y > hips * 0.6; k++) { falls.update(dt, c, renderer); up = Math.max(up, Math.min(p[22].y, p[26].y) - sole); }
            if (up > (gun === 'fiftyCal' ? 0.25 : 0.12)) rows.push(`${gun} ${unit} ${pace} ${part} ${seed}: ${(up * 100).toFixed(0)} cm`);
          }
  assert.deepEqual(rows, []);
});
