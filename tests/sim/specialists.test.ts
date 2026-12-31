import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { lookOf } from '../../src/shared/look.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { explode, melee, shoot, wound, hurt } from '../../src/sim/combat.ts';
import { anim, unit as U } from '../../src/sim/state.ts';
import { arena, config, building, wall } from './arenas.ts';
import { later, told } from './clock.ts';
function foe(unit: UnitId, d = 7, n = 1, extra: Partial<Mission> = {}, buildings: ReturnType<typeof building>[] = []) {
  const g = new Game(config(8, n), {
    capacity: 64, buildings,
    mission: arena({
      ...extra,
      setup: [{ spawn: { unit, at: [0, 0, -d], fixed: true, yaw: Math.PI } }, ...(extra.setup ?? [])],
    }),
  });
  g.s.army.delay.fill(0);
  return g;
}
function run(g: Game, n: number) {
  while (n-- > 0) g.tick();
}
test('pavise deploys before firing, stops a centre shot and can be flanked or kicked', () => {
  const g = foe('pavise', 2),
    a = g.s.army;
  run(g, 26);
  assert.equal(a.view.shield[0], 0);
  g.tick();
  assert.equal(a.view.shield[0], 15);
  shoot(g, 'pistol', [0, 1, 0], [0, 0, -1]);
  assert.equal(a.hp[0], 85);
  shoot(g, 'pistol', [2, 1, -2], [-1, 0, 0]);
  assert.equal(a.hp[0], 27);
  melee(g, g.s.players[0], true);
  assert.equal(a.view.shield[0], 0);
});
test('hook locks aim before pulling riders and can be dodged', () => {
  const g = foe('hookman', 7, 1, { setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] });
  g.s.kit[0].frame.buttons = B.use;
  // 0.8 s of warning. Alone he is held on to, see hook.test.ts.
  run(g, told(25));
  assert.equal(g.s.players[0].vehicle, 0);
  g.tick();
  assert.equal(g.s.players[0].vehicle, null);
  run(g, 45);
  assert.ok(g.s.players[0].position[2] < -2);
  const h = foe('hookman');
  h.tick();
  h.s.kit[0].frame.moveX = 1;
  run(h, told(25));
  assert.equal(h.s.counters.hookEvaded, 1);
});
test('net pins sprint and jump, two rounds free the player or a friend can cut them out', () => {
  for (const n of [1, 2]) {
    const g = foe('netter', 6, n),
      p = g.s.players[0];
    run(g, told(23));
    assert.ok(p.netTicks);
    g.s.kit[0].frame.buttons = B.fire | B.jump | B.sprint;
    g.s.kit[0].frame.moveY = 1;
    if (n === 2) g.s.kit[1].frame.buttons = B.use;
    run(g, n === 1 ? 7 : 1);
    assert.equal(p.netTicks, 0);
    // On the ground, whichever side of zero the grid rounds to.
    assert.equal(p.position[1] + 0, 0);
    assert.ok(p.position[2] > -0.2);
    assert.equal(g.s.counters[n === 1 ? 'shotNet' : 'cutNet'], 1);
  }
});
test('the bird marks for passive allies and the lure, bird and handler can each be stopped', () => {
  const g = foe('falconer', 8, 1, { setup: [{ spawn: { unit: 'levy', passive: true, at: [6, 0, -8] } }] });
  run(g, 50);
  assert.ok(g.s.players[0].markedTicks);
  assert.equal(g.s.army.passive[1], 0);
  const pos = g.s.birds[0].position;
  shoot(g, 'pistol', [pos[0], pos[1], pos[2] + 1], [0, 0, -1]);
  assert.equal(g.s.birds.length, 0);
  const h = foe('falconer');
  shoot(h, 'pistol', [0.32, 1.3, 0], [0, 0, -1]);
  run(h, 38);
  assert.equal(h.s.birds.length, 0);
  assert.equal(h.s.counters.lureShot, 1);
  const k = foe('falconer');
  run(k, 29);
  shoot(k, 'huntingRifle', [0, 1, 0], [0, 0, -1]);
  k.tick();
  assert.equal(k.s.birds.length, 0);
});
test('siphon flame follows the committed line and an exposed tank detonates early', () => {
  const g = foe('siphoneer');
  run(g, told(29));
  assert.equal(g.s.fires.length, 0);
  g.tick();
  assert.ok(g.s.fires.length >= 3);
  const h = foe('siphoneer');
  shoot(h, 'pistol', [0.32, 1.2, 0], [0, 0, -1]);
  assert.equal(h.s.kills, 1);
  assert.equal(h.s.counters.tankShot, 1);
});
test('climber grapples to a roof and falls when interrupted', () => {
  for (const interrupt of [true, false]) {
    const g = new Game(config(), {
      mission: arena({ start: [0, 3, 0], setup: [{ spawn: { unit: 'climber', at: [0, 0, -2] } }] }),
      buildings: [building(wall([0, 2.9, 1], [3, 0.1, 2], { kind: 'floor' }))],
    });
    run(g, 9);
    assert.equal(g.s.army.view.anim[0], anim.climb);
    if (interrupt) wound(g, 0, 5, [0, 0, -2], 'bullet');
    run(g, 12);
    assert.equal(g.s.army.view.y[0] >= 2.95, !interrupt);
  }
});
test('staggering a hornblower in the last wind-up tick prevents the call permanently', () => {
  // STAY.md rule 1: only beyond 80 m and behind solid cover. A caller in
  // the open still sounds his horn but his men must wait out of view.
  const open = foe('hornblower');
  run(open, 55);
  assert.ok(open.s.director.call);
  assert.equal(open.s.army.view.count, 1);
  const caller = () => foe('hornblower', 7, 1, {}, [building(wall([14, 2, 0], [0.1, 2, 8]))]);
  const g = caller();
  run(g, 54);
  assert.equal(g.s.army.view.count, 1);
  g.tick();
  assert.equal(g.s.army.view.count, 4);
  for (let i = 1; i < 4; i++) assert.ok(g.s.army.view.x[i] > 80);
  const h = caller();
  run(h, 54);
  wound(h, 0, 1, [0, 0, 0], 'bullet');
  run(h, 120);
  assert.equal(h.s.army.view.count, 1);
  assert.equal(h.s.counters.hornStopped, 1);
});
test('smoke advances with the line and an explosion disperses it', () => {
  const g = foe('censer', 16, 1, { setup: [{ spawn: { unit: 'manAtArms', at: [0, 0, -13] } }] });
  run(g, 23);
  const x = g.s.army.view.z[0];
  assert.equal(g.s.smoke.length, 1);
  run(g, 35);
  assert.ok(g.s.army.view.z[0] > x + 1);
  assert.ok(g.s.smoke[0].position[2] > x + 1);
  explode(g, g.s.smoke[0].position, 2, 'grenade', 2);
  assert.equal(g.s.smoke.length, 0);
});
test('duel spectators actually wait, a fair win releases them and a gunshot enrages them', () => {
  for (const fair of [true, false]) {
    const g = foe('duelist', 5, 1, { setup: [{ spawn: { unit: 'levy', at: [1, 0, -3] } }] });
    g.s.kit[0].frame.weaponSlot = 3;
    run(g, 23);
    assert.ok(g.s.duel?.accepted);
    run(g, later(45) - 11);
    assert.equal(g.s.army.wind[1], 0);
    assert.ok(Math.hypot(g.s.army.view.x[1], g.s.army.view.z[1] + 2.5) > 4);
    wound(g, 0, 190, [0, 1, 0], fair ? 'melee' : 'bullet');
    assert.equal(g.s.duel, null);
    assert.equal(g.s.army.rage[1] > 0, !fair);
    assert.equal(g.s.counters[fair ? 'duelWon' : 'duelBroken'], 1);
  }
});
test('lantern flash needs eye contact, disabling the mirror prevents it', () => {
  const g = foe('lantern');
  run(g, told(24));
  assert.equal(g.s.players[0].blindTicks, 36);
  assert.ok(g.s.lightsOut);
  const h = foe('lantern');
  h.s.kit[0].frame.yaw = Math.PI;
  run(h, told(24));
  assert.ok(!h.s.players[0].blindTicks);
  const k = foe('lantern');
  k.tick();
  shoot(k, 'pistol', [0.33, 1.2, 0], [0, 0, -1]);
  run(k, 30);
  assert.ok(!k.s.lightsOut);
});
test('porter absorbs light fire, never throws his door, and a handful of shots has it on the ground before his own feet', () => {
  const g = foe('porter'), a = g.s.army, v = a.view;
  shoot(g, 'pistol', [0, 1, 0], [0, 0, -1]);
  assert.equal(a.hp[0], 109);
  run(g, 120);
  assert.equal(v.shield[0], 15);
  assert.equal(g.s.missiles.length, 0);
  let dropped = false;
  for (let n = 0; n < 4 && !dropped; n++) {
    g.events.length = 0;
    shoot(g, 'pistol', [v.x[0], v.y[0] + 1, v.z[0] + 1.5], [0, 0, -1]);
    dropped = g.events.some((e) => e.type === 'body' && e.what === 'drop' && e.part === 'armL' && e.push[2] <= 0);
  }
  assert.ok(dropped, 'it falls away from the shot, not towards it');
  assert.equal(v.shield[0], 0);
  shoot(g, 'pistol', [v.x[0], v.y[0] + 1, v.z[0] + 1.5], [0, 0, -1]);
  assert.ok(a.hp[0] < 109);
});
test('surgeon drags wounded under cover, works on living allies only, and can be interrupted', () => {
  for (const save of [true, false]) {
    const g = foe('surgeon', 9, 1, { setup: [{ spawn: { unit: 'porter', at: [0, 0, -8] } }] });
    wound(g, 1, 49, [0, 0, 0], 'bullet');
    run(g, 15);
    assert.ok(g.s.army.view.z[1] < -8.4);
    if (!save) wound(g, 0, 90, [0, 0, 0], 'bullet');
    run(g, 40);
    assert.equal(g.s.army.hp[1] === 109, save);
  }
});
test('looters take guns, flee, learn to shoot late and drop them again if hit', () => {
  for (const day of [1, 10]) {
    const g = foe('looter', 6, 1, { day, setup: [{ reward: 'carbine', at: [0, 0, -6] }] });
    run(g, 18);
    assert.equal(g.s.pickups.length, 0);
    run(g, told(40));
    assert.ok(g.s.army.view.z[0] < -7);
    assert.equal(g.s.missiles.length > 0, day >= 8);
    wound(g, 0, 5, [0, 0, 0], 'bullet');
    assert.equal(g.s.pickups[0].reward, 'carbine');
  }
});
test('director postpones visible formations, then rotates combinations and respects quiet intervals', () => {
  // STAY.md rule 1: turning away does not hide an entry. Both players
  // must leave the opening and go behind the wall before the first wave.
  const g = new Game(config(33, 2), {
    buildings: [building(wall([0, 2, -12], [9, 2, 0.1]))],
    mission: arena({ director: { entries: [[0, 0, -95]], initialDelay: 0, quiet: [2, 2], waves: 6, limit: 60 } }),
  });
  for (const p of g.s.players) p.position[0] += 18;
  run(g, 30);
  assert.equal(g.s.army.view.count, 0);
  for (const k of g.s.kit) k.frame.yaw = Math.PI;
  run(g, 30);
  assert.equal(g.s.army.view.count, 0);
  for (const p of g.s.players) p.position[0] -= 18;
  const ids: string[] = [];
  let last = -100;
  for (let t = 0; t < 500; t++) {
    for (const e of g.tick().events)
      if (e.type === 'mission' && e.phase.startsWith('encounter/')) {
        assert.ok(t - last >= 60);
        last = t;
        assert.ok(!ids.slice(-3).includes(e.phase));
        ids.push(e.phase);
        g.s.army.hp.fill(0);
      }
  }
  assert.equal(ids.length, 6);
});
test('boss ignores gunfire until use, shooting a prop and driving through the last phase', () => {
  const mission = arena({
    props: [
      { id: 'lever', via: 'use', phase: 'start', at: [3.6, 0, 0], actions: [{ advanceBoss: true }] },
      { id: 'cable', via: 'shot', phase: 'swing', at: [0, 1, -3], bossIn: 'pit', actions: [{ advanceBoss: true }] },
      { id: 'gate', via: 'vehicle', phase: 'escape', at: [0, 0, -3], actions: [{ advanceBoss: true }] },
    ],
    setup: [{ vehicle: 'pickup', at: [0, 0, 0] }],
    areas: { pit: { center: [0, 0, -10], radius: 5 } },
    objectives: [
      {
        id: 'trap',
        kind: 'boss',
        start: [{ spawn: { unit: 'boss', boss: 'herald', at: 'pit' } }],
        phases: [{ id: 'start', blocked: [{ signal: 'blocked' }] }, { id: 'swing' }, { id: 'escape' }],
      },
    ],
  });
  const g = new Game(config(), { mission });
  // He stands at the lever and not in the middle of the pickup: the key does what is nearest.
  const p = g.s.players[0];
  p.position = [3, 0, 0];
  for (let i = 0; i < 10; i++) shoot(g, 'fiftyCal', [0, 1, 0], [0, 0, -1]);
  assert.equal(g.s.kills, 0);
  assert.equal(g.events.filter((e) => e.type === 'mission' && e.phase === 'blocked').length, 1);
  g.s.kit[0].frame.buttons = B.use;
  g.tick();
  assert.equal(g.runtime.phase, 'swing');
  shoot(g, 'pistol', [0, 1, 0], [0, 0, -1]);
  assert.equal(g.runtime.phase, 'escape');
  g.s.kit[0].frame.buttons = 0;
  g.tick();
  g.s.kit[0].frame.buttons = B.use;
  // He walks to the door and climbs in.
  for (let i = 0; i < 90 && p.vehicle === null; i++) g.tick();
  assert.equal(p.vehicle, 0);
  g.s.kit[0].frame.moveY = 1;
  // Three metres from standing: a car with weight takes more than half a second.
  run(g, 60);
  assert.equal(g.s.kills, 1);
  assert.equal(g.s.objective, null);
});
test('the five contingents carry matching looks without HP scaling', () => {
  for (const contingent of ['pilgrims', 'redBoar', 'orsola', 'guild', 'lantern'] as const) {
    const g = foe('levy', 14, 1, { contingent });
    assert.equal(lookOf('levy', g.s.army.view.look[0]).contingent, contingent);
    assert.equal(g.s.army.hp[0], 80);
  }
});

test('director checks every teammate, rejects glass and does not pop in after cover breaks', () => {
  // STAY.md rule 1: even behind brick, a nearby spawn is forbidden.
  const near = new Game(config(), {
    mission: arena({ director: { entries: [[0, 0, -23]], initialDelay: 0, waves: 1 } }),
    buildings: [building(wall([0, 2, -10], [12, 2, 0.1]))],
  });
  near.tick();
  assert.equal(near.s.army.view.count, 0);
  const mission = arena({ director: { entries: [[0, 0, -95]], initialDelay: 0, waves: 1 } });
  const g = new Game(config(2, 2), { mission, buildings: [building(wall([0, 2, -10], [9, 2, 0.1]))] });
  g.s.players[1].position[0] = 18;
  g.s.kit[0].frame.yaw = Math.PI;
  g.tick();
  assert.equal(g.s.army.view.count, 0);
  g.s.kit[1].frame.yaw = Math.PI;
  run(g, 30);
  assert.equal(g.s.army.view.count, 0);
  g.s.players[1].position[0] = 1;
  run(g, 30);
  assert.ok(g.s.army.view.count > 0);
  for (const surface of ['brick', 'glass'] as const) {
    const h = new Game(config(), { mission, buildings: [building(wall([0, 2, -10], [12, 2, 0.1], { surface }))] });
    h.tick();
    assert.equal(h.s.army.view.count > 0, surface === 'brick');
  }
  const broken = new Game(config(), { mission, buildings: [building(wall([0, 2, -10], [12, 2, 0.1]))] });
  broken.world.collapse(broken, 6);
  broken.tick();
  assert.equal(broken.s.army.view.count, 0);
});
test('restoring a live encounter preserves the bird, call timing, director history and next combinations', () => {
  const g = new Game(config(14), {
    mission: arena({
      setup: [{ spawn: { unit: 'falconer', at: [0, 0, -14] } }],
      director: { entries: [[0, 0, 30]], initialDelay: 0, quiet: [2, 2], waves: 5 },
    }),
  });
  run(g, 40);
  assert.ok(g.s.birds.length);
  const save = g.save();
  run(g, 155);
  const expected = g.save();
  g.restore(save);
  run(g, 155);
  assert.deepEqual(g.save(), expected);
});
test('a challenger stays locked to the accepting player when a closer teammate arrives', () => {
  const g = foe('duelist', 4, 2);
  g.s.kit[0].frame.weaponSlot = 3;
  run(g, 22);
  assert.equal(g.s.duel?.player, 0);
  assert.equal(g.s.duel?.accepted, true);
  g.s.players[1].position = [0, 0, -3];
  run(g, 35);
  assert.equal(g.s.army.target[0], 0);
  g.s.kit[1].frame.buttons = B.fire;
  g.tick();
  assert.equal(g.s.duel, null);
  assert.ok(g.s.army.rage[0]);
});

test('the looter takes a real dropped gun and the recovered slot keeps its original number', () => {
  const g = foe('looter', 1, 2, { weapons: ['pistol', 'carbine', 'knife'] });
  const p = g.s.players[0],
    f = g.s.kit[0].frame;
  f.weaponSlot = 1;
  g.tick();
  assert.equal(p.weapon, 'carbine');
  hurt(g, p, 100, [0, 0, -3]);
  g.s.kit[1].frame.buttons = B.use;
  run(g, 45);
  assert.ok(p.health > 0);
  assert.equal(g.s.pickups.length, 0);
  assert.ok(g.s.army.loot[0]);
  assert.equal(p.weapon, 'pistol');
  f.weaponSlot = 2;
  g.tick();
  assert.equal(p.weapon, 'knife');
  wound(g, 0, 100, [0, 0, 1], 'bullet');
  p.position = [...g.s.pickups[0].position];
  f.buttons = B.use;
  f.weaponSlot = 1;
  g.tick();
  assert.equal(p.weapon, 'carbine');
});

test('contingents change movement and the Guild breaks through occupied buildings', () => {
  // What each of them does in a fight is in manner.test.ts.
  const pilgrims = foe('levy', 15, 1, { contingent: 'pilgrims' }),
    ordinary = foe('levy', 15);
  run(pilgrims, 60);
  run(ordinary, 60);
  // On his knees while the other runs, then he walks on (MANNERS.md; more of it in manner.test.ts).
  assert.equal(ANIMS[pilgrims.s.army.view.anim[0]], 'pray');
  const knelt = pilgrims.s.army.view.z[0];
  assert.ok(ordinary.s.army.view.z[0] > knelt + 4);
  run(pilgrims, 150);
  assert.ok(pilgrims.s.army.view.z[0] > knelt + 4);
  // GAME-6: when called, foot soldiers close the distance. Those waiting keep
  // skirmishing. From five metres both must take at least half a metre.
  const called = foe('levy', 5, 1, { contingent: 'redBoar' });
  run(called, later(12) - 4);
  assert.ok(called.s.army.cast[0] && called.s.army.view.z[0] > -4.5);
  const boar = foe('levy', 5, 1, {
    contingent: 'redBoar',
    setup: [-4, -2, 2, 4].map((x) => ({ spawn: { unit: 'levy', at: [x, 0, -4], fixed: true } })),
  });
  run(boar, later(12) - 4);
  assert.equal(boar.s.army.cast[0], 0);
  assert.ok(boar.s.army.view.z[0] < -5.5);
  const hunters = foe('dog', 14, 1, { contingent: 'orsola' });
  run(hunters, later(20) - 8);
  assert.ok(Math.abs(hunters.s.army.view.x[0]) > 1.5);
  // The dark is theirs. They come when he looks away, each in his own time: how far on average, over some of them.
  const comes = (hour: number) => {
    const g = new Game(config(8), { capacity: 64, mission: arena({ contingent: 'lantern', setup: [{ weather: 'clear', hour }, { spawn: { unit: 'levy', count: 6, at: [0, 0, -15], fixed: true, yaw: Math.PI } }] }) }), { z } = g.s.army.view, from = [...z.subarray(0, 6)];
    g.s.kit[0].frame.yaw = Math.PI;
    run(g, 190);
    return from.reduce((n, was, i) => n + z[i] - was, 0) / 6;
  };
  assert.ok(comes(23) > comes(11) + 0.45, `${comes(23)} by night, ${comes(11)} by day`);
  const g = new Game(config(), {
    mission: arena({ contingent: 'guild', setup: [{ spawn: { unit: 'engineer', at: [0, 0, -6] } }] }),
    buildings: [building(wall([0, 1.5, -3], [7, 1.5, 0.09], { health: 100 }))],
  });
  run(g, 90);
  assert.equal(g.world.hp[0], 0);
});

test('distant ranks reserve space rather than entering an already packed doorway', () => {
  const g = new Game(config(), {
    mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -60], count: 1000, fixed: true } }] }),
  });
  const c = g.crowd;
  g.tick();
  assert.equal(c.count, 800);
  c.density[c.cell(1, 0)] = 3;
  const before = c.density[c.cell(0, 0)];
  assert.equal(c.reserve(0.9, 0, 1.1, 0), false);
  assert.equal(c.density[c.cell(0, 0)], before);
});
