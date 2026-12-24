import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { breach } from '../../content/missions/10-epiphany/breach.ts';
import { mode, who } from '../../content/missions/10-epiphany/captain.ts';
import { CROWD } from '../../content/missions/10-epiphany/crowd.ts';
import { answers, list } from '../../content/missions/10-epiphany/lines.ts';
import { DOCK, doorways, HERS, JUDGE, middle, NORTH_DOOR, READER, SILL, STAY, VIEW, WINDOW } from '../../content/missions/10-epiphany/places.ts';
import { passed, WAIT } from '../../content/missions/10-epiphany/moment.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { HUNG, KNOT } from '../../content/missions/10-epiphany/ring.ts';

// Mission 10 on the real Square. One test for each way it can be played, the wrong ones included.
const level = await levelFor('10-epiphany');
const YARD: Vec3 = [-208, -24, 636], FAR: Vec3 = [-60, -28.9, 760];
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1) => new Game({ seed: 3, mission: '10-epiphany', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const shown = (g: Game) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
const act = (g: Game) => g.runtime.id;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
interface How { at?: Vec3 | (Vec3 | undefined)[]; look?: Vec3; buttons?: number; until?(e: SimEvent[]): boolean; mortal?: true }
/** Plays. Whoever has a place in `at` is held there, everybody stays healthy unless they are mortal. */
function run(g: Game, seconds: number, { at, look, buttons = 0, until, mortal }: How = {}) {
  const events: SimEvent[] = [], places = at && typeof at[0] === 'number' ? [at as Vec3] : ((at ?? []) as (Vec3 | undefined)[]);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const spot = places[k];
      if (spot) { p.position = [spot[0], g.world.groundHeight(spot[0], spot[2], spot[1] + 0.6), spot[2]]; p.velocity = [0, 0, 0]; }
      if (!mortal) p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      // One pull of the trigger every third of a second.
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: buttons & Button.fire && i % 10 ? 0 : buttons });
    });
    events.push(...g.tick().events);
    if (until?.(events)) break;
  }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const line = (events: SimEvent[], text: string) => events.some((e) => e.type === 'line' && e.id === text);
const count = (g: Game, group: string) => { const a = g.s.army, k = a.groups.indexOf(group); let n = 0; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && a.group[i] === k && k > 0) n++; return n; };
/** She is at her window a good twenty seconds after the end, whichever end it was. */
function reachesHer(g: Game) {
  const events = run(g, 45, { at: FAR, until: (e) => said(e, 'bulb/hers') });
  assert.ok(said(events, 'bulb/hers'), 'her light never came on');
  assert.ok(flat(g.runtime.person('okafor')!.position, HERS) < 1.5);
}
/** To the hall, with the trial already over and the captain on his chair. */
function toCourt(players = 1) {
  const g = start(players), all = (p: Vec3) => g.s.players.map(() => p);
  run(g, 1, { at: all(FAR) });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 34, { at: all(FAR) });
  assert.equal(mode(ctx(g)), 3, 'the captain has not sat down');
  return g;
}

test('everybody has a place to stand, and three hundred and eighty people stand still', () => {
  const g = start();
  assert.deepEqual(problems(g), []);
  assert.equal(CROWD, 280);
  const v = g.s.army.view, was = [...v.x.subarray(0, 380)];
  const events = run(g, 60, { at: YARD });
  assert.equal(count(g, 'crowd'), 280);
  assert.ok(was.every((x, i) => Math.abs(x - v.x[i]) < 0.01));
  assert.ok(said(events, 'trial/name') && !said(events, 'trial/ends'));
});
test('he never stops reading, and each of the forty names is one', () => {
  assert.equal(list.length, 40);
  assert.equal(new Set(list).size, 40);
  const g = start(), events = run(g, 17 * 7, { at: YARD });
  for (const name of list.slice(0, 6)) assert.ok(line(events, name), name);
  assert.ok(answers.some((a) => 'line' in a && line(events, a.line)));
  assert.ok(line(events, 'He’s not stopping. He’s got pages.'));
  assert.ok(!said(events, 'trial/ends'));
});

test('ending 1: one shot at the rope', () => {
  const g = start();
  run(g, 1, { at: VIEW, look: STAY });
  const events = run(g, 14, { at: VIEW, look: STAY, buttons: Button.fire, until: (e) => said(e, 'trial/ends') });
  assert.ok(said(events, 'trial/ends'), 'no shot has hit the rope');
  // The very first one, not one that went astray before it.
  assert.ok(said(events, 'trial/awning'), 'a shot at the rope counted as another ending');
  const after = [...events, ...run(g, 3, { at: VIEW })];
  assert.ok(g.s.heroSets.courthouse.awning === false && said(after, 'awning/fall') && said(after, 'okafor/runs'));
  reachesHer(g);
});
test('ending 2: the judge has a breastplate', () => {
  const g = start(), events = run(g, 14, { at: VIEW, look: [JUDGE[0], JUDGE[1] + 1.05, JUDGE[2]], buttons: Button.fire, until: (e) => said(e, 'trial/ends') });
  assert.ok(said(events, 'trial/judge') || said(events, 'trial/shot'), 'nothing happened');
  const h = start();
  // From close by, where nobody misses.
  run(h, 1, { at: YARD });
  const v = h.s.army.view, i = who(ctx(h));
  h.events.length = 0;
  h.runtime.act({ checkpoint: true });
  const near = run(h, 6, { at: [-184.4, -25, 694.6], look: [v.x[i], v.y[i] + 1.1, v.z[i]], buttons: Button.fire, until: (e) => said(e, 'trial/ends') });
  assert.ok(said(near, 'trial/ends'));
  assert.ok(h.s.army.hp[i] > 0);
  const said2 = run(h, 5, { at: FAR });
  assert.ok(said(said2, 'okafor/runs'));
  reachesHer(h);
});
test('ending 3: any shot, and one of her guards is bitten', () => {
  const g = start(), events = run(g, 2, { at: YARD, look: [-208, 0, 600], buttons: Button.fire });
  assert.ok(said(events, 'trial/shot'));
  const after = run(g, 7, { at: FAR });
  assert.ok(line(after, 'She bit me!') && said(after, 'okafor/runs'));
  reachesHer(g);
});
test('ending 4: somebody simply walks up to her', () => {
  const g = start();
  assert.ok(!said(run(g, 4, { at: [-187.2, -24.9, 692.6] }), 'trial/ends'), 'the crowd did not let them through');
  const events = run(g, 1, { at: [DOCK[0] - 0.4, DOCK[1], DOCK[2] - 2.2] });
  assert.ok(said(events, 'trial/walked') && line(events, 'Well, don’t just stand there. Which way?'));
  reachesHer(g);
});
test('ending 5: out of the courthouse, behind his chair', () => {
  const g = start(), events = run(g, 1, { at: NORTH_DOOR });
  assert.ok(!said(events, 'trial/ends'));
  const chair = run(g, 1.5, { at: [JUDGE[0] + 1.2, JUDGE[1], JUDGE[2] + 1.6] });
  assert.ok(line(chair, 'Sit, sit. There’s room.') && !said(chair, 'trial/ends'), 'he should make room before he looks');
  assert.ok(said(run(g, 3, { at: [JUDGE[0] + 1.2, JUDGE[1], JUDGE[2] + 1.6] }), 'trial/behind'));
  reachesHer(g);
});
test('a shot three streets away is not heard', () => {
  const g = start();
  assert.ok(!said(run(g, 3, { at: [-208, -26, 540], look: [-208, 0, 500], buttons: Button.fire }), 'trial/ends'));
});

test('nothing for 0.7 s, then a wave outwards, four gaps, and a hundred who stay', () => {
  const g = start(), a = g.s.army, v = a.view;
  run(g, 1, { at: YARD });
  const was = [...v.x.subarray(0, 380)], from = [...v.x.subarray(0, 380)].map((x, i) => Math.hypot(x - DOCK[0], v.z[i] - DOCK[2]));
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 0.6, { at: FAR });
  assert.ok(was.every((x, i) => Math.abs(x - v.x[i]) < 0.01), 'somebody was faster than his own fright');
  run(g, 1.4, { at: FAR });
  const edge = [...from].sort((p, q) => q - p)[40];
  const ran = (i: number) => Math.abs(was[i] - v.x[i]) > 0.15, near = from.flatMap((d, i) => (d < 9 && a.hp[i] > 0 && a.group[i] === a.groups.indexOf('crowd') ? [i] : [])), far = from.flatMap((d, i) => (d > edge ? [i] : []));
  assert.ok(near.filter(ran).length > near.length * 0.5, `${near.filter(ran).length} of ${near.length} near ones`);
  assert.ok(far.filter(ran).length < far.length * 0.2, `${far.filter(ran).length} of ${far.length} far ones`);
  // Which gaps they take, and that it gets tight there.
  const used = new Set<number>();
  let tight = 0;
  for (let t = 0; t < 30; t++) {
    run(g, 1, { at: FAR });
    const cells = new Map<string, number>();
    for (let i = 0; i < 380; i++) if (a.hp[i] > 0 && a.fleeX[i]) { if (a.fleeX[i] <= 4) used.add(a.fleeX[i]); const k = `${Math.floor(v.x[i])},${Math.floor(v.z[i])}`; cells.set(k, (cells.get(k) ?? 0) + 1); }
    tight = Math.max(tight, ...cells.values());
  }
  assert.equal(used.size, 4, `they use ${used.size} of the four gaps`);
  assert.ok(tight >= 3, 'nobody ever stood in anybody’s way');
  run(g, 30, { at: FAR });
  assert.equal(count(g, 'crowd'), 0, 'some are still running after a minute');
  assert.equal(count(g, 'lawn'), 40);
  let six = 0;
  for (let k = 0; k < 10; k++) six += count(g, 'file' + k);
  assert.ok(six > 50, `${six} of sixty`);
});

test('every boarded doorway is there and breaks, and the lookout sees the dock', () => {
  const g = start();
  run(g, 1, { at: YARD });
  for (const at of doorways.flat()) assert.ok(breach(ctx(g), [at]) > 0, `nothing stands at ${at}`);
  const [x, y, z] = VIEW;
  for (const at of [DOCK, JUDGE, READER]) assert.ok(!g.world.covered(x, y + 1.6, z, at[0], at[1] + 1.4, at[2]), `${at} is hidden`);
});
test('whoever lights the charge and steps back is not hurt by it', () => {
  const g = start();
  run(g, 1, { at: YARD });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'charge'));
  assert.ok(said(run(g, 6, { at: [-190.5, -24.3, 664], mortal: true }), 'wall/through'));
  assert.ok(g.s.players[0].health >= 95, `health ${g.s.players[0].health}`);
});
test('the ram comes once, from the side where nobody is', () => {
  const g = start();
  run(g, 1, { at: YARD });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  const events = run(g, 60, { at: middle.taproom, until: (e) => said(e, 'ram/through') });
  for (const s of ['ram/begins', 'ram/blow1', 'ram/blow2', 'ram/blow3', 'ram/through']) assert.ok(said(events, s), s);
  const { counters } = g.s, wall = doorways[counters['ram/wall']][counters['ram/door']];
  assert.ok(flat(wall, middle.taproom) > 3.5);
  assert.ok(count(g, 'ram') >= 4);
  assert.ok(!said(run(g, 45, { at: middle.saloon }), 'ram/begins'));
});
test('a house without soldiers gets its light back', () => {
  const g = start();
  run(g, 1, { at: YARD });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 1, { at: FAR });
  const a = g.s.army;
  const events = run(g, 1, { at: middle.saloon });
  for (let i = 0; i < a.view.count; i++) if (flat([a.view.x[i], 0, a.view.z[i]], middle.saloon) < 16) g.runtime.retire(a.view.id[i]);
  events.push(...run(g, 6, { at: middle.saloon }));
  assert.ok(said(events, 'bulb/saloon'));
});
test('on the roofs for the whole of it: they bring hooks', () => {
  const g = start();
  run(g, 1, { at: VIEW });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 48, { at: VIEW });
  assert.ok(g.s.counters.hooks > 0);
});

test('from the front nothing stops him. From behind, a knee, and one walks past', () => {
  const g = toCourt(), c = ctx(g), i = who(c), v = g.s.army.view, front: Vec3 = [-179.9, -25.34, 719];
  const up = run(g, 12, { at: front, until: (e) => said(e, 'captain/draws') });
  assert.ok(said(up, 'captain/stands') && said(up, 'captain/draws'));
  const hit = (sign: number, part: 'leg' | 'torso') => g.events.push({ type: 'soldierHit', soldier: v.id[i], position: [v.x[i], v.y[i] + 0.5, v.z[i]], impulse: [-Math.sin(v.yaw[i]) * 60 * sign, 0, -Math.cos(v.yaw[i]) * 60 * sign], part, armor: false } as unknown as SimEvent);
  const knees = (sign: number, part: 'leg' | 'torso') => { hit(sign, part); const before = g.s.counters['captain/knee']; for (const beat of g.mission.acts!.find((q) => q.id === act(g))!.beats!) if (beat.id === 'captain') beat.when(c); return g.s.counters['captain/knee'] !== before; };
  assert.ok(!knees(-1, 'leg') && !knees(1, 'torso'), 'he went down from the wrong side');
  assert.ok(knees(1, 'leg'));
  // Past him, and all the way to the wooden door.
  g.s.players[0].health = 100;
  const at: Vec3 = [v.x[i] + 1.4, v.y[i], v.z[i] + 0.6];
  const calm = run(g, 5, { at, mortal: true });
  assert.ok(!said(calm, 'captain/swing') && g.s.players[0].health === 100, 'he struck on his knees');
  const open = run(g, 12, { at: SILL, buttons: Button.use, until: (e) => said(e, 'court/door') });
  assert.ok(said(open, 'court/door'), 'the door did not open');
  // The ten wait inside until it is over.
  const over = run(g, 16, { at: SILL, until: () => act(g) === 'names' });
  assert.ok(said(over, 'ring/lands') && act(g) === 'names');
  const end = over.concat(run(g, 3, { at: SILL }));
  assert.ok(said(end, 'captain/yields') && g.s.army.hp[i] > 0);
  assert.ok(!said(run(g, 6, { at: [v.x[i] + 1.5, v.y[i], v.z[i]], mortal: true }), 'captain/swing'));
});
test('the ring comes down once: on him, and with whoever stands on its bridge', () => {
  const g = toCourt(), i = who(ctx(g)), hp = g.s.army.hp[i], p = g.s.players[0];
  p.position = [HUNG[0], HUNG[1] + 0.05, HUNG[2]];
  p.velocity = [0, 0, 0];
  const events: SimEvent[] = [];
  for (let n = 0; n < 30 && !said(events, 'ring/lands'); n++) events.push(...run(g, 1, { mortal: true }));
  for (const s of ['dome/whistle', 'dome/hit', 'ring/falls', 'ring/lands']) assert.ok(said(events, s), s);
  assert.ok(p.position[1] < -22 && p.health > 70, `at ${p.position[1].toFixed(1)} with ${p.health}`);
  assert.ok(g.s.army.hp[i] < hp - 500 && g.s.army.hp[i] > 0);
});
test('over the roofs: the mast, the run, the dome and down, and nobody is left out', () => {
  const g = start(2), c = ctx(g);
  startAt(g, 'star');
  // Nobody is there: nothing happens, and the star stays where it is.
  const wait = run(g, 25, { at: [FAR, FAR] });
  assert.ok(!said(wait, 'dome/whistle') && said(wait, 'star/on'));
  // One of them is there, and the other sits on the far side of the courthouse.
  const begin = run(g, 14, { at: [WAIT, FAR], until: (e) => said(e, 'dome/whistle') });
  assert.ok(said(begin, 'dome/whistle') && said(begin, 'moment/hauled'));
  run(g, 0.1);
  for (const p of g.s.players) assert.ok(flat(p.position, WAIT) < 6 && p.position[1] > -18, `player ${p.id} at ${p.position.map(Math.round)}`);
  // Neither of them touches anything any more.
  const events: SimEvent[] = [], where: number[] = [];
  for (let n = 0; n < 60 && !passed(c); n++) { events.push(...run(g, 1)); where.push(...g.s.players.map((p) => p.position[1])); }
  const order = ['mast/struck', 'mast/falls', 'dome/hit', 'mast/lies', 'roof/falls', 'mast/sinks', 'bridge/creaks', 'ring/falls', 'ring/lands'].map((s) => events.findIndex((e) => e.type === 'mission' && e.phase === s));
  assert.ok(order.every((v, i) => v >= 0 && (!i || v > order[i - 1])), order.join());
  assert.ok(passed(c) && g.s.players.every((p) => p.health > 0 && p.position[1] < -21 && flat(p.position, HUNG) < 8), g.s.players.map((p) => p.position.map(Math.round)).join(' | '));
  run(g, 1);
  assert.equal(act(g), 'court');
  assert.equal(g.world.course!.def.pieces?.length, 8);
});
test('in the hall it waits until they stand under it, and fetches whoever does not', () => {
  const g = toCourt(2), hall: Vec3 = [-179.6, -25.34, 723.6];
  const before = run(g, 20, { at: [[-186, -25, 700], FAR] });
  assert.ok(!said(before, 'dome/whistle'));
  const events = run(g, 40, { at: [hall, undefined], until: (e) => said(e, 'ring/falls') });
  assert.ok(said(events, 'dome/whistle') && said(events, 'dome/hit') && !said(events, 'mast/struck'));
  run(g, 0.2);
  assert.ok(flat(g.s.players[1].position, HUNG) < 7 && g.s.players[1].position[1] < -22);
  assert.ok(said(run(g, 5), 'ring/lands'));
});
test('riders do not queue at the door of a courthouse', () => {
  const g = toCourt(), a = g.s.army, hall: Vec3 = [-179.6, -25.34, 719.5], count = () => { const k = a.groups.indexOf('hunt'); return [...Array(a.view.count).keys()].filter((i) => k > 0 && a.hp[i] > 0 && a.group[i] === k); };
  run(g, 0.1, { at: hall });
  for (const x of [-182, -186, -190]) g.runtime.act({ spawn: { at: [x, -25, 706.5], unit: 'cavalry', group: 'hunt', fixed: true } });
  const came = count().length;
  let stood = 0;
  for (let n = 0; n < 28; n++) { run(g, 1, { at: hall }); stood += count().filter((i) => Math.abs(a.view.z[i] - 709) < 3 && Math.abs(a.view.x[i] + 183) < 12).length; }
  assert.ok(came > 2 && stood < came && !count().length, `${stood} s at the wall, ${count().length} left of ${came}`);
});
test('nobody stands where the judge kneels down', () => {
  const g = toCourt(), a = g.s.army, v = a.view, i = who(ctx(g));
  run(g, 0.2, { at: FAR });
  const j = [...Array(v.count).keys()].find((k) => a.hp[k] > 0 && v.pose[k] === 8 && !a.boss[k])!;
  [v.x[j], v.y[j], v.z[j]] = [v.x[i] + 0.05, v.y[i], v.z[i]];
  run(g, 1, { at: FAR });
  assert.ok(Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) > 0.7);
});
test('one shot at the knot, seen from the floor, brings it down', () => {
  const g = toCourt(), events = run(g, 14, { at: [HUNG[0] * 1.8 - KNOT[0] * 0.8, -25.34, HUNG[2] * 1.8 - KNOT[2] * 0.8], look: KNOT, buttons: Button.fire, until: (e) => said(e, 'ring/falls') });
  assert.ok(said(events, 'ring/falls'));
  assert.ok(!said(events, 'dome/hit'));
});
test('straight to the waiting room: the door ends the trial by itself', () => {
  const g = start();
  run(g, 1, { at: YARD });
  const events = run(g, 14, { at: SILL, buttons: Button.use, until: (e) => said(e, 'trial/ends') });
  assert.ok(said(events, 'trial/opened') && said(events, 'court/door'));
  const rest = run(g, 60, { at: [-190, -25, 694], until: (e) => said(e, 'complete') });
  assert.ok(said(rest, 'complete'), 'it does not end');
});
test('the ten come out into the snow, and those who ran are back with empty hands', () => {
  const g = toCourt();
  run(g, 14, { at: SILL, buttons: Button.use, until: (e) => said(e, 'court/door') });
  run(g, 16, { at: SILL, until: () => act(g) === 'names' });
  assert.equal(act(g), 'names');
  const before = g.runtime.person('held0')!.position[2];
  run(g, 7, { at: SILL });
  assert.ok(g.runtime.person('held0')!.position[2] < before - 1 || g.runtime.id === '');
  assert.ok(count(g, 'returned') > 20);
  const end = run(g, 60, { at: SILL, until: (e) => said(e, 'complete') });
  assert.ok(line(end, 'Walt Hanley.') && said(end, 'freed/square') && said(end, 'complete'));
});

test('somebody who joins late finds the same Square', async () => {
  const g = start(), size = JSON.stringify(g.save()).length;
  run(g, 1, { at: YARD });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 6, { at: FAR });
  assert.ok(g.join({ id: 1, name: '', character: 'aadin' }));
  const events = run(g, 40, { at: [FAR, undefined] });
  assert.ok(g.s.players.length === 2 && g.s.players[1].health > 0);
  assert.ok(g.world.groundHeight(g.s.players[1].position[0], g.s.players[1].position[2], g.s.players[1].position[1] + 0.5) > -31);
  assert.ok(said(events, 'bulb/hers') || g.s.counters['hers/lit'] !== undefined);
  assert.equal(act(g), 'houses');
  assert.ok(size > 0);
  // What he sees: he was not there for any of the signals.
  const { Timeline } = await import('../../src/client/stage/score.ts'), { epiphany } = await import('../../src/client/stage/missions/10.ts');
  const f = new Timeline().read(g.mission, shown(g), run(g, 5, { at: [FAR, undefined] }));
  epiphany(f);
  assert.ok(f.notes.some((n) => n.key === 'dropped0') && f.notes.some((n) => n.key === 'canvas') && f.notes.find((n) => n.key === 'hersOut')!.cd! > 0);
});
test('a saved game goes on where it was, in the middle of the flight', () => {
  const g = start();
  run(g, 1, { at: YARD });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 5, { at: FAR });
  const saved = structuredClone(g.save());
  run(g, 40, { at: FAR });
  const once = [count(g, 'crowd'), count(g, 'lawn')];
  g.restore(saved);
  run(g, 40, { at: FAR });
  assert.deepEqual([count(g, 'crowd'), count(g, 'lawn')], once);
});
test('four of them: more men come through the wall, and he has only one sword', () => {
  const g = toCourt(4), c = ctx(g), i = who(c), one = toCourt();
  assert.ok(g.s.army.hp[i] > one.s.army.hp[who(ctx(one))]);
  const v = g.s.army.view, crew: Vec3[] = [[-179.9, -25.34, 719], [-180.3, -25.34, 718.4], [-179.4, -25.34, 718.2], [-180.8, -25.34, 719]];
  run(g, 6, { at: crew, until: (e) => said(e, 'captain/draws') });
  // Three of them walk round him while he looks at the first.
  const at = (k: number): Vec3 => { const a = v.yaw[i] + Math.PI + (k - 2) * 0.5; return [v.x[i] - Math.sin(a) * 2.2, v.y[i], v.z[i] - Math.cos(a) * 2.2]; };
  g.s.players.forEach((p) => { p.health = 100; });
  const hits = run(g, 2.5, { at: [[v.x[i] - Math.sin(v.yaw[i]) * 2.6, v.y[i], v.z[i] - Math.cos(v.yaw[i]) * 2.6], at(1), at(2), at(3)], until: (e) => said(e, 'captain/swing'), mortal: true });
  assert.ok(said(hits, 'captain/swing'));
  assert.ok(g.s.players[0].health < 100 && g.s.players.slice(1).every((p) => p.health === 100), g.s.players.map((p) => p.health).join(' '));
  assert.ok(said(run(g, 10, { at: g.s.players.map(() => SILL), buttons: Button.use, until: (e) => said(e, 'court/door') }), 'court/door'));
});
test('her window looks onto the street', () => {
  assert.ok(flat(WINDOW, HERS) < 4);
});

test('the stage follows a whole game: every thing somewhere, once, and the ring where the simulation has it', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { epiphany } = await import('../../src/client/stage/missions/10.ts');
  const { performer: _, roles } = await import('../../src/client/stage/people.ts');
  const g = start(), time = new Timeline(), seen = new Set<string>();
  let most = 0, lights = 0, events: SimEvent[] = [];
  const draw = () => {
    const f = time.read(g.mission, shown(g), events);
    events = [];
    common(f, null, 1);
    epiphany(f);
    const keys = f.notes.map((n) => n.key);
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) {
      assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1, n.cd ?? 1].every(Number.isFinite), n.key);
      if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role);
      seen.add(n.key);
    }
    most = Math.max(most, f.notes.length);
    lights = Math.max(lights, f.notes.filter((n) => n.model === 'light').length);
    return f;
  };
  const play = (seconds: number, how: How) => { let f = draw(); for (let i = 0; i < seconds * 5; i++) { events.push(...run(g, 0.2, how)); f = draw(); } return f; };
  play(3, { at: YARD });
  assert.ok(seen.has('stayLight') && seen.has('small'));
  for (const id of ['stay', 'charge', 'awning']) g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
  play(34, { at: FAR });
  for (const k of ['canvas', 'hersOut', 'dropped0', 'okafor']) assert.ok(seen.has(k), k);
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'chain'));
  for (let i = 0; i < 40; i++) {
    const f = play(0.2, { at: [-179.9, -25.34, 713] }), plank = f.notes.find((n) => n.key === 'bridge00')!, i0 = g.world.course!.pose(0, shown(g).tick);
    assert.ok(Math.hypot(plank.position[0] - i0.p[0], plank.position[1] - i0.p[1], plank.position[2] - i0.p[2]) < 0.06);
  }
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'waiting'));
  let f = draw();
  for (let i = 0; i < 60 && !f.has('complete'); i++) f = play(1, { at: i < 12 ? SILL : [-187, -25.1, 690] });
  assert.ok(f.has('complete') && f.has('freed/square'), g.runtime.id);
  for (const k of ['forty9', 'last', 'list', 'held']) assert.ok(seen.has(k), k);
  assert.ok(most < 330 && lights < 60, `${most} things, ${lights} lights`);
});
test('every camera of the film stands in free air and sees what it looks at', async () => {
  const { names, star, string } = await import('../../src/client/stage/film/scenes/epiphany.ts'), g = start();
  run(g, 1, { at: YARD });
  for (const [name, scene] of Object.entries({ star, names, string })) for (const [i, shot] of scene.shots.entries()) for (const k of [0, shot.eye.length - 1]) {
    const eye = shot.eye[k][1], look = shot.look[Math.min(k, shot.look.length - 1)][1], far = Math.hypot(look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]), t = Math.max(0, 1 - 1.2 / far);
    assert.ok(!g.world.blocked(eye[0], eye[1] - 0.2, eye[2], 0.2, 0.4), `${name} ${i} stands in a wall`);
    assert.ok(eye[1] > g.world.groundHeight(eye[0], eye[2], eye[1] + 0.3) + 0.3, `${name} ${i} is under the floor`);
    assert.ok(!g.world.covered(...eye, eye[0] + (look[0] - eye[0]) * t, eye[1] + (look[1] - eye[1]) * t, eye[2] + (look[2] - eye[2]) * t), `${name} ${i} looks at a wall`);
  }
});

test('every signal and every prop of the mission has a staging direction', () => {
  const file = readFileSync('content/missions/SIGNALS.md', 'utf8'), part = file.slice(file.indexOf('## 10 ·')).split(/\n## /)[0];
  const rows = new Set([...part.matchAll(/^\| ([^|]+?) \|/gm)].map((r) => r[1])), dir = 'content/missions/10-epiphany/';
  const source = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');
  const names = [...source.matchAll(/(?:signal: |cue\()'([a-z]+\/[a-z0-9/]+)'(?! \+)/g)].map((m) => m[1]).concat(level().mission.props!.map((q) => q.id));
  assert.ok(names.length > 45);
  assert.deepEqual(names.filter((n) => !rows.has(n)), []);
});

test('when it is over everybody stands still, the wounded too, and nobody inside another', async () => {
  const { peace } = await import('../../content/missions/10-epiphany/court.ts');
  const g = start(), a = g.s.army, v = a.view;
  run(g, 1);
  // Four men who run at somebody. Two are wounded, and they are in one place.
  const men = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && !a.boss[i] && !v.engine[i]).slice(0, 4);
  men.forEach((i, k) => { v.pose[i] = a.passive[i] = a.steady[i] = a.calm[i] = 0; if (k < 2) { a.hp[i] = a.max[i] / 2; [v.x[i], v.y[i], v.z[i]] = [-186 + k * 0.05, -25, 700]; } });
  for (let k = 0; k < 90; k++) { peace(ctx(g)); g.tick(); }
  for (const i of men) assert.ok(v.pose[i] === 8 && a.calm[i] === 1, `${i}: pose ${v.pose[i]}`);
  assert.ok(Math.hypot(v.x[men[0]] - v.x[men[1]], v.z[men[0]] - v.z[men[1]]) > 0.4);
});

test('nothing on the stage survives a rewind to an earlier checkpoint', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { epiphany } = await import('../../src/client/stage/missions/10.ts');
  const g = start(), fresh = new Timeline(), used = new Timeline();
  run(g, 1);
  const names = [...readFileSync('content/missions/SIGNALS.md', 'utf8').split('## 10 ·')[1].split(/\n## /)[0].matchAll(/^\| ([a-z][^|]*?) \|/gm)].flatMap((m) => m[1].split(', '));
  const cue = (phase: string) => ({ type: 'mission', id: g.mission.id, phase }) as unknown as SimEvent;
  const notes = (t: InstanceType<typeof Timeline>, e: SimEvent[]) => { const f = t.read(g.mission, shown(g), e); epiphany(f); return f.notes; };
  const before = notes(fresh, []), after = notes(used, names.map(cue));
  assert.ok(names.length > 60);
  assert.notDeepEqual(after, before, 'the cues do nothing');
  used.reset();
  assert.deepEqual(notes(used, [cue('restore')]), before);
});
