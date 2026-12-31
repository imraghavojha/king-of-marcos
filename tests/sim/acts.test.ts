import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import { pose } from '../../src/sim/roles.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { PACE } from './clock.ts';

const phases: string[] = [];
function run(g: Game, ticks: number, until?: () => boolean) {
  while (ticks-- && !until?.()) for (const e of g.tick().events) if (e.type === 'mission') phases.push(e.phase);
}
/** Walks with real input, as a person would. */
function walk(g: Game, to: Vec3, ticks = 900, id = 0) {
  const p = g.s.players[g.playerIndex(id)];
  let seq = 0;
  run(g, ticks, () => {
    const dx = to[0] - p.position[0],
      dz = to[2] - p.position[2];
    const there = Math.hypot(dx, dz) < 0.6;
    g.input(id, {
      seq: seq++,
      moveX: 0,
      moveY: there ? 0 : 1,
      yaw: Math.atan2(-dx, -dz),
      pitch: 0,
      buttons: Button.sprint,
      weaponSlot: 0,
    });
    return there;
  });
}
const flat = building(wall([0, 3, 0], [5, 0.1, 5], { kind: 'floor' }));
const areas: Mission['areas'] = {
  flat: { center: [0, 4, 0], radius: 7, height: 1.4 },
  // The planned way out, at the north side.
  stairs: { center: [0, 3, -4.5], radius: 1, height: 1 },
  yard: polygon([[-40, -90], [40, -90], [40, -9], [-40, -9]], 0, 2),
  gate: { center: [0, 0, -80], radius: 4 },
};
const home: Act = {
  id: 'home',
  goal: 'Get out',
  region: ['flat'],
  beacon: 'stairs',
  quiet: true,
  settle: [{ weather: 'fog', hour: 7 }],
  done: (ctx) => ctx.inside('stairs'),
};
const yard: Act = {
  id: 'yard',
  goal: 'Reach the gate',
  region: ['yard'],
  beacon: 'gate',
  arrive: [{ signal: 'bell' }],
  population: [
    { id: 'fire', kind: 'camp', count: 5 },
    { id: 'post', kind: 'guard', at: [20, 0, -60] },
  ],
  done: (ctx) => ctx.inside('gate'),
};
const mission = (acts: Act[] = [home, yard], more: Partial<Mission> = {}) =>
  arena({ start: [0, 3.1, 0], areas, acts, ...more });
const game = (m = mission(), players = 1, seed = 5) =>
  new Game(config(seed, players), { mission: m, buildings: [flat], capacity: 400 });

test('the reported case: over the balcony instead of down the stairs', () => {
  const g = game();
  phases.length = 0;
  assert.equal(g.s.objective?.id, 'home');
  // West, where nothing was planned. This spot is in no act at all.
  walk(g, [-12, 0, 4]);
  assert.ok(g.s.players[0].position[1] < 0.5, 'on the ground');
  assert.equal(g.s.objective?.id, 'home');
  walk(g, [-12, 0, -14]);
  assert.equal(g.s.objective?.id, 'yard', 'the mission followed the player');
  assert.equal(g.s.weather, 'fog', 'the skipped act left its state behind');
  assert.equal(phases.filter((p) => p === 'bell').length, 1);
  assert.equal(g.runtime.alive('fire'), 5);
  g.s.director.enabled = false;
  for (let i = 0; i < g.s.army.view.count; i++) wound(g, i, 999, [0, 0, 0], 'bullet');
  walk(g, [0, 0, -80]);
  run(g, 2);
  assert.equal(g.s.objective, null, 'and it can be finished');
  assert.ok(phases.includes('complete'));
});

test('the planned way does not run the settle list', () => {
  const g = game();
  walk(g, [0, 3, -4.6]);
  run(g, 2);
  assert.equal(g.s.objective?.id, 'yard');
  assert.equal(g.s.weather, undefined);
});

test('skipping two acts settles both, in order, once', () => {
  const step = (id: string, area: string): Act => ({
    id,
    region: [area],
    beacon: area,
    arrive: [{ signal: 'arrive/' + id }],
    settle: [{ signal: 'settle/' + id }],
    done: () => false,
  });
  const g = game(mission([step('a', 'flat'), step('b', 'stairs'), step('c', 'yard')]));
  phases.length = 0;
  g.s.players[0].position = [0, 0, -30];
  run(g, 40);
  assert.deepEqual(
    phases.filter((p) => !p.startsWith('encounter')),
    ['a', 'arrive/a', 'settle/a', 'settle/b', 'c', 'arrive/c'],
  );
});

test('a later act that is already done carries the mission along, an empty one does not', () => {
  const last: Act = { id: 'last', region: ['gate'], beacon: 'gate', done: (ctx) => ctx.alive('nobody') === 0 };
  const lever: Act = { ...yard, population: [], done: (ctx) => !!ctx.counters.lever };
  const g = game(mission([home, lever, last]));
  run(g, 5);
  assert.equal(g.s.objective?.id, 'home', 'nobody left is not a victory before anybody came');
  g.s.counters.lever = 1;
  run(g, 1);
  assert.equal(g.s.objective?.id, 'yard');
  run(g, 1);
  assert.equal(g.s.objective?.id, 'last');
});

test('one player who leaves takes the mission along and leaves the others in peace', () => {
  const g = game(mission(), 3);
  const at = [...g.s.players[1].position];
  g.s.players[2].position = [0, 0, -30];
  run(g, 3);
  assert.equal(g.s.objective?.id, 'yard');
  // Places are counted in steps of a quarter of a millimetre, see onGrid.
  assert.ok(Math.hypot(...g.s.players[1].position.map((v, i) => v - at[i])) < 1e-3, String(g.s.players[1].position));
});

// The rule has changed with "nobody appears where a player could have been looking" (continuity.ts): whoever has a place of his own in a later act used to come when that
// act began, on ground the players had just walked over. Now he is there from the first tick, and only what fills the streets waits.
test('ground shared by two acts: whoever has a place in the later one stands there from the start, the street waits, and nobody comes out of nothing', () => {
  const g = game(mission([{ ...home, region: ['flat', 'yard'], done: () => false }, yard]));
  g.s.players[0].position = [0, 0, -30];
  const { army } = g.s, v = army.view, posts = () => [...Array(v.count).keys()].map((i) => [army.groups[army.group[i]], Math.round(v.x[i]), Math.round(v.z[i])].join());
  const was = posts();
  assert.ok(was.length > 0 && was.every((x) => x.startsWith('post,')), JSON.stringify(was));
  run(g, 60);
  assert.equal(g.s.objective?.id, 'home');
  assert.deepEqual(posts(), was, 'nobody new, and they keep their post');
});

test('beats ignore order, run once, repeat on request and keep their distance', () => {
  const g = game(
    mission([
      {
        ...home,
        beats: [
          { id: 'late', when: (c) => !!c.counters.late, actions: [{ signal: 'late' }] },
          { id: 'early', when: (c) => !!c.counters.early, actions: [{ signal: 'early' }] },
          { id: 'again', once: false, when: (c) => !!c.counters.again, actions: [{ signal: 'again' }] },
          { id: 'apart', gap: 2, when: () => true, actions: [{ signal: 'apart' }] },
        ],
      },
      yard,
    ]),
  );
  phases.length = 0;
  g.s.counters.late = 1;
  run(g, 5);
  g.s.counters.early = 1;
  run(g, 5);
  for (let i = 0; i < 2; i++) {
    g.s.counters.again = 1;
    run(g, 5);
    g.s.counters.again = 0;
    run(g, 5);
  }
  assert.deepEqual(phases.slice(1), ['late', 'early', 'again', 'again']);
  run(g, 61);
  assert.equal(phases.at(-1), 'apart');
});

test('the population is asleep until it sees, hears or feels a player', () => {
  const g = game();
  run(g, 30);
  assert.equal(g.runtime.alive('post'), 2);
  assert.equal(g.runtime.remaining(), 0);
  const q = g.s.acts.squads.find((q) => g.s.army.groups[g.s.army.group[q.first]] === 'post')!;
  wound(g, q.first, 5, [0, 0, 0], 'bullet');
  run(g, 11);
  assert.ok(q.awake);
  assert.equal(g.runtime.remaining('post'), 2);
});

test('calm men stay calm next to a player, until the alarm', () => {
  const g = game(
    mission([{ ...home, population: [{ id: 'kneeler', kind: 'stragglers', count: 1, at: [2, 3.1, 0], calm: true }] }, yard]),
  );
  run(g, 90);
  assert.equal(g.runtime.remaining('kneeler'), 0);
  g.runtime.act({ alert: true });
  assert.equal(g.runtime.remaining('kneeler'), 1);
});

test('empty hands, then a gun from the floor', () => {
  const g = game(mission(undefined, { weapons: [], setup: [{ reward: 'huntingRifle', at: [0, 3.1, 0] }] }));
  const p = g.s.players[0];
  assert.ok(p.unarmed);
  const press = (buttons: number) => {
    g.input(0, { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot: 0 });
    g.tick();
  };
  press(Button.fire);
  press(Button.throwItem);
  assert.equal(g.s.missiles.length, 0);
  assert.ok(p.unarmed);
  press(Button.use);
  press(0);
  assert.equal(p.weapon, 'huntingRifle');
  assert.ok(!p.unarmed && p.ammo > 0);
});

test('work can be interrupted and keeps its progress', () => {
  const g = game(
    mission(undefined, {
      props: [{ id: 'truck', at: [0, 3.1, -1], via: 'use', work: 2, actions: [{ signal: 'started' }] }],
    }),
  );
  phases.length = 0;
  const hold = (buttons: number, ticks: number) => {
    g.input(0, { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot: 0 });
    run(g, ticks);
  };
  hold(Button.use, 30);
  hold(0, 30);
  assert.equal(g.runtime.work('truck'), 0.5);
  assert.ok(!phases.includes('started'));
  hold(Button.use, 31);
  assert.ok(phases.includes('started'));
});

test('every act begins at a checkpoint and the same seed gives the same game', () => {
  const play = () => {
    const g = game();
    walk(g, [-12, 0, 4]);
    walk(g, [-12, 0, -14]);
    run(g, 600);
    return g;
  };
  const g = play(),
    twin = play();
  assert.deepEqual(g.s.players, twin.s.players);
  assert.deepEqual(g.s.army.view, twin.s.army.view);
  g.restore();
  assert.equal(g.s.objective?.id, 'yard');
  assert.equal(g.s.time, g.s.since);
});

test('mistakes in a mission are named when it loads', () => {
  const bad = (act: Partial<Act>, name: RegExp) => assert.throws(() => game(mission([{ ...home, ...act }])), name);
  bad({ region: ['nowhere'] }, /nowhere/);
  bad({ goal: 'one two three four five' }, /four words/);
  bad({ beacon: 'moon' }, /moon/);
});

test('a group that is sent for, and the director, only ever arrive out of sight', () => {
  // A long yard with a wall across it, and a way round either end. Nobody may appear nearer than 80 m, nor where nothing hides him (continuity.ts): in an open yard
  // nobody can come at all.
  const long = { ...areas, yard: polygon([[-40, -210], [40, -210], [40, -9], [-40, -9]], 0, 2), gate: { center: [0, 0, -200] as Vec3, radius: 4 } };
  const g = new Game(config(5), { mission: mission([{ ...yard, population: [], pressure: { limit: 12 } }], { areas: long }), buildings: [flat, building(wall([0, 4, -150], [36, 4, 0.3], { health: 1e9 }))], capacity: 400 });
  const p = g.s.players[0],
    v = g.s.army.view;
  p.position = [0, 0, -40];
  const look = (yaw: number) =>
    g.input(0, { seq: 0, moveX: 0, moveY: 0, yaw, pitch: 0, buttons: 0, weaponSlot: 0 });
  phases.length = 0;
  look(Math.PI);
  g.runtime.act({ send: ['cavalry', 'cavalry'], from: 'gate', horn: true });
  run(g, 60);
  assert.ok(phases.includes('horn'));
  assert.equal(g.runtime.alive('sent'), 0, 'the horn comes first');
  // Those who were there from the start are not arrivals.
  let count = v.count;
  for (let t = 0; t < 1800; t++) {
    p.health = 100;
    if (t === 300) for (let i = 0; i < v.count; i++) wound(g, i, 999, [0, 0, 0], 'bullet');
    const yaw = t < 200 ? Math.PI : t * 0.02;
    look(yaw);
    run(g, 1);
    for (; count < v.count; count++) {
      // Behind the wall, wherever he looks: he may turn round at any moment.
      const behind = g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[count], v.y[count] + 1.4, v.z[count]);
      assert.ok(behind, `nothing hides man ${count} at ${t}`);
    }
  }
  assert.equal(g.s.army.group.slice(0, v.count).filter((i) => g.s.army.groups[i] === 'sent').length, 2);
  assert.ok(g.s.director.waves > 0);
});

test('players can wake up in places of their own', () => {
  const starts: Vec3[] = [
    [-3, 3.1, 1],
    [3, 3.1, 2],
  ];
  const g = game(mission(undefined, { starts }), 3);
  for (const i of [0, 1]) assert.deepEqual([0, 2].map((k) => g.s.players[i].position[k]), [starts[i][0], starts[i][2]]);
  assert.ok(Math.abs(g.s.players[2].position[0]) < 1.3, 'the third uses start');
});

test('going down for good alone means the checkpoint after two seconds', () => {
  const g = game();
  g.s.kit[0].self = false;
  g.s.time = 100;
  hurt(g, g.s.players[0], 999, [1, 0, 0]);
  let ticks = 0;
  while (g.s.players[0].health < 100 && ticks < 700) {
    g.tick();
    ticks++;
  }
  assert.ok(ticks <= 63, `${ticks} ticks`);
});

test('work that is switched on again starts from nothing', () => {
  const g = game(
    mission(undefined, { props: [{ id: 'bar', at: [0, 3.1, -1], via: 'use', work: 1, actions: [{ signal: 'pulled' }] }] }),
  );
  phases.length = 0;
  g.input(0, { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: Button.use, weaponSlot: 0 });
  run(g, 31);
  assert.equal(g.runtime.work('bar'), 1);
  g.input(0, { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 });
  g.runtime.act({ setProp: 'bar', active: true });
  run(g, 60);
  assert.equal(g.runtime.work('bar'), 0);
  assert.equal(phases.filter((p) => p === 'pulled').length, 1);
});

test('no act ends while everybody is on the ground', () => {
  const g = game(mission([{ ...home, done: (c) => !!c.counters.over }, yard]));
  hurt(g, g.s.players[0], 999, [1, 0, 0]);
  g.s.counters.over = 1;
  run(g, 5);
  assert.equal(g.s.objective?.id, 'home');
  g.s.players[0].health = 50;
  g.s.players[0].stance = 'stand';
  run(g, 1);
  assert.equal(g.s.objective?.id, 'yard');
});

test('spawned men can wake like the population, all when one is hurt', () => {
  const g = game();
  g.runtime.act({ spawn: { unit: 'levy', at: [0, 3.1, -3], count: 3, fixed: true, pose: 'sit', group: 'row', wakes: 'hurt' } });
  run(g, 60);
  assert.equal(g.runtime.remaining('row'), 0, 'the sight of a player is not enough');
  wound(g, g.s.army.view.count - 1, 5, [0, 0, 0], 'bullet');
  run(g, 12);
  assert.equal(g.runtime.remaining('row'), 3);
});

test('a mission can do without the pistol on the ground', () => {
  for (const sidearm of [undefined, false]) {
    const g = game(mission(undefined, { weapons: ['knife'], sidearm }));
    hurt(g, g.s.players[0], 999, [1, 0, 0]);
    run(g, 3);
    assert.equal(g.s.kit[0].guns.includes('pistol'), sidearm !== false);
  }
});

test('men set up before the first act go back to their posts after a restart', () => {
  const g = game(
    mission(undefined, {
      setup: [{ spawn: { unit: 'levy', at: [2, 3.1, -3], count: 3, fixed: true, pose: 'sit', group: 'row', wakes: 'hurt' } }],
    }),
  );
  const v = g.s.army.view,
    q = g.s.acts.squads.find((q) => g.s.army.groups[g.s.army.group[q.first]] === 'row')!,
    at = () => [...v.x.subarray(q.first, q.first + 3)].map((x, i) => [x, v.z[q.first + i], v.pose[q.first + i]]);
  const before = at();
  wound(g, q.first, 5, [0, 0, 0], 'bullet');
  run(g, 60);
  assert.equal(g.runtime.remaining('row'), 3);
  g.s.checkpoint = true;
  g.tick();
  g.s.retry = true;
  g.tick();
  const again = g.s.army.view;
  assert.deepEqual([0, 1, 2].map((i) => [again.x[q.first + i], again.z[q.first + i], again.pose[q.first + i]]), before);
  assert.equal(g.runtime.remaining('row'), 0);
});

test('a quiet scene is walked, and the client predicts exactly the same steps', () => {
  const g = game(mission([{ ...home, region: ['flat', 'yard'], pace: 'walk', done: () => false }, yard]));
  const p = g.s.players[0];
  p.position = [0, 0, -20];
  run(g, 2);
  let mine = structuredClone(p),
    seq = 10;
  const go = (buttons: number, ticks: number) => {
    const from = p.position[2];
    for (let t = 0; t < ticks; t++) {
      const frame = { seq: seq++, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons, weaponSlot: 0 };
      g.input(0, frame);
      g.tick();
      mine = stepMovement(mine, frame, g.world);
      assert.deepEqual(mine.position, p.position, 'tick ' + t);
    }
    return ((from - p.position[2]) / ticks) * 30;
  };
  go(0, 20);
  const walk = go(0, 60);
  assert.ok(walk > 1.4 && walk < 1.6, walk + ' m/s');
  go(Button.sprint, 20);
  assert.ok(go(Button.sprint, 60) > PACE.sprint * 0.92, 'sprinting is always possible');
  g.runtime.act({ pace: 'run' });
  g.tick();
  mine = structuredClone(p);
  go(0, 25);
  assert.ok(go(0, 60) > PACE.jog * 0.93, 'and it ends');
});

test('a patrol far away whose way runs straight over a hollow walks through it, and stands on the ground when it is stopped there', () => {
  // Both ends of the way lie on a bank three metres high, with forty metres of low ground between them.
  const bank = (z: number) => wall([150, 1.5, z], [6, 1.5, 6], { kind: 'floor', build: 'slab', surface: 'concrete', health: 1e6 });
  const g = new Game(config(3), { mission: mission([{ ...home, region: ['flat', 'yard'], done: () => false }, yard]), buildings: [flat, building(bank(-26)), building(bank(26))], capacity: 4096 });
  g.runtime.act({ spawn: { unit: 'levy', at: [150, 3, -26], count: 3, fixed: true, pose: 'patrol', group: 'far', wakes: 'hurt' } });
  const v = g.s.army.view, q = g.s.acts.squads.find((q) => g.s.army.groups[g.s.army.group[q.first]] === 'far')!;
  Object.assign(q, { going: 'walk', way: [150, 3, -26, 150, 3, 26], done: 0, pause: 0 });
  const men = [0, 1, 2].map((k) => q.first + k), air = (i: number) => v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
  run(g, 1200, () => men.every((i) => v.z[i] > -10));
  assert.ok(men.every((i) => v.z[i] > -10 && v.z[i] < 15), 'they walk over the low ground');
  // The act is over, nobody leads them any more. Now somebody may come and look.
  g.runtime.act({ director: false });
  for (const i of men) pose(g, i, 'guard');
  run(g, 60);
  for (const i of men) assert.ok(Math.abs(air(i)) < 0.1, `a man stands ${air(i).toFixed(2)} m above the ground`);
});

test('a repeated goto cannot reset the clock or send an act backwards', () => {
  const g = game(mission([home, { ...yard, population: [], done: c => c.elapsed > 1 }]));
  g.s.next = 'yard';
  g.tick();
  for (let i=0; i<40 && g.s.objective; i++) {
    g.s.next = i % 2 ? 'home' : 'yard';
    g.tick();
  }
  assert.equal(g.s.objective,null);
});

test('a long quiet act saves on the ground and a solo wipe takes under four seconds before the curtain opens', () => {
  const g = game(mission([{ ...home, done: () => false }]));
  g.s.time = 1049;
  g.tick();
  assert.equal(g.savedCheckpoint()?.state.time,1050);
  g.s.time += 60;
  hurt(g,g.s.players[0],999,[1,0,0]);
  assert.equal(g.s.players[0].stance,'downed');
  run(g,120);
  assert.ok(g.s.players[0].health > 0);
  assert.ok(g.s.time < 1070);
  assert.ok(g.s.guards[g.s.players[0].id].shot > g.s.time);
});

test('a pending checkpoint cannot record a failed attempt or unsupported feet', async () => {
  const { sound } = await import('../../src/sim/acts.ts');
  const g = game();
  g.tick();
  g.s.retry = true;
  assert.equal(sound(g),false);
  g.s.retry = false;
  g.s.players[0].position[1] += 5;
  assert.equal(sound(g),false);
});

test('a quiet act describes the prop as soon as the beacon reaches it and respects authored directions', () => {
  const where: Act = { ...home, goal: undefined, beacon: c => c.counters.called ? 'stairs' : null, done: () => false };
  const g = game(mission([where], { props: [{ id: 'bell', at: 'stairs', via: 'use', says: 'Ring the bell', actions: [] }] }));
  g.tick();
  assert.equal(g.s.objective!.goal, 'Look around');
  g.s.counters.called = 1;
  g.tick();
  assert.equal(g.s.objective!.goal, 'Ring the bell');
  g.s.objective!.goal = 'Wait for them';
  g.tick();
  assert.equal(g.s.objective!.goal, 'Wait for them');
});

test('a checkpoint at a heavy prop puts the crew beside the load, not in it', async () => {
  const { startAt } = await import('../../src/sim/start-at.ts');
  const g = game(mission([home, { ...yard, population: [], resumeAt: [4,0,-40] }], {
    props: [{ id: 'cart', at: [4,0,-40], via: 'use', heavy: { to: 'gate' }, actions: [] }],
  }), 4);
  startAt(g,'yard');
  for (const p of g.s.players) {
    assert.ok(Math.hypot(p.position[0]-4,p.position[2]+40) >= 1.59);
    for (const q of g.s.players) if (p !== q) assert.ok(Math.hypot(p.position[0]-q.position[0],p.position[2]-q.position[2]) > 0.89);
  }
});

test('between temporary directions Tab still has the main task', () => {
  const g = game(mission([{ ...home, done: () => false }]));
  g.s.objective!.goal = 'Grab the rope';
  g.tick();
  assert.equal(g.s.objective!.goal, 'Grab the rope');
  g.s.objective!.goal = undefined;
  g.tick();
  assert.equal(g.s.objective!.goal, 'Get out');
});
