import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission, type Spawn } from '../../src/sim/index.ts';
import { unit } from '../../src/sim/state.ts';
import { hidden, limitOf, press } from '../../src/sim/director.ts';
import { polygon } from '../../src/sim/region.ts';
import { enlist, problems } from '../../src/sim/population.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import type { Panel } from '../../src/shared/city.ts';
import { arena, building, config, wall } from './arenas.ts';
import { easeMen } from '../../src/sim/ease.ts';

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
    assert.ok(v.count >= 16, 'a town full of men');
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

test('a patrol that has stopped far away stands on the ground once somebody comes near', () => {
  const g = town({ population: [{ id: 'walkers', kind: 'patrol', groups: 1, count: 5 }], pressure: { limit: 0 } }),
    v = g.s.army.view,
    [q] = g.s.acts.squads,
    men = [...Array(q.count).keys()].map((k) => q.first + k);
  // As the height of a way over a slope leaves them, and then a noise makes them wait.
  for (const i of men) v.y[i] += 0.3;
  q.pause = g.s.time + 300;
  g.s.players[0].position = [v.x[q.first] + 30, 0, v.z[q.first]];
  run(g, 6);
  for (const i of men) assert.ok(Math.abs(v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4)) < 0.05, `man ${i} stands ${v.y[i].toFixed(2)} m up`);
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

test('a patrol that already stands on the first step of its new way walks on, and its round still ends', () => {
  const route: Vec3[] = [[15, 0, -45], [-15, 0, -45]];
  for (let cm = 0; cm <= 7; cm++) {
    const g = town({ population: [{ id: 'round', kind: 'patrol', at: route[0], route, count: 1 }], pressure: { limit: 0 } }, 1, 3, [45, 0, 45]),
      q = g.s.acts.squads[0], v = g.s.army.view, i = q.first, [from, to] = q.stops.map((k) => g.land.point(k));
    // The first step of a new way is 4 cm long. In mission 5 the pupil stood within 2 cm of its end, was not moving, and had done his round before it began. He did that for good.
    v.x[i] = from[0] + ((to[0] - from[0]) * cm) / 100 / Math.hypot(to[0] - from[0], to[2] - from[2]); v.z[i] = from[2];
    Object.assign(q, { way: [], done: 0, pause: 0, stop: 1 });
    run(g, 90);
    assert.ok(Math.hypot(v.x[i] - from[0], v.z[i] - from[2]) > 2, `${cm} cm on his way he stands still`);
    if (cm !== 4) continue;
    // At the other end he stands about for two seconds at least, and then goes back.
    let stood = 0, back = false;
    run(g, 30 * 60, () => { const d = Math.hypot(v.x[i] - to[0], v.z[i] - to[2]); if (d < 0.5) stood++; back ||= stood > 0 && d > 5; });
    assert.ok(stood > 60 && stood < 30 * 9, `he stood there for ${stood} ticks`);
    assert.ok(back, 'he never goes back');
  }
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
    if (g.s.acts.squads.some((o) => o.first === q.first && !o.awake)) calm = true;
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
    // Somebody who defends himself: one man every two and a half seconds, the closest first. Only men who see him press him,
    // so somebody who is much quicker than that keeps them all away and gets no rest.
    if (g.s.time % 75 === 0) {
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
      // A fifth more for whoever is alone.
      assert.ok(seconds >= 24.9 && seconds <= 54.1, seconds + ' s of rest');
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
  // Alone: whoever joins finds fewer than 14 in the fight, and brings his whole group of five.
  for (const seed of [1, 4, 6, 8]) atOnce(seed, 18);
});
function atOnce(seed: number, limit: number) {
  const g = town({ population: [{ kind: 'camp', groups: 8, count: 5 }], pressure: { limit: 10, rest: [600, 600] } }, 1, seed);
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
  assert.ok(v.count > 30, v.count + ' men');
  shoot(600, false);
  assert.ok(most >= 5 && most <= limit, most + ' at once');
  shoot(1800, true);
  assert.ok(most <= limit, most + ' at once');
  assert.ok(fallen >= 10, fallen + ' came in turn');
}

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
    // On regular they get clumsier first, then fewer.
    assert.ok(Math.abs(limitOf(g) / easeMen(g) - 14 * 1.5 * (round === 1 ? 1 : 0.75)) < 0.01);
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
  assert.ok(g.s.acts.hunts <= before, 'back in town the riders are not renewed');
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

test('civilians find their way across the whole town, each to his own place', () => {
  const g = town({ population: [], quiet: true });
  const goals: [string, Vec3][] = [
    ['a', [45, 0, -45]],
    ['b', [30, 0, 4]],
    ['c', [-45, 0, -45]],
  ];
  for (const [id, to] of goals) {
    g.runtime.act({ person: id, kind: 'neighbour', at: [-30, 0.1, 33] });
    g.runtime.act({ person: id, to, pace: id === 'c' ? 'walk' : 'run' });
  }
  run(g, 1250, () => {
    for (const h of g.s.people) assert.ok(!g.world.blocked(...h.position, 0.05, 1.5), h.id + ' in a wall at ' + h.position);
  });
  const left = (k: number) => Math.hypot(g.s.people[k].position[0] - goals[k][1][0], g.s.people[k].position[2] - goals[k][1][2]);
  assert.ok(left(0) < 1.5 && left(1) < 1.5, 'the runners are there');
  assert.ok(left(2) > 5, 'the walker is not');
  g.runtime.act({ person: 'c', to: [-15, 0, 15], pace: 'run' });
  run(g, 900);
  assert.ok(Math.hypot(g.s.people[2].position[0] + 15, g.s.people[2].position[2] - 15) < 1.5, 'ordered again on the way');
});

test('the map follows the town: a hole is a way, and a restart closes it', () => {
  // The middle house has no door. The wall to the south is weak here.
  const weak = panels.map((p) => (p.center[0] === 0 && p.center[2] === 7 ? { ...p, health: 50 } : p));
  const g = new Game(config(5), { mission: arena({ start: [-15, 0, 15], areas, acts: [act({ quiet: true, population: [] })] }), buildings: [building(...weak)], capacity: 50 });
  const south = weak.findIndex((p) => p.center[0] === 0 && p.center[2] === 7),
    room = () => g.land.near([0, 0.1, 0], 2),
    way = () => {
      if (room() < 0) return -1;
      g.land.spread(g.land.near([-15, 0, 15], 2), 400);
      return g.land.cost(room());
    };
  const count = g.land.count;
  assert.equal(way(), -1);
  g.tick();
  g.world.damage(g, south, 100, [0, 0, -5], [0, 1, 7]);
  g.tick();
  assert.ok(way() > 10, 'through the hole: ' + way());
  // The soldiers' own field sees it too.
  const flow = g.crowd.flows[0];
  flow.update(g.world, ...g.s.players[0].position);
  assert.ok(flow.distance(0.5, 0.1, 0.5) > 10);
  const save = g.save();
  g.restore();
  g.tick();
  assert.equal(way(), -1, 'whole again');
  assert.equal(g.land.count, count);
  g.restore(save);
  g.tick();
  assert.ok(way() > 10, 'and broken again');
});

/** Kills whoever is awake, so that the director is never held up by its limit. */
const sweep = (g: Game) => {
  const v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) g.runtime.retire(v.id[i]);
};
const phase = (g: Game, name: string) => g.events.some((e) => e.type === 'mission' && e.phase.startsWith(name));

test('small groups often, a crowd seldom, and more of the crowds from behind', () => {
  let small = 0,
    mobs = 0,
    behind = 0,
    first = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const g = town({ population: [], pressure: { limit: 20 } }, 1, seed, [15, 0, 15]);
    run(g, 30 * 330, () => {
      g.s.acts.heat = {};
      sweep(g);
      if (phase(g, 'encounter/')) small++;
      for (const e of g.events)
        if (e.type === 'mission' && e.phase === 'special/mob') {
          mobs++;
          first ||= g.s.time / 30;
          // The goal is to the north-east.
          if ((e.at![0] - 15) * 30 + (e.at![2] - 15) * -60 < 0) behind++;
          assert.ok(g.s.acts.announced.some((a) => a.band === 'mob' && a.units.length >= 10));
        }
    });
  }
  assert.ok(mobs >= 9 && mobs <= 20, mobs + ' mobs in 27 minutes');
  assert.ok(small > mobs * 3, small + ' small groups');
  assert.ok(first > 40, 'not at once: ' + first);
  assert.ok(behind >= mobs * 0.4, `${behind} of ${mobs} from behind`);
});

test('rest ends early for a team that walks on, but never before twelve seconds', () => {
  const rested = (walk: boolean) => {
    const g = town({ population: [], pressure: { limit: 0, rest: [40, 40] } }, 1, 2, [-45, 0, 45]);
    g.s.acts.mood = 'fade';
    run(g, 2);
    assert.equal(g.s.acts.mood, 'rest');
    const from = g.s.time;
    run(g, 30 * 52, () => {
      if (walk && g.s.time - from < 330) {
        const k = (g.s.time - from) / 330;
        g.s.players[0].position = [-45 + 90 * k, 0, 45 - 60 * k];
      }
      if (g.s.acts.mood === 'build' && !g.s.acts.fallen[99]) g.s.acts.fallen[99] = g.s.time;
    });
    return (g.s.acts.fallen[99] - from) / 30;
  };
  const still = rested(false),
    walking = rested(true);
  // Alone everybody gets a fifth more.
  assert.ok(Math.abs(still - 48) < 1, still + ' s');
  assert.ok(walking >= 12 && walking < 14, walking + ' s');
});

test('killing close by heats up, killing far away does not', () => {
  const heat = (d: number) => {
    const g = town({ population: [], pressure: { limit: 0 } });
    for (let n = 0; n < 20; n++) {
      g.runtime.act({ spawn: { unit: 'levy', at: [-15 + d, 0, 15], fixed: true, passive: true } });
      wound(g, g.s.army.view.count - 1, 999, [0, 0, 0], 'bullet');
    }
    // The army has moved, the director comes next.
    g.s.acts.heat = {};
    press(g);
    return g.runtime.intensity;
  };
  assert.ok(heat(3) > 0.5, 'close ' + heat(3));
  assert.ok(heat(20) < 0.02, 'far ' + heat(20));
});

test('a breath after the big moment is silent, whatever else wants to come', () => {
  const g = town({ population: [{ kind: 'camp', groups: 5 }], breath: 40 });
  for (const q of g.s.acts.squads) q.alert = 1e9;
  g.runtime.act({ send: ['levy', 'levy'], from: 'gate', group: 'sent' });
  const v = g.s.army.view;
  run(g, 30 * 39, () => {
    assert.ok(!phase(g, 'encounter/') && !phase(g, 'special/'));
    for (const q of g.s.acts.squads) assert.notEqual(q.going, 'march');
  });
  assert.equal(g.runtime.alive('sent'), 0);
  let after = false;
  run(g, 30 * 30, () => {
    if (g.s.acts.squads.some((q) => q.going === 'march' || q.awake)) after = true;
  });
  assert.ok(after && v.count > 0);
});

test('a friend who died is back within three seconds, away from the enemy', () => {
  const g = town({ population: [], pressure: { limit: 0 } }, 2);
  const [a, b] = g.s.players;
  hurt(g, b, 999, [0, 0, 0]);
  g.s.kit[1].bleed = 1;
  let ticks = 0;
  while (b.stance !== 'dead') g.tick();
  while (b.stance === 'dead' && ticks < 200) {
    g.tick();
    a.health = 100;
    ticks++;
  }
  assert.ok(ticks <= 90, ticks + ' ticks');
  assert.ok(b.health > 0 && g.land.near(b.position, 1) >= 0);
  assert.ok(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) < 40);
  assert.equal(g.s.acts.retries, 0, 'nobody had to start again');
});

test('when nobody is left to help, it takes two seconds and not twenty', () => {
  const g = town({ population: [], pressure: { limit: 0 } }, 3);
  for (const p of g.s.players) hurt(g, p, 999, [0, 0, 0]);
  let ticks = 0;
  while (g.s.acts.retries === 0 && ticks < 700) {
    g.tick();
    ticks++;
  }
  assert.ok(ticks <= 63, ticks + ' ticks');
  assert.ok(g.s.players.every((p) => p.health === 100 && p.stance === 'stand'));
});

test('a rest is a checkpoint, and none is saved in mid-air', () => {
  const g = town({ population: [], pressure: { limit: 0 } });
  run(g, 1500);
  sweep(g);
  g.s.acts.heat = {};
  g.s.acts.mood = 'fade';
  g.s.counters.progress = 1;
  run(g, 3);
  g.s.counters.progress = 2;
  g.restore();
  assert.equal(g.s.counters.progress, 1);
  const p = g.s.players[0];
  p.position[1] = 12;
  p.stance = 'air';
  g.s.checkpoint = true;
  g.tick();
  assert.ok(g.s.checkpoint, 'it waits');
  run(g, 130); // twelve metres take him 1.6 seconds now, and then he lies and gets up
  assert.ok(!g.s.checkpoint);
  g.restore();
  assert.ok(g.s.players[0].position[1] < 1, 'and saved on the ground');
});

test('an endless game never runs out of soldiers, and no number is given twice', () => {
  const g = new Game(config(6), {
    mission: arena({ start: [-15, 0, 15], areas, acts: [act({ population: [], refill: true, pressure: { limit: 8, mobs: false, specials: false } })] }),
    buildings: [building(...panels)],
    capacity: 120,
  });
  const v = g.s.army.view,
    dead = new Set<number>(),
    p = g.s.players[0];
  let came = 0;
  run(g, 30 * 900, () => {
    p.position = Math.floor(g.s.time / 900) % 2 ? [45, 0, -45] : [-45, 0, 45];
    const ids = new Set<number>();
    for (let i = 0; i < v.count; i++) {
      assert.ok(!ids.has(v.id[i]), 'two men with one number');
      ids.add(v.id[i]);
      if (g.s.army.hp[i] > 0) assert.ok(!dead.has(v.id[i]), 'a dead man walks');
    }
    for (const e of g.events) if (e.type === 'soldierDeath') dead.add(e.soldier);
    if (g.s.time % 30 === 0)
      for (let i = 0; i < v.count; i++)
        if (g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 45) {
          wound(g, i, 999, [0, 0, 0], 'bullet');
          dead.add(v.id[i]);
          came++;
          break;
        }
    for (const q of g.s.acts.squads) assert.ok(q.first + q.count <= v.count);
  });
  assert.ok(came > 150, came + ' came although there are only 120 slots');
  assert.ok(g.runtime.alive() > 0);
});

test('an act that several share can wait for the end of the one before', () => {
  const g = new Game(config(6), {
    mission: arena({
      start: [-15, 0, 15],
      areas,
      acts: [act({ id: 'one', region: ['gate'], quiet: true, population: [], done: (c) => !!c.counters.over }), act({ id: 'two', enter: 'done', quiet: true, population: [] })],
    }),
    buildings: [building(...panels)],
    capacity: 60,
  });
  run(g, 30);
  assert.equal(g.s.objective?.id, 'one', 'standing there is not enough');
  g.s.counters.over = 1;
  run(g, 1);
  assert.equal(g.s.objective?.id, 'two');
});

test('men of a patrol never stop inside each other', () => {
  for (const seed of [1, 2, 3]) {
    const g = town({ population: [{ id: 'walkers', kind: 'patrol', groups: 3, count: 5 }], pressure: { limit: 0 } }, 1, seed),
      v = g.s.army.view,
      close = new Map<string, number>();
    let longest = 0;
    run(g, 2700, () => {
      for (const q of g.s.acts.squads) {
        if (q.going !== 'walk') continue;
        const lead = q.first;
        if (Math.hypot(v.x[lead] + 15, v.z[lead] - 15) > 58) continue;
        for (let i = q.first; i < q.first + q.count; i++)
          for (let j = q.first; j < i; j++) {
            const key = i + '-' + j,
              n = Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.22 ? (close.get(key) ?? 0) + 1 : 0;
            close.set(key, n);
            longest = Math.max(longest, n);
          }
      }
    });
    assert.ok(longest < 45, `${longest} ticks inside each other with seed ${seed}`);
  }
});

test('every crowd has its officers, and authors who think of it keep theirs', () => {
  const officers = (g: Game, name: string) => {
    const a = g.s.army,
      code = a.groups.indexOf(name),
      all = [...Array(a.view.count).keys()].filter((i) => a.group[i] === code && a.hp[i] > 0);
    return [all.length, all.filter((i) => a.view.unit[i] === unit.sergeant || a.view.unit[i] === unit.bearer).length];
  };
  const g = town({ population: [{ id: 'host', kind: 'camp', units: ['levy'], count: 24 }, { id: 'few', kind: 'camp', units: ['levy'], count: 6 }], pressure: { limit: 0 } });
  const of = (count: number, group: string, more: Partial<Spawn> = {}) =>
    g.runtime.act({ spawn: { unit: 'levy', at: [15, 0, -15], count, fixed: true, group, pose: 'guard', ...more } });
  assert.equal(officers(g, 'host')[1], 1);
  assert.equal(officers(g, 'few')[1], 0);
  of(150, 'column');
  assert.deepEqual(officers(g, 'column'), [150, 6]);
  // Three small orders for one crowd.
  for (let n = 0; n < 3; n++) of(8, 'files');
  assert.deepEqual(officers(g, 'files'), [24, 1]);
  of(1, 'thought', { unit: 'sergeant' });
  of(24, 'thought');
  assert.deepEqual(officers(g, 'thought'), [25, 1]);
  of(200, 'stands', { pose: 'spectate' });
  assert.equal(officers(g, 'stands')[1], 0, 'people who only watch have none');
  const a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.view.unit[i] === unit.sergeant) assert.equal(a.hp[i], 105);
});

test('a mob brings an officer along', () => {
  const g = town({ population: [], pressure: { limit: 30 } }, 1, 5, [15, 0, 15]);
  let mobs = 0;
  run(g, 30 * 200, () => {
    g.s.acts.heat = {};
    const v = g.s.army.view;
    for (const q of g.s.acts.squads)
      if (q.hired && q.count >= 12 && !q.awake) {
        mobs++;
        const men = [...v.unit.subarray(q.first, q.first + q.count)];
        assert.ok(men.some((u) => u === unit.sergeant || u === unit.bearer), men.join());
      }
    sweep(g);
  });
  assert.ok(mobs > 0);
});

test('archers may stand on a roof nobody can walk to', () => {
  const roof: Vec3 = [30, 3.2, -30];
  const men = (perch: boolean) => {
    const g = town({ population: [{ id: 'bows', kind: 'guard', at: roof, count: 3, units: ['crossbowman'], perch }], pressure: { limit: 0 } }),
      v = g.s.army.view,
      code = g.s.army.groups.indexOf('bows');
    return { g, at: [...Array(v.count).keys()].filter((i) => g.s.army.group[i] === code).map((i) => [v.x[i], v.y[i], v.z[i]]) };
  };
  const up = men(true);
  assert.equal(up.at.length, 3);
  for (const [x, y, z] of up.at) assert.ok(Math.abs(y - 3.2) < 0.05 && Math.hypot(x - 30, z + 30) < 3);
  assert.deepEqual(problems(up.g), []);
  const down = men(false);
  for (const [, y] of down.at) assert.ok(y < 0.5, 'without it they come down');
  assert.equal(problems(down.g).length, 1);
});
test('an act may have no beacon at all', () => {
  const g = town({ beacon: null });
  run(g, 30);
  assert.equal(g.tick().snapshot.objective?.target ?? null, null);
  assert.deepEqual(problems(g), []);
});
test('men who flee go round a house, away from whoever is nearest', () => {
  // The house stands between him and the way straight out.
  const g = town({ population: [] }, 2, 11, [0, 0, 45]);
  g.runtime.act({ spawn: { unit: 'levy', at: [-15, 0, 15], group: 'gone', count: 1, pose: 'guard' } });
  const v = g.s.army.view,
    i = v.count - 1,
    [near, far] = g.s.players;
  v.x[i] = 0;
  v.z[i] = 9;
  near.position = [0, 0, 14];
  far.position = [0, 0, -45];
  g.runtime.act({ group: 'gone', pose: 'flee' });
  run(g, 240);
  assert.ok(Math.hypot(v.x[i] - near.position[0], v.z[i] - near.position[2]) > 20, `${v.x[i]} ${v.z[i]}`);
});
test('signals are remembered with their tick, and a checkpoint forgets what came after it', () => {
  const g = town({ population: [] });
  run(g, 10);
  g.runtime.act({ signal: 'gate/opens' });
  run(g, 5);
  const saved = g.save(),
    at = (id: string) => g.tick().snapshot.told!.find((t) => t.id === id)?.at;
  assert.equal(at('gate/opens'), 10);
  g.runtime.act({ signal: 'gate/falls' });
  g.runtime.act({ signal: 'gate/opens' });
  run(g, 5);
  assert.ok(at('gate/falls')! > 10 && at('gate/opens')! > 10);
  g.restore(saved);
  assert.equal(at('gate/opens'), 10);
  assert.equal(at('gate/falls'), undefined);
});
test('a patrol walks up a flight of steps in peace, and notices when the floor is gone', () => {
  const walk = (from: number, to: number) => {
    const g = town({ population: [] }, 1, 11, [15, 0, 45]);
    g.runtime.act({ spawn: { unit: 'levy', at: [-15, 0, 40], count: 3, fixed: true, pose: 'patrol' } });
    const v = g.s.army.view,
      first = v.count - 3,
      q = enlist(g, first, 0, { count: 3, going: 'walk' });
    // One straight line from the foot to the head of the steps. The ground below stays at 0 almost to the end.
    q.way = [-15, from, 40, -15, to, 10];
    for (let t = 0; t < 30 * 18 && !q.awake; t++) {
      g.tick();
      g.s.players[0].health = 100;
      g.s.army.wits.fill(0);
    }
    return q.awake;
  };
  assert.equal(walk(0, 4), false);
  assert.equal(walk(3, 4), true);
});
test('a patrol does not wake at a crack between two pieces of floor, and does at a hole in it', () => {
  /** A floor 3.4 m up, in pieces of 1.5 m, with this much air between them. */
  const crosses = (gap: number) => {
    const floor = Array.from({ length: 24 }, (_, n) => wall([-15, 3.3, 44 - n * (1.5 + gap)], [2, 0.1, 0.75], { kind: 'floor', health: 1e9 })),
      g = new Game(config(11), { mission: arena({ start: [15, 0, 45], areas, acts: [act({ population: [] })] }), buildings: [building(...panels, ...floor)] });
    g.runtime.act({ spawn: { unit: 'levy', at: [-15, 3.4, 44], count: 3, fixed: true, pose: 'patrol' } });
    const v = g.s.army.view, first = v.count - 3, q = enlist(g, first, 0, { count: 3, going: 'walk' });
    q.way = [-15, 3.4, 40, -15, 3.4, 20];
    let low = 9;
    for (let t = 0; t < 30 * 18 && !q.awake; t++) {
      g.tick();
      g.s.players[0].health = 100;
      g.s.army.wits.fill(0);
      if (!q.awake) low = Math.min(low, v.y[first], v.y[first + 1], v.y[first + 2]);
    }
    return { awake: q.awake, low };
  };
  assert.deepEqual(crosses(0.04), { awake: false, low: Math.fround(3.4) });
  assert.equal(crosses(0.5).awake, true);
});
