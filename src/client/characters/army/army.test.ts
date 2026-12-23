import test from 'node:test';
import assert from 'node:assert/strict';
import { Contact, Recoil } from './contact.ts';
import { COMMAND_WORDS } from './compute.ts';
import { Man, death, pose } from './march.ts';
import { Rig, bone } from './rig.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';
import type { ClientContext } from '../../core/context.ts';
import type { SoldierView } from '../../../shared/types.ts';

const data = backup();
function view(): SoldierView {
  return {
    count: 2,
    id: Uint16Array.of(7, 12),
    unit: new Uint8Array(2),
    look: new Uint16Array(2),
    flags: new Uint8Array(2),
    anim: Uint8Array.of(1, 1),
    x: Float32Array.of(1, 42),
    y: Float32Array.of(2, 3),
    z: Float32Array.of(2, 4),
    yaw: Float32Array.of(3.1, 0),
    phase: Float32Array.of(0.95, 0.4),
  };
}
const man = () => new Man(data, dressUp(data, lookOf('levy', 0)), 7, 0, 0);
test('same soldier in a different slot takes the short arc through both seams', () => {
  const m = man(),
    a = view(),
    b = view();
  b.id.reverse();
  b.x[1] = 3;
  b.phase[1] = 0.05;
  b.yaw[1] = -3.1;
  m.sample(b, 1, a, 0, 0.5, 0.016, true);
  assert.deepEqual(m.position, [2, 2.5, 3]);
  assert.ok(Math.abs(m.yaw - Math.PI) < 1e-5);
  assert.ok(Math.abs(m.phase - 1) < 1e-5);
  assert.equal(m.travel, 0);
});
test('translation drives stride, held snapshots do not slide, CPU palette maps bind origins onto joints', () => {
  const m = man(),
    a = view(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) },
    ctx = {} as ClientContext;
  const advance = (fresh: boolean) => {
    m.sample(a, 0, a, 0, 1, 0.016, fresh);
    pose(c, m, 0, ctx, 0.016, 1, fresh, false, 0);
  };
  advance(true);
  const phase = m.cycle;
  a.x[0] += 0.5;
  advance(false);
  advance(false);
  assert.ok(Math.abs(m.cycle - phase - 0.5 / (m.body.stride * m.outfit.look.height)) < 1e-6);
  const rig = new Rig(data),
    rows = new Float32Array(12);
  rig.sample(m, 1);
  for (let i = 0; i < 40; i++) {
    const r = rig.rest[i],
      p = rig.p[i];
    bone(rows, 0, rig.q[i], p, r, 1);
    for (let j = 0; j < 3; j++) {
      const k = j * 4;
      assert.ok(Math.abs(p.getComponent(j) - rows[k] * r.x - rows[k + 1] * r.y - rows[k + 2] * r.z - rows[k + 3]) < 1e-5);
    }
  }
});
test('a late join goes straight to the final death frame and writes both histories', () => {
  const m = man(),
    a = view(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) };
  a.anim[0] = death;
  a.phase[0] = 1;
  m.slot = 17;
  m.sample(a, 0, a, 0, 1, 0.016, true);
  pose(c, m, 0, {} as ClientContext, 0.016, 0, true, false, 0);
  assert.equal(m.alive, false);
  assert.equal(m.frozen, true);
  assert.equal(c.commands[17] & 8191, 17);
  assert.equal(c.commands[21], 1);
  assert.equal(c.commands[4] & 65535, m.body.start + m.body.count - 1);
});

test('overlapping men separate and turn, without moving simulation roots', () => {
  const a = man(),
    b = man(),
    contact = new Contact();
  b.id = 8;
  a.position[0] = -0.11;
  b.position[0] = 0.11;
  for (let j = 0; j < 30; j++) {
    contact.begin(0, 0);
    contact.add(a);
    contact.add(b);
    contact.finish(1 / 60);
  }
  assert.equal(a.position[0], -0.11);
  assert.equal(b.position[0], 0.11);
  assert.ok(0.22 + b.shiftX - a.shiftX > 0.5);
  assert.ok(a.squeeze * b.squeeze < 0);
  a.alive = false;
  a.chest = [-0.11, 0.2, 0];
  b.speed = 3;
  contact.begin(0, 0);
  contact.add(a);
  contact.add(b);
  assert.ok(b.trip > 0);
});
test('stagger responds independently to the struck joint and damps out', () => {
  const a = new Recoil(),
    b = new Recoil(),
    c = new Recoil();
  a.kick('head', 3, 1, 1);
  b.kick('leg', 3, -1, 1);
  c.kick('arm', 3, 1, 1);
  for (let j = 0; j < 5; j++) for (const s of [a, b, c]) s.advance(1 / 60);
  assert.ok(a.head > 2 * b.head && b.knee > 2 * a.knee && Math.abs(c.shoulder) > Math.abs(a.shoulder));
  for (let j = 0; j < 10; j++) a.advance(0.1);
  assert.equal(a.head, 0);
  assert.equal(a.knee, 0);
});
test('charging polearms get a second hand, while a seated unit keeps its hands free', () => {
  const v = view(),
    m = man(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) },
    ctx = {} as ClientContext;
  v.anim[0] = 2;
  m.outfit.stance = 'pole';
  m.sample(v, 0, v, 0, 1, 0.016, true);
  pose(c, m, 0, ctx, 0.016, 1, true, false, 0);
  assert.equal(c.commands[27], 2);
  assert.equal(m.drive, 1);
  pose(c, m, 0, ctx, 0.016, 1, true, false, 1);
  assert.equal(c.commands[27], 0);
  assert.equal(c.commands[22], 1);
});

test('the press drill keeps 120 animated soldiers inside fifteen metres', async () => {
  const { Drill } = await import('./drill.ts');
  const { PerspectiveCamera } = await import('three/webgpu');
  const camera = new PerspectiveCamera(60, 1.6);
  const drill = new Drill({ camera, params: new URLSearchParams('army=press') } as ClientContext, 600);
  const v = drill.view;
  assert.equal(v.count, 120);
  for (let j = 0; j < 120; j++) {
    drill.advance(1 / 60);
    for (let i = 0; i < v.count; i++) {
      assert.ok(Math.hypot(v.x[i], camera.position.y - v.y[i], v.z[i]) < 15);
      assert.equal(v.anim[i], 2);
    }
  }
});

test('the cue for a high attack reaches the apex before the release tick', () => {
  const m = man(),
    v = view(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) };
  v.anim[0] = 5;
  const update = (phase: number) => {
    v.phase[0] = phase;
    m.sample(v, 0, v, 0, 1, 0.016, false);
    pose(c, m, 0, {} as ClientContext, 0.016, 0, false, false, 0);
    return m.cycle;
  };
  const a = update(0.44),
    b = update(0.74);
  assert.ok(a > 0.59 && b - a < 0.1);
  assert.ok(update(0.99) > 0.97);
});
