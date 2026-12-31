import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { DeathMotion, type Fatal, type Strike } from './impact.ts';
import { Falls, strayed } from './falls.ts';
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
/** A road at 6 m, and from `edge` on a deck at the same height that may move: what the game's course is asked, and nothing else. */
function deck(edge = 5) {
  const at = { deck: [0, 6, 0] as Vec3, moving: false, gone: false, now: 0 }, was = new Map<number, Vec3>([[0, [0, 6, 0]]]);
  const on = (x: number) => x > edge + at.deck[0] && !at.gone, top = (x: number, max = Infinity) => (on(x) && at.deck[1] <= max ? at.deck[1] : x > edge ? 2 : 6);
  const course = { get now() { return at.now; }, under: (p: Vec3) => (on(p[0]) ? 0 : -1), moving: () => at.moving, carry: (_: number, p: Vec3, now: number, since: number) => { const a = was.get(since)!, b = was.get(now)!; for (let k = 0; k < 3; k++) p[k] += b[k] - a[k]; return true; } };
  const world = { groundHeight: (x: number, _z: number, max = Infinity) => top(x, max), floorBelow: (x: number, _z: number, max: number) => top(x, max) };
  const c = { ...ctx(), world, level: { world: { course, waterHeight: () => -Infinity, panelsNear: () => [] } } } as unknown as ClientContext;
  return { at, c, tick(x = 0, y = 0) { at.deck = [at.deck[0] + x, at.deck[1] + y, 0]; was.set(++at.now, [...at.deck]); } };
}
/** His body lies at x, `over` metres above the floor, and the game has him at 0. */
function dead(falls: Falls, c: ClientContext, x: number, over = 0.2, bones = true) {
  const m = soldier(); m.alive = false; m.position = [0, 6, 0]; m.frozen = true;
  if (bones) { m.chest = [x, 6 + over, 0]; m.ride = { bones: new Float32Array(12), moving: false, gone: false }; } else { fire(m, c); m.dying!.sleeping = true; [m.dying!.x, m.dying!.y, m.dying!.z] = [x, 6 + over, 0]; }
  falls.ride(m, c); return { m, at: () => (bones ? m.chest[0] : m.dying!.x), high: () => (bones ? m.chest[1] : m.dying!.y), goes(to: number, y = 6) { m.position = [to, y, 0]; falls.ride(m, c, 1 / 30); } };
}
test('a truck threw him off: he stays where he lies, and does not fly along beside it', () => {
  for (const bones of [true, false]) for (const [x, over] of [[-10, 0.2], [-10, 0.9], [10, 0.2]] as const) {
    const { c } = deck(), a = dead(new Falls(crowd()), c, x, over, bones); for (let t = 0.5; t < 80; t += 0.5) a.goes(t, 6 + t / 20);
    assert.ok(a.at() === x && Math.abs(a.high() - 6 - over) < 1e-9, `at ${x}, ${over} m over the floor: he lies on the road or on others, the truck drives on without him`);
  }
  const { c } = deck(), a = dead(new Falls(crowd()), c, 1); a.goes(3); assert.equal(a.at(), 4, 'close to where the game has him nothing changes: he rides on the truck');
});
test('apart from the truck he goes with the deck he lies on, up and down, and never with the truck', () => {
  for (const bones of [true, false]) {
    const d = deck(), a = dead(new Falls(crowd()), d.c, 10, 0.2, bones); d.at.moving = true; a.goes(3);
    for (let k = 0; k < 30; k++) { d.tick(0.02, k < 10 ? 0.01 : -0.1); a.goes(3 + k); }
    assert.ok(Math.abs(a.at() - 10.6) < 1e-6 && Math.abs(a.high() - d.at.deck[1] - 0.2) < 1e-6, `${a.at().toFixed(2)} ${a.high().toFixed(2)}`);
  }
});
test('apart from the truck he falls when nothing is under him any more, and whom the game carries does not', () => {
  const d = deck(), falls = new Falls(crowd()), far = dead(falls, d.c, 10), piled = dead(falls, d.c, 9, 0.9), rides = dead(falls, d.c, 1), all = [far, piled, rides];
  const go = (n: number) => { for (let k = 0; k < n; k++) { d.tick(); for (const a of all) a.goes(1); } };
  go(30); assert.deepEqual(all.map((a) => +a.high().toFixed(3)), [6.2, 6.9, 6.2]);
  d.at.gone = true; go(3); d.at.gone = false; go(3); assert.ok(Math.abs(far.high() - 6.2) < 1e-9, 'three pictures without a floor are none');
  d.at.gone = true; let last = far.high(), most = 0; for (let k = 0; k < 45; k++) { go(1); assert.ok(far.high() <= last, 'he only goes down'); most = Math.max(most, last - far.high()); last = far.high(); }
  assert.ok(Math.abs(last - 2.2) < 0.01 && most < 0.35 && Math.abs(piled.high() - 2.9) < 0.01, `he lies at ${last.toFixed(2)}, at most ${most.toFixed(2)} m in a picture`); assert.equal(rides.high(), 6.2);
});
test('the dead ride on the bridge of mission 2, the board of mission 6 and the garage of mission 11, and stay on the ground beside them', async () => {
  const { Course } = await import('../../../shared/course.ts'), all = [
    ['span', (await import('../../../../content/missions/02-toll-road/flyover.ts')).course],
    ['board', (await import('../../../../content/missions/06-home-court/board.ts')).course],
    ['bed', (await import('../../../../content/missions/11-last-mile/garage.ts')).garage]] as const;
  for (const [id, def] of all) {
    const course = new Course(def), i = course.piece(id); for (let k = i; ; k = course.piece(def.pieces![k].on!)) { course.state.starts[k] = 1; if (def.pieces![k].on === undefined) break; }
    const c = { ...ctx(), world: { groundHeight: (x: number, z: number, max = Infinity) => Math.max(-100, course.top(x, z, max)), floorBelow: (x: number, z: number, max: number) => Math.max(-100, course.top(x, z, max)) }, level: { world: { course } } } as unknown as ClientContext;
    const m = soldier(); m.alive = false; m.frozen = true; m.ride = { bones: new Float32Array(12), moving: false, gone: false };
    let on = 0, off = 0, apart = 0;
    for (let tick = 2; tick < 1200 && on < 40; tick++) {
      course.now = tick; if (!course.moving(i)) continue;
      const [x0, z0, x1, z1] = course.bounds(i);
      for (const [u, v] of [[0.5, 0.5], [0.3, 0.6], [0.7, 0.4], [0.5, 0.8]]) {
        const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v, y = course.top(x, z, Infinity); if (course.under([x, y, z], tick) !== i) continue;
        m.position = [x, y, z]; m.chest = [x, y + 0.2, z]; assert.ok(!strayed(m, c), `${id}: he must go with it at tick ${tick}`); on++;
        m.chest = [x, -99.8, z]; m.position = [x + 6, y, z]; if (y > -90) { assert.ok(strayed(m, c), `${id}: on the ground below he stays, tick ${tick}`); off++; }
        // The game has him far away on the truck, and he lies on the piece: it takes him along by itself, within a millimetre of where its own frame says.
        const falls = new Falls(crowd()), a = soldier(); a.alive = false; a.frozen = true; a.position = [x + 60, y + 9, z]; a.chest = [x, y + 0.2, z]; a.ride = { bones: new Float32Array(12), moving: false, gone: false };
        falls.ride(a, c, 1 / 30); a.position[0]++; falls.ride(a, c, 1 / 30); falls.ride(a, c, 1 / 30); const to: Vec3 = [x, y + 0.2, z]; course.now = tick + 1; course.carry(i, to, tick + 1, tick); a.position[0]++; falls.ride(a, c, 1 / 30); course.now = tick;
        assert.ok(Math.hypot(...to.map((q, k) => q - a.chest[k])) < 0.001, `${id}: his own floor carries him, tick ${tick}`); apart++;
      }
    }
    assert.ok(on >= 10 && off >= 10 && apart >= 10, `${id}: ${on} places on it, ${off} beside it, ${apart} apart from the truck`);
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
            if (up > (gun === 'fiftyCal' ? 0.25 : 0.13)) rows.push(`${gun} ${unit} ${pace} ${part} ${seed}: ${(up * 100).toFixed(0)} cm`);
          }
  assert.deepEqual(rows, []);
});

for (const edge of [false, true]) test('a resting body falls ' + (edge ? 'outside the edge of a bridge' : 'when the floor disappears under him'), () => {
  const course = { now: 0, under: () => -1, carry: () => false };
  let floor = edge ? 0 : 4;
  const c = { ...ctx(), world: { groundHeight: () => floor }, level: { world: { course } } } as unknown as ClientContext;
  const renderer = crowd(), falls = new Falls(renderer), m = soldier();
  const d = fire(m, c);
  m.alive = false;
  m.frozen = d.sleeping = true;
  m.position = [2, 4, -5];
  d.x = 0; d.y = 4; d.z = -5;
  falls.ride(m, c);
  floor = 0;
  let last = d.y;
  for (let i = 0; i < 120; i++) {
    course.now = Math.floor(i / 2);
    falls.ride(m, c);
    assert.ok(last >= d.y && last - d.y < 0.16, 'no snap');
    last = d.y;
  }
  assert.ok(d.y >= 0 && d.y < 0.01, 'still aloft at ' + d.y);
  assert.equal(m.position[1], 4);
});

test('a sleeping pose takes the speed of the deck on its last moving tick just once', () => {
  const course = {
    now: 0, under: () => course.now ? -1 : 0, moving: () => course.now === 1,
    speedAt: (_: number, _p: Vec3, tick: number) => [tick === 1 ? 3 : 0, 0, 0],
  };
  const c = { ...ctx(), world: { groundHeight: () => course.now ? 0 : 2 }, level: { world: { course } } } as unknown as ClientContext;
  const falls = new Falls(crowd()), m = soldier(), d = fire(m, c);
  m.alive = false;
  m.frozen = d.sleeping = true;
  m.position = [0, 2, -5];
  d.x = 0; d.y = 2; d.z = -5;
  for (let i = 0; i < 120; i++) {
    course.now = Math.floor(i / 2);
    falls.ride(m, c);
  }
  assert.ok(d.x > 1.8 && d.x < 2 && d.y === 0, 'land from two metres at 3 m/s, got ' + [d.x, d.y]);
});

test('a shallow drop clears his own pile entry and starts every joint where it stopped', () => {
  const course = { now: 0, under: () => -1 };
  let floor = 0.55, rows = new Float32Array(0);
  const c = { ...ctx(), world: { groundHeight: () => floor },
    level: { world: { course, waterHeight: () => -Infinity, panelsNear: () => [] } } } as unknown as ClientContext;
  const renderer = crowd(), falls = new Falls(renderer), m = soldier();
  renderer.setBones = (_slot, b) => { rows = b.slice(); };
  m.position = [0, floor, -5];
  falls.start(m, renderer, 0, fire(m, c));
  m.alive = false;
  for (let i = 0; i < 450 && !m.frozen; i++) falls.update(dt, c, renderer);
  assert.ok(m.frozen && m.ride?.bones && !m.dying!.sever);
  const first = rows.slice(), y = m.chest[1];
  falls.ride(m, c);
  floor = 0;
  while (++course.now < 16 && !m.physics) falls.ride(m, c);
  assert.ok(m.physics);
  falls.update(dt, c, renderer);
  assert.ok(rows.length && rows.every((x, i) => Math.abs(first[i] - x) < 0.004), 'no new impulse or rotation');
  for (let i = 0; i < 450 && !m.frozen; i++) falls.update(dt, c, renderer);
  assert.ok(m.frozen && m.chest[1] < y - 0.35, 'the old pile did not catch him');
});

test('six can rest on one flight, later casualties slide continuously to its own landing', async () => {
  const { World } = await import('../../../sim/world.ts');
  const { Stairs } = await import('./stairs.ts');
  const pitch = 0.48, end = 2.4 * Math.cos(pitch) + 0.1 * Math.sin(pitch);
  const base = { yaw: 0, storey: 1, surface: 'concrete' as const, build: 'slab' as const, health: 100,
    mass: 60, supports: [], need: 0, outline: null, opening: null };
  const world = new World([{ id: 1, hero: false, name: null, enterable: true, min: [-5, 0, -5], max: [5, 6, 5],
    panels: [
      { ...base, kind: 'floor', center: [0, 0.95, 0], half: [5, 0.05, 5], pitch: 0 },
      { ...base, kind: 'stair', center: [0, 1 + 2.4 * Math.sin(pitch) - 0.1 * Math.cos(pitch), 0], half: [1.3, 0.1, 2.4], pitch },
    ] }]);
  const c = ctx(), stairs = new Stairs(), m = soldier();
  c.level = { world } as unknown as ClientContext['level'];
  c.world.floorBelow = (x, z, y) => world.groundHeight(x, z, y);
  m.position = [0, world.groundHeight(0, -1.4), -1.4];
  assert.equal(stairs.spill(world, [0, 1, -1.4], 0), undefined, 'one on the floor below');
  for (let i = 0; i < 6; i++) assert.equal(stairs.spill(world, m.position, 0), undefined);
  const d = fire(m, c);
  d.vx = d.vy = d.vz = 0;
  d.descent = stairs.spill(world, m.position, 0.5);
  assert.ok(d.descent && d.descent.foot[2] > end && d.descent.foot[1] === 1);
  for (let i = 0; i < 360 && !d.sleeping; i++) {
    const z = d.z;
    d.animate(m, dt, c);
    assert.ok(d.z >= z && d.z - z < 0.06, 'a continuous slide');
    assert.ok(d.y >= world.groundHeight(d.x, d.z) - 0.001);
  }
  assert.ok(d.sleeping && d.z > end && d.z < end + 2 && d.y === 1, `stopped at ${d.z}, ${d.y}`);
  stairs.reset();
  assert.equal(stairs.spill(world, [0, world.groundHeight(0, 0), 0], 0.5), undefined);
});
test('on rubble no leg and no arm gets longer or shorter than it is, in no picture', () => {
  // Joint, and the next one down the limb. Both are read from the rows that go to the graphics chip.
  const limbs = [[6, 7], [7, 8], [8, 9], [13, 14], [14, 15], [15, 16], [0, 20], [20, 21], [21, 22], [0, 24], [24, 25], [25, 26]], bad: string[] = [];
  let worst = 0, under = 9;
  for (let n = 0; n < 24; n++) {
    const c = ctx(), m = soldier(n + 1), h = m.outfit.look.height;
    // Slabs that lie across each other: every third of a metre another height.
    const slabs = (x: number, z: number, max = Infinity) => { const y = Math.abs(Math.sin(Math.floor(x * 3 + n) * 12.9898 + Math.floor(z * 3) * 78.233) * 43758.5453) % 0.25; return y <= max ? y : 0; };
    c.world.groundHeight = slabs; c.world.floorBelow = slabs; m.position[1] = 0.35;
    const renderer = crowd(), f = new Falls(renderer), motion = fire(m, c, n % 3 ? 'carbine' : 'pumpShotgun', (['torso', 'leg', 'arm', 'head'] as const)[n % 4], n);
    renderer.setBones = (_slot, rows) => {
      for (const [a, b] of limbs) {
        const at = (i: number, p: Vector3) => { const o = i * 12; return new Vector3(rows[o] * p.x + rows[o + 1] * p.y + rows[o + 2] * p.z + rows[o + 3], rows[o + 4] * p.x + rows[o + 5] * p.y + rows[o + 6] * p.z + rows[o + 7], rows[o + 8] * p.x + rows[o + 9] * p.y + rows[o + 10] * p.z + rows[o + 11]); };
        // The knee as the thigh has it and as the shin has it: one place, or there is a gap.
        const gap = at(a, f.rig.rest[b]).distanceTo(at(b, f.rig.rest[b])) / h;
        worst = Math.max(worst, gap); if (gap > 0.02) bad.push(`${n}: ${a}-${b} ${(gap * 100).toFixed(1)} cm`);
      }
    };
    f.start(m, renderer, 0, motion); m.alive = false;
    let last: Float32Array | undefined; const each = renderer.setBones; renderer.setBones = (slot, rows, ...more) => { last = rows as Float32Array; each(slot, rows, ...more); };
    for (let k = 0; k < 450 && !m.frozen; k++) f.update(dt, c, renderer);
    // Where he has come to rest: how far the middle of a joint is under the slab it is over.
    for (const i of [0, 3, 4, 5, 8, 9, 15, 16, 21, 22, 25, 26]) { const o = i * 12, r = f.rig.rest[i], y = last![o + 4] * r.x + last![o + 5] * r.y + last![o + 6] * r.z + last![o + 7], x = last![o] * r.x + last![o + 1] * r.y + last![o + 2] * r.z + last![o + 3], z = last![o + 8] * r.x + last![o + 9] * r.y + last![o + 10] * r.z + last![o + 11]; under = Math.min(under, y - slabs(x, z, y + 0.25)); }
  }
  // These slabs have no sides, so a hand may slip down beside one. The old solver came to 19 cm.
  assert.ok(under > -0.15, `a joint lies ${under.toFixed(2)} m over the slab`);
  assert.deepEqual(bad.slice(0, 6), [], `${bad.length} times, at most ${(worst * 100).toFixed(1)} cm`);
});
