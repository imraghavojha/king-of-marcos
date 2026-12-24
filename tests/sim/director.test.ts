import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { registerPlan } from '../../src/sim/bands.ts';
import { BANDS, type Goal, type Said } from '../../src/sim/choice.ts';
import { LEVELS, levelOf } from '../../src/sim/difficulty.ts';
import { limitOf } from '../../src/sim/director.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { told } from './clock.ts';

// The rules of docs/DIRECTOR.md, sections 1, 5 and 6. The real plans live in groups/; whatever is not there yet stands in here.
for (const id of Object.keys(BANDS)) registerPlan({ id, roles: [{ id: 'all', units: BANDS[id].units }], begin: () => null, think() {}, place: () => false });

/** A long street with houses on both sides, so that there are ways, posts and corners. */
const panels: Panel[] = [];
for (const x of [-40, -13, 13, 40])
  for (const z of [-60, -30, 0, 30, 60])
    for (const [dx, dz, hx, hz] of [[0, -7, 7, 0.1], [0, 7, 7, 0.1], [-7, 0, 0.1, 7], [7, 0, 0.1, 7]]) panels.push(wall([x + dx, 1.5, z + dz], [hx, 1.5, hz], { health: 1e9 }));
const areas: Mission['areas'] = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80], radius: 4 } };
const act = (more: Partial<Act> = {}): Act => ({ id: 'street', region: ['town'], beacon: 'gate', population: [], done: () => false, ...more });
function street(more: Partial<Act> = {}, players = 1, seed = 3, difficulty: keyof typeof LEVELS = 'regular') {
  const g = new Game({ ...config(seed, players), difficulty }, { mission: arena({ start: [0, 0, 70], areas, acts: [act(more)] }), buildings: [building(...panels)], capacity: 1500 });
  g.runtime.act({ vehicle: 'pickup', at: [4, 0, 62], tag: 'truck' });
  return g;
}
const clear = (g: Game) => { const v = g.s.army.view; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) g.runtime.retire(v.id[i]); };
/** Everybody walks up and down the street, and whoever reaches them is gone. */
function encounters(g: Game, seconds: number, gap = 0) {
  const list: (Said & { at: number })[] = [];
  const known = new Set(g.s.acts.said);
  for (let t = 0; t < seconds * 30; t++) {
    g.s.players.forEach((p, i) => {
      p.position = [0, 0, 70 - 60 * Math.abs(Math.sin(g.s.time / 2400)) - i * gap];
      p.health = 100;
    });
    g.tick();
    g.s.acts.heat = {};
    clear(g);
    for (const x of g.s.acts.said) if (!known.has(x)) known.add(x) && list.push({ ...x, at: g.s.time });
  }
  return list;
}

test('no group, goal or direction comes twice in three, and going straight for them is not the rule', () => {
  let all = 0,
    kills = 0;
  const twice = { band: 0, goal: 0, side: 0 };
  for (const seed of [1, 2, 3]) {
    const list = encounters(street({}, 2, seed), 600, 14);
    list.forEach((x, i) => {
      all++;
      if (x.goal === 'kill') kills++;
      for (const key of ['band', 'goal', 'side'] as const) if (list.slice(Math.max(0, i - 2), i).some((w) => w[key] === x[key])) twice[key]++;
    });
  }
  assert.ok(all > 100, all + ' encounters');
  assert.ok(twice.band <= all * 0.01, `${twice.band} groups again in ${all}`);
  assert.ok(twice.side <= all * 0.05, `${twice.side} directions again in ${all}`);
  assert.ok(twice.goal <= all * 0.2, `${twice.goal} goals again in ${all}`);
  assert.ok(kills <= all * 0.45, `${kills} of ${all} only want to kill`);
});

test('a goal is about something: the truck, the gap between two friends, a place on the way', () => {
  const g = street({}, 2, 5),
    seen = new Set<Goal>();
  for (let t = 0; t < 30 * 500; t++) {
    g.s.players.forEach((p, i) => { p.position = [0, 0, 64 - i * 16]; p.health = 100; });
    g.tick();
    g.s.acts.heat = {};
    for (const b of g.s.bands) {
      seen.add(b.goal as Goal);
      if (b.goal === 'burn') assert.deepEqual(b.about, { car: 'truck' });
      if (b.goal === 'cut' || b.goal === 'kill') assert.ok(b.about && 'player' in b.about);
      if (b.goal === 'hold') assert.ok(b.about && 'at' in b.about && b.about.at[2] < 48, 'ahead of them');
    }
    clear(g);
  }
  for (const goal of ['burn', 'cut', 'hold', 'kill'] as const) assert.ok(seen.has(goal), [...seen].join());
});

test('a second front opens from another side, with another goal: always for three, alone only on hard', () => {
  const pairs = (players: number, difficulty: keyof typeof LEVELS) => {
    const g = street({ pressure: { mobs: false, specials: false, limit: 16 } }, players, 7, difficulty),
      out: [Said, Said][] = [];
    for (let t = 0; t < 30 * 240; t++) {
      for (const p of g.s.players) p.health = 100;
      const before = g.s.acts.said.at(-1);
      g.tick();
      g.s.acts.heat = {};
      clear(g);
      const { said } = g.s.acts;
      if (said.length > 1 && said.at(-2) !== before && said.at(-1) !== before && said.indexOf(before!) !== said.length - 2) out.push([said.at(-2)!, said.at(-1)!]);
    }
    return out;
  };
  assert.ok(pairs(3, 'easy').length > 2, 'three on easy');
  assert.ok(pairs(1, 'hard').length > 2, 'alone on hard');
  assert.equal(pairs(1, 'regular').length, 0);
  for (const [a, b] of [...pairs(3, 'regular'), ...pairs(1, 'hard')]) {
    assert.notEqual(a.band, b.band);
    assert.ok(Math.min((a.side - b.side) & 7, (b.side - a.side) & 7) >= 2, `${a.side} and ${b.side}`);
  }
  for (const [a, b] of pairs(1, 'hard')) assert.ok((a.goal === 'hold') !== (b.goal === 'hold'), `${a.goal} and ${b.goal}`);
});

test('players take turns', () => {
  const g = street({ pressure: { mobs: false, specials: false } }, 2, 9),
    order: number[] = [];
  let was = { ...g.s.acts.turns };
  for (let t = 0; t < 30 * 400; t++) {
    for (const p of g.s.players) p.health = 100;
    g.tick();
    g.s.acts.heat = {};
    clear(g);
    for (const [id, at] of Object.entries(g.s.acts.turns).sort((a, b) => a[1] - b[1])) if (was[+id] !== at) order.push(+id);
    was = { ...g.s.acts.turns };
  }
  assert.ok(order.length > 10);
  order.forEach((id, i) => i && assert.notEqual(id, order[i - 1], order.join('')));
});

test('hard differs in coordination, a restart takes that away first, and one more player is a quarter more men', () => {
  const men = (players: number, difficulty: keyof typeof LEVELS, retries = 0) => {
    const g = street({}, players, 1, difficulty);
    g.s.acts.retries = retries;
    return [limitOf(g), levelOf(g)] as const;
  };
  assert.equal(men(1, 'regular')[0], 14);
  assert.equal(men(4, 'regular')[0], 14 * 1.75);
  assert.ok(men(1, 'hard')[0] / men(1, 'easy')[0] < 1.3);
  assert.deepEqual(men(1, 'hard', 1), [men(1, 'hard')[0], LEVELS.regular]);
  assert.deepEqual(men(1, 'hard', 2), [men(1, 'hard')[0], LEVELS.easy]);
  assert.ok(men(1, 'hard', 3)[0] < men(1, 'hard')[0]);
});

test('an author can narrow it down, and order one by hand', () => {
  const only = encounters(street({ pressure: { mobs: false, specials: false, bands: ['shields', 'engineers'], goals: ['hold', 'burn'] } }, 1, 4), 300);
  assert.ok(only.length > 5);
  for (const x of only) assert.ok(['shields', 'engineers', 'none'].includes(x.band) && ['hold', 'burn', 'leave'].includes(x.goal), `${x.band} ${x.goal}`);
  const g = street({ pressure: { every: [500, 500], mobs: false, specials: false } });
  encounters(g, 20);
  g.runtime.act({ encounter: { band: 'smoke', goal: 'burn' } });
  assert.deepEqual(encounters(g, 5).map((x) => [x.band, x.goal]), [['smoke', 'burn']]);
  g.runtime.act({ encounter: { band: 'nobody' } });
  assert.throws(() => encounters(g, 2), /nobody/);
});

test('whoever was sent to be there first waits, loses patience and comes', () => {
  const g = street({ pressure: { every: [500, 500], mobs: false, specials: false } });
  g.s.director.next = 1e9;
  g.runtime.act({ encounter: { band: 'shields', goal: 'hold' } });
  for (let t = 0; t < 90; t++) g.tick();
  const q = g.s.acts.squads.find((q) => q.hired)!,
    v = g.s.army.view,
    at: Vec3 = [v.x[q.first], v.y[q.first], v.z[q.first]];
  assert.ok(q && !q.awake && at[2] < 45);
  for (let t = 0; t < 30 * 30; t++) g.tick();
  assert.ok(Math.hypot(v.x[q.first] - at[0], v.z[q.first] - at[2]) < 2, 'he waits');
  for (let t = 0; t < 30 * 40; t++) { g.tick(); g.s.players[0].health = 100; }
  assert.ok(q.awake || q.going === 'march');
});

test('the same checkpoint brings the same encounters', () => {
  const g = street({}, 3, 6);
  encounters(g, 40, 10);
  const saved = g.save(),
    first = encounters(g, 120, 10);
  g.restore(saved);
  const again = encounters(g, 120, 10);
  assert.ok(first.length > 4);
  assert.deepEqual(again, first);
});
test('a street full of people who live there does not silence the director', () => {
  const g = street({ pressure: { limit: 9, mobs: false, specials: false } }, 1, 2);
  // Twelve who are after him already: more than the limit.
  for (const at of [[-3, 0, 55], [3, 0, 55], [0, 0, 50]] as Vec3[]) g.runtime.act({ spawn: { unit: 'levy', at, count: 4, fixed: true, group: 'home' } });
  let sent = 0;
  for (let t = 0; t < 30 * 90; t++) {
    g.s.players[0].health = 100;
    g.s.acts.heat = {};
    g.tick();
    for (let i = 0; i < g.s.army.view.count; i++) if (g.s.army.groups[g.s.army.group[i]] === 'home') g.s.army.hp[i] = g.s.army.max[i];
    sent += g.events.filter((e) => e.type === 'mission' && e.phase.startsWith('encounter/') && !e.phase.endsWith('leave')).length;
    assert.ok(g.runtime.alive('director') <= 6, 'his share and no more');
  }
  assert.ok(sent > 0);
});
test('men on their way to a fight arrive, however much is being shot', () => {
  const g = street({ pressure: { every: [500, 500], mobs: false, specials: false } });
  g.s.director.next = 1e9;
  g.runtime.act({ encounter: { band: 'smoke', goal: 'kill' } });
  const p = g.s.players[0],
    v = g.s.army.view;
  let q = g.s.acts.squads.find((q) => q.hired);
  for (let t = 0; t < 30 * 40 && !q?.awake; t++) {
    p.health = 100;
    // Somebody fires three times a second, and they hear it.
    if (g.s.time % 10 === 0) for (let i = 0; i < v.count; i++) g.s.army.startle[i] = Math.max(g.s.army.startle[i], 4);
    g.tick();
    q ??= g.s.acts.squads.find((q) => q.hired);
  }
  assert.ok(q?.awake, 'still on the way after 40 s');
});
test('while they breathe nobody shoots at whoever is badly hurt, except on hard, and in a fight nobody is spared', () => {
  const shots = (mood: 'rest' | 'build', difficulty: keyof typeof LEVELS) => {
    const g = street({ pressure: { every: [500, 500], mobs: false, specials: false } }, 1, 3, difficulty);
    for (const x of [-3, 0, 3]) g.runtime.act({ spawn: { unit: 'crossbowman', at: [x, 0, 50], count: 1, fixed: true } });
    let n = 0;
    for (let t = 0; t < 30 * 20; t++) {
      Object.assign(g.s.acts, { mood, moodAt: g.s.time, restUntil: 1e9 });
      g.s.acts.heat = {};
      g.s.players[0].health = 25;
      const { events } = g.tick();
      // Whoever has drawn already lets go.
      if (t > told(30)) n += events.filter((e) => e.type === 'projectile').length;
    }
    return n;
  };
  assert.equal(shots('rest', 'regular'), 0);
  assert.ok(shots('rest', 'hard') > 0, 'hard');
  assert.ok(shots('build', 'regular') > 0, 'build');
});
test('in open country they come from far down the road, never into the middle of the view', () => {
  // Nothing to hide behind for 300 m.
  const open = { ...areas, town: polygon([[-130, -130], [130, -130], [130, 130], [-130, 130]], 1.5, 3), gate: { center: [0, 0, -120] as Vec3, radius: 4 } };
  const g = new Game(config(4, 2), { mission: arena({ start: [0, 0, 0], areas: open, acts: [act({ pressure: { mobs: false, specials: false } })] }), buildings: [building(wall([0, 1.5, -129], [2, 1.5, 0.1], { health: 1e9 }))], capacity: 1500 });
  // One looks north, one looks south.
  const [a, b] = g.s.players;
  let came = 0;
  for (let t = 0; t < 30 * 60; t++) {
    a.yaw = g.s.kit[0].frame.yaw = 0;
    b.yaw = g.s.kit[1].frame.yaw = Math.PI;
    for (const p of g.s.players) p.health = 100;
    g.s.acts.heat = {};
    const { events } = g.tick();
    for (const e of events) {
      if (e.type !== 'mission' || !e.phase.startsWith('encounter/') || !e.at) continue;
      came++;
      for (const p of g.s.players) assert.ok(Math.hypot(e.at[0] - p.position[0], e.at[2] - p.position[2]) > 85, e.at.join());
    }
  }
  assert.ok(came > 0);
});
