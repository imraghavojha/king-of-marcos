import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Group, PerspectiveCamera } from 'three/webgpu';
import { course, unsteady, fallenRanks, BEAT } from '../../content/missions/04-new-year/moment.ts';
import { army, anim } from '../../src/sim/state.ts';
import { flying } from '../../src/sim/kick.ts';
import { bowl, west } from '../../content/missions/04-new-year/places.ts';
import { Course, toWorld } from '../../src/shared/course.ts';
import { onGrid } from '../../src/shared/movement.ts';
import { grab, stepStunt } from '../../src/shared/stunts.ts';
import type { Game } from '../../src/sim/index.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Animator } from '../../src/client/characters/players/animator.ts';
import { Pose } from '../../src/client/characters/players/skeleton.ts';
import { Aisle } from '../../src/client/stage/bowl/aisle.ts';
import { balance } from '../../src/client/stage/bowl/balance.ts';
import { rig } from '../../tools/lab/motion-pose.ts';

function rider() {
  const c = new Course(course), i = c.piece('tower'), start = 869;
  const p = { id: 0, position: bowl(-26.89, 40, 0.14), velocity: [0, 0, 0], health: 100, vehicle: null, stance: 'stand' } as PlayerState;
  const camera = new PerspectiveCamera(60, 16 / 9);
  const ctx = { camera, local: { state: p, position: p.position, phase: 1, zoom: 0 }, level: { world: { course: c } } } as unknown as ClientContext;
  const stand = (tick: number, at: Vec3 = [1, 13.98, 0]) => {
    c.state.starts[i] = start;
    p.clock = c.now = tick;
    const floor = c.poseAt(i, tick);
    p.position = toWorld(floor, at);
    ctx.local!.position = p.position;
    return floor.r;
  };
  return { c, p, ctx, start, camera, stand };
}

test('tower floor signals only supported riders, once per crossing and downhill', () => {
  const { c, p, stand } = rider();
  const g = { world: { course: c }, s: { players: [p, { ...p, id: 1 }] }, events: [] } as unknown as Game;
  const hits = [];
  for (let t = 1000; t <= 1069; t++) {
    const r = stand(t);
    unsteady(g);
    for (const e of g.events.splice(0)) {
      assert.ok(e.type === 'body' && e.player && e.who === p.id && e.cause === 'floor');
      assert.ok(e.push[0] * r[3] + e.push[2] * r[5] > 0);
      hits.push([t, e.what, e.ticks]);
    }
  }
  assert.deepEqual(hits, [[1015, 'shove', 0], [1042, 'stagger', 9], [1066, 'shove', 0]]);
  assert.deepEqual(p.velocity, [0, 0, 0]);
});

test('tower rider keeps the shared pose and weapon through deck release', { skip: !existsSync('assets/built/characters/players/motion.bin') }, () => {
  const { ctx, stand } = rider(), body = rig(), group = new Group(), weapon = new Group();
  weapon.name = 'weaponMount:0';
  weapon.position.set(1, 2, 3);
  new Group().add(group, weapon);
  for (const t of [1015, 1042, 1066, 1069, 1070, 1090]) {
    const r = stand(t);
    group.matrix.set(r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, 0, 0, 0, 1);
    group.quaternion.setFromRotationMatrix(group.matrix);
    const pose = new Pose(), a = { pose, deck: { on: r[4] > 0.88 }, stands: true, armed: true } as Animator;
    body.solve(pose);
    const before = [pose.root, pose.p, pose.q, pose.local].map(v => v.slice());
    const facing = group.quaternion.clone();
    balance(ctx, 0, a, body, group);
    assert.deepEqual([pose.root, pose.p, pose.q, pose.local], before);
    assert.ok(group.quaternion.equals(facing));
    assert.deepEqual(weapon.position.toArray(), [1, 2, 3]);
  }
});

test('tower ladder holds the first rung before rising and caps the catch at 2.5 m/s', () => {
  const { c, p } = rider(), wish = { x: -Math.sin(west), z: -Math.cos(west), strength: 1 };
  c.state.shut = [];
  p.position = bowl(-26.53, 40, 0.14);
  assert.equal(grab(p, 0, wish, c, true), false);
  for (const offset of [-0.19, 0, 0.19]) {
    delete p.stunt;
    p.position = bowl(-27 + offset, 40, 0.14);
    assert.ok(grab(p, 0, wish, c, true));
    onGrid(p); // As in stepMovement, round the grab before the next tick.
    const start = [...p.position];
    for (let seq = 1; seq <= 18; seq++) {
      stepStunt(p, { seq, buttons: 0, moveX: 0, moveY: 1, yaw: west, pitch: 0, weaponSlot: 0 }, 0, wish, c, () => true);
      if (seq <= 4) assert.deepEqual(p.position, start);
      assert.ok(Math.hypot(...p.velocity) <= 2.50001);
    }
    assert.ok(p.position[1] > start[1] + 0.5);
  }
});

test('aisle keeps the rider close, shows the landing from above the row and yields to aim', () => {
  const { p, ctx, stand, camera, start } = rider(), view = new Aisle();
  const hit = BEAT.over - BEAT.slam;
  for (let k = 1; k < 320; k++) {
    stand(start + k);
    const [x, y, z] = p.position, t = k / 30;
    camera.position.set(x + 5, y + 3, z - 4);
    camera.rotation.set(-0.38, 2.22, 0, 'YXZ');
    view.follow(1 / 30, ctx);
    const d = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
    if (t >= 2 && t <= 4.5) assert.ok(d <= 5 && Math.abs(camera.rotation.x) < 25 * Math.PI / 180);
    if (t >= hit - 0.25 && t <= hit + 2.2) assert.ok(d >= 2.5 && d <= 4 && camera.position.y - y >= 1.5 && camera.position.y - y <= 2);
  }
  p.aiming = true;
  camera.position.set(1, 2, 3);
  view.follow(1 / 30, ctx);
  assert.deepEqual(camera.position.toArray(), [1, 2, 3]);
});

test('tower floor lost under the file keeps both falling men down through the rush', () => {
  const a = army(3), v = a.view;
  const g = { s: { army: a }, world: { groundHeight: (_x: number, _z: number, ceiling: number) => ceiling > 4 ? 4 : 0.14, waterHeight: () => -10 } } as unknown as Game;
  v.count = 3;
  a.groups.push('line/4');
  for (let i = 0; i < v.count; i++) {
    a.group[i] = 1;
    a.hp[i] = 90;
    v.y[i] = i === 1 ? 0.374 : 0.95;
    v.anim[i] = i === 2 ? anim.climb : anim.knockdown;
    a.vy[i] = i === 1 ? -5.4 : -0.6;
  }
  for (let tick = 0; tick < 180; tick++) {
    fallenRanks(g);
    assert.equal(a.thrown[2], 0);
    for (const i of [0, 1]) {
      const y = v.y[i], vy = a.vy[i];
      assert.ok(flying(g, i));
      assert.equal(v.anim[i], anim.knockdown);
      assert.ok(Math.abs(v.y[i] - Math.max(0.14, y + (vy - 9.81 / 30) / 30)) < 0.00001);
      if (tick >= 12) assert.ok(Math.abs(v.y[i] - 0.14) < 0.00001);
    }
  }
});

test('the wreck turns on the wheel before the tip reaches a player standing in its landing zone', () => {
  const c = new Course(course), i = c.piece('guildWreck');
  c.state.starts[i] = 30;
  const tip: Vec3 = [0, 9.5, 0], start = toWorld(c.poseAt(i, 30), tip);
  let before = start, distance = 0;
  for (let t = 31; t <= 90; t++) {
    const here = toWorld(c.poseAt(i, t), tip);
    const step = Math.hypot(...here.map((x, n) => x - before[n]));
    assert.ok(step < 0.85, 'teleported ' + step);
    distance += step;
    before = here;
  }
  assert.ok(distance > 12 && start[1] - before[1] > 8);
});
