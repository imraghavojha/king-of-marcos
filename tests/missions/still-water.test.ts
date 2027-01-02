import { later } from '../sim/clock.ts';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { problems } from '../../src/sim/population.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { toLocal, toWorld } from '../../src/shared/course.ts';
import { wayDoor } from '../../content/missions/05-still-water/choir.ts';
import { boxOf, breaths, COIL, TRIDENT, wayDown } from '../../content/missions/05-still-water/house.ts';
import { MOUTH } from '../../content/missions/05-still-water/pit.ts';
import { FOOT, GO, HOME, LEVER, wayUp } from '../../content/missions/05-still-water/cable.ts';
import { BESIDE, FAR, RINGS, ROAD, theyRing } from '../../content/missions/05-still-water/call.ts';
import { lasts } from '../../content/missions/05-still-water/talk.ts';
import { dreads } from '../../src/sim/dread.ts';
import { pose as setPose, poses } from '../../src/sim/roles.ts';
import { building, GLASS } from '../../content/missions/05-still-water/room.ts';
import { planks } from '../../content/missions/05-still-water/walk.ts';
import { route } from '../../tools/lab/route.ts';
import { gestureOf } from '../../src/sim/gesture.ts';
import { wearing } from '../../src/client/characters/players/wear.ts';
import { allSilent, LIT } from '../../content/missions/05-still-water/quiet.ts';
import { emptied, CRUMBS, CUP, GRASS, LINE, LOG, RACK, RING, SHUTTER, TEACHER, WAITER } from '../../content/missions/05-still-water/life.ts';
import { along, areas, BELLS, COAT, DECK, FLOOR, HALF, HALL, hall, house, inHall, inHouse, LAKE, LAST, pocket, ROTTEN, STAGE, STAND, start as START, STRINGS, ROPE, TOWER, underBallroom, walk } from '../../content/missions/05-still-water/places.ts';

// Mission 5 on the real lake. One test for each way it can be played, the wrong ones included.
const level = await levelFor('05-still-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, ACTS = ['shore', 'coats', 'hall', 'lake', 'sky', 'house', 'reeds', 'far', 'ride', 'call', 'lamp'] as const;
const ON_STAND = hall(STAND.x, FLOOR + 0.9, STAND.z), LOBBY = hall(4, 0.3, 2), WINDOWS = hall(0, FLOOR + 1.6, -6), LAMP: Vec3 = [586.5, -36.6, -155.2];
const begin = (players = 1) => new Game({ seed: 3, mission: '05-still-water', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const shown = (g: Game) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
const act = (g: Game) => g.runtime.id;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const boat = (g: Game, tag = 'glass') => ctx(g).vehicle(tag)!;
interface How { at?: Vec3 | (Vec3 | undefined)[]; look?: Vec3; buttons?: number; forward?: number; hold?: boolean; until?(e: SimEvent[], g: Game): boolean; each?(g: Game): void }
/** Plays. Whoever has a place in `at` is held there. Everybody stays healthy. */
function run(g: Game, seconds: number, { at, look, buttons = 0, forward = 0, hold, until, each }: How = {}) {
  const events: SimEvent[] = [], places = at && typeof at[0] === 'number' ? g.s.players.map(() => at as Vec3) : ((at ?? []) as (Vec3 | undefined)[]);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const spot = places[k];
      if (spot && p.vehicle === null) { p.position = [spot[0], Math.max(g.world.groundHeight(spot[0], spot[2], spot[1] + 0.6), Math.min(spot[1], -39.96)), spot[2]]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: forward, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: buttons & (Button.fire | Button.use) && !hold && i % 10 ? 0 : buttons });
    });
    each?.(g);
    events.push(...g.tick().events);
    if (until?.(events, g)) break;
  }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const when = (events: SimEvent[], phase: string) => events.findIndex((e) => e.type === 'mission' && e.phase === phase);
const line = (events: SimEvent[], text: string) => events.some((e) => e.type === 'line' && e.id === text);
const alive = (g: Game, group: string) => { const a = g.s.army, k = a.groups.indexOf(group); let n = 0; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && a.group[i] === k && k > 0) n++; return n; };
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
/** From an act on, as a checkpoint or somebody's save would begin it. */
function from(id: (typeof ACTS)[number], players = 1) {
  const g = begin(players);
  startAt(g, id);
  run(g, 0.2);
  assert.equal(act(g), id);
  return g;
}
/** Everybody aboard, and the motor at walking pace or not. */
function aboard(g: Game, speed = 0) {
  const v = boat(g);
  g.s.players.forEach((p) => { if (p.vehicle === null) { p.vehicle = v.id; v.occupants.push(p.id); p.stance = 'driving'; delete p.deck; p.swimming = false; } });
  return (h: Game) => { boat(h).speed = speed; };
}
const put = (g: Game, at: Vec3) => { const v = boat(g); v.position = [at[0], v.position[1], at[2]]; };
/** Somebody has knocked in a wet coat, and they have let him in. */
function opened(g: Game) { g.s.counters['door/open'] = g.s.time; run(g, 0.2, { at: LOBBY }); assert.equal(act(g), 'hall'); return g; }
/** Through the ballroom, whatever the crew does in there. */
function throughHall(g: Game) {
  const events = run(g, 1, { at: LOBBY });
  opened(g);
  events.push(...run(g, 24, { at: ON_STAND, look: WINDOWS, until: (e) => said(e, 'big/gives') }));
  assert.ok(said(events, 'big/gives'), 'the room has not begun to move');
  events.push(...run(g, 80, { until: (e) => said(e, 'big/over') }));
  assert.ok(said(events, 'big/over'), 'the big moment never ended');
  return events;
}

test('everybody has a place to stand', () => assert.deepEqual(problems(begin()), []));

test('the shore: a bell every twenty seconds, steps that stop when they stop, and nothing that attacks', () => {
  const g = begin(), events = run(g, 62);
  assert.equal(act(g), 'shore');
  assert.equal(events.filter((e) => e.type === 'mission' && e.phase === 'hall/bell').length, 4);
  assert.equal(events.filter((e) => e.type === 'mission' && e.phase === 'steps/beside').length, 0, 'steps although nobody walks');
  assert.ok(!events.some((e) => e.type === 'playerHurt'));
  assert.ok(events.concat(run(g, 2, { forward: 1 })).some((e) => e.type === 'mission' && e.phase === 'steps/beside'));
  run(g, 1);
  assert.ok(!said(run(g, 2), 'steps/beside'), 'they go on walking');
});
test('four ways off the shore: the hill, the slip, the water, and round the lake', () => {
  for (const at of [hall(0.1, FLOOR, 8), [884, -37.6, -518], [870, -40, -520], [806, -30, -575]] as Vec3[]) {
    const g = begin();
    run(g, 0.5, { at });
    assert.equal(act(g), 'coats', at.map(Math.round).join());
  }
});
test('a shot at the car park calls men ashore, and leaves fewer on the lake', () => {
  const g = begin(), events = run(g, 4, { look: [907, -30, -520], buttons: Button.fire });
  assert.ok(said(events, 'shore/alarm'));
  assert.ok(alive(g, 'ashore') >= 3);
  const crew = begin(4);
  run(crew, 4, { look: [907, -30, -520], buttons: Button.fire });
  assert.ok(alive(crew, 'ashore') > alive(g, 'ashore'));
});
test('the boat does not go without the key, and somebody says where it hangs', () => {
  const g = begin();
  run(g, 0.5, { at: [872, -40, -512] });
  aboard(g);
  const events = run(g, 9, { forward: 1 });
  assert.ok(said(events, 'boat/dead') && line(events, 'My cousin worked here. Key’s in the ballroom.'));
  assert.ok(flat(boat(g).position, [873, 0, -518]) < 6, 'it has left');
  assert.equal(act(g), 'coats');
});
test('they can walk through the hall and out again, and nobody on his knees gets up', () => {
  const g = begin();
  run(g, 1, { at: LOBBY });
  const men = alive(g, 'choir');
  assert.ok(men >= 20, `${men} in the ballroom`);
  assert.ok(!run(g, 12, { at: hall(-5, 0.3, 1.5) }).some((e) => e.type === 'playerHurt'));
  assert.equal(act(g), 'coats');
});

test('the ballroom takes everybody along who stands in it, and gives everybody back on the roof', () => {
  for (const players of [1, 4]) {
    const g = begin(players), events = throughHall(g);
    for (const [a, b] of [['hall/listen', 'glass/falls'], ['glass/falls', 'room/slides'], ['room/slides', 'room/splash'], ['room/splash', 'room/roof'], ['room/roof', 'deep/passes']]) assert.ok(when(events, a) >= 0 && when(events, a) < when(events, b), `${a} before ${b}`);
    assert.equal(act(g), 'lake');
    // The wash has carried them off the roof before it went under, to the side of the lake.
    const pose = g.world.course!.pose(0, g.s.time);
    for (const p of g.s.players) { const at = toLocal(pose, p.position); assert.ok(at[1] > 2.6 && Math.abs(at[0]) < 15 && at[2] > -17 && at[2] < 8, `player ${p.id} at ${at.map((v) => v.toFixed(1))}`); }
    // Both the roof and the boat are within a few strokes.
    assert.ok(flat(g.s.players[0].position, boat(g).position) < 24);
    assert.ok(!said(events, 'shore/alarm'), 'falling glass is not a shot');
  }
});
test('the hall goes down in front of those who swim: its torn end stands up out of the lake, goes under, and takes nobody along', () => {
  for (const players of [1, 4]) {
    const g = begin(players); run(g, 1, { at: LOBBY }); opened(g);
    const course = g.world.course!, i = course.piece('room'), high = () => toWorld(course.pose(i, g.s.time), [-11, 3.44, 1])[1] - LAKE;
    run(g, 24, { at: ON_STAND, until: (e) => said(e, 'big/gives') });
    run(g, 80, { until: (e) => said(e, 'big/sinks') });
    assert.ok(high() > 0 && high() < 0.6, `until then the roof lies just above the lake, ${high().toFixed(2)}`);
    let most = -9, long = 0, far = 0, near = 99, deep = 9, side = -99;
    const hurt: string[] = [];
    run(g, 12, { until: () => { for (const p of g.s.players) if (p.health < 100) hurt.push(`${p.id} ${p.health.toFixed(0)}`); return high() < -1.5 && most > 0; }, each: () => {
      const h = high(), end = toWorld(course.pose(i, g.s.time), [-11, 3.44, 1]);
      most = Math.max(most, h); if (h > 2) long += 1 / 30;
      for (const p of g.s.players) { deep = Math.min(deep, p.position[1] + 1.62 - LAKE); if (h > 2) { side = Math.max(side, toLocal(course.pose(i, g.s.time), p.position)[2]); far = Math.max(far, flat(p.position, end)); near = Math.min(near, flat(p.position, end)); } }
    } });
    assert.ok(most > 3 && most < 5 && long > 3, `${most.toFixed(1)} m for ${long.toFixed(1)} s`);
    assert.ok(side < -5, `everybody has the front of the house before him and nobody looks over its roof, ${side.toFixed(1)}`);
    assert.ok(near > 5 && far < 26, `${near.toFixed(0)} to ${far.toFixed(0)} m away`);
    assert.ok(deep > -0.6, `somebody's eyes were ${deep.toFixed(2)} m over the water`);
    assert.deepEqual(hurt, []);
  }
});
test('on the roof: its deep end goes down a step, they are on it for some six seconds, and the wash rolls them under the water and not on top of it', () => {
  // Whoever stands still when it goes, and whoever runs for the bank.
  for (const forward of [0, 1]) {
    const g = begin(); run(g, 1, { at: LOBBY }); opened(g);
    const course = g.world.course!, i = course.piece('room'), over = (x: number) => toWorld(course.pose(i, g.s.time), [x, 3.44, 0])[1] - LAKE;
    run(g, 24, { at: ON_STAND, until: (e) => said(e, 'big/gives') });
    run(g, 80, { until: (e) => said(e, 'room/roof') });
    const ridge = course.piece('ridge'), base = g.world.panelBase(436)!;
    const coping = (piece: number) => course.taken[piece].filter((n) => g.world.boxes[base + n].panel.kind === 'parapet');
    assert.equal(coping(i).length, 0, 'the wash must not pass through the parapet');
    assert.equal(coping(ridge).length, 7);
    assert.ok(course.state.gone.includes(ridge), 'the parapet must be off before anyone surfaces');
    const up = g.s.time;
    assert.ok(over(9) > 0, 'it was dry when they came up');
    run(g, 80, { until: (e) => said(e, 'room/leaves') });
    const long = (g.s.time - up) / 30;
    // The first swimmer can surface early and wait for the deep end to tip.
    assert.ok(long > 4 && long < 9, `${long.toFixed(1)} s`);
    assert.ok(over(9) < -0.2 && over(9) > -0.7 && over(-9) > 0.2, `the end over the deep ${over(9).toFixed(2)}, the other ${over(-9).toFixed(2)}`);
    // On a tilted surface the current pushes the player's feet before
    // the water gets deep enough to swim. Check the actual depth and exit.
    let wet = 0, shows = 0;
    const player = g.s.players[0], from = [...player.position];
    run(g, 7, { forward, look: toWorld(course.pose(i, g.s.time), [14, 5, 12]), each: () => {
      assert.notEqual(player.stunt?.kind, 'swept');
      if (!player.swimming) return;
      wet++;
      if (player.position[1] + 0.75 > LAKE) shows++;
    } });
    assert.ok(g.s.counters['room/washed'] !== undefined);
    assert.ok(flat(player.position, from) > 5, 'the swimmer stayed on the roof');
    assert.ok(wet > 20 && shows < wet * 0.2, `${shows} of ${wet} swimming ticks at the surface`);
  }
});
test('three of the choir climb out after the water has reached the roof, and are on it when something passes', () => {
  const g = begin(); run(g, 1, { at: LOBBY }); opened(g);
  const course = g.world.course!, i = course.piece('room'), v = g.s.army.view, onRoof = () => [0, 1, 2].filter((n) => { const k = v.id.indexOf(g.s.counters['saved/' + n]), at = toLocal(course.pose(i, g.s.time), [v.x[k], v.y[k], v.z[k]]); return g.s.army.hp[k] > 0 && Math.abs(at[1] - 3.44) < 0.1 && Math.abs(at[0]) < 11 && Math.abs(at[2]) < 6.1; }).length;
  run(g, 24, { at: ON_STAND, until: (e) => said(e, 'big/gives') });
  run(g, 80, { until: (e) => said(e, 'big/flood') });
  assert.equal(onRoof(), 0);
  // Whoever holds the trigger down shoots none of them: he has both hands full.
  const shots = run(g, 80, { buttons: Button.fire, until: (e) => said(e, 'deep/passes') }).filter((e) => e.type === 'shot');
  assert.equal(shots.length, 0);
  assert.equal(onRoof(), 3);
  // He reaches down from the south edge. The boards can still be rising under the hole.
  const last = v.id.indexOf(g.s.counters['saved/2']);
  const [, , z] = toLocal(course.pose(i, g.s.time), [v.x[last], v.y[last], v.z[last]]);
  assert.ok(z < GLASS.z - GLASS.half[1] - 0.2, 'the third man needs solid roofing under both feet');
});
test('whoever is not in the room when it breaks is brought in, and those on their knees go under with it', () => {
  const g = begin(2);
  run(g, 1, { at: LOBBY });
  opened(g);
  const events = run(g, 24, { at: [ON_STAND, [905, -36, -470]], until: (e) => said(e, 'big/gives') });
  assert.ok(events.some((e) => e.type === 'brought' && e.player === 1));
  assert.ok(alive(g, 'choir') > 10);
  run(g, 80, { until: (e) => said(e, 'big/over') });
  // Three came out through the roof with the crew. They swim to the bank and stay there as long as somebody looks at them, and nobody sees them disappear.
  assert.equal(alive(g, 'choir'), 3);
  run(g, 40);
  const v = g.s.army.view, k = g.s.army.groups.indexOf('choir');
  assert.equal(alive(g, 'choir'), 3);
  for (let i = 0; i < v.count; i++) if (g.s.army.group[i] === k && g.s.army.hp[i] > 0) assert.ok(!v.water![i] && v.y[i] > LAKE - 0.2, `at ${[v.x[i], v.y[i], v.z[i]].map((q) => q.toFixed(1))} he is still in the water`);
  run(g, 1, { look: [864, -38, -400] });
  assert.equal(alive(g, 'choir'), 0);
});

test('whoever hangs on to the broken edge does not stay in the hole: he is put into the room, on its floor, while it slides', () => {
  const g = begin();
  run(g, 1, { at: LOBBY });
  opened(g);
  run(g, 24, { at: ON_STAND, until: (e) => said(e, 'big/gives') });
  run(g, 12, { at: ON_STAND, until: (e) => said(e, 'big/slides') });
  const course = g.world.course!, inRoom = () => toLocal(course.pose(course.piece('room'), g.s.time), g.s.players[0].position);
  const events = run(g, 4, { at: hall(-4.6, 0.2, 2.9), until: (e) => e.some((x) => x.type === 'brought') });
  assert.ok(events.some((e) => e.type === 'brought'));
  run(g, 2);
  const [x, y, z] = inRoom();
  assert.ok(Math.abs(x) < HALF && y > -0.5 && y < 3 && z > -6 && z < 6.2, `at ${[x, y, z].map((v) => v.toFixed(1))} of the room`);
});

test('the people under the ballroom keep running until clear of the falling floor', () => {
  const g = from('coats', 4);
  run(g, 1, { at: LOBBY });
  const v = g.s.army.view, lobby = squadOf(g, 'lobbymen')!.first, guest = squadOf(g, 'guest')!.first;
  const putAt = (i: number, x: number) => {
    [v.x[i], v.y[i], v.z[i]] = hall(x, 0.23, 0);
    setPose(g, i, 'flee');
  };
  putAt(lobby, -5);
  putAt(guest, 1);
  putAt(lobby + 1, 16);
  const slide: MissionContext = Object.create(ctx(g), { big: { value: 'slides' } });
  emptied(slide);
  assert.equal(poses[v.pose[guest]], 'flee');
  assert.equal(poses[v.pose[lobby]], 'flee');
  assert.equal(poses[v.pose[lobby + 1]], 'spectate');
  // On the first impact the people downstairs must not reach for an upstairs sill.
  const impact: MissionContext = Object.create(ctx(g), { big: { value: 'gives' }, piece: { value: () => 4.3 } });
  building(impact);
  assert.ok(!dreads(g, lobby));
});

test('the slope breaks up the rows at the windows before water reaches them', () => {
  const g = begin();
  run(g, 1, { at: LOBBY });
  opened(g);
  run(g, 24, { at: ON_STAND, until: (e) => said(e, 'big/gives') });
  const a = g.s.army, v = a.view, choir = a.groups.indexOf('choir');
  const seen = new Set<number>(), moved = new Set<number>(), actions = new Set<string>();
  run(g, 11, { each: () => {
    const t = ctx(g).piece('room');
    if (t < 4.5 || t > 10.6) return;
    for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== choir || a.hp[i] <= 0) continue;
      seen.add(v.id[i]);
      const act = ANIMS[v.anim[i]];
      if (['grab', 'run', 'flee', 'stagger', 'knockdown', 'getUp', 'shove'].includes(act)) {
        actions.add(act);
        moved.add(v.id[i]);
      }
    }
  } });
  assert.ok(seen.size > 0 && moved.size * 3 >= seen.size * 2 && actions.size >= 3,
    `${moved.size} of ${seen.size} reacted: ${[...actions].join(', ')}`);
});

test('standing up at the wheel leaves each passenger on the same patch of deck', () => {
  const g = from('lake', 4);
  aboard(g);
  run(g, 0.3);
  const v = boat(g);
  assert.equal(v.occupants.length, 4);
  for (const p of [...g.s.players].reverse()) {
    const [x, y, z] = p.position;
    exit(g, p);
    assert.equal(p.vehicle, null);
    assert.equal(g.world.deckAt(...p.position), v.id);
    assert.ok(Math.hypot(x - p.position[0], y - p.position[1], z - p.position[2]) <= 0.3);
  }
});

test('three bells: a hand on the clapper, or nobody left to ring it', () => {
  const g = from('lake');
  run(g, 1);
  for (let i = 0; i < 3; i++) assert.ok(alive(g, 'bell' + i) > 0 && boat(g, 'bell' + i), 'no boat at bell ' + i);
  const men = g.s.army.view, k = g.s.army.groups.indexOf('bell0');
  for (let i = men.count - 1; i >= 0; i--) if (g.s.army.group[i] === k) ctx(g).retire(men.id[i]);
  const first = run(g, 2);
  assert.ok(said(first, 'bell/hush/0'));
  use(g, 'bell1');
  assert.ok(said(run(g, 1), 'bell/hush/1') && !allSilent(ctx(g)) && act(g) === 'lake');
  // The watch asks whether he is still there. The bell is the right answer, and only then is it quiet.
  const asked = run(g, 4);
  assert.ok(said(asked, 'watch/asks'));
  use(g, 'bell2');
  run(g, 1);
  assert.ok(!allSilent(ctx(g)) && act(g) === 'lake');
  use(g, 'pull1');
  const last = run(g, 5);
  assert.ok(said(last, 'bell/rings/1') && said(last, 'watch/content') && !said(last, 'watch/comes'));
  assert.ok(!said(last, 'lake/calls'), 'an answer counts as noise');
  assert.ok(allSilent(ctx(g)) && act(g) === 'sky' && said(last, 'lake/dark') && said(last, 'sky/opens'));
});
test('the watch asks, and no answer is one as well: they come', () => {
  const g = from('lake');
  run(g, 1);
  use(g, 'bell0'); use(g, 'bell1');
  const at = flat(boat(g, 'watch').position, [735, 0, -450]);
  const events = run(g, 26, { at: [735, -40, -450] });
  assert.equal(count(events, 'watch/asks'), 2, 'they ask twice');
  assert.ok(said(events, 'watch/comes') && squadOf(g, 'watch')!.awake);
  assert.ok(flat(boat(g, 'watch').position, [735, 0, -450]) < at);
  use(g, 'bell2');
  run(g, 1);
  assert.equal(act(g), 'sky', 'it goes on all the same');
});
test('at walking pace nobody hears the motor, and full throttle brings boats from behind', () => {
  const quiet = from('lake');
  put(quiet, [806, 0, -484]);
  assert.ok(!said(run(quiet, 20, { each: aboard(quiet, 2.5) }), 'lake/listens'));
  const loud = from('lake');
  put(loud, [735, 0, -450]);
  const keep = aboard(loud, 9), events = run(loud, 60, { each: (g) => { keep(g); put(g, [735, 0, -450]); } });
  assert.ok(when(events, 'lake/listens') < when(events, 'lake/calls') && said(events, 'lake/listens'), 'no warning first');
  assert.ok(loud.s.vehicles.length > quiet.s.vehicles.length, 'nobody came from behind');
});
test('a bell that has been stopped can be rung, and they go there instead', () => {
  const g = from('lake');
  put(g, [860, 0, -512]);
  use(g, 'bell0');
  run(g, 4, { at: [794, -40, -472] });
  use(g, 'pull0');
  const events = run(g, 12, { at: [860, -40, -505] });
  assert.ok(said(events, 'bell/rings/0') && said(events, 'lake/calls'));
  // By now one of them is there, and looks round it, and the crew is somewhere else.
  let least = 99;
  run(g, 14, { each: () => { least = Math.min(least, ...['watch', 'hunter2'].map((tag) => flat(boat(g, tag).position, BELLS[0]))); }, at: [860, -40, -505] });
  assert.ok(least < 14, `the search boats do not care, ${least.toFixed(0)} m`);
});
test('a boat comes to every bell that falls silent, and a sound at the other end takes it away again', () => {
  const near = (g: Game, to: Vec3) => Math.min(...['watch', 'hunter2'].map((tag) => flat(boat(g, tag).position, to))), far: Vec3 = [860, -40, -505];
  const comes = (g: Game, to: Vec3, seconds: number) => { let least = 999; const e = run(g, seconds, { at: far, each: () => { least = Math.min(least, near(g, to)); } }); return { least, e }; };
  const g = from('lake');
  run(g, 1);
  // First to where the house has fallen in.
  assert.ok(comes(g, [856, 0, -512], 16).least < 15, 'nobody comes to the wreck');
  run(g, 25, { at: far });
  // The one that is furthest from both of them.
  const i = [0, 1, 2].sort((a, b) => near(g, BELLS[b]) - near(g, BELLS[a]))[0], off = near(g, BELLS[i]);
  use(g, 'bell' + i);
  const { least, e } = comes(g, BELLS[i], 30);
  assert.ok(off > 20 && least < 15, `nobody looks after him: ${off.toFixed(0)} m, then ${least.toFixed(0)}`);
  assert.ok(said(e, 'lake/calls'), 'one does not hear them turn round');
  // The bell as a bait: rung at one end, and whoever was at the other one goes there.
  const j = [0, 1, 2].filter((q) => q !== i).sort((a, b) => near(g, BELLS[b]) - near(g, BELLS[a]))[0];
  g.s.counters['still/' + j] = g.s.time - 90; g.s.counters['seeks/' + j] = 1; g.s.counters['watch/done'] = 1;
  run(g, 0.5, { at: far });
  use(g, 'pull' + j);
  assert.ok(comes(g, BELLS[j], 30).least < 15, 'nobody falls for it');
});
test('at the wreck they stare and call, and leave whoever keeps still in peace. Whoever shoots has them against him', () => {
  for (const shoots of [false, true]) {
    const g = from('lake');
    run(g, 1);
    const at: Vec3 = [859, -39.9, -519], { army } = g.s, n = army.groups.indexOf('watch');
    let hurt = 0;
    const e = run(g, 9, { at });
    if (shoots) for (let i = 0; i < army.view.count; i++) if (army.group[i] === n) army.hp[i] -= 5;
    e.push(...run(g, 12, { at }));
    for (const x of e) if (x.type === 'playerHurt') hurt += x.amount;
    assert.equal(hurt > 0, shoots, shoots ? 'nobody minds a shot' : `${hurt} for somebody who only stands there`);
  }
});
test('somebody comes after they have shot the search boats empty, one at a time and not at once', () => {
  const g = from('lake'), wipe = (tag: string) => { const { army } = g.s, n = army.groups.indexOf(tag); for (let i = army.view.count - 1; i >= 0; i--) if (army.group[i] === n) ctx(g).retire(army.view.id[i]); };
  run(g, 1);
  wipe('watch'); wipe('hunter2');
  const at: Vec3 = [735, -40, -450];
  use(g, 'bell0');
  run(g, 7, { at });
  assert.ok(!boat(g, 'hunter3'), 'at once');
  run(g, 6, { at });
  assert.ok(boat(g, 'hunter3') && !boat(g, 'hunter4'), 'nobody, or two');
  assert.ok(flat(boat(g, 'hunter3').position, at) > 30, 'in view');
});
test('one lamp follows them, keeps its distance, and does not go out for good', () => {
  const g = from('lake');
  put(g, [806, 0, -484]);
  const keep = aboard(g, 0), at = (h: Game) => h.s.props.find((p) => p.id === 'follower')!;
  assert.ok(said(run(g, 24, { each: keep }), 'follower/lamp'));
  const far = flat(at(g).position, boat(g).position);
  assert.ok(far > 14 && far < 60, `${far} m`);
  assert.equal(g.s.vehicles.filter((v) => flat(v.position, at(g).position) < 3).length, 0, 'there is a boat under it');
  use(g, 'follower');
  assert.ok(said(run(g, 3, { each: keep }), 'follower/out') && !at(g).active);
  run(g, 8, { each: keep });
  assert.ok(at(g).active && flat(at(g).position, boat(g).position) < far - 2, 'it has not come nearer');
});

/** To the light, and until it has happened. */
function reversal(g: Game) {
  put(g, [652, 0, -379]);
  const keep = aboard(g, 0), events = run(g, 60, { each: keep, until: (_, h) => h.s.counters.turned !== undefined });
  assert.ok(g.s.counters.turned !== undefined, 'it never turned');
  return events;
}
test('the reversal: a hand bell, the lamp goes under, and a boat of theirs is gone with everybody in it', () => {
  const g = from('sky'), men = () => ['bell0', 'bell1', 'bell2', 'watch', 'late'].reduce((n, t) => n + alive(g, t), 0);
  run(g, 1);
  const before = men(), events = reversal(g);
  for (const [a, b] of [['hand/bell', 'follower/under'], ['follower/under', 'deep/takes']]) assert.ok(when(events, a) >= 0 && when(events, a) < when(events, b), `${a} before ${b}`);
  // They go down with it: nobody is there in one picture and gone in the next.
  const deck = g.s.vehicles.find((v) => v.held !== undefined)!;
  assert.ok(men() === before && deck.position[1] > LAKE - 6, `gone in one step: ${men()} of ${before} men, the deck ${(LAKE - deck.position[1]).toFixed(1)} m down`);
  run(g, 1.2);
  assert.ok(men() < before && deck.position[1] < LAKE - 3 && deck.position[1] > LAKE - 5);
  assert.ok(!g.s.props.find((p) => p.id === 'follower')!.active);
});
test('a player who boards after the bell is free to swim when that boat sinks', () => {
  const g = from('sky', 2), p = g.s.players[1];
  put(g, [652, 0, -379]);
  const keep = aboard(g);
  run(g, 60, { each: keep, until: (_, h) => h.s.counters['turn/boat'] !== undefined });
  const v = boat(g, [...LIT, 'late'][g.s.counters['turn/boat']]);
  assert.ok(v && v !== boat(g));
  exit(g, p);
  delete p.deck;
  p.position = [...v.position];
  assert.ok(enter(g, p));
  assert.equal(p.vehicle, v.id);
  run(g, 7, { each: keep });
  assert.ok(v.position[1] < LAKE - 3 && v.position[1] > LAKE - 5, 'the boat sank below the surface');
  assert.equal(p.vehicle, null);
  assert.ok(!v.occupants.includes(p.id));
  assert.ok(p.position[1] > LAKE - 5);
});

test('it happens as well when the crew has emptied every boat on the lake', () => {
  const g = from('sky');
  const v = g.s.army.view;
  for (let i = v.count - 1; i >= 0; i--) if (g.s.army.hp[i] > 0) ctx(g).retire(v.id[i]);
  reversal(g);
});
test('from then on: noise is found by something else, and it does not ask whose noise it was', () => {
  const g = from('sky');
  reversal(g);
  const hp = () => boat(g).health, whole = hp();
  let keep = aboard(g, 0);
  // On its way up it has hit their own hull, once: that is what a noise costs.
  run(g, 3, { each: keep });
  const was = hp();
  assert.ok(was < whole && was > whole / 2);
  run(g, 25, { each: keep });
  assert.equal(hp(), was, 'quiet, and hit all the same');
  keep = aboard(g, 7);
  const events = run(g, 30, { each: (h) => { put(h, [625, 0, -340]); keep(h); }, until: (e) => said(e, 'deep/bumps') });
  assert.ok(said(events, 'deep/turns') && said(events, 'deep/bumps') && hp() < was);
  assert.ok(hp() > 0, 'the first time is a warning');
});
/** Presses the key at `at` until something has been heard. */
const until = (g: Game, seconds: number, phase: string, how: How = {}) => { const e = run(g, seconds, { ...how, until: (v) => said(v, phase) }); assert.ok(said(e, phase), `${phase} not within ${seconds} s, act ${act(g)}, at ${g.s.players[0].position.map((v) => v.toFixed(1))}`); return e; };
const HOLD: How = { buttons: Button.use, hold: true };
/** Swims from point to point with nothing but the keys, all of them the same way, until the last is reached. */
function swim(g: Game, points: Vec3[], seconds = 14, each?: (g: Game) => void) {
  const events: SimEvent[] = [], at = g.s.players.map(() => 0);
  let least = 1;
  for (let t = 0; t < seconds * 30 && at.some((k) => k < points.length); t++) {
    g.s.players.forEach((p, i) => {
      const to = points[Math.min(at[i], points.length - 1)], d = to.map((v, n) => v - p.position[n]);
      if (at[i] < points.length && Math.hypot(...d) < 0.55) at[i]++;
      const far = Math.hypot(d[0], d[2]);
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: at[i] < points.length && far > 0.15 ? 1 : 0, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.max(-1.3, Math.min(1.3, Math.atan2(d[1], far))), weaponSlot: 0, buttons: at[i] < points.length ? (d[1] < -0.25 ? Button.crouch : d[1] > 0.25 ? Button.jump : 0) : 0 });
    });
    each?.(g);
    events.push(...g.tick().events);
    for (const p of g.s.players) least = Math.min(least, ctx(g).breath(p.id));
  }
  assert.ok(at.every((k) => k >= points.length), `not there in ${seconds} s: ${at} of ${points.length}, at ${g.s.players.map((p) => inHouse(p.position).map((v) => v.toFixed(1)).join())}`);
  return { events, least };
}
/** A box from below, and out of it again. */
const box = (i: number, y = -1.24): Vec3 => { const p = pocket(i); return [p[0], LAKE + y, p[2]]; }, IN = (i: number) => [box(i, -2.9), box(i)];
const WAYS = { rows: [house(-6, -2.8, -2.2), house(2, -3, 1.6), house(6.6, -2.9, 5)], pit: [house(-8, -2.9, 1.6), house(-5, -3.4, 5.4), house(-1, -3.4, 6.2), house(5, -3.2, 6.4)], stage: [house(6.6, -2.9, 7.4), house(2.4, -2.9, 9.6), house(-4, -2.9, 11)], iron: [house(-3.6, -3, 11), TRIDENT], back: [house(5.2, -2.9, 9.6), house(7, -2.9, 7)] };
/** Over the light, as if they had just let go of the boat. */
const overLight = (g: Game) => run(g, 0.2, { at: house(-2, -1.24, -6) });
test('no hull stays over the light, so whoever climbs out there can go down', () => {
  const g = from('sky');
  reversal(g);
  g.s.players[0].vehicle = null; boat(g).occupants.length = 0;
  for (const v of g.s.vehicles) if (v !== boat(g)) v.position[0] += 60;
  run(g, 9, { at: [652, -40, -379] });
  assert.ok(flat(boat(g).position, [652, 0, -379]) > 7, 'their own boat is in the way');
  const { events } = swim(g, [[652, LAKE - 2.8, -379]], 4);
  assert.ok(said(events, 'dive/down') && g.s.players[0].under);
});
test('the theatre does not offer Drive through the roof of an air box', () => {
  const g = from('house'), p = g.s.players[0], v = boat(g);
  p.position = pocket(2);
  p.vehicle = null;
  delete p.under;
  v.position = [p.position[0], LAKE, p.position[2]];
  breaths(ctx(g));
  assert.equal(g.s.counters['shut/' + v.id], g.s.time + 1);
  assert.ok(!enter(g, p, false, v));
});

for (const crew of [1, 4]) test(`theatre guidance with ${crew}: a boat at the spring and a missed line cannot keep the grate shut`, () => {
  const g = from('house', crew), c = ctx(g), k = c.counters, lead = g.s.players[0];
  const places: Vec3[] = [[651, -38.27, -378], [652.4, -39.96, -380.7], [658, -38.27, -382], [648.5, -38.27, -375]];
  g.s.players.forEach((p, i) => { p.position = places[i]; p.swimming = i === 1; });
  lead.vehicle = boat(g).id;
  boat(g).occupants = [lead.id];
  delete k['dived/down'];
  k.knocks = c.tick - 14 * 30;
  assert.deepEqual(wayDown(c), crew === 1 ? areas.spring.center : pocket(0));
  k.knocks -= 30;
  assert.deepEqual(wayDown(c), pocket(2));
  k['house/found'] = c.tick;
  assert.equal(k['say/iron'], undefined);
  assert.deepEqual(wayDown(c), TRIDENT);
  k.trident = c.tick;
  assert.deepEqual(wayDown(c), pocket(2));
});
test('the theatre: from air to air, back for the trident, their boat on the stage, and out with the lake', () => {
  for (const [players, way] of [[1, 'rows'], [2, 'pit']] as const) {
    const g = from('house', players), events: SimEvent[] = [], went = (points: Vec3[]) => { const r = swim(g, points); events.push(...r.events); assert.ok(r.least > 0.15, `only ${Math.round(r.least * 100)} % of his air left`); }, stay = (seconds: number, i: number, how: How = {}) => { events.push(...run(g, seconds, { ...how, at: box(i) })); };
    overLight(g);
    run(g, 1.5);
    went([house(-4, -2.9, -4), ...IN(0)]);
    stay(0.4, 0);
    assert.ok(g.s.players.every((p) => boxOf(p) === 0) && said(events, 'house/air/0'), 'somebody has been left behind');
    assert.ok(!ctx(g).prop('grate')!.active);
    // No way out of a tin box but down.
    events.push(...run(g, 3, { forward: 1, buttons: Button.jump }));
    assert.equal(boxOf(g.s.players[0]), 0, 'one can climb out');
    stay(1.6, 0);
    went([box(0, -2.9), ...WAYS[way], ...IN(1)]);
    stay(8, 1);
    // They had five seconds of air in the first box, and by then it has left the pit: nobody brushes past it on either way. Until 1 January a start in this act
    // left it far out on the lake, and it came to the pit only after them. That it is touched while it sleeps is tested in "what lies in the pit wakes only for whoever comes near it".
    assert.ok(!said(events.slice(0, when(events, 'house/air/1')), 'house/touch'), 'it still lies in the pit');
    for (const phase of ['dive/down', 'dive/rows', 'house/air/1', 'house/pole']) assert.ok(said(events, phase), phase);
    went([box(1, -2.9), ...WAYS.stage, ...IN(2)]);
    stay(11, 2);
    assert.ok(said(events, 'house/found') && said(events, 'dive/stage') && !ctx(g).prop('grate')!.active, 'the grate goes without the trident');
    went([box(2, -2.9), ...WAYS.iron]);
    assert.ok(said(events, 'house/trident') && said(events, 'dive/fetch'));
    went([...WAYS.back, ...IN(1)]);
    stay(4, 1);
    assert.ok(said(events, 'deep/bumps') && !said(events, 'house/sinks'), 'it does not wait for somebody who sees it');
    went([box(1, -2.9), ...WAYS.stage, ...IN(2)]);
    assert.ok(said(events, 'house/sinks') && !(boat(g).health > 0), 'the boat is still there');
    // He sees the sign before he presses. Pressed in the very tick in which he comes up, the key pulled the rope of the bell beside it, and that press was spent.
    run(g, 0.2, { at: box(2) });
    assert.equal(g.mission.props![Number(g.s.players[0].on?.[1])]?.id, 'grate', 'the key means something else here');
    events.push(...until(g, 20, 'house/free', { ...HOLD, at: box(2) }));
    until(g, 9, 'house/current');
    until(g, 40, 'reeds');
    run(g, 6);
    assert.ok(g.s.players.every((p) => p.health > 0 && !p.stunt && !p.under && boxOf(p) < 0 && flat(p.position, walk(0).at) < 40), 'not everybody has come along');
  }
});
test('the trident can be picked up on the way to her, and then nobody has to be told where it lies', () => {
  const g = from('house');
  run(g, 1.6, { at: box(1) });
  const e = swim(g, [box(1, -2.9), house(7, -2.9, 7.6), TRIDENT, house(-3.6, -3, 11), ...IN(2)]).events;
  e.push(...run(g, 12, { at: box(2) }));
  assert.ok(said(e, 'house/trident') && said(e, 'house/found'));
  assert.ok(!line(e, 'Trident, far end of the stage. Pry the grate up.') && ctx(g).prop('grate')!.active);
});
test('what lies in the pit wakes only for whoever comes near it, and the lamps do not reach down there', () => {
  const g = from('house'), lit = (z: number) => {
    let hit = 0;
    run(g, 3.2, { at: house(-2, -1.24, z) });
    const lamp = boat(g, 'over0');
    for (let i = 0; i < 60; i++) { g.s.players[0].position = house(-2, -3.2, z); g.s.players[0].under = true; lamp.position[0] = g.s.players[0].position[0]; lamp.position[2] = g.s.players[0].position[2]; hit += count(g.tick().events, 'house/prods'); }
    return hit;
  };
  run(g, 1, { at: house(-2, -1.24, -4) });
  swim(g, [house(-2, -3, -4)], 5);
  assert.ok(lit(0) > 0);
  assert.equal(lit(6), 0);
  assert.ok(flat(COIL, house(-2, 0, 6)) < 2.5 && g.s.counters['house/touch'] !== undefined);
});
/** Where it is, over the ground of the theatre. */
const creature = (g: Game): Vec3 => [g.s.counters['deep/x'], LAKE, g.s.counters['deep/z']];
/** Asleep where it lies when they come over the light. */
function asleep() { const g = from('house'); g.s.counters.turned = 0; overLight(g); [g.s.counters['deep/x'], , g.s.counters['deep/z']] = COIL; swim(g, [house(-2, -3, -6)], 5); return g; }
/** Up and down over the seats with a full breath, kicking hard or not. */
function lengths(g: Game, seconds: number, hard: boolean, tick?: (t: number) => void) {
  const events: SimEvent[] = [], ends = [house(-4.5, -2.6, 2.2), house(4.5, -2.6, 2.2)];
  let k = 0;
  for (let t = 0; t < seconds * 30; t++) {
    const p = g.s.players[0], to = ends[k % 2], d = to.map((v, n) => v - p.position[n]);
    if (Math.hypot(d[0], d[2]) < 0.8) k++;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.max(-1, Math.min(1, d[1] / 3)), weaponSlot: 0, buttons: hard ? Button.sprint : 0 });
    events.push(...g.tick().events);
    tick?.(t);
  }
  return events;
}
/** It has left the pit, and somebody hangs in the water over the seats. */
function stirred() {
  const g = asleep();
  const e = run(g, 6, { at: box(0) });
  assert.ok(said(e, 'house/stirs'), 'it sleeps on');
  // The lamps are something else.
  const { army } = g.s;
  for (let i = 0; i < army.view.count; i++) if (/^over/.test(army.groups[army.group[i]])) army.hp[i] = 0;
  g.s.players[0].position = house(-4.5, -2.6, 2.2); g.s.players[0].under = true; g.s.players[0].air = 420;
  return g;
}
test('after the first box it is no longer where it slept, and in the second something goes past, which hurts nobody', () => {
  const g = asleep();
  assert.ok(flat(creature(g), COIL) < 3 && g.s.counters['house/stirs'] === undefined);
  run(g, 9, { at: box(0) });
  assert.ok(g.s.counters['house/stirs'] !== undefined && flat(creature(g), COIL) > 3, `${flat(creature(g), COIL)} m`);
  let least = 99;
  const e = run(g, 16, { at: box(1), each: (h) => { least = Math.min(least, flat(creature(h), box(1))); } });
  assert.ok(said(e, 'house/brush') && least < 1.5, `${least} m`);
  assert.ok(!said(e, 'house/takes'));
});
test('whoever kicks is heard two seconds before it is there. It takes the breath and lets go, and not again for twenty seconds', () => {
  const g = stirred();
  let comes = -1, takes = -1, health = 100;
  const e = lengths(g, 16, true, () => {
    const k = g.s.counters, p = g.s.players[0];
    if (comes < 0 && k['pit/comes'] !== undefined) comes = g.s.time;
    if (takes < 0 && k['pit/took'] !== undefined) { takes = g.s.time; health = p.health; assert.ok((p.air ?? 999) <= 150 && (p.air ?? 0) > 120, `${p.air}`); p.air = 420; }
  });
  assert.ok(comes >= 0 && takes - comes >= 60, `${comes} ${takes}`);
  assert.ok(health >= 85 && e.some((x) => x.type === 'playerHurt'), `${health}`);
  assert.equal(count(e, 'house/takes'), 1);
  // Nobody dies of it, however weak he is.
  const weak = stirred();
  lengths(weak, 12, true, () => { const p = weak.s.players[0]; p.health = Math.min(p.health, 16); p.air = Math.max(p.air ?? 420, 100); });
  assert.ok(weak.s.counters['pit/took'] !== undefined && weak.s.players[0].health >= 15 && weak.s.players[0].stance !== 'downed');
});
test('whoever swims at an even pace is never heard, and a knock on the pipe takes it away from whoever does not', () => {
  const quiet = stirred();
  assert.ok(!said(lengths(quiet, 12, false), 'house/comes'));
  const g = stirred();
  g.s.players[0].position = [...box(0)]; delete g.s.players[0].under;
  run(g, 0.5, { at: box(0) });
  use(g, 'pipe0');
  const e = run(g, 5, { at: box(0) });
  assert.ok(said(e, 'house/listens') || g.s.counters['house/listens'] !== undefined, 'it does not go there');
  assert.ok(flat(creature(g), MOUTH) < 1.5, `${flat(creature(g), MOUTH).toFixed(1)} m`);
  g.s.players[0].position = house(-4.5, -2.6, 2.2); g.s.players[0].under = true; g.s.players[0].air = 420;
  assert.ok(!said(lengths(g, 4, true), 'house/comes'), 'it hears him all the same');
});
test('the hook in the second box finds heads, and only those above the water. Never to death', () => {
  for (const ducks of [false, true]) {
    const g = from('house');
    overLight(g); swim(g, [house(-2, -3, -6)], 5);
    const e = run(g, 0.5, { at: box(1) });
    e.push(...run(g, 1, { at: box(1) }));
    assert.ok(said(e, 'house/pole') && !said(e, 'house/prods'), 'it comes without a warning');
    g.s.players[0].health = 14;
    let least = 100;
    for (let t = 0; t < 6 * 30; t++) {
      const p = g.s.players[0];
      p.health = Math.min(p.health, 14);
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: ducks ? Button.crouch : 0 });
      e.push(...g.tick().events);
      least = Math.min(least, p.health);
    }
    assert.equal(said(e, 'house/prods'), !ducks);
    assert.ok(least >= 12, `${least}`);
  }
});
test('at the grate the hook comes back, and a friend who rings the bell overhead has them off it', () => {
  for (const rings of [false, true]) {
    const g = from('house', 2);
    // They have stopped it in the act before.
    g.s.counters['still/2'] = g.s.time;
    overLight(g); swim(g, [house(-2, -3, -6)], 5);
    run(g, 1.6, { at: box(2) });
    run(g, 10, { at: box(2) });
    g.s.counters.trident = g.s.time;
    if (rings) { assert.ok(ctx(g).prop('pull2')!.active, 'no rope'); use(g, 'pull2'); }
    const e = run(g, 4, { at: [box(2), rings ? house(0, -1.24, 0) : box(2)] });
    assert.equal(said(e, 'house/prods'), !rings);
    if (rings) assert.ok(said(e, 'bell/rings/2'));
    else assert.ok(line(e, 'Ring the bell up there. They always run to it.'));
    until(g, 20, 'house/free', { ...HOLD, at: box(2) });
  }
});
test('in the lamplight they feel for him with poles, but never to death', () => {
  const g = from('house');
  overLight(g);
  // Straight over him, whatever its round is.
  const over = (h: Game) => { const p = h.s.players[0], lamp = ctx(h).vehicle('over0'); p.health = Math.min(p.health, 20); if (p.under && lamp) { lamp.position[0] = p.position[0]; lamp.position[2] = p.position[2]; } };
  const { events } = swim(g, [house(-3, -3, -5), house(2, -3, 0), house(-2, -3, 2), house(3, -3, -3)], 14, over);
  assert.ok(count(events, 'house/prods') >= 1);
  assert.ok(g.s.players[0].health >= 12);
});
test('whoever dives comes to the ringers and through the narrows without being seen', () => {
  for (const [act, a, b] of [['lake', [706, LAKE - 1.24, -447], [706, LAKE - 2.6, -436]], ['far', [543.5, LAKE - 1.24, -202], [544, LAKE - 2.8, -170]]] as [('lake' | 'far'), Vec3, Vec3][]) {
    const g = from(act);
    run(g, 1);
    run(g, 0.3, { at: a });
    const awake = () => g.s.acts.squads.filter((q) => q.awake).length, was = awake(), { events } = swim(g, [[a[0], LAKE - 2.7, a[2] + (b[2] > a[2] ? 3 : -3)], b], 14);
    assert.ok(said(events, act === 'far' ? 'dive/through' : 'dive/down'));
    assert.equal(awake(), was, `${act}: they have seen him`);
    assert.ok(g.s.players[0].under);
  }
});
test('the boardwalk: slowly over the strings, or cut them. Whoever runs into one has called it', () => {
  const at = (s: number, y = 0): Vec3 => { const p = walk(s).at; return [p[0], p[1] + y, p[2]]; };
  const slow = from('reeds');
  slow.s.players[0].position = at(STRINGS[0] - 2);
  const yaw = walk(STRINGS[0]).yaw, step = (g: Game, seconds: number, buttons: number) => { const e: SimEvent[] = []; for (let i = 0; i < seconds * 30; i++) { const p = g.s.players[0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons }); e.push(...g.tick().events); } return e; };
  const crept = step(slow, 4, Button.crouch);
  assert.equal(alive(slow, 'keeper'), 1, 'the far bank is visible from the boardwalk');
  assert.ok(along(slow.s.players[0].position).s > STRINGS[0] + 1 && !said(crept, 'string/rings/0'), 'it rings for whoever creeps');
  const cut = from('reeds');
  run(cut, 0.3, { at: at(STRINGS[1] - 1) });
  until(cut, 5, 'string/cut/1', { ...HOLD, at: at(STRINGS[1] - 1) });
  cut.s.players[0].position = at(STRINGS[1] - 2);
  assert.ok(!said(step(cut, 1.2, Button.sprint), 'string/rings/1'));
  const loud = from('reeds');
  run(loud, 0.5);
  assert.equal(alive(loud, 'reed0'), 1);
  loud.s.players[0].position = at(STRINGS[0] - 2);
  const e = step(loud, 1, Button.sprint);
  assert.ok(said(e, 'string/rings/0'));
  // Three seconds until it fetches him, and one for the way down.
  e.push(...run(loud, 4));
  assert.ok(when(e, 'deep/turns') < when(e, 'walk/ram') && said(e, 'walk/ram') && said(e, 'deep/takes'));
  assert.equal(alive(loud, 'reed0'), 0, 'he is still sitting there');
  assert.ok(loud.world.course!.begun(loud.world.course!.piece('plank' + planks.findIndex((p) => STRINGS[0] - 2 >= p.from && STRINGS[0] - 2 < p.to))));
});
/** Along the planks at so many metres a second, whatever is in the way. */
function goes(g: Game, from: number, to: number, speed: number, tick?: (s: number) => void) {
  const events: SimEvent[] = [];
  for (let s = from; s < to; s += speed / 30) {
    const p = g.s.players[0], { at, yaw } = walk(s);
    p.position = [at[0], DECK, at[2]]; p.velocity = [-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed]; p.stance = 'stand';
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: speed > 0.1 ? 1 : 0, yaw, pitch: 0, weaponSlot: 0, buttons: speed > 4.5 ? Button.sprint : 0 });
    events.push(...g.tick().events);
    tick?.(s);
  }
  return events;
}
const manAt = (g: Game, i: number) => { const { army } = g.s, n = army.groups.indexOf('reed' + i), j = Array.from({ length: army.view.count }, (_, k) => k).find((k) => army.group[k] === n && army.hp[k] > 0); return j === undefined ? undefined : along([army.view.x[j], 0, army.view.z[j]]); };
test('somebody goes along in the reeds at the same height, stops half a second after they stop, and does nothing to whoever walks', () => {
  const g = from('reeds');
  run(g, 0.5, { at: walk(1).at });
  const e = goes(g, 3, 11, 3.2);
  const he = manAt(g, 0)!;
  assert.ok(he && Math.abs(he.s - 11) < 2.5 && he.off > 3 && he.off < 6, JSON.stringify(he));
  e.push(...run(g, 1, { at: walk(11).at }));
  const stood = manAt(g, 0)!.s;
  e.push(...run(g, 4, { at: walk(11).at }));
  assert.ok(Math.abs(manAt(g, 0)!.s - stood) < 0.05, 'he goes on without them');
  for (const sign of ['reed/along', 'reed/stops', 'reed/breath']) assert.ok(said(e, sign), sign);
  assert.ok(!said(e, 'reed/hears') && !said(e, 'string/rings/0') && !e.some((x) => x.type === 'playerHurt'));
});
test('whoever runs is heard: he looks at them for two seconds, pulls, and it fetches him first. Then the others think about it. A string that is cut calls nobody', () => {
  const heard = (cut: boolean) => {
    const g = from('reeds');
    run(g, 0.5, { at: walk(1).at });
    if (cut) g.s.counters['string/cut/0'] = 1, g.s.used.push('string0');
    let hears = -1, rings = -1;
    const e: SimEvent[] = [];
    // Up and down in front of the first string.
    for (let round = 0; round < 4; round++) e.push(...goes(g, 4, 11, 6, () => { const k = g.s.counters; if (hears < 0 && k['reed/heard'] !== undefined) hears = g.s.time; if (rings < 0 && k['string/0'] !== undefined) rings = g.s.time; }));
    e.push(...run(g, 3, { at: walk(4).at }));
    return { g, e, hears, rings };
  };
  const a = heard(false);
  assert.ok(a.hears >= 0 && a.rings - a.hears >= 60, `${a.hears} ${a.rings}`);
  assert.ok(said(a.e, 'walk/ram') && said(a.e, 'deep/takes') && manAt(a.g, 0) === undefined, 'he is still there');
  assert.ok(!said(goes(a.g, 14, 30, 6), 'reed/hears'), 'the next one has learned nothing');
  const b = heard(true);
  assert.ok(b.hears < 0 && b.rings < 0 && manAt(b.g, 0) !== undefined);
});
test('at the end they come out of the reeds behind him, it takes them one after the other, and whoever keeps running is not hurt', () => {
  const g = from('reeds', 1);
  run(g, 0.5, { at: walk(70).at });
  g.s.weaponsLowered = false;
  let most = 0, nearest = 99;
  const wets = () => [0, 1, 2, 3].filter((j) => ctx(g).alive('wet' + j)), e = goes(g, 74, 126, 5, (s) => {
    const { army } = g.s, all = wets(); most = Math.max(most, all.length);
    for (let i = 0; i < army.view.count; i++) if (/^wet/.test(army.groups[army.group[i]]) && army.hp[i] > 0) nearest = Math.min(nearest, s - along([army.view.x[i], 0, army.view.z[i]]).s);
  });
  assert.ok(said(e, 'reed/come') && most === 3 && nearest < 6 && nearest > 0.5, `${most}, ${nearest.toFixed(1)} m`);
  assert.ok(count(e, 'deep/takes') >= 1, 'it takes none of them');
  assert.ok(!e.some((x) => x.type === 'playerHurt'), 'he was hurt');
  e.push(...run(g, 12, { at: areas.landing.center, until: (v) => said(v, 'far') }), ...run(g, 1.2));
  assert.ok(said(e, 'far') && !wets().length, `${wets().length} are left`);
});
test('a rotten plank holds for half a second, and whoever falls in finds a way up again', () => {
  const g = from('reeds'), e = run(g, 1.5, { at: walk(ROTTEN[0]).at });
  assert.ok(said(e, 'walk/creaks'));
  run(g, 2);
  assert.ok(g.s.players[0].position[1] < DECK - 0.5, 'it holds after all');
  for (const s of [8, 30, 47, 68, 95, 118]) {
    const from = walk(s, 2, LAKE - 1.24).at, way = route(g.world, from, areas.landing.center, 2, 60_000);
    assert.ok(way.reached, `from the water at ${s} m nobody gets out`);
  }
});
test('the last forty metres: every bell at once, and the walk goes under behind them. Whoever stands still is washed ashore', () => {
  const g = from('reeds', 2);
  run(g, 1);
  const e = run(g, 0.5, { at: walk(LAST + 1).at });
  assert.ok(said(e, 'walk/rings'));
  e.push(...run(g, 30, { until: (v) => said(v, 'far') }));
  for (const phase of ['walk/breaks', 'walk/wave', 'far']) assert.ok(said(e, phase), phase);
  run(g, 4);
  assert.ok(g.s.players.every((p) => p.health > 0 && !p.stunt && flat(p.position, areas.landing.center) < 14), 'somebody is still in the water');
});
test('one of them is far behind when it breaks: every plank has a place in the world until it lies still, and so has everybody', () => {
  const g = from('reeds', 4), course = g.world.course!, places = () => course.def.pieces!.every((_, i) => { const { r, p } = course.pose(i, g.s.time); return [...r, ...p].every(Number.isFinite); });
  run(g, 1);
  const e: SimEvent[] = [];
  for (let k = 0; k < 40; k++) {
    e.push(...run(g, 0.5, { at: k ? [undefined] : [walk(LAST + 1).at, walk(LAST - 6).at, walk(LAST - 12).at, walk(26).at] }));
    assert.ok(places(), `a piece has no place ${k / 2} seconds after the bells`);
    assert.ok(g.s.players.every((p) => p.position.every(Number.isFinite)), `somebody has no place after ${k / 2} seconds`);
  }
  assert.ok(said(e, 'walk/breaks') && planks.every((q, i) => q.to > 26 || g.s.counters['plank/' + i] === undefined || q.from >= g.s.counters['walk/from'] - 0.1));
  // And every plank by itself, also the ones that nobody has broken here.
  course.def.pieces!.forEach((q) => { for (const key of [...q.keys, ...(q.then?.keys ?? [])]) assert.ok([...(key.move ?? []), ...(key.turn ?? [])].every(Number.isFinite), q.id); });
});
test('the outflow adds to a swimmer’s strokes and leaves somebody outside the channel alone', () => {
  const ends: number[] = [];
  for (const forward of [-1, 1]) {
    const g = from('house', 2);
    g.s.counters.turned = 0;
    run(g, 0.5);
    const [swimmer, other] = g.s.players;
    swimmer.position = [660, LAKE - 1.3, -262];
    other.position = [650, LAKE - 1, -352];
    g.s.counters['house/free'] = g.s.time - 30 * 7;
    run(g, 2.5, { forward, each: () => {
      for (const p of g.s.players) assert.notEqual(p.stunt?.kind, 'swept');
    } });
    assert.ok(swimmer.position[0] > 668, swimmer.position.join());
    assert.ok(flat(other.position, [650, LAKE, -352]) < 11, other.position.join());
    ends.push(swimmer.position[2]);
  }
  assert.ok(ends[0] - ends[1] > 2, ends.join());
});
test('the current draws them in: nobody is nine metres further on in one tick', () => {
  const g = from('house', 2);
  g.s.players[0].position = pocket(2);
  g.s.players[1].position = pocket(0);
  g.s.counters['house/free'] = g.s.time - 30 * 7;
  let most = 0;
  for (let t = 0; t < 30 * 6; t++) {
    const was = g.s.players.map((p) => [...p.position]);
    run(g, 1 / 30);
    for (const [i, p] of g.s.players.entries()) {
      assert.notEqual(p.stunt?.kind, 'swept');
      most = Math.max(most, Math.hypot(...p.position.map((v, k) => v - was[i][k])));
    }
  }
  assert.ok(most < 1.1, `${most.toFixed(1)} m in one tick`);
  for (const p of g.s.players) assert.ok(inHouse(p.position)[2] > 14, p.position.join());
});
test('whom the lake takes in front of somebody who dives lies on its ground, and nobody is gone from one tick to the next', () => {
  const g = from('house'), at = g.s.players[0], v = g.s.army.view, i = Array.from({ length: v.count }, (_, n) => n).find((n) => g.s.army.hp[n] > 0 && !v.engine[n])!;
  assert.ok(i !== undefined);
  at.position = [638, LAKE - 3, -330]; at.yaw = 0;
  v.x[i] = 638; v.y[i] = LAKE - 0.6; v.z[i] = -336;
  g.s.army.deck[i] = 0;
  const id = v.id[i];
  g.s.counters['pull/' + id] = g.s.time;
  let last: Vec3 = [0, 0, 0];
  const e: SimEvent[] = [];
  for (let t = 0; t < 40; t++) { const n = v.id.indexOf(id); if (n >= 0 && n < v.count && g.s.army.hp[n] > 0) last = [v.x[n], v.y[n], v.z[n]]; e.push(...run(g, 1 / 30, { at: [[638, LAKE - 3, -330]] })); }
  assert.ok(said(e, 'lake/lies/sunk0'), 'he was there and then he was not');
  const lies = g.s.props.find((p) => p.id === 'sunk0')!.position;
  assert.ok(flat(lies, last) < 0.3 && last[1] - lies[1] < 6 && lies[1] <= last[1] + 0.3, `${last} and then ${lies}`);
});
test('the current clears the theatre beam before a boatman goes under', () => {
  const g = from('house'), a = g.s.army, v = a.view;
  const i = Array.from({ length: v.count }, (_, n) => n).find((n) => a.hp[n] > 0 && !v.engine[n])!;
  const id = v.id[i];
  a.deck[i] = 0;
  [v.x[i], v.y[i], v.z[i]] = house(2.13, 0.4, 8.38);
  g.s.counters['pull/' + id] = g.s.time;
  let under = false;
  run(g, 1, { at: [house(0, -2.5, 5)], each: () => {
    const n = v.id.indexOf(id);
    if (n < 0 || n >= v.count || !(a.hp[n] > 0)) return;
    const [, y, z] = inHouse([v.x[n], v.y[n], v.z[n]]);
    if (y <= -1.05) { under = true; assert.ok(z >= 8.85, `feet at ${y} through the beam at ${z}`); }
  } });
  assert.ok(under);
});
test('nothing solid as high as a storey breaks under the hall: its rubble would stand in the hall', () => {
  const g = from('hall'), w = g.world, c = w.course!;
  for (const [i, p] of c.def.pieces!.entries()) if (p.from && p.cues?.some((q) => q.what === 'break')) for (const id of c.taken[i]) {
    const { kind, build, half } = w.boxes[w.panelBase(p.from.building)! + id].panel;
    assert.ok(kind !== 'floor' || half[1] < 0.6, `${p.id}: ${kind} of ${build}, ${(2 * half[1]).toFixed(1)} m thick`);
  }
});
test('a square of the ceiling that has come down lies flat, and never goes through the floor', async () => {
  const { falls } = await import('../../src/client/stage/squares.ts');
  for (const way of [1, -1] as const) {
    let was = falls(3.2, 0.012, 0, way);
    for (let t = 0; t < 5; t += 1 / 60) {
      const now = falls(3.2, 0.012, t, way);
      assert.ok(now.high - 0.3 * Math.abs(Math.sin(now.a)) > -0.03, `in the floor after ${t.toFixed(2)} s`);
      assert.ok(Math.abs(now.high - was.high) < 0.16, `a jump after ${t.toFixed(2)} s`);
      was = now;
    }
    assert.ok(was.lies && Math.sin(was.a) < 0.001 && was.high < 0.05);
  }
});
test('an empty patrol boat approaching the air box stops outside the tin', () => {
  const g = from('sky'), target = pocket(1), at = house(21, 0, 6);
  g.runtime.act({ vehicle: 'glassBoat', tag: 'towardBox', at, yaw: STAGE + Math.PI / 2 });
  g.runtime.act({ patrol: 'towardBox', route: [[target[0], LAKE, target[2]]], speed: 5 });
  const hull = boat(g, 'towardBox');
  let closest = Infinity;
  run(g, 5, { each: () => { closest = Math.min(closest, flat(hull.position, target)); } });
  assert.ok(closest < flat(at, target) - 2 && closest > 4, 'closest approach ' + closest);
});
test('the way through the current and the foot of the boardwalk belong to the mission: no riders come for whoever looks about there', () => {
  const g = from('house', 2);
  g.s.counters.turned = 0;
  run(g, 0.5);
  g.s.weaponsLowered = false;
  const line = g.world.course!.def.streams!.find((l) => l.id === 'current')!, spots = [...line.points!, walk(-3).at, walk(0.5, 8).at, walk(0.5, -8).at], e: SimEvent[] = [];
  for (const at of spots) for (let k = 0; k < 2; k++) { g.s.players.forEach((p) => { p.position = [...at] as Vec3; p.velocity = [0, 0, 0]; }); e.push(...run(g, 0.5)); assert.deepEqual(g.s.acts.outside, {}, at.map((v) => v.toFixed(0)).join()); }
  assert.ok(!said(e, 'special/horn'));
});
test('nobody can be left in a box: once the others are over the water he is carried after them', () => {
  const g = from('reeds', 2);
  g.s.players[1].position = [...pocket(1)];
  run(g, 32, { at: [walk(4).at, undefined], each: () => assert.notEqual(g.s.players[1].stunt?.kind, 'swept') });
  assert.ok(flat(g.s.players[1].position, walk(0).at) < 40);
});
test('a call through the fog leaves the wanderer and the rest of the party in place', () => {
  const g = begin(2);
  run(g, 1);
  const events = run(g, 2, { at: [undefined, [1090, -37, -480]], until: (e) => said(e, 'fog/back') });
  assert.ok(said(events, 'fog/back') && !events.some((e) => e.type === 'brought' && e.player === 1));
  run(g, 1);
  assert.ok(flat(g.s.players[1].position, [1090, -37, -480]) < 9 && flat(g.s.players[0].position, START) < 9);
});
test('nobody has to swim the lake: an empty boat drifts to them', () => {
  const g = from('sky');
  boat(g).health = 0;
  const events = run(g, 40, { at: [668, -40, -400] });
  assert.ok(said(events, 'boat/drifts'));
  assert.ok(g.s.vehicles.some((v) => v.health > 0 && v.held === undefined && flat(v.position, [668, 0, -400]) < 9), 'it does not get there');
});

test('whoever has sunk the boat and does not want another swims to every bell and rings it out', () => {
  for (let i = 0; i < 3; i++) {
    const g = from('lake'), bell = g.mission.props!.find((q) => q.id === 'bell' + i)!, to = g.point(bell.at);
    boat(g).health = 0;
    // Seventeen metres off, in deep water, on whichever side there is some.
    const side = [0, 1, 2, 3, 4, 5, 6, 7].map((k): Vec3 => [to[0] + Math.sin(k * 0.785) * 17, -40, to[2] + Math.cos(k * 0.785) * 17]).find((q) => g.world.groundHeight(q[0], q[2], -38) < -41.5)!;
    assert.ok(side, `bell ${i} has no deep water round it`);
    run(g, 0.5, { at: side });
    // Until 1 January he pressed the key ten times in three seconds the whole way, at an empty boat that came by as well, and got away from her only because W broke that off. He does not want her: he presses where the sign of the bell is.
    // And he swam straight on, against her hull: the walk to her side had led him round her. Where he does not get on he swims round her nearer end.
    const events: SimEvent[] = [], hands = g.s.players[0]; let was = [...hands.position], round: Vec3 | undefined;
    for (let k = 0; k < 25 * 30 && !said(events, 'bell/hush/' + i); k++) {
      if (round && flat(round, hands.position) < 0.8) round = undefined;
      if (k % 30 === 29) {
        const at = hands.position, v = g.s.vehicles.filter((q) => q.health > 0).sort((a, b) => flat(a.position, at) - flat(b.position, at))[0];
        if (flat(was, at) < 0.4 && flat(v.position, at) < 7) round = [6, -6].map((n): Vec3 => [v.position[0] - n * Math.sin(v.yaw), to[1], v.position[2] - n * Math.cos(v.yaw)]).sort((a, b) => flat(a, at) + flat(a, to) - flat(b, at) - flat(b, to))[0];
        was = [...at];
      }
      events.push(...run(g, 1 / 30, { look: round ?? to, forward: 1, hold: true, buttons: k % 10 ? 0 : hands.use === 'work' ? Button.sprint | Button.use : Button.sprint }));
    }
    assert.ok(said(events, 'bell/hush/' + i), `bell ${i}: still ${flat(g.s.players[0].position, to).toFixed(1)} m away`);
  }
});
test('two who have each run a boat aground both get out with one press', () => {
  const g = from('lake', 2), [a, b] = g.s.vehicles.filter((v) => v.health > 0), spots: Vec3[] = [[563.6, 0, -245], [651, 0, -410.4]];
  [a, b].forEach((v, k) => { delete v.held; v.position = [spots[k][0], -38.7, spots[k][2]]; v.speed = 0; const p = g.s.players[k]; p.vehicle = v.id; v.occupants[0] = p.id; p.stance = 'driving'; delete p.deck; p.swimming = false; });
  run(g, 3, { forward: 1 });
  run(g, 1, { buttons: Button.use, until: (_, h) => h.s.players.every((p) => p.vehicle === null) });
  assert.deepEqual(g.s.players.map((p) => p.vehicle), [null, null]);
});

test('the far bank on foot: the bells stop one after the other, and he does not let go of the lamp', () => {
  const g = from('lake');
  run(g, 0.5, { at: [624, -36, -127] });
  assert.equal(act(g), 'far');
  const events = run(g, 20, { at: [624, -36, -127] });
  for (let i = 0; i < 3; i++) assert.ok(said(events, 'bell/hush/' + i));
  assert.equal(alive(g, 'keeper'), 1);
  assert.ok(!said(events, 'keeper/shows'));
  // Coming this way it happens out there while they stand with him. Nobody explains anything until that is over.
  const asked = run(g, 30, { at: LAMP, buttons: Button.use, until: (_, h) => act(h) === 'ride' });
  assert.ok(said(asked, 'keeper/shows') && act(g) === 'ride' && !said(asked, 'lamp/snuff'));
  // The other way: over his body.
  g.s.army.hp[squadOf(g, 'keeper')!.first] = 0;
  const end = run(g, 6, { at: LAMP, until: () => act(g) === 'call' });
  // Whoever has done that still has the last one out there to light home.
  assert.equal(act(g), 'call');
  end.push(...tends(g, 150, (h) => !theyRing(ctx(h))), ...run(g, 6, { at: LAMP, buttons: Button.use, until: (e) => said(e, 'complete') }));
  assert.ok(said(end, 'keeper/gone') && said(end, 'lamp/snuff') && said(end, 'complete'));
});
test('the sky ride: only with somebody in it, side by side over the thing in the lake, there, and wound back', () => {
  for (const players of [1, 4]) {
    const g = from('ride', players), seat = (i: number): Vec3 => [LEVER[0] + 0.5 + i * 0.55, LEVER[1] - 0.7, LEVER[2] + (i % 2 ? 0.4 : -0.4)];
    run(g, 1, { at: LAMP });
    use(g, 'lever');
    assert.ok(!said(run(g, 1, { at: LAMP }), 'cable/goes'), 'it goes empty');
    run(g, 0.5, { at: g.s.players.map((_, i) => seat(i)) });
    g.s.players.forEach((p, i) => { p.position = seat(i); });
    use(g, 'lever');
    const e = run(g, GO.there + HOME + 14, { until: (v) => said(v, 'call') });
    for (const [a, b] of [['cable/goes', 'cable/slips'], ['cable/slips', 'deep/whole'], ['deep/whole', 'cable/holds'], ['cable/holds', 'cable/there'], ['cable/there', 'cable/back'], ['cable/back', 'cable/home']]) assert.ok(when(e, a) >= 0 && when(e, a) < when(e, b), `${a} before ${b}`);
    assert.ok(!e.some((x) => x.type === 'playerHurt'), 'somebody shoots at them');
    assert.equal(alive(g, 'home'), 3);
    assert.equal(act(g), 'call');
    for (const p of g.s.players) assert.ok(flat(p.position, seat(p.id)) < 1 && p.position[1] > TOWER[1] + 5, `player ${p.id} at ${p.position.map((v) => v.toFixed(1))}`);
    run(g, 1.5);
    assert.ok(route(g.world, g.s.players[0].position, LAMP, 1.5, 60_000).reached, 'no way down');
    startAt(g, 'lamp');
    assert.ok(said(run(g, 5, { at: LAMP, buttons: Button.use, until: (v) => said(v, 'complete') }), 'complete'));
  }
});
test('whoever slips off the last crate alone has the arrow with him again, and not in the air over his head', () => {
  const g = from('ride'), local = (x: number, y: number, z: number): Vec3 => [TOWER[0] + Math.cos(ROPE) * x + Math.sin(ROPE) * z, TOWER[1] + y, TOWER[2] - Math.sin(ROPE) * x + Math.cos(ROPE) * z];
  run(g, 1, { at: local(-2.8, 4.95, 6.3) });
  const high = wayUp(ctx(g))![1];
  run(g, 1, { at: FOOT });
  assert.equal(wayUp(ctx(g))![1], high, 'it follows every hop');
  run(g, 2, { at: FOOT });
  assert.ok(wayUp(ctx(g))![1] < TOWER[1] + 1.5, 'it stays up there');
});
test('the arrow goes up the tower with the first one and never back down, and whoever is still at the foot is told the way', () => {
  const g = from('ride', 2), seat: Vec3 = [LEVER[0] + 0.5, LEVER[1] - 0.7, LEVER[2]], below: Vec3 = [TOWER[0], TOWER[1] + 0.05, TOWER[2] + 2];
  run(g, 13, { at: [FOOT, below] });
  assert.ok(wayUp(ctx(g))![1] < TOWER[1] + 2.5, 'over their heads from the start');
  run(g, 0.5, { at: [seat, below] });
  use(g, 'lever');
  const e = run(g, 5, { at: [seat, below] });
  assert.ok(wayUp(ctx(g))![1] > TOWER[1] + 5);
  assert.ok(line(e, 'Climb the back of the tower.'));
  // The first one gets out again: the arrow stays where he has to go.
  run(g, 1, { at: [FOOT, below] });
  assert.ok(wayUp(ctx(g))![1] > TOWER[1] + 5, 'it goes back down');
});
test('the cabin waits for friends on the stairs, ten seconds and no longer, and not for those far off', () => {
  const seat = (i: number): Vec3 => [LEVER[0] + 0.5 + i * 0.55, LEVER[1] - 0.7, LEVER[2] + (i % 2 ? 0.4 : -0.4)], door: Vec3 = [TOWER[0] + 3, TOWER[1] + 5.6, TOWER[2] + 1];
  const goes = (others: (tick: number) => Vec3) => {
    const g = from('ride', 2);
    run(g, 0.5, { at: [seat(0), others(0)] });
    use(g, 'lever');
    for (let k = 0; k < 25 * 6; k++) { const e = run(g, 1 / 6, { at: [seat(0), others(k / 6)] }); if (said(e, 'cable/goes')) return k / 6; }
    return Infinity;
  };
  const late = goes((t) => (t < 4 ? door : seat(1))), never = goes(() => door), far = goes(() => LAMP);
  assert.ok(late > 3 && late < 6, `a friend is in after 4 s, it goes after ${late}`);
  assert.ok(never > 8 && never < 12, `a friend stays at the door, it goes after ${never}`);
  assert.ok(far < 1.5, `a friend is at the lamp, it goes after ${far}`);
});
test('from the bank up to the cabin there is a way, and whoever jumps out over the lake is not waited for', () => {
  const g = from('ride');
  run(g, 0.2);
  assert.ok(route(g.world, FOOT, LEVER, 1.5, 60_000).reached);
  assert.equal(ctx(g).prop('lever')?.active, false);
  run(g, 0.1, { at: [LEVER[0] + 0.5, LEVER[1] - 0.7, LEVER[2]] });
  assert.equal(ctx(g).prop('lever')?.active, true);
  use(g, 'lever');
  run(g, 10);
  const e = run(g, GO.there, { at: [560, -40, -200], until: (v) => said(v, 'call') });
  assert.ok(said(e, 'cable/there') && said(e, 'call'));
});
/** Two in the cabin and the others where `below` says. */
function splits(players: number, below: Vec3, each?: (g: Game) => void) {
  const seat = (i: number): Vec3 => [LEVER[0] + 0.5 + i * 0.55, LEVER[1] - 0.7, LEVER[2] + (i % 2 ? 0.4 : -0.4)], g = from('ride', players), riders = players > 2 ? 2 : 1;
  const e = run(g, 13, { at: g.s.players.map(() => LAMP) });
  run(g, 0.3, { at: g.s.players.map((_, i) => (i < riders ? seat(i) : below)) });
  use(g, 'lever');
  e.push(...run(g, 110, { at: g.s.players.map((_, i) => (i < riders ? undefined : below)), each, until: (_, h) => act(h) === 'lamp' }));
  return { g, e };
}
test('with friends the ride and the lamp go on at the same time, and nothing is left to do when the cabin is back', () => {
  for (const players of [2, 4]) {
    const { g, e } = splits(players, LAMP, (h) => { if ((h.s.counters['call/covered'] !== undefined) !== theyRing(ctx(h)) && h.s.time % 20 === 0) use(h, 'flap'); });
    for (const [a, b] of [['call/knock', 'cable/goes'], ['call/bell', 'cable/there'], ['cable/there', 'deep/takes'], ['deep/takes', 'call/home'], ['call/home', 'cable/home'], ['cable/home', 'lamp']]) assert.ok(when(e, a) >= 0 && when(e, a) < when(e, b), `${players}: ${a} before ${b}`);
    assert.ok(!said(e, 'call/lands') && act(g) === 'lamp');
    // The arrow is for whoever is on the ground.
    assert.ok(count(e, 'call/dark') >= 3, 'too little to do at the lamp');
  }
});
test('when all of them are up there no bell of theirs comes until they are nearly back, and then there is time to climb down', () => {
  const seat = (i: number): Vec3 => [LEVER[0] + 0.5 + (i % 2) * 0.55, LEVER[1] - 0.7, LEVER[2] + (i > 1 ? 0.6 : -0.4)];
  for (const players of [1, 4]) {
    const g = from('ride', players), e = run(g, 13, { at: LAMP });
    run(g, 0.3, { at: g.s.players.map((_, i) => seat(i)) });
    use(g, 'lever');
    e.push(...run(g, 100, { until: (v) => said(v, 'cable/home') }));
    assert.ok(said(e, 'call/knock') && !said(e, 'call/bell') && !said(e, 'call/lands'), `${players}: they come while nobody is there`);
    const t = g.s.time, later = run(g, 40, { until: (v) => said(v, 'call/bell') });
    assert.ok(said(later, 'call/bell') && (g.s.time - t) / 30 > 10 && (g.s.time - t) / 30 < 16, `${players}: ${((g.s.time - t) / 30).toFixed(1)} s to climb down`);
  }
});
test('somebody walks beside them, and the first time they stand somebody says so, in the boat at the latest', () => {
  const g = begin(), spot: Vec3 = [890, -37, -506];
  run(g, 4, { forward: 1 });
  run(g, 0.3, { at: spot });
  aboard(g);
  const e = run(g, 9), order = ['boat/dead', 'steps/stop'].map((x) => when(e, x)), at = (text: string) => e.findIndex((x) => x.type === 'line' && x.id === text);
  assert.ok(order[0] >= 0 && order[0] < order[1] && at('Mohit, stop walking when I stop.') >= 0 && at('I did stop.') > at('Mohit, stop walking when I stop.'));
  assert.ok(at('My cousin worked here. Key’s in the ballroom.') > at('I did stop.'), 'two talk at the same time');
});
test('one voice at a time: nobody talks into anybody, and nobody into the picture of the mission', () => {
  // The boat on its way from bell to bell, and what all of them have to say about it.
  const g = from('lake'), keep = aboard(g, 0), e: { at: number; text: string }[] = [], marks: Record<string, number> = {};
  const go = (seconds: number, until?: (h: Game) => boolean) => run(g, seconds, { each: keep, until: (v, h) => { for (const x of v.splice(0)) if (x.type === 'line') e.push({ at: h.s.time, text: x.id }); else if (x.type === 'mission') marks[x.phase] ??= h.s.time; return !!until?.(h); } });
  for (const b of [0, 1, 2]) { boat(g, 'glass').health = 600; put(g, [BELLS[b][0] + 2, 0, BELLS[b][2]]); go(16); use(g, 'bell' + b); go(14); }
  put(g, [652, 0, -379]);
  go(60, (h) => h.s.counters.turned !== undefined && h.s.time - h.s.counters.turned > 13 * 30);
  for (let i = 1; i < e.length; i++) assert.ok(/!$/.test(e[i].text) || (e[i].at - e[i - 1].at) / 30 > lasts(e[i - 1].text) - 0.6, `“${e[i - 1].text}” and then “${e[i].text}” after ${((e[i].at - e[i - 1].at) / 30).toFixed(1)} s`);
  const at = (text: string) => e.find((x) => x.text === text)?.at ?? NaN;
  assert.ok(at('We stop, he stops.') - at('There’s somebody behind us. One lamp.') < 8 * 30, 'it is said too late, or never');
  assert.ok(at('Where’s his boat? There’s no boat under that lamp.') < marks['hand/bell'], 'after it has gone');
  assert.ok(!e.some((x) => x.at >= marks['hand/bell'] && x.at < g.s.counters.turned + 4 * 30), 'somebody talks over it');
  assert.ok(marks['deep/bumps'] > marks['deep/takes'], 'it does not touch their own hull');
});
test('the lamp waits: a minute on the far bank, and nothing ends by itself', () => {
  const g = from('far');
  assert.ok(!said(run(g, 60, { at: [602, -36, -138] }), 'complete'));
});

test('the door upstairs: one knock opens it, the wet coat keeps the ushers quiet', () => {
  const at = hall(-0.8, FLOOR, 7.3), gaps = [-2.2, -1.5, -0.8, 1, 1.7, 2.4].map((x) => hall(x, FLOOR + 0.1, 6.15));
  const g = from('coats');
  run(g, 0.5, { at: LOBBY });
  // Both openings, and the whole width of them: until 1 January one could walk in beside the leaf and through the other one.
  for (const [k, gap] of gaps.entries()) assert.ok(g.world.blocked(...gap, 0.3, 1.7), `${k}: it stands open`);
  assert.ok(said(press(g, beside(RACK, 0.6, -0.8)), 'coat/taken/0'));
  const e = press(g, at, 0.1);
  e.push(...run(g, 2, { at }));
  assert.ok(said(e, 'door/opens') && act(g) === 'hall' && [gaps[1], gaps[4]].every((gap) => !g.world.blocked(...gap, 0.3, 1.7)));
  const bare = from('coats');
  run(bare, 0.5, { at: LOBBY });
  const reply = [...press(bare, at, 0.1), ...run(bare, 3, { at })];
  assert.ok(said(reply, 'door/opens'));
  assert.ok(squadOf(bare, 'ushers')!.awake && act(bare) === 'hall');
});
test('inside: whoever moves while he looks round is told once. Whoever kneels is one of them', () => {
  const inside = (buttons: number) => {
    const g = opened(from('coats')), e: SimEvent[] = [];
    g.s.players[0].position = hall(5, FLOOR, 4.6);
    for (let i = 0; i < 27 * 30; i++) {
      const p = g.s.players[0];
      p.health = 100;
      // Up and down behind the rows.
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: HALL + (i % 60 < 30 ? 1.57 : -1.57), pitch: 0, weaponSlot: 0, buttons });
      e.push(...g.tick().events);
    }
    return { e, awake: squadOf(g, 'ushers')!.awake };
  };
  const walks = inside(0), kneels = inside(Button.crouch);
  assert.ok(count(walks.e, 'choir/turns') >= 2 && count(walks.e, 'choir/sees') >= 2 && walks.awake);
  assert.ok(!said(kneels.e, 'choir/sees') && !kneels.awake);
});

test('a saved game goes on where it was, in the middle of every act and of the slide', () => {
  const after = (g: Game) => [act(g), g.runtime.big, g.s.army.view.count, ...g.s.players[0].position.map((v) => Math.round(v * 100)), g.s.vehicles.length, Math.round((g.s.counters['deep/x'] ?? 0) * 10)];
  const middle: [string, () => Game][] = [
    ...ACTS.map((id): [string, () => Game] => [id, () => { const g = from(id); run(g, 9); return g; }]),
    ...(['big/gives', 'big/slides', 'big/flood', 'big/out', 'deep/passes'] as const).map((step): [string, () => Game] => [step, () => { const g = begin(); run(g, 1, { at: LOBBY }); opened(g); run(g, 24, { at: ON_STAND, look: WINDOWS, until: (e) => said(e, 'big/gives') }); if (step !== 'big/gives') run(g, 60, { until: (e) => said(e, step) }); run(g, 2); return g; }]),
  ];
  for (const [name, make] of middle) {
    const g = make(), saved = structuredClone(g.save());
    run(g, 12);
    const once = after(g);
    g.restore(saved);
    run(g, 12);
    assert.deepEqual(after(g), once, name);
  }
});
test('somebody who joins late is put with the others, in the slide and on the lake', () => {
  const g = begin();
  run(g, 1, { at: LOBBY });
  opened(g);
  run(g, 24, { at: ON_STAND, look: WINDOWS, until: (e) => said(e, 'big/slides') });
  assert.ok(g.join({ id: 1, name: '', character: 'aadin' }));
  const events = run(g, 60, { until: (e) => said(e, 'big/over') });
  assert.ok(said(events, 'big/over') && flat(g.s.players[0].position, g.s.players[1].position) < 14);
  put(g, [735, 0, -450]);
  const v = boat(g); v.occupants.push(0); g.s.players[0].vehicle = v.id;
  run(g, 1);
  assert.ok(g.join({ id: 2, name: '', character: 'mohit' }));
  run(g, 3);
  assert.ok(flat(g.s.players[2].position, v.position) < 12, 'left behind on the shore');
});
test('a crew of four: more men and other men, and never more health', () => {
  const one = from('lake'), four = from('lake', 4);
  run(one, 1); run(four, 1);
  const kinds = (g: Game) => { const a = g.s.army, v = a.view, out: Record<string, number> = {}, hp = new Map<number, number>(); for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) { out[v.unit[i]] = (out[v.unit[i]] ?? 0) + 1; hp.set(v.unit[i], a.max[i]); } return { out, hp }; };
  const a = kinds(one), b = kinds(four);
  assert.ok(Object.keys(b.out).length > Object.keys(a.out).length, 'nobody new');
  for (const [unit, hp] of a.hp) assert.equal(b.hp.get(unit), hp);
});

test('every signal and every prop of the mission has a staging direction', () => {
  const file = readFileSync('content/missions/SIGNALS.md', 'utf8'), part = file.slice(file.indexOf('## 05 ·')).split(/\n## /)[0];
  const rows = new Set([...part.matchAll(/^\| ([^|]+?) \|/gm)].flatMap((r) => r[1].split(', '))), dir = 'content/missions/05-still-water/';
  const source = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');
  const names = [...source.matchAll(/(?:signal: |cue\((?:c, )?)'([a-z]+\/[a-z0-9/]+)'(?! \+)/g)].map((m) => m[1]).concat(level().mission.props!.map((q) => q.id.replace(/\d$/, 'n')));
  assert.ok(names.length > 40);
  assert.deepEqual([...new Set(names)].filter((n) => !rows.has(n) && !rows.has(n.replace(/\d$/, 'n'))), []);
});

test('the stage in the new places: the theatre with their boat in it, strings with bells, two cabins side by side and what passes under them', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { stillWater } = await import('../../src/client/stage/missions/05.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const film = (g: Game) => {
    const time = new Timeline(), seen = new Set<string>(), most = { things: 0, lights: 0 };
    let events: SimEvent[] = [];
    return {
      play(seconds: number, how: How = {}) {
        for (let i = 0; i < seconds * 5; i++) {
          events.push(...run(g, 0.2, how));
          const f = time.read(g.mission, shown(g), events), keys = (events = [], common(f, null, 1), stillWater(f), f.notes.map((n) => n.key));
          assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, j) => keys.indexOf(k) !== j));
          for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1, n.cd ?? 1].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); seen.add(n.key); }
          most.things = Math.max(most.things, f.notes.length); most.lights = Math.max(most.lights, f.notes.filter((n) => n.model === 'light').length);
        }
      },
      saw(...names: string[]) { for (const k of names) assert.ok(seen.has(k), k); },
      most,
    };
  };
  const down = from('house'), a = film(down);
  a.play(0.4, { at: house(-2, -1.24, -6) });
  a.play(3, { buttons: Button.crouch });
  a.play(4, { at: box(1) });
  a.play(11, { at: box(2) });
  a.saw('stageLight0', 'seatLight', 'tinRing1', 'gasp00', 'trident', 'coil1', 'fold3', 'hookPole', 'swimmer');
  swim(down, [box(2, -2.9), ...WAYS.iron, ...WAYS.back, ...IN(1)]);
  a.play(12, { at: box(2) });
  a.play(20, { ...HOLD, at: box(2) });
  a.play(6);
  a.saw('ourLamp', 'ourAir2');
  assert.ok(boat(down).position[1] < LAKE - 3 && boat(down).position[1] > LAKE - 5);
  const over = from('reeds'), b = film(over);
  b.play(1);
  over.s.players[0].position = [...walk(STRINGS[0] + 2).at];
  b.play(1);
  b.saw('string0', 'stringBell01', 'reedLamp0', 'wetReed30', 'parts00');
  b.play(1, { at: walk(LAST + 1).at });
  b.play(16);
  b.saw('ram0', 'ramBack1');
  const ride = from('ride'), c = film(ride);
  c.play(1, { at: LAMP });
  assert.equal(ctx(ride).prop('lever')?.active, false);
  run(ride, 0.1, { at: [LEVER[0] + 0.5, LEVER[1] - 0.7, LEVER[2]] });
  assert.equal(ctx(ride).prop('lever')?.active, true);
  use(ride, 'lever');
  c.play(40);
  c.saw('wireLamp0', 'wireMan1', 'stationLamp', 'whole0', 'whole8', 'swallowed3', 'swimmer');
  for (const [name, f] of [['theatre', a], ['boardwalk', b], ['ride', c]] as const) assert.ok(f.most.things < 330 && f.most.lights < 60, `${name}: ${f.most.things} things, ${f.most.lights} lights`);
});
test('the stage follows a whole game: every thing somewhere, once, and the lamps of the ballroom go where the ballroom goes', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { stillWater } = await import('../../src/client/stage/missions/05.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const g = begin(2), time = new Timeline(), seen = new Set<string>();
  let most = 0, lights = 0, events: SimEvent[] = [];
  const draw = () => {
    const f = time.read(g.mission, shown(g), events), keys = (events = [], common(f, null, 1), stillWater(f), f.notes.map((n) => n.key));
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) {
      assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1, n.cd ?? 1].every(Number.isFinite), n.key);
      if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role);
      seen.add(n.key);
    }
    [most, lights] = [Math.max(most, f.notes.length), Math.max(lights, f.notes.filter((n) => n.model === 'light').length)];
    return f;
  };
  const play = (seconds: number, how: How) => { for (let i = 0; i < seconds * 5; i++) { events.push(...run(g, 0.2, how)); draw(); } return draw(); };
  const seenAll = (...names: string[]) => names.forEach((k) => assert.ok(seen.has(k), k));
  play(3, {});
  seenAll('boothLamp', 'wet0', 'lobby0', 'hillLamp', 'heron1', 'lastLight');
  play(2, { at: LOBBY });
  opened(g);
  play(45, { at: g.runtime.id === 'hall' ? undefined : ON_STAND, look: WINDOWS });
  for (let i = 0; i < 60 && act(g) !== 'lake'; i++) play(1, { at: act(g) === 'hall' && !g.s.course?.starts[0] ? ON_STAND : undefined, look: WINDOWS });
  seenAll('prayer0', 'boatKey', 'lantern0', 'day', 'dayLight', 'front', 'wetWalls', 'plaster0', 'wash0', 'gush1', 'back0', 'backLight');
  play(4, {});
  seenAll('ring0', 'bellLamp2', 'raft1');
  put(g, [662, 0, -396]);
  const v = boat(g);
  v.health = 315; v.held = undefined; v.position = [662, v.position[1] < -100 ? -38.7 : v.position[1], -396]; v.occupants = [0]; g.s.players[0].vehicle = v.id;
  play(4, {});
  startAt(g, 'sky');
  v.occupants = [0]; g.s.players[0].vehicle = v.id;
  play(8, {});
  seenAll('otherSide', 'open0', 'split0', 'face0');
  startAt(g, 'far');
  play(2, { at: LAMP });
  startAt(g, 'call');
  play(8, { at: LAMP });
  use(g, 'flap');
  play(14, { at: LAMP });
  seenAll('skiffHull', 'skipper', 'ferried', 'othersLamp', 'lastGap');
  startAt(g, 'lamp');
  play(1, { at: LAMP });
  use(g, 'hood');
  play(4, { at: LAMP });
  seenAll('lastHood', 'lastSmoke');
  // Life, as somebody sees it who stands beside it.
  const h = from('coats');
  events = []; time.reset();
  const look = (q: Game, seconds: number, at: Vec3) => { for (let i = 0; i < seconds * 5; i++) { events.push(...run(q, 0.2, { at })); const f = time.read(q.mission, shown(q), events), keys = (events = [], common(f, null, 1), stillWater(f), f.notes.map((n) => n.key)); assert.equal(new Set(keys).size, keys.length); for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.size ?? 1].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); } keys.forEach((k) => seen.add(k)); [most, lights] = [Math.max(most, keys.length), Math.max(lights, f.notes.filter((n) => n.model === 'light').length)]; } };
  look(h, 31, [880, -37.6, -516]);
  seenAll('ticketShutter', 'shoe15', 'fled25', 'secondCup', 'waiterLamp', 'poured', 'bird4');
  events.push(...press(h, beside(RACK, 0.6, -0.8)));
  look(h, 2, hall(10, 0.3, 0));
  seenAll('coatRail', 'lineDown', 'crust');
  // The coat is on the player himself, and only until he shoots.
  assert.equal(wearing(h.mission.id, shown(h)).get(0), 'brother');
  run(h, 0.5, { buttons: Button.fire });
  run(h, 0.5);
  assert.equal(wearing(h.mission.id, shown(h)).size, 0);
  const l = from('lake');
  time.reset();
  look(l, 8, [836, -39, -510]);
  seenAll('skipper', 'ferried', 'skiffHull');
  look(l, 1, [COAT[0] + 4, -40, COAT[2]]);
  seenAll('ring3', 'coatRound0', 'bellBoat');
  look(l, 1, [LOG[0] + 6, -40, LOG[2]]);
  seenAll('turtle5');
  assert.ok(most < 330 && lights < 60, `${most} things, ${lights} lights`);
});

// ---- Life. Ten small situations: each runs without anybody, and ends well whether one passes, watches, uses or spoils it.
const AWAY: Vec3 = [897, -36.6, -536], squadOf = (g: Game, id: string) => { const n = g.s.army.groups.indexOf(id); return g.s.acts.squads.find((q) => n > 0 && g.s.army.group[q.first] === n); };
const where = (g: Game, id: string): Vec3 => { const q = squadOf(g, id)!, v = g.s.army.view; return [v.x[q.first], v.y[q.first], v.z[q.first]]; };
const poseIs = (g: Game, id: string) => g.s.army.view.pose[squadOf(g, id)!.first];
const count = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const press = (g: Game, at: Vec3, seconds = 0.4) => run(g, seconds, { at, buttons: Button.use });
const beside = (at: Vec3, x = 0, z = 1): Vec3 => [at[0] + x, at[1], at[2] + z];
const CALM = ['waiter', 'feeder', 'clerk', 'guest', 'sounder', 'pupil', 'teacher'];
const nobodyWoke = (g: Game, events: SimEvent[]) => {
  for (const id of CALM) { const q = squadOf(g, id); if (q) assert.ok(!q.awake, id + ' has woken'); }
  assert.ok(!events.some((e) => e.type === 'playerHurt'), 'somebody was hurt');
};

test('life runs by itself: on the shore, in the hall, on the far bank', () => {
  const shore = begin(), a = run(shore, 72, { at: START });
  for (const [cue, n] of Object.entries({ 'booth/looks': 3, 'cup/pours': 2, 'cup/drinks': 2, 'cup/gives': 2, 'cup/answers': 1 })) assert.ok(count(a, cue) >= n, `${cue} ${count(a, cue)}`);
  assert.equal(act(shore), 'shore');
  nobodyWoke(shore, a);
  const h = from('coats'), walked: number[] = [], b = run(h, 100, { at: AWAY, each: (g) => { if (g.s.time % 90 === 0) walked.push(where(g, 'feeder')[0]); } });
  for (const [cue, n] of Object.entries({ 'flock/hush': 5, 'coat/given': 1, 'coat/back': 1, 'line/knot': 12, 'line/taut': 2, 'line/runs': 2 })) assert.ok(count(b, cue) >= n, `${cue} ${count(b, cue)}`);
  assert.ok(Math.max(...walked) - Math.min(...walked) > 4, 'he stands and waits');
  assert.ok(flat(ctx(h).prop('flock')!.position, where(h, 'feeder')) < 6, 'they have lost him');
  assert.ok(!said(b, 'flock/up') && !said(b, 'line/up'));
  nobodyWoke(h, b);
  const f = from('far'), d = run(f, 75, { at: [606, -36.8, -108] });
  assert.ok(count(d, 'lesson/back') >= 2 && !said(d, 'lesson/over'));
  nobodyWoke(f, d);
});
test('life on the lake: he crosses, the coat slides off, and the turtles know where it is', () => {
  const g = from('lake'), first = ctx(g).prop('skiff')!.position.slice() as Vec3, e = run(g, 170);
  assert.ok(count(e, 'coat/knock') > 15 && said(e, 'coat/falls') && count(e, 'coat/rings') > 8);
  assert.ok(said(e, 'skipper/flat') && said(e, 'skipper/up') && said(e, 'skipper/lands'), 'the skipper got nowhere');
  assert.ok(flat(first, ctx(g).prop('skiff')!.position) > 60);
  // The bell calls them, and it says nothing about anybody's motor.
  assert.ok(said(e.slice(when(e, 'coat/falls')), 'lake/calls') && !line(e, 'Slower. They can hear the motor.'));
  const t = from('sky');
  run(t, 1);
  t.s.counters['deep/x'] = LOG[0] + 4; t.s.counters['deep/z'] = LOG[2];
  assert.ok(said(run(t, 0.3), 'turtles/down'));
});
test('the booth: one knock, two knocks, and a shot', () => {
  const g = begin(), at = beside(SHUTTER, -0.6, 0.6);
  assert.ok(said(run(g, 2, { at }), 'booth/dark'));
  const one = press(g, at);
  one.push(...run(g, 4, { at }));
  assert.ok(said(one, 'booth/knock') && line(one, 'We open at ten.') && !said(one, 'booth/gives'));
  const before = g.s.pickups.length, two = press(g, at);
  two.push(...run(g, 2, { at: beside(SHUTTER, 3, 6) }));
  assert.ok(said(two, 'booth/gives') && g.s.pickups.length === before + 1);
  const later = run(g, 14, { at: START });
  assert.ok(said(later, 'booth/light'), 'she sits in the dark for ever');
  const shot = run(g, 0.5, { at: START, buttons: Button.fire });
  assert.ok(said(shot, 'booth/bolts'));
  assert.ok(!said(press(g, at), 'booth/knock'));
});
test('two cups: one can drink with him, and he shows where the key is. Or shoot him', () => {
  const g = begin(), at = beside(CUP, 1, 0.4);
  run(g, 9, { at });
  g.s.players[0].health = 60;
  // Farther than an arm: he would walk up, and this one is held in his place, so the press is done from there after six ticks.
  const e = press(g, at, 0.3);
  assert.ok(said(e, 'cup/shared'), 'no cup');
  run(g, 1, { at });
  const q = squadOf(g, 'waiter')!, yaw = g.s.army.view.yaw[q.first], key = hall(STAND.x, FLOOR, STAND.z);
  assert.ok(Math.cos(yaw - Math.atan2(WAITER[0] - key[0], WAITER[2] - key[2])) > 0.98, 'he looks somewhere else');
  nobodyWoke(g, run(g, 45, { at }));
  assert.ok(ctx(g).prop('cup')!.active || g.s.counters['cup/shared'] > 0);
  const s = begin();
  run(s, 1);
  s.s.army.hp[squadOf(s, 'waiter')!.first] = 0;
  run(s, 4);
  assert.equal(ctx(s).prop('cup')!.active, false);
});
test('the birds: walk by, take the bread and be warned by them, or scare them', () => {
  const by = from('coats');
  assert.ok(!said(run(by, 20, { at: beside(GRASS[2], 0, 6) }), 'flock/up'));
  const g = from('coats');
  run(g, 3, { at: AWAY });
  assert.ok(said(press(g, beside(CRUMBS, 1, 0)), 'flock/fed'));
  run(g, 12, { at: beside(CRUMBS, 1, 0) });
  assert.ok(flat(ctx(g).prop('flock')!.position, CRUMBS) < 5, 'they do not come');
  const calm = run(g, 4, { at: beside(CRUMBS, 1, 0) });
  assert.ok(!said(calm, 'flock/warns'), 'they warn of the man who fed them');
  const pier = where(g, 'pier'), warned = run(g, 14, { at: hall(-6, -3.62, -16) });
  assert.ok(flat(pier, hall(-6, 0, -16)) < 15 && said(warned, 'flock/warns'), 'they warn of nobody');
  const s = from('coats');
  run(s, 3, { at: AWAY });
  const shot = run(s, 0.6, { at: AWAY, buttons: Button.fire });
  assert.ok(said(shot, 'flock/up') && !ctx(s).prop('crumbs')!.active);
  assert.ok(!said(run(s, 20, { at: AWAY }), 'flock/hush'));
});
test('the cloakroom: in his coat one is one of them until one shoots, and four need four', () => {
  const PIER = hall(5, -3.8, -19.5); // In front of them.
  const bare = from('coats');
  run(bare, 14, { at: PIER });
  assert.ok(squadOf(bare, 'pier')!.awake, 'nobody on the pier minds a stranger');
  const g = from('coats'), e = press(g, beside(RACK, 0.6, -0.8));
  assert.ok(said(e, 'coat/taken/0'));
  run(g, 14, { at: PIER });
  assert.ok(!squadOf(g, 'pier')!.awake, 'the coat is of no use');
  const shot = run(g, 0.5, { at: PIER, buttons: Button.fire });
  assert.ok(said(shot, 'coat/off/0'));
  run(g, 14, { at: PIER });
  assert.ok(squadOf(g, 'pier')!.awake, 'he may shoot in it');
  const two = from('coats', 2);
  press(two, beside(RACK, 0.6, -0.8), 0.1);
  run(two, 14, { at: PIER });
  assert.ok(squadOf(two, 'pier')!.awake, 'one coat for two');
  const loud = from('coats');
  run(loud, 1, { at: hall(6, 0.3, 2) });
  assert.ok(said(run(loud, 0.5, { at: hall(6, 0.3, 2), buttons: Button.fire }), 'coat/ducks'));
  run(loud, 1, { at: AWAY });
  assert.equal(poseIs(loud, 'clerk'), 1);
});
test('the room goes down the hill: whoever is under it runs, and whoever is left up there stands and looks after it', () => {
  const g = from('hall'), a = g.s.army, v = a.view;
  assert.equal(v.pose[a.group.indexOf(a.groups.indexOf('stairs'))], 3);
  g.runtime.act({ group: 'stairs', pose: 'join' });
  use(g, 'key');
  run(g, 40, { at: ON_STAND, until: (e) => said(e, 'room/slides') });
  run(g, 0.3);
  let looks = 0;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || !['clerk', 'guest', 'sounder', 'pier', 'stairs', 'lobbymen', 'feeder'].includes(a.groups[a.group[i]])) continue;
    const under = underBallroom(...inHall([v.x[i], v.y[i], v.z[i]])), to = [v.x[i] - 861, v.z[i] + 524];
    if (under && v.pose[i] === 7) continue;
    assert.equal(v.pose[i], 6, `${a.groups[a.group[i]]} does something else`);
    assert.ok((Math.sin(v.yaw[i]) * to[0] + Math.cos(v.yaw[i]) * to[1]) / Math.hypot(...to) > 0.9, 'he looks after it');
    looks++;
  }
  assert.ok(looks >= 5, `${looks} look after it`);
});
test('the sounding line: hauled up by one or by two, and he lets it down no more', () => {
  const times: number[] = [];
  for (const n of [1, 2]) {
    const g = from('coats', n), e = run(g, 9, { at: hall(21.6, -3.62, -15.7), buttons: Button.use, hold: true, until: (v) => said(v, 'line/up') });
    assert.ok(said(e, 'line/up'), 'it does not come up');
    times.push(g.s.time);
    assert.ok(g.s.pickups.some((p) => p.reward === 'phone') || g.s.players.some((p) => p.holding === 'phone'));
    const after = run(g, 50, { at: AWAY });
    assert.ok(!said(after, 'line/knot'));
    assert.equal(poseIs(g, 'sounder'), 6);
  }
  assert.ok(times[1] < times[0]);
});
test('the fourth bell: its coat keeps the motor quiet, and after that it rings', () => {
  const quiet = (coat: boolean) => {
    const g = from('lake');
    if (coat) { put(g, [COAT[0] + 3, 0, COAT[2]]); aboard(g); use(g, 'coat'); assert.ok(said(run(g, 0.2), 'coat/have')); }
    put(g, [690, 0, -412]);
    const fast = aboard(g, 4.6);
    return said(run(g, 6, { each: (h) => { fast(h); put(h, [690, 0, -412]); } }), 'lake/listens');
  };
  assert.ok(quiet(false) && !quiet(true));
  const g = from('lake');
  use(g, 'coat');
  run(g, 4);
  assert.ok(!ctx(g).prop('coat')!.active && ctx(g).prop('pull3')!.active);
  use(g, 'pull3');
  const e = run(g, 8);
  assert.ok(said(e, 'coat/rings') && said(e, 'lake/calls') && !said(e, 'coat/falls'));
});
test('a bottle on the lake: they come to where it breaks', () => {
  const g = from('lake'), at: Vec3 = [879, -37.7, -516], before = flat(boat(g, 'watch').position, at);
  run(g, 1, { at });
  g.s.players[0].holding = 'bottle';
  const e = run(g, 0.4, { at, look: [860, -34, -516], buttons: Button.throwItem });
  e.push(...run(g, 24, { at, look: [860, -34, -516] }));
  assert.ok(said(e, 'lake/calls'), 'nobody hears it');
  const broke: Vec3 = [g.s.counters['loud/x'], 0, g.s.counters['loud/z']];
  assert.ok(flat(broke, at) > 6 && broke[0] < at[0], 'they come to the hand and not to the glass');
  assert.ok(flat(boat(g, 'watch').position, at) < before - 15);
});
test('the skipper: he waves, he shares, he says whose coat it is. Or he is gone', () => {
  const g = from('lake');
  g.s.vehicles.forEach((v) => { if (v.id > 0) v.health = 0; });
  const beat = (h: Game) => { const s = ctx(h).prop('skiff')!.position; put(h, [s[0] + 3, 0, s[2] + 1]); };
  beat(g); aboard(g);
  const e = run(g, 2, { each: beat });
  assert.ok(said(e, 'skipper/waves'));
  use(g, 'skiff');
  const h = run(g, 6, { each: beat });
  assert.ok(said(h, 'skipper/gives') && line(h, 'That’s my coat on the bell out there. Take it.'));
  const s = from('lake');
  beat(s);
  const fast = aboard(s, 7), gone = run(s, 1, { each: (q) => { beat(q); fast(q); } });
  assert.ok(said(gone, 'skipper/gone') && !ctx(s).prop('skiff')!.active);
  const before = [...ctx(s).prop('skiff')!.position];
  run(s, 8);
  const drift = flat(before, ctx(s).prop('skiff')!.position);
  assert.ok(drift > 3 && drift < 7, `skiff drifted ${drift} m after the skipper ducked`);
});
test('the lesson: a ring for the one who cannot swim opens the pier, and whoever hurts one of them has two against him', () => {
  const SIDE: Vec3 = [578, -36.9, -133];
  const g = from('far'), e = press(g, beside(RING, 0.6, 0.4));
  assert.ok(said(e, 'lesson/ring'));
  e.push(...run(g, 30, { at: SIDE }));
  assert.ok(said(e, 'lesson/thanks') && said(e, 'lesson/floats'));
  assert.ok(!squadOf(g, 'pierMen')!.awake, 'they do not care');
  nobodyWoke(g, e);
  const s = from('far');
  run(s, 2, { at: SIDE });
  const q = squadOf(s, 'pupil')!;
  s.s.army.hp[q.first] -= 20;
  run(s, 3, { at: SIDE });
  assert.ok(q.awake && !squadOf(s, 'teacher')!.awake && flat(where(s, 'teacher'), TEACHER) < 2, 'he does not look after him first');
  run(s, 6, { at: SIDE });
  assert.ok(squadOf(s, 'teacher')!.awake);
});

test('the lobby: no arch that leads nowhere, and the arrow leads out by the side door, round the corner and up', () => {
  const g = from('coats'), p = g.s.players[0], at = hall(20, 0.3, 0), stops: Vec3[] = [];
  run(g, 0.3, { at });
  // Straight for the arrow, on foot, and never held up.
  for (let i = 0; i < 30 * 45 && flat(p.position, areas.hillDoor.center) > 2.5; i++) {
    const to = wayDoor(ctx(g)), d = [to[0] - p.position[0], to[2] - p.position[2]];
    if (!stops.some((q) => flat(q, to) < 0.1)) stops.push(to);
    p.health = 100;
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(-d[0], -d[1]), pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
  }
  assert.ok(stops.length === 5 && flat(p.position, areas.hillDoor.center) < 2.6, `${stops.length} stops, ends at ${inHall(p.position).map((v) => v.toFixed(1))}`);
  assert.ok(g.world.blocked(...hall(32.2, 0.3, 3.5), 0.3, 1.7), 'the arch is open');
});
test('the theatre: whoever reaches out of a box for a boat above it gets hold of nothing, and stays under his roof', () => {
  const g = from('house'), p = g.s.players[0], [x, y, z] = box(0), v = g.s.vehicles.find((q) => q.kind === 'glassBoat' && q.health > 0)!;
  delete v.held;
  for (let i = 0; i < 60; i++) {
    p.position = [x, y, z]; p.velocity = [0, 0, 0];
    v.position = [x, LAKE, z]; v.speed = 0; v.occupants = [];
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0.8, weaponSlot: 0, buttons: i % 10 === 9 ? Button.use : 0 });
    g.tick();
    assert.ok(p.vehicle === null && !v.occupants.includes(p.id), `aboard after ${i} ticks`);
  }
  assert.equal(boxOf(p), 0);
});
test('the tower on foot: from landing to landing by the crates, and nobody gets stuck between them', () => {
  const g = from('ride'), p = g.s.players[0];
  g.s.counters['keeper/shows'] = g.s.time - 300;
  p.position = [...FOOT]; p.position[1] = g.world.groundHeight(FOOT[0], FOOT[2], FOOT[1] + 2);
  let most = 0;
  for (let i = 0; i < later(30 * 40) && flat(p.position, LEVER) > 2.2; i++) {
    const to = shown(g).objective!.target!, d = [to[0] - p.position[0], to[2] - p.position[2]], high = to[1] - p.position[1] > 0.4;
    p.health = 100;
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(-d[0], -d[1]), pitch: 0, weaponSlot: 0, buttons: high && (Math.hypot(...d) < 2 || p.velocity[0] * d[0] + p.velocity[2] * d[1] < 1.4 * Math.hypot(...d)) && i % 20 === 0 ? Button.jump : 0 });
    g.tick();
    most = Math.max(most, p.position[1] - TOWER[1]);
  }
  assert.ok(flat(p.position, LEVER) < 2.4 && most > 5, `${most.toFixed(1)} m up, ${flat(p.position, LEVER).toFixed(1)} m from the lever`);
});

test('every camera of the film stands in free air, over the water, and sees what it looks at', async () => {
  const { still, lamp, COMES_ON, KNOCKS } = await import('../../src/client/stage/film/scenes/still-water.ts'), g = begin();
  run(g, 1);
  for (const [name, scene] of Object.entries({ still, lamp })) for (const [i, shot] of scene.shots.entries()) for (const k of [0, shot.eye.length - 1]) {
    const eye = shot.eye[k][1], aim = shot.look[Math.min(k, shot.look.length - 1)][1], far = Math.hypot(aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]);
    assert.ok(eye[1] > g.world.groundHeight(eye[0], eye[2], eye[1] + 0.3) + 0.15, `${name} ${i} is under the ground`);
    if (name === 'still' && i === 1) continue; // Under the glass in the floor of their boat, where the knock comes from.
    assert.ok(eye[1] > g.world.waterHeight(eye[0], eye[2]) + 0.1, `${name} ${i} is under water`);
    const t = Math.max(0, 1 - 1.4 / far);
    assert.ok(!g.world.blocked(eye[0], eye[1] - 0.15, eye[2], 0.15, 0.3), `${name} ${i} stands in a wall`);
    assert.ok(!g.world.covered(...eye, eye[0] + (aim[0] - eye[0]) * t, eye[1] + (aim[1] - eye[1]) * t, eye[2] + (aim[2] - eye[2]) * t), `${name} ${i} looks at a wall`);
  }
  assert.ok(COMES_ON > lamp.shots[1].at + 1 && lamp.black! > COMES_ON + 2 && KNOCKS.every((t) => t > still.shots[1].at && t < still.shots[2].at));
  assert.ok(still.control > 10 && still.control < 13);
});

test('whatever lies about can be picked up, in every act', () => {
  let n = 0;
  for (const id of ACTS) {
    const g = from(id);
    for (const { position: [x, y, z], reward } of g.s.pickups) {
      n++;
      // Anybody who stands next to it takes it, from most sides. Two of them once lay inside a counter.
      const free = Array.from({ length: 16 }, (_, i) => [x + Math.sin(i / 8 * Math.PI) * 0.8, z + Math.cos(i / 8 * Math.PI) * 0.8]).filter(([X, Z]) => {
        const Y = g.world.groundHeight(X, Z, y + 0.6);
        return Math.abs(Y - y) < 0.8 && !g.world.blocked(X, Y + 0.1, Z, 0.3, 1.6) && !g.world.covered(X, Y + 1, Z, x, y + 0.16, z);
      }).length;
      assert.ok(free >= 8, `${id}: ${reward} at ${[x, y, z].map((v) => v.toFixed(1))} has ${free} free sides of 16`);
    }
  }
  assert.ok(n > 6, `only ${n} looked at`);
});

test('the arrow on the lake goes round the headland, from everywhere, and nobody is led onto land', () => {
  const g = from('lake'), v = boat(g), rest = aboard(g), arrow = () => shown(g).objective!.target!;
  const land = (a: ArrayLike<number>, b: ArrayLike<number>) => { const d = flat(a, b); for (let q = 6; q < d - 3; q += 1) if (g.world.groundHeight(a[0] + ((b[0] - a[0]) * q) / d, a[2] + ((b[2] - a[2]) * q) / d, LAKE + 6) > LAKE - 0.6) return true; return false; };
  // Two are still. From beside the first, the third lies behind the headland, where the lab's boat ran aground.
  for (const i of [0, 1]) { put(g, [BELLS[i][0] + 4, LAKE, BELLS[i][2]]); run(g, 0.4, { each: rest }); use(g, 'bell' + i); run(g, 0.4, { each: rest }); }
  // The watch has had its answer.
  run(g, 4, { each: rest }); g.s.counters['watch/done'] = g.s.time;
  let round = 0;
  for (const at of [[700, LAKE, -416], [BELLS[0][0] + 8, LAKE, BELLS[0][2]], [BELLS[1][0] + 8, LAKE, BELLS[1][2] + 4], [BELLS[2][0] + 14, LAKE, BELLS[2][2] - 6], [860, LAKE, -515]] as Vec3[]) {
    put(g, at);
    run(g, 0.7, { each: (h) => { rest(h); put(h, at); } });
    const to = arrow();
    assert.ok(!land(v.position, to), `from ${at} straight over land to ${to}`);
    if (!BELLS.some((b) => flat(b, to) < 4)) round++;
  }
  assert.ok(round >= 1, 'it never had to go round');
});

/** One of them stands at the last lamp and has a hand on it. `want` says whether it should burn now. */
function tends(g: Game, seconds: number, want: (g: Game) => boolean) {
  const dark = () => g.s.counters['call/covered'] !== undefined;
  return run(g, seconds, { at: LAMP, until: () => act(g) === 'lamp', each: (h) => { if (dark() === want(h) && h.s.time % 20 === 0) use(h, 'flap'); } });
}
test('the last one on the lake: a light while he knocks, none while they ring, and he is home in a minute or so', () => {
  for (const players of [1, 4]) {
    const g = from('call', players), e = tends(g, 150, (h) => !theyRing(ctx(h))), t = g.s.counters['call/home'] - g.s.counters.call;
    assert.ok(said(e, 'call/home') && act(g) === 'lamp', `${players}: he never came`);
    assert.ok(t > 40 * 30 && t < 60 * 30, `${(t / 30).toFixed(0)} s`);
    assert.ok(!said(e, 'call/lands') && !e.some((x) => x.type === 'playerHurt') && alive(g, 'lured') === 0, 'they came although it was dark');
    assert.ok(line(e, 'That one’s not him. Cover it, cover it!') && count(e, 'call/bell') > 5 && count(e, 'call/knock') > 3);
    // The rule of the lake holds here too: he stops knocking, and the third bell is fetched in the middle of a stroke. After that nobody says a word until he is ashore.
    const taken = when(e, 'deep/takes'), home = when(e, 'call/home'), last = (phase: string) => e.findLastIndex((x) => x.type === 'mission' && x.phase === phase);
    assert.ok(taken > when(e, 'deep/turns') && last('call/bell') < taken && taken < home, 'the bell goes on');
    assert.ok(last('call/knock') < when(e, 'deep/turns'), 'he knocks although it hears him');
    assert.ok(!e.slice(taken, home).some((x) => x.type === 'line'), 'somebody speaks into the silence');
  }
});
test('a lamp that nobody touches: they see it as well, and he comes all the same', () => {
  const g = from('call'), e = run(g, 130, {
    at: LAMP,
    each: () => {
      const patrol = ctx(g).vehicle('lured');
      if (patrol) assert.ok(flat(patrol.position, ROAD.at(-1)!) > 7, 'the patrol crossed the ferry landing');
    },
    until: () => act(g) === 'lamp',
  });
  assert.ok(said(e, 'call/lands') && when(e, 'call/lands') > when(e, 'call/bell'));
  // Never before somebody has heard the first bell and had time to reach for it.
  assert.ok((g.s.counters['call/lands'] - g.s.counters.call) / 30 > BESIDE[0] + RINGS);
  assert.ok(alive(g, 'lured') === 2 && squadOf(g, 'lured')!.awake, 'nobody gets out of that boat');
  assert.ok(said(e, 'call/home') && act(g) === 'lamp');
});
test('a lamp that stays dark: nobody comes, and he finds the shore in the end', () => {
  const g = from('call'), e = tends(g, 170, () => false);
  assert.ok(!said(e, 'call/lands') && said(e, 'call/home') && act(g) === 'lamp');
  assert.ok(g.s.counters['call/home'] - g.s.counters.call > 65 * 30, 'it did not matter');
});
test('whoever goes in beside the walk: the arrow leads to steps, and one gets up them', () => {
  for (const s of [18, 28, 44, 50, 66]) for (const side of [-2.4, 2.4]) {
    const g = from('reeds'), p = g.s.players[0];
    p.position = walk(s, side, LAKE - 1.24).at;
    let climbed = false, goal: Vec3 | undefined;
    run(g, 0.4, {});
    const first = shown(g).objective!.target!;
    assert.ok(p.swimming && along(first).s > s - 4 && along(first).s < s + 32, `${s}/${side}: ${along(first).s.toFixed(0)}`);
    // Along the walk to where they begin, and then up.
    for (let k = 0; k < later(150) && !climbed; k++) {
      const t = (goal = p.swimming || !goal ? shown(g).objective!.target! : goal), w = along(p.position), q = along(t), of = flat(t, walk(q.s, 1.4).at) < flat(t, walk(q.s, -1.4).at) ? 2.6 : -2.6;
      const to = Math.abs(w.s - q.s) > 6 ? walk(w.s + Math.sign(q.s - w.s) * 4, of, LAKE).at : t;
      run(g, 0.2, { look: to, forward: 1 });
      climbed = !p.swimming && p.position[1] > LAKE - 0.2;
    }
    assert.ok(climbed, `${s}/${side}: at ${along(p.position).s.toFixed(1)}`);
    run(g, 0.3, {});
    assert.ok(flat(shown(g).objective!.target!, areas.landing.center) < 0.5, 'on the planks it points to the bank again');
  }
});
test('out of the lobby and up to the hill door: whoever only follows the arrow gets there, and it never turns back', () => {
  for (const [x, z] of [[15, 0], [20, 4], [21, -2.5], [30, 5.5], [20, 2.2], [30, 2.2], [30.7, -4.86], [29.8, -5.04], [31.5, -4.5], [34.6, -5], [35.1, 1]]) {
    const g = from('coats'), p = g.s.players[0];
    g.s.counters['cowl/0'] = g.s.time;
    for (let i = 0; i < g.s.army.view.count; i++) g.s.army.hp[i] = 0;
    run(g, 2.2, { at: hall(x, 0.35, z) });
    const seen: string[] = [];
    let best = Infinity;
    for (let k = 0; k < 400 && best > 3; k++) {
      const t = shown(g).objective!.target!, key = t.map((v) => v.toFixed(1)).join();
      if (seen.at(-1) !== key) { assert.ok(!seen.includes(key), `${x},${z}: it turned back at ${inHall(p.position).map((v) => v.toFixed(1))}`); seen.push(key); }
      run(g, 0.1, { look: [t[0], p.position[1] + 1.6, t[2]], forward: 1 });
      if (inHall(p.position)[1] > 5) best = Math.min(best, flat(p.position, areas.hillDoor.center));
    }
    assert.ok(best <= 3, `${x},${z}: he got to ${inHall(p.position).map((v) => v.toFixed(1))}, ${best.toFixed(1)} m from it, by ${seen.length} arrows`);
  }
});
test('the cabin: whoever hops about in there, on the spot or against any side, stays in it and is not hurt', () => {
  for (const side of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) for (const when of [3, 60]) {
    const g = from('ride'), p = g.s.players[0], ours = () => { const w = g.world.course!; return w.pose(w.piece('ours'), g.s.time).p; }, tell = `${side} at ${when} s`;
    run(g, 0.3, { at: [ours()[0], ours()[1] + 0.02, ours()[2]] });
    p.position = [ours()[0], ours()[1] + 0.02, ours()[2]];
    use(g, 'lever');
    run(g, when);
    let hurt = false;
    for (let k = 0; k < 4; k++) for (const buttons of [Button.jump, 0]) hurt ||= run(g, buttons ? 0.1 : 0.6, { look: [p.position[0] + side[0] * 20, p.position[1] + 1.6, p.position[2] + side[1] * 20], forward: side[0] || side[1] ? 1 : 0, buttons }).some((e) => e.type === 'playerHurt');
    run(g, 1);
    assert.ok(flat(p.position, ours()) < 1.9 && Math.abs(p.position[1] - ours()[1]) < 1.6, `${tell}: he is out of it`);
    assert.ok(!hurt, `${tell}: it hits him`);
  }
});
test('what their hands do: sweep, pray, haul, carry a coat, and stop as soon as something is wrong', () => {
  const g = from('coats'), seen = new Map<string, Set<string>>(), look = (h: Game, stage = seen) => {
    const a = h.s.army;
    for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0) { const does = gestureOf(h, i), id = a.groups[a.group[i]]; if (does) stage.set(id, (stage.get(id) ?? new Set()).add(does)); }
  };
  run(g, 90, { at: hall(-30, -1.4, -24), each: look });
  const did = (id: string) => [...(seen.get(id) ?? [])].sort().join();
  for (const [id, does] of [['slow', 'sweep'], ['lobbymen', 'pray'], ['stairs', 'laces'], ['guest', 'parcel'], ['sounder', 'back,haul'], ['waiter', 'pray'], ['choir', 'kneel']]) assert.equal(did(id), does, id);
  // Haul, step back, haul: he does not wander off the jetty backwards.
  const q = squadOf(g, 'sounder')!, v = g.s.army.view;
  assert.ok(flat([v.x[q.first], 0, v.z[q.first]], hall(20.3, 0, -16.4)) < 0.8, 'he has backed away');
  // A bang, and nobody sweeps or prays any longer.
  run(g, 0.2, { at: LOBBY });
  run(g, 3, { at: LOBBY, look: hall(0, 3, -5), buttons: Button.fire });
  const after = new Map<string, Set<string>>();
  look(g, after);
  assert.ok(!after.has('slow'), 'he sweeps on');
  const far = from('far'), there = new Map<string, Set<string>>();
  run(far, 150, { at: [640, -36, -100], each: (h) => look(h, there), until: () => !!there.get('teacher')?.has('cheer') });
  assert.ok(far.s.counters['lesson/n'] >= 4, `${far.s.counters['lesson/n']} times into the water`);
  assert.equal([...(there.get('keeper') ?? [])].join(), 'tend');
  assert.ok(there.get('pupil')?.has('back') && there.get('teacher')?.has('cheer'));
});

test('the cloakroom guest stays clear of the ballroom instead of returning for his coat during the collapse', () => {
  const g = begin();
  run(g, 1, { at: LOBBY });
  opened(g);
  const v = g.s.army.view, i = squadOf(g, 'guest')!.first;
  [v.x[i], v.y[i], v.z[i]] = hall(7.1, 0.23, -1.56);
  let escaped = false;
  run(g, 34, { at: ON_STAND, each: () => {
    const c = ctx(g);
    if (!c.counters['lobby/runs']) return;
    const [x] = inHall([v.x[i], v.y[i], v.z[i]]);
    if (x > 12) escaped = true;
    if (escaped) assert.ok(x > 11, `guest came back under the room at ${g.s.time}`);
  } });
  assert.ok(escaped && g.s.army.hp[i] > 0);
  assert.equal(poses[v.pose[i]], 'spectate');
});
