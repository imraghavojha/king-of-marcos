import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { hidden, limitOf } from '../../src/sim/director.ts';
import { polygon } from '../../src/sim/region.ts';
import { problems } from '../../src/sim/population.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { Panel } from '../../src/shared/city.ts';
import { arena, building, config, wall } from './arenas.ts';

/** Nine houses in a grid of streets. Each has a door to the south, except the sealed one in the middle. */
const panels: Panel[] = [];
for (const x of [-30, 0, 30])
  for (const z of [-30, 0, 30]) {
    const sealed = !x && !z,
      side = (at: Vec3, half: Vec3, more: Partial<Panel> = {}) => panels.push(wall(at, half, { health: 1e9, ...more }));
    side([x, 1.5, z - 7], [7, 1.5, 0.1]);
    side([x - 7, 1.5, z], [0.1, 1.5, 7]);
    side([x + 7, 1.5, z], [0.1, 1.5, 7]);
    side([x, 1.5, z + 7], [7, 1.5, 0.1], sealed ? {} : { opening: [-1, -1.5, 1, 1.2] });
    side([x, 0.05, z], [7, 0.05, 7], { kind: 'floor' });
    side([x, 3.1, z], [7, 0.1, 7], { kind: 'roof' });
  }
const areas: Mission['areas'] = {
  town: polygon(
    [
      [-50, -50],
      [50, -50],
      [50, 50],
      [-50, 50],
    ],
    1.5,
    3,
  ),
  gate: { center: [45, 0, -45], radius: 4 },
};
const act = (more: Partial<Act> = {}): Act => ({
  id: 'town',
  region: ['town'],
  beacon: 'gate',
  done: () => false,
  population: [{ id: 'walkers', kind: 'patrol', groups: 3 }],
  ...more,
});
const town = (more: Partial<Act> = {}, players = 1, seed = 11, start: Vec3 = [-15, 0, 15]) =>
  new Game(config(seed, players), {
    mission: arena({ start, areas, acts: [act(more)] }),
    buildings: [building(...panels)],
    capacity: 1500,
  });
function run(g: Game, ticks: number, each?: () => void) {
  while (ticks--) {
    g.tick();
    for (const p of g.s.players) p.health = 100;
    each?.();
  }
}

test('every man stands where he can walk to the players, out of their sight', () => {
  for (let seed = 1; seed < 9; seed++) {
    const g = town({}, 1, seed),
      v = g.s.army.view,
      home = g.land.near(g.s.players[0].position, 2);
    assert.ok(v.count > 25, 'a town full of men');
    for (let i = 0; i < v.count; i++) {
      const at: Vec3 = [v.x[i], v.y[i], v.z[i]],
        square = g.land.near(at, 1);
      assert.equal(g.land.part[square], g.land.part[home], 'reachable');
      assert.ok(Math.abs(at[0]) > 7 || Math.abs(at[2]) > 7, 'nobody in the sealed house');
      assert.ok(hidden(g, ...at), 'unseen');
      assert.ok(!g.world.blocked(...at, 0.28, 1.7), 'not in a wall');
    }
  }
});

test('places nobody can walk to are named', () => {
  const g = town({ population: [{ id: 'monk', kind: 'guard', at: [0, 0, 0] }, { id: 'post', kind: 'guard', at: 'gate' }] });
  assert.deepEqual(problems(g), ['town: monk is 8 m from ground they can walk to']);
});

test('no street is empty', () => {
  const g = town(),
    { land } = g,
    v = g.s.army.view;
  // Around the players themselves nobody can be placed unseen.
  const empty = land.of[0].filter((i) => {
    if (Math.hypot(land.x[i] + 15, land.z[i] - 15) < 45) return false;
    for (let j = 0; j < v.count; j++) if (Math.hypot(v.x[j] - land.x[i], v.z[j] - land.z[i]) < 32) return false;
    return true;
  });
  assert.equal(empty.length, 0);
});

test('a quiet act stays empty until the director may work', () => {
  const g = town({ quiet: true, population: [] });
  run(g, 60);
  assert.equal(g.s.army.view.count, 0);
  g.runtime.act({ director: true });
  run(g, 60);
  assert.ok(g.s.army.view.count > 15);
});

test('patrols walk real ways, never through a wall, and cover ground', () => {
  const g = town({ population: [{ id: 'walkers', kind: 'patrol', groups: 4 }], pressure: { limit: 0 } }),
    v = g.s.army.view,
    code = g.s.army.groups.indexOf('walkers');
  g.s.players[0].position = [-49, 0, 49];
  const men = [...Array(v.count).keys()].filter((i) => g.s.army.group[i] === code),
    seen = men.map(() => new Set<string>());
  assert.equal(men.length, 16);
  run(g, 2400, () => {
    for (const [n, i] of men.entries()) {
      if (!v.pose[i]) continue;
      assert.ok(!g.world.blocked(v.x[i], v.y[i], v.z[i], 0.12, 1.6), `man ${i} in a wall at ${[v.x[i], v.z[i]].map((n) => n.toFixed(2))} tick ${g.s.time} ${JSON.stringify(g.s.acts.squads.find((q) => i >= q.first && i < q.first + q.count))}`);
      seen[n].add(Math.round(v.x[i] / 5) + ',' + Math.round(v.z[i] / 5));
    }
  });
  const covered = seen.map((s) => s.size).sort((a, b) => a - b);
  assert.ok(covered[8] >= 8, 'half of them see eight places or more: ' + covered);
});

test('an authored route is followed in order', () => {
  const route: Vec3[] = [
    [15, 0, -45],
    [-15, 0, -45],
    [-45, 0, -15],
  ];
  const g = town({ population: [{ id: 'round', kind: 'patrol', at: [15, 0, -45], route, count: 2 }], pressure: { limit: 0 } }, 1, 3, [45, 0, 45]);
  const i = g.s.army.view.count && g.s.acts.squads[0].first,
    v = g.s.army.view,
    passed: number[] = [];
  run(g, 6000, () => {
    const k = route.findIndex((p) => Math.hypot(p[0] - v.x[i], p[2] - v.z[i]) < 1.5);
    if (k >= 0 && passed.at(-1) !== k) passed.push(k);
  });
  assert.deepEqual(passed.slice(0, 4), [0, 1, 2, 0]);
});

test('patrols cross the ground between the players and their goal', () => {
  let met = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const g = town({ pressure: { limit: 0 } }, 1, seed);
    let near = false;
    run(g, 2700, () => {
      for (const q of g.s.acts.squads) if (q.going === 'walk' && Math.hypot(g.s.army.view.x[q.first] + 15, g.s.army.view.z[q.first] - 15) < 26) near = true;
    });
    if (near) met++;
  }
  assert.ok(met >= 5, met + ' of 6');
});

test('men who lost the players go back to walking about', () => {
  const g = town({ population: [{ id: 'post', kind: 'guard', at: [45, 0, 45] }], pressure: { limit: 0 } });
  const q = g.s.acts.squads[0];
  g.s.players[0].position = [-49, 0, -49];
  wound(g, q.first, 5, [0, 0, 0], 'bullet');
  run(g, 12);
  assert.ok(q.awake);
  let calm = false;
  run(g, 900, () => {
    g.s.players[0].position = [-49, 0, -49];
    if (!q.awake) calm = true;
  });
  // From 120 m away he either comes for them or gives up. He never stands there for good.
  assert.ok(calm || Math.hypot(g.s.army.view.x[q.first] + 49, g.s.army.view.z[q.first] + 49) < 95);
});

test('the director builds up, peaks, lets go and rests as long as it should', () => {
  const g = town({ population: [], pressure: { limit: 12, rest: [25, 45] } });
  const moods: [string, number][] = [];
  let late = 0,
    awake = 0;
  run(g, 30 * 420, () => {
    const p = g.s.players[0];
    for (const e of g.events) if (e.type === 'mission' && e.phase.startsWith('director/')) moods.push([e.phase.slice(9), g.s.time]);
    // Somebody who defends himself: one man every two seconds, the closest first.
    if (g.s.time % 45 === 0) {
      const v = g.s.army.view;
      let best = -1,
        d = 20;
      for (let i = 0; i < v.count; i++) {
        const r = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
        if (g.s.army.hp[i] > 0 && !v.pose[i] && r < d) {
          d = r;
          best = i;
        }
      }
      if (best >= 0) wound(g, best, 999, [0, 0, 0], 'bullet');
    }
    awake = Math.max(awake, g.runtime.remaining());
    if (g.s.acts.mood === 'rest' && g.events.some((e) => e.type === 'mission' && e.phase.startsWith('encounter/'))) late++;
  });
  const order = ['build', 'peak', 'fade', 'rest'];
  assert.ok(moods.filter(([m]) => m === 'rest').length >= 2, 'at least two full rounds: ' + moods.map((m) => m.join('@')));
  moods.forEach(([m], i) => i && assert.equal(order.indexOf(m), (order.indexOf(moods[i - 1][0]) + 1) % 4));
  for (let i = 1; i < moods.length; i++)
    if (moods[i - 1][0] === 'rest') {
      const seconds = (moods[i][1] - moods[i - 1][1]) / 30;
      assert.ok(seconds >= 24.9 && seconds <= 45.1, seconds + ' s of rest');
    }
  assert.equal(late, 0, 'nobody is sent while they rest');
  assert.ok(awake <= 30, awake + ' awake');
});

test('specials are heard at a real place seconds before they come', () => {
  const g = town({ population: [], quiet: false });
  let heard = 0,
    came = 0;
  run(g, 30 * 240, () => {
    g.s.acts.heat = {};
    for (const e of g.events)
      if (e.type === 'mission' && e.phase.startsWith('special/')) {
        assert.ok(e.at && g.land.near(e.at, 1) >= 0);
        heard = g.s.time;
      }
    for (let i = 0; i < g.s.army.view.count; i++) if (g.s.army.hp[i] > 0 && !g.s.army.view.pose[i]) wound(g, i, 999, [0, 0, 0], 'bullet');
    if (heard && g.s.acts.announced.length === 0 && !came) came = g.s.time - heard;
  });
  assert.ok(came >= 105, came + ' ticks of warning');
});

test('groups come from different sides and not only from ahead', () => {
  const g = town({ population: [] }, 1, 5, [15, 0, 15]);
  const sides = new Set<number>(),
    p = g.s.players[0];
  let count = g.s.army.view.count;
  run(g, 30 * 200, () => {
    g.s.acts.heat = {};
    const v = g.s.army.view;
    for (; count < v.count; count++) sides.add(Math.round((Math.atan2(v.x[count] - p.position[0], v.z[count] - p.position[2]) * 2) / Math.PI) & 3);
    for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) wound(g, i, 999, [0, 0, 0], 'bullet');
  });
  assert.ok(sides.size >= 3, [...sides].join());
});

test('a weak team is given something, a strong one is not', () => {
  const play = (health: number) => {
    const g = town({ population: [] });
    const before = g.s.pickups.length;
    for (let t = 0; t < 600; t++) {
      g.tick();
      g.s.players[0].health = health;
    }
    return [g, g.s.pickups.slice(before).filter((k) => g.s.acts.gifts.some((q) => q[0] === k.position[0]))] as const;
  };
  const [g, gifts] = play(30);
  assert.ok(gifts.length >= 1 && gifts.length <= 2, gifts.length + ' gifts');
  for (const k of gifts) assert.ok(g.land.near(k.position, 1) >= 0);
  assert.equal(play(100)[1].length, 0);
});

test('a team that stands still gets no peace', () => {
  const waves = (move: boolean) => {
    const g = town({ population: [] });
    run(g, 30 * 150, () => {
      g.s.acts.heat = {};
      if (move && g.s.time % 300 === 0) g.s.players[0].position = [g.s.players[0].position[0] < 0 ? 15 : -15, 0, 15];
      for (let i = 0; i < g.s.army.view.count; i++) if (g.s.army.hp[i] > 0 && !g.s.army.view.pose[i]) wound(g, i, 999, [0, 0, 0], 'bullet');
    });
    return g.s.director.waves;
  };
  const still = waves(false),
    moving = waves(true);
  assert.ok(still > moving, `${still} against ${moving}`);
});

test('the same seed gives the same town, also after a restart', () => {
  const g = town(),
    twin = town();
  run(g, 900);
  run(twin, 900);
  assert.deepEqual(g.s.army.view, twin.s.army.view);
  const save = g.save();
  run(g, 600);
  const view = structuredClone(g.s.army.view);
  g.restore(save);
  run(g, 600);
  assert.deepEqual(g.s.army.view, view);
});

test('a shot brings the nearest, up to the limit, and the others as those fall', () => {
  const g = town({ population: [{ kind: 'camp', groups: 8, count: 5 }], pressure: { limit: 10, rest: [600, 600] } }, 1, 4);
  const v = g.s.army.view,
    a = g.s.army;
  let most = 0,
    fallen = 0;
  g.s.kit[0].frame.pitch = 1.2;
  const shoot = (ticks: number, kill: boolean) =>
    run(g, ticks, () => {
      // Nobody new from the director, but no relief either.
      g.s.acts.heat = {};
      g.s.acts.nextSpecial = g.s.director.next = 1e9;
      g.s.players[0].ammo = 5;
      g.s.kit[0].frame.buttons = g.s.time % 30 < 2 ? 1 : 0;
      most = Math.max(most, g.runtime.remaining());
      if (kill && g.s.time % 60 === 0)
        for (let i = 0; i < v.count; i++)
          if (a.hp[i] > 0 && !v.pose[i]) {
            wound(g, i, 999, [0, 0, 0], 'bullet');
            fallen++;
            break;
          }
    });
  assert.ok(v.count > 45, v.count + ' men');
  shoot(600, false);
  assert.ok(most >= 5 && most <= 15, most + ' at once');
  shoot(1800, true);
  assert.ok(most <= 15, most + ' at once');
  assert.ok(fallen >= 10, fallen + ' came in turn');
});

test('nobody is fed into the fight while the players are meant to breathe', () => {
  const g = town({ population: [{ kind: 'camp', groups: 8, count: 5 }], pressure: { limit: 10 } }, 1, 4);
  for (const q of g.s.acts.squads) q.alert = 1e9;
  let came = 0;
  run(g, 900, () => {
    g.s.acts.mood = 'rest';
    g.s.acts.restUntil = 1e9;
    came = Math.max(came, g.s.acts.squads.filter((q) => q.going === 'march').length);
  });
  assert.equal(came, 0);
  g.s.acts.restUntil = 0;
  run(g, 60);
  assert.ok(g.s.acts.squads.some((q) => q.awake || q.going === 'march'));
});

test('a group sent right after a restart waits until the pause is over', () => {
  const g = town({ population: [], pressure: { limit: 0 } });
  g.s.retry = true;
  run(g, 1);
  g.runtime.act({ send: ['levy', 'levy'], from: 'gate', group: 'sent' });
  run(g, 260);
  assert.equal(g.runtime.alive('sent'), 0);
  run(g, 620);
  assert.equal(g.runtime.alive('sent'), 2);
});

test('a restart puts everybody on his feet, away from the crowd that killed them', () => {
  const g = town({ population: [] }, 3);
  const chased: Vec3[] = [
    [-13, 0, 15],
    [-15, 0, 18],
    [-17, 0, 12],
  ];
  for (const at of chased) g.runtime.act({ spawn: { unit: 'levy', at, count: 5, fixed: true } });
  for (const q of g.s.acts.squads.slice(0, 4)) {
    for (let i = q.first; i < q.first + q.count; i++) [g.s.army.view.x[i], g.s.army.view.z[i]] = [-15 + (i % 5), 16];
    wound(g, q.first, 1, [0, 0, 0], 'bullet');
  }
  hurt(g, g.s.players[2], 999, [0, 0, 0]);
  run(g, 1);
  g.s.players[2].health = 0;
  g.s.checkpoint = true;
  g.tick();
  for (let round = 1; round <= 2; round++) {
    g.s.retry = true;
    g.tick();
    assert.equal(g.s.acts.retries, round);
    for (const p of g.s.players) {
      assert.ok(p.health > 90 && p.stance !== 'downed' && p.stance !== 'dead');
      assert.ok(g.land.near(p.position, 1) >= 0);
    }
    assert.ok(limitOf(g) < 14 * 2.1 * 0.67 ** round + 0.01);
    let harm = 0;
    for (let t = 0; t < 120; t++) harm += g.tick().events.filter((e) => e.type === 'playerHurt').length;
    assert.equal(harm, 0, 'four seconds to breathe');
  }
});

test('whoever leaves the mission is hunted until he comes back, and nothing breaks', () => {
  const g = town({ population: [], pressure: { limit: 0 } }, 1, 3);
  const p = g.s.players[0],
    v = g.s.army.view;
  const walk = (yaw: number, ticks: number) => {
    let quiet = 0,
      longest = 0;
    run(g, ticks, () => {
      g.input(0, { seq: g.s.time, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 });
      const close = [...g.s.army.view.x.subarray(0, v.count)].some((x, i) => g.s.army.hp[i] > 0 && Math.hypot(x - p.position[0], v.z[i] - p.position[2]) < 60);
      quiet = close || g.events.some((e) => e.type === 'mission' && e.phase === 'special/horn') ? 0 : quiet + 1;
      longest = Math.max(longest, quiet);
    });
    return longest / 30;
  };
  p.position = [-49, 0, 20];
  g.s.army.hp.fill(0);
  // West, for a minute and a half, out of town.
  const longest = walk(Math.PI / 2, 2700);
  assert.ok(p.position[0] < -200, 'nothing stops him');
  assert.ok(g.s.acts.hunts >= 3, g.s.acts.hunts + ' hunts');
  assert.ok(longest < 25, longest + ' s without a rider or a horn');
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0) assert.ok(v.y[i] > -1 && Number.isFinite(v.x[i]));
  p.position = [-20, 0, 15];
  g.input(0, { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
  run(g, 60);
  assert.deepEqual(g.s.acts.outside, {});
  const before = g.s.acts.hunts;
  run(g, 600);
  assert.equal(g.s.acts.hunts, before, 'back in town the riders are not renewed');
});

test('resume gives a group its old life back', () => {
  const g = town({ population: [{ id: 'fire', kind: 'camp', at: [45, 0, 45] }], pressure: { limit: 0 } });
  const q = g.s.acts.squads[0],
    men = () => [...g.s.army.view.pose.subarray(q.first, q.first + q.count)],
    before = men();
  g.runtime.act({ group: 'fire', pose: 'flee' });
  run(g, 20);
  g.runtime.act({ group: 'fire', pose: 'resume' });
  run(g, 60);
  assert.deepEqual(men(), before);
  assert.equal(q.awake, false);
});

test('a gap a hand too narrow does not hold anybody for good', () => {
  // Two walls with 52 cm between them. A man's circle is 56 cm wide.
  const slit = [wall([-9.76, 1.5, 0], [10, 1.5, 0.05], { health: 1e9 }), wall([10.76, 1.5, 0], [10, 1.5, 0.05], { health: 1e9 })],
    m = arena({
      start: [0, 0, 6],
      areas: { all: { center: [0, 0, 0], radius: 18 } },
      acts: [act({ region: ['all'], beacon: [0, 0, 9], population: [], quiet: true })],
    }),
    g = new Game(config(3), { mission: m, buildings: [building(...slit)], capacity: 50 });
  // The map says there is a way, as it does at some corners of the town.
  const from = g.land.at(0.5, 0, -0.5),
    to = g.land.at(0.5, 0, 0.5);
  assert.ok(from >= 0 && to >= 0);
  g.land.links[from * 8 + 2] = to;
  g.land.links[to * 8 + 3] = from;
  g.runtime.act({ spawn: { unit: 'levy', at: [0.3, 0, -3], fixed: true } });
  let through = false;
  run(g, 1200, () => {
    g.s.players[0].position = [0, 0, 6];
    if (g.s.army.view.z[0] > 0.4) through = true;
  });
  assert.ok(through);
});
