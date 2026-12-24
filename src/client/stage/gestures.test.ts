import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { existsSync, readFileSync } from 'node:fs';
import { FIRST_MORE, MORE, Things, armed, gestured, names } from './gestures.ts';
import * as kit from './kit.ts';
import { CrowdPose } from '../characters/army/index.ts';
import { FIRST_LIFE, LIFE, Man, pose } from '../characters/army/march.ts';
import { Rig } from '../characters/army/rig.ts';
import { backup } from '../characters/army/standin.ts';
import { dressUp } from '../characters/army/outfit.ts';
import { lookOf } from '../../shared/look.ts';
import { GESTURES, shownAs, slowness } from '../../sim/gesture.ts';
import type { ClientContext } from '../core/context.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Clip } from '../characters/army/data.ts';
import { Mind } from './folk/mind.ts';
import type { Motion, Who } from './folk/data.ts';

test('the numbers the simulation sends mean the same movement here', () => {
  for (const g of GESTURES) assert.equal(shownAs(g), CrowdPose[g], g);
  assert.equal(FIRST_MORE, FIRST_LIFE + LIFE.length);
  assert.deepEqual(names.map((n) => MORE[n]), names.map((_, i) => FIRST_MORE + i), 'one after the other');
});

test('getting up takes as long in the simulation as in the clips', () => {
  const source = readFileSync(new URL('../../../tools/characters/army/gestures.py', import.meta.url), 'utf8'),
    up = Object.fromEntries([...source.match(/^UP = dict\((.*)\)$/m)![1].matchAll(/(\w+)=(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  const ticks = (g: (typeof GESTURES)[number]) => slowness(g)[0] - (g === 'sleep' || g === 'nap' ? 45 : 4);
  assert.equal(ticks('tray'), up.putDown);
  assert.equal(ticks('pray'), up.upKnees);
  assert.equal(ticks('hammer'), up.upKneesFull);
  assert.equal(ticks('write'), up.upGroundFull);
  assert.equal(ticks('nap'), up.upGround);
  assert.equal(ticks('sleep'), up.upLying);
  assert.equal(ticks('ledge'), up.upLedge);
});

const pack = new URL('../../../assets/built/characters/army/motion.json', import.meta.url);
test('every gesture has its movement in the pack', { skip: existsSync(pack) ? false : 'No built army pack' }, () => {
  const { clips } = JSON.parse(readFileSync(pack, 'utf8')) as { clips: Clip[] };
  for (const name of names) assert.ok(clips.some((c) => c.mood === 'life' && c.cls === name), name);
});

/** One man with made-up clips: a tray for the arms, a saw that runs by the clock. */
function stage() {
  const base = backup(),
    clip = (name: string, more: Partial<Clip>): Clip => ({ ...base.clips[0], name, cls: name, mood: 'life', ...more }),
    clips = [...base.clips, clip('tray', { layer: 'arms' }), clip('saw', { layer: 'full', beat: true, seconds: 1.3 }), clip('sweep', { layer: 'full' })],
    data = { ...base, clips, clip: new Map(clips.map((c) => [c.name, c])) };
  data.clip.get('idle_a')!.layer = data.clip.get('walk_a')!.layer = 'body';
  const c = { data, commands: new Uint32Array(64) },
    man = (id: number) => new Man(data, dressUp(data, lookOf('levy', 0)), id, 0, 0),
    draw = (m: Man, seat: number, time = 0, dt = 1 / 60) => pose(c, m, 0, { snapshot: null } as unknown as ClientContext, dt, time, false, false, seat);
  return { data, man, draw };
}

test('with a tray the legs walk and the arms carry; afterwards he has his own arms again', () => {
  const { man, draw, data } = stage(),
    m = man(3),
    own = m.ready;
  for (let i = 0; i < 40; i++) draw(m, MORE.tray);
  assert.equal(m.body, m.clips[0]);
  assert.equal(m.ready, data.clip.get('tray'));
  assert.ok(m.armMix > 0.98);
  m.speed = 1.2;
  draw(m, MORE.tray);
  assert.equal(m.body, m.clips[1]);
  let last = m.armMix;
  for (let i = 0; i < 60; i++) {
    draw(m, 0);
    assert.ok(Math.abs(m.armMix - last) < 0.1, 'the arms do not jump');
    last = m.armMix;
  }
  assert.equal(m.ready, own);
  assert.equal(m.kept, undefined);
});

test('two at a saw keep time, whatever each of them did before', () => {
  const { man, draw } = stage(),
    a = man(1),
    b = man(8);
  for (let i = 0; i < 37; i++) draw(b, MORE.sweep, i / 60);
  for (let i = 40; i < 90; i++) {
    draw(a, MORE.saw, i / 60);
    draw(b, MORE.saw, i / 60);
    assert.equal(a.cycle, b.cycle);
  }
});

function view(n: number, seats: number[] | undefined) {
  const f = () => new Float32Array(n);
  return { count: n, id: Uint16Array.from({ length: n }, (_, i) => i + 1), unit: new Uint8Array(n), anim: new Uint8Array(n), phase: f(), x: f(), y: f(), z: f(), yaw: f(), look: new Uint16Array(n), flags: new Uint8Array(n), ...(seats ? { gesture: Uint8Array.from(seats) } : {}) } as SoldierView & { gesture?: Uint8Array };
}
function props() {
  const { data, man } = stage(),
    rig = new Rig(data),
    scene = new T.Scene(),
    ctx = { scene, camera: { position: new T.Vector3(0, 1.6, 5) } } as unknown as ClientContext,
    things = new Things(),
    men = new Map<number, Man>();
  let asked = 0;
  things.ready(T, kit, (_, id) => {
    asked++;
    const m = men.get(id) ?? man(id);
    men.set(id, m);
    rig.sample(m, 0);
    return { man: m, rig };
  });
  return { things, scene, ctx, men, asked: () => asked };
}

test('a mission without gestures, and men without one, cost nothing', () => {
  const p = props();
  for (let i = 0; i < 30; i++) p.things.update(p.ctx, view(200, undefined), 1 / 60);
  p.things.update(p.ctx, view(200, new Array(200).fill(0)), 1 / 60);
  assert.equal(p.asked(), 0);
  assert.equal(p.scene.children.length, 0);
  assert.equal(gestured(view(1, undefined), 0), 0);
  assert.ok(armed(MORE.back) && !armed(MORE.tray));
});

test('what he holds is between his hands, stays on the ground when he gets up, and is gone with him and after a retry', () => {
  const p = props(),
    v = view(2, [MORE.tray, MORE.drink]);
  p.things.update(p.ctx, v, 1 / 60);
  assert.equal(p.things.count, 2);
  const tray = p.scene.getObjectByName(`gesture/${MORE.tray}/0`)!,
    up = new T.Vector3(0, 1, 0).applyQuaternion(tray.quaternion);
  assert.ok(up.y > 0.999, 'nothing slides off');
  assert.ok(tray.position.y > 0.5 && tray.position.y < 1.6);
  v.gesture![0] = MORE.putDown;
  for (let i = 0; i < 26; i++) p.things.update(p.ctx, v, 1 / 60);
  assert.ok(tray.position.y > 0.5, 'not yet');
  for (let i = 0; i < 6; i++) p.things.update(p.ctx, v, 1 / 60);
  assert.ok(tray.position.y < 0.05);
  v.gesture![0] = 0;
  p.things.update(p.ctx, v, 1 / 60);
  assert.equal(p.things.count, 2, 'it lies there');
  v.gesture![1] = 0;
  p.things.update(p.ctx, v, 1 / 60);
  assert.ok(p.scene.getObjectByName(`gesture/${MORE.drink}/0`)!.position.y < 0.1, 'hit in the middle of a swallow, he drops the mug');
  v.gesture![0] = MORE.tray;
  p.things.update(p.ctx, v, 1 / 60);
  assert.equal(p.scene.children.length, 2, 'he has taken it up again');
  p.things.reset();
  assert.equal(p.scene.children.length, 0);
});

test('an old man with a bowl walks and does not run, and carries it between his hands', () => {
  const clips = Object.fromEntries(['restR', 'restL', 'walk', 'stroll', 'run', 'dash', 'panic', 'trot', 'scared', 'haul', 'holdSide'].map((n) => [n, {}])),
    mind = new Mind({ id: 'elder', age: 78 } as Who, 7);
  // common.ts says 'run' for everybody who moves. The speed decides how.
  const wish = mind.think('run', [0, 0, 0], 0, 0.8, false, 'person:old', { clips } as unknown as Motion);
  assert.equal(wish.clip, 'stroll');

  const p = props(),
    body = { p: new Float32Array(76 * 3), tall: 1 };
  for (const [i, x] of [[10, -0.16], [11, -0.16], [17, 0.16], [18, 0.16]]) body.p.set([x, 1, -0.3], i * 3);
  const people = [{ id: 'old', holds: 'bowl' }, { id: 'other' }];
  p.things.update(p.ctx, view(1, undefined), 1 / 60, people);
  assert.deepEqual([...p.things.bearers.keys()], ['person:old']);
  p.things.serve('person:old', body, new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(4, 2, 1), clips);
  const bowl = p.scene.getObjectByName('gesture/bowl/false')!;
  assert.ok(bowl.position.distanceTo(new T.Vector3(3.7, 3, 1)) < 1e-6, String(bowl.position.toArray()));
  assert.equal(p.things.arms(clips, 'person:old'), 'haul');
  assert.equal(p.things.arms({ ...clips, bowl: {} }, 'person:old'), 'bowl', 'as soon as the pack has it');
  for (let k = 0; k < 4; k++) p.things.update(p.ctx, view(1, undefined), 1 / 60, people);
  assert.equal(bowl.visible, false, 'it does not hang in the air when he is not on stage');
  p.things.update(p.ctx, view(1, undefined), 1 / 60, [{ id: 'old' }]);
  assert.equal(p.scene.children.length, 0, 'he has handed it in');
});

test('a father with a parcel has it under his arm, on whichever side the clip has it, and hands it over', () => {
  const p = props(),
    body = { p: new Float32Array(76 * 3), tall: 1 },
    clips = { parcel: {}, haul: {}, bowl: {} },
    people = [{ id: 'father', holds: 'parcel' }];
  // As water_check.py measures it: the left hand low at the hip, the right one higher, in front of it.
  for (const [i, x, y, z] of [[10, -0.28, 0.9, -0.17], [11, -0.28, 0.9, -0.17], [17, -0.13, 1.08, -0.29], [18, -0.13, 1.08, -0.29]]) body.p.set([x, y, z], i * 3);
  const serve = () => p.things.serve('person:father', body, new T.Matrix4(), clips);
  p.things.update(p.ctx, view(1, undefined), 1 / 60, people);
  assert.equal(p.things.arms(clips, 'person:father'), 'parcel');
  serve();
  const it = p.scene.getObjectByName('gesture/parcel/true')!;
  assert.ok(it.position.distanceTo(new T.Vector3(-0.24, 0.905, -0.1)) < 1e-6, String(it.position.toArray()));
  // Seen in a mirror.
  for (const [i, x, y, z] of [[17, 0.28, 0.9, -0.17], [18, 0.28, 0.9, -0.17], [10, 0.13, 1.08, -0.29], [11, 0.13, 1.08, -0.29]]) body.p.set([x, y, z], i * 3);
  serve();
  assert.ok(Math.abs(it.position.x - 0.24) < 1e-6);
  // He gives it away and is handed a bowl: the parcel is gone in the same picture.
  p.things.update(p.ctx, view(1, undefined), 1 / 60, [{ id: 'father', holds: 'bowl' }]);
  serve();
  assert.deepEqual(p.scene.children.map((c) => c.name), ['gesture/bowl/true']);
});

test('people of the town swim, float and lie in a life jacket, and an old pack without these clips lets them stand', () => {
  const all = ['restR', 'restL', 'walk', 'stroll', 'swim', 'afloat', 'vest'],
    pack = (names: string[]) => ({ clips: Object.fromEntries(names.map((n) => [n, {}])) }) as unknown as Motion,
    think = (pose: 'swim' | 'afloat' | 'vest', speed: number, names = all) => ({ ...new Mind({ id: 'nurse', age: 34 } as Who, 7).think(pose, [0, 0, 0], 0, speed, false, 'person:her', pack(names)) });
  // The current moves them. They do not begin to walk because of it.
  for (const speed of [0, 0.8, 3]) for (const pose of ['swim', 'afloat'] as const) assert.deepEqual([think(pose, speed).clip, think(pose, speed).arms], [pose, null]);
  assert.equal(think('vest', 0).clip, 'vest');
  assert.equal(think('swim', 0.8, ['restR', 'restL', 'walk', 'stroll']).clip, 'restR');
  assert.equal(think('afloat', 0).look, null, 'the jacket holds the head');
});
