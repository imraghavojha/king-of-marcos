import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../../src/sim/world.ts';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { crowdLeaves, stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import type { Contingent } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

const at = (x: number, z: number): Vec3 => [x, 0, z];
function crowd(contingent: Contingent | undefined, seed = 5, officer: UnitId = 'sergeant', buildings = undefined as never) {
  const g = new Game(config(seed), {
    capacity: 128,
    buildings,
    mission: arena({
      weapons: ['huntingRifle'],
      setup: [
        { spawn: { unit: officer, at: at(0, -16), fixed: true, contingent } },
        { spawn: { unit: 'levy', count: 30, at: at(0, -17), fixed: true, contingent } },
        { spawn: { unit: 'spearman', count: 14, at: at(0, -20), fixed: true, contingent } },
      ],
    }),
  });
  for (let t = 0; t < 20; t++) g.tick();
  return g;
}

test('an officer falls: all look, then most run for eight to twelve seconds, some stand, some want blood', () => {
  const totals = (contingent: Contingent | undefined) => {
    const sum = { run: 0, stand: 0, rage: 0 };
    for (const seed of [5, 6, 7, 8]) {
      const g = crowd(contingent, seed),
        a = g.s.army,
        v = a.view,
        p = g.s.players[0],
        f = g.s.kit[0].frame;
      a.hp[0] = 1;
      // A real shot at the man in front.
      for (let t = 0; t < 60 && a.hp[0] > 0; t++) {
        p.health = 100;
        p.ammo = 4;
        f.yaw = Math.atan2(-(v.x[0] - p.position[0]), -(v.z[0] - p.position[2]));
        f.pitch = Math.atan2(v.y[0] + 1.1 - 1.6, Math.hypot(v.x[0] - p.position[0], v.z[0] - p.position[2]));
        f.buttons = t % 30 < 2 ? B.fire | B.aim : B.aim;
        // Nobody else takes the bullet for him.
        for (let i = 1; i < v.count; i++) if (Math.abs(v.x[i] - v.x[0]) < 1.2 && v.z[i] > v.z[0]) v.x[i] += 3;
        g.tick();
      }
      assert.equal(a.hp[0], 0, 'the sergeant is down');
      f.buttons = 0;
      for (let t = 0; t < 34; t++) {
        p.health = 100;
        g.tick();
      }
      for (let i = 1; i < v.count; i++) {
        if (!(a.hp[i] > 0)) continue;
        if (a.panic[i] > 180) sum.run++;
        else if (a.rage[i]) sum.rage++;
        else sum.stand++;
        assert.ok(a.panic[i] <= 360);
      }
    }
    const all = sum.run + sum.stand + sum.rage;
    return { run: sum.run / all, stand: sum.stand / all, rage: sum.rage / all };
  };
  const plain = totals(undefined),
    pilgrims = totals('pilgrims'),
    lantern = totals('lantern');
  assert.ok(plain.run > 0.45 && plain.run < 0.75, JSON.stringify(plain));
  assert.ok(plain.rage > 0.05 && plain.rage < 0.3, JSON.stringify(plain));
  assert.ok(pilgrims.run > lantern.run + 0.2, JSON.stringify({ pilgrims, lantern }));
});

test('a beaten man hides out of sight and comes back', () => {
  // Men without a contingent: pilgrims pray instead, see manner.test.ts.
  const g = crowd(undefined, 6, 'sergeant', [building(wall([-9, 1.5, -26], [6, 1.5, 0.2], { health: 1e6 }), wall([9, 1.5, -26], [6, 1.5, 0.2], { health: 1e6 }))] as never),
    a = g.s.army,
    v = a.view,
    p = g.s.players[0];
  a.hp[0] = 0;
  // Everybody saw it.
  for (let i = 1; i < v.count; i++) {
    a.shaken[i] = 1;
    a.startle[i] = 1 + (i % 7);
    a.sourceX[i] = a.sourceZ[i] = 0;
  }
  let hidden = 0,
    ran = 0;
  for (let t = 0; t < 220; t++) {
    p.health = 100;
    g.tick();
  }
  for (let i = 1; i < v.count; i++) {
    if (!(a.hp[i] > 0) || !a.panic[i]) continue;
    ran++;
    if (g.world.covered(p.position[0], 1.6, p.position[2], v.x[i], 1.2, v.z[i])) hidden++;
  }
  assert.ok(ran > 12, `${ran} ran`);
  assert.ok(hidden / ran > 0.5, `${hidden} of ${ran} out of sight`);
  for (let t = 0; t < 420; t++) {
    p.health = 100;
    g.tick();
  }
  let back = 0;
  for (let i = 1; i < v.count; i++) if (a.hp[i] > 0 && !a.panic[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 26) back++;
  assert.ok(back > ran * 0.6, `${back} of ${ran} came back`);
});

/** A hundred against somebody who stands still and never misses, but is never hurt either. */
function shooter(seconds: number, seed = 4) {
  const g = new Game(config(seed), {
    capacity: 256,
    mission: arena({ weapons: ['carbine'], setup: (['levy', 'spearman', 'manAtArms', 'levy', 'knight'] as const).map((unit, k) => ({ spawn: { unit, count: 20, fixed: true, at: at((k - 2) * 6, -20 - (k % 2) * 4) } })) }),
    buildings: [building(...[-14, -5, 5, 14].map((x) => wall([x, 0.7, -13], [1.4, 0.7, 0.2], { health: 1e6 })))],
  });
  const a = g.s.army,
    v = a.view,
    p = g.s.players[0],
    f = g.s.kit[0].frame;
  const lean: number[] = [],
    radius: number[] = [];
  for (let t = 0; t < seconds * 30; t++) {
    p.health = 100;
    g.s.guards[p.id] && (g.s.guards[p.id].log.length = 0);
    p.ammo = 20;
    let best = -1,
      d = 1e9;
    for (let i = 0; i < v.count; i++) {
      const r = a.hp[i] > 0 ? Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) : 1e9;
      if (r < d) [best, d] = [i, r];
    }
    f.yaw = Math.atan2(-(v.x[best] - p.position[0]), -(v.z[best] - p.position[2]));
    f.buttons = t % 20 < 2 ? B.fire | B.aim : B.aim;
    g.tick();
    if (t % 60 === 59) {
      const far = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !a.cast[i] && !a.panic[i]).map((i) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2])).sort((x, y) => x - y);
      radius.push(far[Math.floor(far.length * 0.2)] ?? 99);
      lean.push(g.s.casts[p.id].lean);
    }
  }
  return { g, lean, radius };
}
test('against somebody who stands still and is never hurt they lean in, throw smoke, take cover and change sides', () => {
  const { g, lean } = shooter(45);
  assert.ok(Math.max(...lean) > 0.6, lean.map((x) => x.toFixed(2)).join(' '));
  for (const key of ['front/smoke', 'front/cover', 'front/otherSide']) assert.ok(g.s.counters[key] > 0, `${key} ${JSON.stringify(g.s.counters)}`);
});
test('they grow no bolder while the director lets a player breathe, and less bold when he bleeds', () => {
  // As bold as they get. How bold they are after so many seconds is another matter: they press in sooner now, and wounds take it from them.
  const { g } = shooter(25),
    cast = g.s.casts[0],
    before = (cast.lean = 0.8);
  for (let t = 0; t < 60; t++) {
    g.s.players[0].health = 100;
    g.s.guards[0].log = [g.s.time, 10];
    g.tick();
  }
  assert.ok(cast.lean < before - 0.3, `${before} to ${cast.lean}`);
});

test('bodies stop somebody in their direction only, the same on client and host', () => {
  assert.equal(crowdLeaves(3, 0, 1), 0);
  assert.equal(crowdLeaves(3, 0, -1), 1);
  const g = new Game(config(5), { capacity: 16, mission: arena({ setup: [[-0.45, 0], [0, -0.1], [0.45, 0]].map(([x, z]) => ({ spawn: { unit: 'knight' as const, at: at(x, -0.95 + z), fixed: true } })) }) }),
    p = g.s.players[0],
    f = g.s.kit[0].frame;
  g.tick();
  f.moveY = 1;
  f.buttons = B.sprint;
  // NET-5, passCrew and client/core/mirror.ts: the client slides around the
  // soldiers in its last picture. Predict against that picture before the host moves.
  const mirror = new World([]);
  let moved = 0,
    pressed = 0;
  for (let t = 0; t < 20; t++) {
    p.health = 100;
    mirror.soldiers = g.s.army.view;
    const next = stepMovement(p, f, mirror),
      z = p.position[2];
    g.tick();
    assert.deepEqual(p.position, next.position);
    moved = Math.max(moved, z - p.position[2]);
    if (p.crush && crowdLeaves(p.crush, 0, -1) < 0.6) pressed++;
  }
  assert.ok(pressed > 3, 'pressed');
  // They hold him up, and then they give way.
  assert.ok(-p.position[2] < 3.2, `${-p.position[2]} m through three knights`);
});

function sentry(distance: number, frame: object, hour = 12, yaw = Math.PI) {
  const g = new Game(config(5), {
    capacity: 16,
    mission: arena({ start: [0, 0, 0], setup: [{ spawn: { unit: 'levy', at: at(0, -distance), fixed: true, pose: 'talk', yaw, group: 'post' } }, { spawn: { unit: 'levy', at: at(3, -distance - 2), fixed: true, pose: 'eat', yaw, group: 'post' } }] }),
  });
  g.s.hour = hour;
  Object.assign(g.s.kit[0].frame, frame);
  const a = g.s.army,
    stage: Record<string, number> = {};
  for (let t = 0; t < 900 && a.view.pose[0]; t++) {
    const keep = [...g.s.players[0].position] as Vec3;
    g.tick();
    // He moves on the spot, so that only his way of moving counts.
    g.s.players[0].position = [keep[0], 0, keep[2]];
    for (const key of ['wits/up', 'wits/over', 'wits/call', 'wits/alarm']) if (g.s.counters[key] && !stage[key]) stage[key] = t / 30;
  }
  return { stage, awake: !a.view.pose[0], g };
}
test('men notice by degrees: look up, walk over, call, alarm', () => {
  const near = sentry(15, {}),
    { stage } = near;
  assert.ok(near.awake);
  assert.ok(stage['wits/up'] < stage['wits/over'] && stage['wits/over'] < stage['wits/call'] && stage['wits/call'] < stage['wits/alarm'], JSON.stringify(stage));
  assert.ok(stage['wits/alarm'] - stage['wits/up'] > 0.5, JSON.stringify(stage));
});
test('distance, crouching, darkness and their backs all help', () => {
  const time = (r: ReturnType<typeof sentry>) => r.stage['wits/alarm'] ?? 99;
  const plain = time(sentry(16, {}));
  assert.ok(plain < 6, String(plain));
  assert.ok(time(sentry(16, { buttons: B.crouch })) > plain);
  assert.ok(time(sentry(16, {}, 2)) > plain);
  assert.equal(time(sentry(16, {}, 12, 0)), 99, 'behind them, standing still');
  assert.equal(time(sentry(16, { buttons: B.crouch }, 2)), 99, 'crouched at night');
  assert.ok(time(sentry(7, { moveY: 1, buttons: B.sprint }, 12, 0)) < 99, 'running feet are heard');
});
test('a man who was not sure goes back to what he was doing', () => {
  const g = sentry(24, {}, 2).g;
  const v = g.s.army.view;
  g.s.army.wits[0] = 40;
  g.s.players[0].position = [0, 0, 60];
  for (let t = 0; t < 1200; t++) g.tick();
  assert.equal(g.s.army.wits[0], 0);
  assert.equal(v.pose[0], 5);
  assert.ok(Math.hypot(v.x[0], v.z[0] + 24) < 0.4);
});
