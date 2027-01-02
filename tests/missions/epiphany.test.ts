import { later } from '../sim/clock.ts';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { breach } from '../../content/missions/10-epiphany/breach.ts';
import { down as knelt, ENOUGH, mode, who } from '../../content/missions/10-epiphany/captain.ts';
import { CROWD } from '../../content/missions/10-epiphany/crowd.ts';
import { answers, list } from '../../content/missions/10-epiphany/lines.ts';
import { barAt, DOCK, doorways, HERS, JUDGE, ladders, middle, NORTH_DOOR, READER, SILL, STAY, VIEW, WINDOW } from '../../content/missions/10-epiphany/places.ts';
import { passed, WAIT } from '../../content/missions/10-epiphany/moment.ts';
import { slots } from '../../content/missions/10-epiphany/trial.ts';
import { along, FOOT, lost, SINKS } from '../../content/missions/10-epiphany/mast.ts';
import { BAG, BASKET, CAKE, DOORS, LANDED, PANE, PLUG, SILL_OUT, SLEEPER, SNOWMEN, TREE, VIGIL } from '../../content/missions/10-epiphany/life.ts';
import { cordAt, ENGINE, haulTo, HOUSES, PANEL, OUTSIDE, PHONES, PULLS, SONG, TABLE, TRACK } from '../../content/missions/10-epiphany/list.ts';
import { next as nextTo, SILL_A, SILL_B, WEDGE } from '../../content/missions/10-epiphany/door.ts';
import { TALKS } from '../../content/missions/10-epiphany/market.ts';
import { COUNTER, FIRE, RUG, SEAT, SALE } from '../../content/missions/10-epiphany/stalls.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { down } from '../../content/missions/10-epiphany/houses.ts';
import { HUNG, KNOT } from '../../content/missions/10-epiphany/ring.ts';
import { handed } from './handed.ts';

// Mission 10 on the real Square. One test for each way it can be played, the wrong ones included.
const level = await levelFor('10-epiphany');
const YARD: Vec3 = [-208, -24, 636], FAR: Vec3 = [-60, -28.9, 760];
/** The lock of the waiting room, behind whoever stands on its sill and looks north. The key takes what one looks at. */
const LOCK: Vec3 = [-169.95, -24.2, 718.02];
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1) => new Game({ seed: 3, mission: '10-epiphany', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const shown = (g: Game) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
const act = (g: Game) => g.runtime.id;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
interface How { at?: Vec3 | (Vec3 | undefined)[]; look?: Vec3; buttons?: number; until?(e: SimEvent[]): boolean; mortal?: true; /** Presses instead of holding. */ tap?: true }
/** Plays. Whoever has a place in `at` is held there, everybody stays healthy unless they are mortal. */
function run(g: Game, seconds: number, { at, look, buttons = 0, until, mortal, tap }: How = {}) {
  const events: SimEvent[] = [], places = at && typeof at[0] === 'number' ? [at as Vec3] : ((at ?? []) as (Vec3 | undefined)[]);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const spot = places[k];
      if (spot) { p.position = [spot[0], g.world.groundHeight(spot[0], spot[2], spot[1] + 0.6), spot[2]]; p.velocity = [0, 0, 0]; }
      if (!mortal) p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      // One pull of the trigger every third of a second.
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: (buttons & Button.fire && i % 10) || (tap && i % 10 > 4) ? 0 : buttons });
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
  // Three of the five are with her, and she has her fuse.
  startAt(g, 'star');
  run(g, 0.2, { at: all(FAR) });
  return g;
}
/** And with the star down in it. */
function toDuel(players = 1) {
  const g = toCourt(players), all = g.s.players.map(() => [-179.6, -25.34, 723.6] as Vec3);
  run(g, 30, { at: all, until: (e) => said(e, 'dome/whistle') });
  run(g, 30, { until: () => act(g) === 'court' });
  assert.equal(act(g), 'court');
  run(g, 0.2);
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
  // While everybody still kneels, somebody lays a shaft across, and nothing ends.
  assert.ok(!said(run(g, 4, { at: [DOCK[0] - 0.4, DOCK[1], DOCK[2] - 2.2] }), 'trial/ends') && act(g) === 'market');
  startAt(g, 'shot');
  assert.ok(!said(run(g, 4, { at: [-187.2, -24.9, 692.6] }), 'trial/ends'), 'the crowd did not let them through');
  const events = run(g, 5, { until: (e) => said(e, 'trial/walked'), at: [DOCK[0] - 0.4, DOCK[1], DOCK[2] - 2.2] });
  assert.ok(said(events, 'trial/walked') && line(events, 'Well, don’t just stand there. Which way?'));
  reachesHer(g);
});
test('ending 5: out of the courthouse, behind his chair', () => {
  const g = start();
  startAt(g, 'shot');
  const events = run(g, 1, { at: NORTH_DOOR });
  assert.ok(!said(events, 'trial/ends'));
  const chair = run(g, 1.5, { at: [JUDGE[0] + 1.2, JUDGE[1], JUDGE[2] + 1.6] });
  assert.ok(line(chair, 'Sit, sit. There’s room.') && !said(chair, 'trial/ends'), 'he should make room before he looks');
  // Then he dictates. Whoever stays sitting gets to hear it all, and only then does he look.
  const clerk = run(g, 15, { at: [JUDGE[0] + 1.2, JUDGE[1], JUDGE[2] + 1.6], until: (e) => said(e, 'trial/behind') }), order = ['Write down that she laughed.', 'I didn’t laugh.', 'Read that back to me.'].map((s) => clerk.findIndex((e) => e.type === 'line' && e.id === s));
  assert.ok(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])) && said(clerk, 'trial/behind'), `${order}`);
  assert.ok(!line(clerk, 'Say that you are sorry, and go home.'), 'two things at once');
  // Whoever gets up again is looked at at once.
  const h = start();
  startAt(h, 'shot');
  run(h, 4, { at: [JUDGE[0] + 1.2, JUDGE[1], JUDGE[2] + 1.6] });
  assert.ok(said(run(h, 1, { at: NORTH_DOOR }), 'trial/behind'));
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
  let tight = 0, six = 0;
  const files = () => Array.from({ length: 10 }, (_, k) => count(g, 'file' + k)).reduce((n, x) => n + x, 0);
  for (let t = 0; t < 30; t++) {
    run(g, 1, { at: FAR });
    if (g.s.counters['hers/lit'] === undefined) six = files();
    const cells = new Map<string, number>();
    for (let i = 0; i < 380; i++) if (a.hp[i] > 0 && a.fleeX[i]) { if (a.fleeX[i] <= 4) used.add(a.fleeX[i]); const k = `${Math.floor(v.x[i])},${Math.floor(v.z[i])}`; cells.set(k, (cells.get(k) ?? 0) + 1); }
    tight = Math.max(tight, ...cells.values());
  }
  assert.equal(used.size, 4, `they use ${used.size} of the four gaps`);
  assert.ok(tight >= 3, 'nobody ever stood in anybody’s way');
  run(g, later(38), { at: FAR });
  assert.equal(count(g, 'crowd'), 0, 'some are still running after a minute');
  assert.equal(count(g, 'lawn'), 40);
  // Sixty stay, and stand in ranks until she sends them the wrong way.
  assert.ok(six > 50, `${six} of sixty`);
  assert.ok(files() < 12, `${files()} of them did not believe her`);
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
  for (let i = 0; i < a.view.count; i++) if (barAt([a.view.x[i], a.view.y[i], a.view.z[i]]) === 0) g.runtime.retire(a.view.id[i]);
  events.push(...run(g, 6, { at: middle.saloon }));
  assert.ok(said(events, 'bulb/saloon'));
});
test('the two who chalk the doors flee round the side of the steps, and not on the spot against it', () => {
  const g = start();
  run(g, 1, { at: YARD });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 1, { at: FAR });
  const a = g.s.army, v = a.view, two = Array.from(v.id.slice(0, v.count)).filter((_, i) => a.groups[a.group[i]] === 'billet'), on = two.map(() => 0);
  let at = two.map((id) => [v.x[v.id.indexOf(id)], v.z[v.id.indexOf(id)]]);
  assert.equal(two.length, 2);
  run(g, 6, { at: middle.saloon, until: () => {
    at = two.map((id, k) => { const i = v.id.indexOf(id); if (i < 0) return at[k]; const p = [v.x[i], v.z[i]]; on[k] = Math.hypot(p[0] - at[k][0], p[1] - at[k][1]) < 0.02 ? on[k] + 1 : 0; assert.ok(on[k] < 20, `${id} runs on the spot at ${p}`); return p; });
    return false;
  } });
  two.forEach((id) => { const i = v.id.indexOf(id); assert.ok(i < 0 || v.x[i] > -176, `${id} is still at the door`); });
});
test('on the roofs for the whole of it: they bring hooks', () => {
  const g = start();
  run(g, 1, { at: VIEW });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'awning'));
  run(g, 48, { at: VIEW });
  assert.ok(g.s.counters.hooks > 0);
});

test('four in front of his sword: one swing never takes more than one of them off their feet, and then he gives them time', () => {
  const g = toCourt(4), at = [[-179.9, -25.34, 719], [-179.4, -25.34, 719.2], [-180.4, -25.34, 719.2], [-179.9, -25.34, 719.6]] as Vec3[];
  // Everybody knows him already, so nobody is spared for that.
  for (const p of g.s.players) g.s.counters['captain/met/' + p.id] = 1;
  const swings: { t: number; hurt: number[]; downs: number }[] = [];
  for (let t = 0; t < 40 * 30 && g.s.players.filter((p) => p.health > 0).length > 1; t++) {
    const events = run(g, 1 / 30, { at, mortal: true });
    if (said(events, 'captain/swing')) swings.push({ t, hurt: events.flatMap((e) => (e.type === 'playerHurt' ? [Math.round(e.amount)] : [])), downs: events.filter((e) => e.type === 'playerDowned').length });
  }
  assert.ok(swings.length >= 3 && swings[0].hurt.length >= 3, JSON.stringify(swings));
  assert.ok(swings.every((x) => x.downs <= 1), JSON.stringify(swings));
  assert.ok(swings[0].hurt[0] >= 40 && swings[0].hurt.at(-1)! <= 20, JSON.stringify(swings[0]));
  const n = swings.findIndex((x) => x.downs);
  assert.ok(n >= 0 && (!swings[n + 1] || swings[n + 1].t - swings[n].t > 150), JSON.stringify(swings));
});

test('alone with him: whoever has just got himself up is not at once under the sword again', () => {
  const g = toCourt(), p = g.s.players[0], at: Vec3 = [-179.9, -25.34, 719];
  g.s.counters['captain/met/0'] = 1;
  // He has the bandage before he falls. Alone there are 3.8 seconds with one and two without (acts.ts), and getting up takes two of them.
  g.s.kit[0].self = true;
  assert.ok(run(g, 40, { at, mortal: true, until: (e) => e.some((x) => x.type === 'playerDowned') }).some((x) => x.type === 'playerDowned'), 'he never brought him down');
  // He lies there for as long as anybody can who still gets up.
  run(g, 1.6, { at, mortal: true });
  assert.ok(p.stance === 'downed');
  assert.ok(run(g, 6, { at, mortal: true, buttons: Button.use, until: (e) => e.some((x) => x.type === 'playerRevived') }).some((x) => x.type === 'playerRevived'), 'he did not get up');
  const calm = run(g, 58 / 30, { at, mortal: true });
  assert.ok(!said(calm, 'captain/draws') && !said(calm, 'captain/swing') && p.health > 0, 'under the sword again');
  // It is a breath and not a truce.
  assert.ok(said(run(g, 8, { at, mortal: true, until: (e) => said(e, 'captain/draws') }), 'captain/draws'), 'he has given up');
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
  // The door is locked for as long as the iron still hangs, and he has the key.
  assert.ok(!said(run(g, 4, { at: SILL, look: LOCK, buttons: Button.use, until: (e) => said(e, 'court/door') }), 'court/door'));
});
test('the duel: whoever lets go of the key finds him up again, and has it while he is down the next time', () => {
  const g = toDuel(), i = who(ctx(g)), v = g.s.army.view, beside = (): Vec3 => [v.x[i] + Math.sin(v.yaw[i]) * 1.5, v.y[i], v.z[i] + Math.cos(v.yaw[i]) * 1.5];
  const belt = g.s.props.find((q) => q.id === 'belt')!;
  // The ring has just come down on him.
  assert.ok(belt.active && !g.s.props.find((q) => q.id === 'waiting')!.active, 'the door is open to everybody');
  // The first hand on it: he says something, and that is all he can do. He stays down and the key stays within reach.
  const early = run(g, 3, { at: beside(), look: [v.x[i], v.y[i] + 0.9, v.z[i]], buttons: Button.use, until: (e) => said(e, 'captain/grips') });
  assert.ok(said(early, 'captain/grips') && line(early, 'Take your hand off that.') && belt.active && !ctx(g).used('belt') && knelt(ctx(g)), 'the key goes away at the first grab');
  // Whoever let go finds him up again, and he has to go down once more.
  const again = run(g, 40, { at: [-179.9, -25.34, 719], until: (e) => said(e, 'captain/leans') });
  assert.ok(said(again, 'captain/swing') && said(again, 'captain/leans') && !said(again, 'captain/yields'));
  run(g, 0.2);
  const got = run(g, 3, { at: beside(), look: [v.x[i], v.y[i] + 0.9, v.z[i]], buttons: Button.use, until: (e) => line(e, 'Got it. Got it, got it!') });
  assert.ok(line(got, 'Got it. Got it, got it!') && !belt.active);
  // A new press, and with the eyes on the door: since the 31st of December a key held from the thing before does nothing at the next, nor one pressed with the back to it.
  run(g, 0.2, { at: SILL });
  const open = run(g, 14, { at: SILL, look: LOCK, buttons: Button.use, until: (e) => said(e, 'court/door') });
  assert.ok(said(open, 'court/door'), 'the door did not open');
  const over = open.concat(run(g, 8, { at: SILL }));
  assert.ok(act(g) === 'names' && said(over, 'captain/yields') && g.s.army.hp[i] > 0);
  assert.ok(said(over, 'pilgrims/paroled'), 'the campaign does not hear of it');
  assert.ok(!said(run(g, 6, { at: [v.x[i] + 1.5, v.y[i], v.z[i]], mortal: true }), 'captain/swing'));
});
test('the duel: at the first grab, whoever holds on has the key', () => {
  // Whoever holds on has it, without a second knee.
  const first = toDuel(), j = who(ctx(first)), w = first.s.army.view;
  const took = run(first, 3, { at: [w.x[j] + Math.sin(w.yaw[j]) * 1.5, w.y[j], w.z[j] + Math.cos(w.yaw[j]) * 1.5], look: [w.x[j], w.y[j] + 0.9, w.z[j]], buttons: Button.use, until: (e) => line(e, 'Got it. Got it, got it!') });
  assert.ok(said(took, 'captain/grips') && line(took, 'Got it. Got it, got it!') && ctx(first).used('belt') && !said(took, 'captain/swing'), 'the first grab does not count');
});
test('the duel: nobody takes the key, and the third time he is down it is for everybody', () => {
  // Nobody takes it: he swings until he has to lean on something, and the third time he stays down.
  const h = toDuel(), all = run(h, 60, { at: [-179.9, -25.34, 719], until: (e) => said(e, 'captain/yields') });
  assert.ok(said(all, 'captain/swing') && said(all, 'captain/leans') && said(all, 'captain/yields'));
  run(h, 0.2);
  assert.ok(h.s.props.find((q) => q.id === 'waiting')!.active);
});
test('the ring comes down once: on him, and with whoever stands on its bridge', () => {
  const g = toCourt(), i = who(ctx(g)), hp = g.s.army.hp[i], p = g.s.players[0];
  p.position = [HUNG[0], HUNG[1] + 0.05, HUNG[2]];
  p.velocity = [0, 0, 0];
  const events: SimEvent[] = [], v = g.s.army.view;
  // He gets out from under it on his own feet. In one tick he was set down beside it, three metres off.
  let stride = 0, was = [v.x[i], v.z[i]];
  for (let n = 0; n < 900 && !said(events, 'ring/lands'); n++) {
    events.push(...run(g, 1 / 30, { mortal: true }));
    stride = Math.max(stride, Math.hypot(v.x[i] - was[0], v.z[i] - was[1])); was = [v.x[i], v.z[i]];
  }
  assert.ok(stride < 0.45, `${stride.toFixed(2)} m in one tick`);
  assert.ok(flat([v.x[i], 0, v.z[i]], HUNG) > 3, 'he kneels in the iron');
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
  const begin = run(g, 20, { at: [WAIT, FAR], until: (e) => said(e, 'big/light') });
  assert.ok(said(begin, 'big/light') && !said(begin, 'dome/whistle'), 'it does not begin');
  // Eleven seconds in which nothing at all is wrong, and then something is in the air.
  const calm = run(g, 9), after = run(g, 4, { until: (e) => said(e, 'dome/whistle') });
  assert.ok(!said(calm, 'dome/whistle') && said(after, 'dome/whistle'));
  for (const p of g.s.players) assert.ok(flat(p.position, WAIT) < 6 && p.position[1] > -18, `player ${p.id} at ${p.position.map(Math.round)}`);
  // Neither of them touches anything any more.
  const events: SimEvent[] = [], where: number[] = [];
  for (let n = 0; n < 60 && !passed(c); n++) { events.push(...run(g, 1)); where.push(...g.s.players.map((p) => p.position[1])); }
  const order = ['mast/struck', 'mast/falls', 'dome/hit', 'mast/lies', 'mast/sinks', 'mast/sinks/1', 'mast/sinks/2', 'mast/slips', 'bridge/creaks', 'ring/falls', 'ring/lands'].map((s) => events.findIndex((e) => e.type === 'mission' && e.phase === s));
  assert.ok(order.every((v, i) => v >= 0 && (!i || v > order[i - 1])), order.join());
  assert.ok(passed(c) && g.s.players.every((p) => p.health > 0 && p.position[1] < -21 && flat(p.position, HUNG) < 8), g.s.players.map((p) => p.position.map(Math.round)).join(' | '));
  run(g, 10, { until: () => act(g) === 'court' });
  assert.equal(act(g), 'court');
  // Six lengths of the mast, seven round it and in the dome, and the front door of the taproom.
  assert.equal(g.world.course!.def.pieces?.length, 14);
  // Nothing hangs in the air behind them, and nobody was ever set down or hurt.
  for (let k = 0; k < 6; k++) assert.ok(lost(g.world.course!, k), `length ${k} still hangs there`);
  assert.ok(!events.some((e) => e.type === 'playerHurt'), 'somebody was hurt by it');
});
test('whoever keeps walking off the open end of the planks stands on the last board, and still comes down with them', () => {
  const g = start(), c = ctx(g), p = g.s.players[0];
  startAt(g, 'star');
  run(g, 60, { at: WAIT, until: (e) => said(e, 'dome/whistle') });
  run(g, 60, { until: (e) => said(e, 'bridge/creaks') });
  let hauled = 0, steps = 0, far = 0;
  for (; steps < 60 * 30 && c.counters['ring/down'] === undefined; steps++) {
    // Back out through the hole they came in by, at a run.
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: 0.102, pitch: 0, weaponSlot: 0, buttons: 0 });
    if (said(g.tick().events, 'moment/hauled')) hauled++;
    far = Math.max(far, flat(p.position, HUNG));
  }
  // The planks knock him down three times on the way. Until 26 December he was dragged along lying there and came 2.5 m; now he lies still, gets up and walks on.
  assert.ok(steps > 60 && steps < 1800 && far > 1.5, `${steps} steps, ${far.toFixed(1)} m from the middle`);
  assert.ok(hauled <= 1, `thrown back ${hauled} times`);
  run(g, 20, { until: () => passed(c) });
  // Down with them. The end of it lies at the gallery, and whoever is still walking then walks onto that.
  assert.ok(passed(c) && p.health > 0 && p.position[1] < -20.5, `at ${p.position}`);
});
test('from her roof and her room the arrow leads down the stairs, and says so until the foot of them', () => {
  const g = start(), c = ctx(g), p = g.s.players[0], next: Vec3 = [-146.4, -26.2, 658.4], below: Vec3 = [-158.5, -25.8, 642.5];
  run(g, 0.5);
  const from = (at: Vec3) => { p.position = at; return down(c, next); };
  assert.ok(flat(from([-150, -17.6, 650]), [-154.5, 0, 641.4]) < 0.1);
  assert.ok(flat(from([-155, -21.5, 655]), [-161.5, 0, 646.6]) < 0.1);
  assert.deepEqual(from([-161, -21.5, 647.5]), below);
  for (let y = -21.8; y > -25.5; y -= 0.2) assert.deepEqual(from([-161.5, y, 646 - (y + 21.6) * -1.6]), below, `on the stairs at ${y.toFixed(1)}`);
  // Next door is behind a wall. By the front door, then.
  assert.ok(from([-161, -25.9, 642])[2] > 665);
  assert.deepEqual(from([-155, -25.9, 666.5]), next);
  assert.deepEqual(from([-170, -25.4, 650]), next);
});
test('whoever is set down somewhere else is told so, and looks at what matters there', () => {
  const g = start(4), c = ctx(g), jumps: string[] = [];
  let told = 0, was = g.s.players.map((p) => [...p.position]);
  const step = () => {
    const events = g.tick().events;
    g.s.players.forEach((p, i) => {
      const far = Math.hypot(...p.position.map((v, k) => v - was[i][k])), word = events.find((e) => (e.type === 'brought' || e.type === 'moved') && e.player === p.id);
      if (word) told++;
      if (word?.type === 'brought') assert.equal(word.yaw, p.yaw);
      if (far > 2.5 && !word) jumps.push(`player ${p.id}: ${far.toFixed(1)} m at ${(g.s.time / 30).toFixed(1)} s in ${act(g)}`);
      p.health = Math.max(p.health, 60);
    });
    was = g.s.players.map((p) => [...p.position]);
  };
  // Out of town, by the shortest way.
  g.s.players[3].position = [-180, g.world.groundHeight(-180, 480), 480];
  was[3] = [...g.s.players[3].position];
  for (let n = 0; n < 24 * 30; n++) step();
  assert.ok(told >= 1 && !jumps.length, jumps.join(', ') || 'nobody was fetched');
  startAt(g, 'star');
  g.s.players.forEach((p, i) => (p.position = i < 2 ? [WAIT[0] + i, WAIT[1], WAIT[2]] : [FAR[0] + i, FAR[1], FAR[2]]));
  was = g.s.players.map((p) => [...p.position]);
  told = 0;
  for (let n = 0; n < 90 * 30 && !passed(c); n++) step();
  // The two who were not on the roof as it began. From there on all of them go on their own way, or are thrown.
  assert.ok(passed(c) && told === 2, `${told} times`);
  assert.deepEqual(jumps, []);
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
  assert.ok(came > 2 && stood < later(came) && !count().length, `${stood} s at the wall, ${count().length} left of ${came}`);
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
  startAt(g, 'place');
  run(g, 1, { at: YARD });
  const events = run(g, 14, { at: SILL, look: LOCK, buttons: Button.use, until: (e) => said(e, 'trial/ends') });
  assert.ok(said(events, 'trial/opened') && said(events, 'court/door'));
  // But the evening goes on, and the star is still to come. Afterwards nobody has to open that door a second time.
  reachesHer(g);
  assert.equal(act(g), 'houses');
  startAt(g, 'star');
  assert.ok(!said(run(g, 6, { at: FAR }), 'dome/whistle'));
  run(g, 40, { at: [-179.6, -25.34, 723.6], until: (e) => said(e, 'dome/whistle') });
  run(g, 30, { until: () => act(g) === 'court' });
  // An open door is no use to anybody while he stands in front of it.
  run(g, 8, { at: SILL });
  assert.equal(act(g), 'court');
  assert.ok(!g.s.props.find((q) => q.id === 'belt')!.active, 'nobody needs a key for an open door');
  g.s.counters['captain/knees'] = ENOUGH;
  g.s.counters['captain/knee'] = g.s.counters['captain/last'] = g.s.time - 40;
  run(g, 4, { at: SILL, until: () => act(g) === 'names' });
  assert.equal(act(g), 'names');
});
test('the ten come out into the snow, and those who ran are back with empty hands', () => {
  const g = toDuel();
  use(g, 'belt');
  run(g, 14, { at: SILL, look: LOCK, buttons: Button.use, until: (e) => said(e, 'court/door') });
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
});
test('her window looks onto the street', () => {
  assert.ok(flat(WINDOW, HERS) < 4);
});

test('the stage follows a whole game: every thing somewhere, once, and the ring where the simulation has it', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { epiphany } = await import('../../src/client/stage/missions/10.ts');
  const { performer: _, roles } = await import('../../src/client/stage/people.ts');
  const g = start(), time = new Timeline(), seen = new Set<string>();
  let most = 0, lights = 0, where = '', events: SimEvent[] = [];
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
    if (f.notes.length > most) { most = f.notes.length; const n = new Map<string, number>(); for (const k of keys) n.set(k.replace(/-?\d.*$/, ''), (n.get(k.replace(/-?\d.*$/, '')) ?? 0) + 1); where = `${act(g)}, ${[...n].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${v} ${k}`).join(', ')}`; }
    lights = Math.max(lights, f.notes.filter((n) => n.model === 'light').length);
    return f;
  };
  const play = (seconds: number, how: How) => { let f = draw(); for (let i = 0; i < seconds * 5; i++) { events.push(...run(g, 0.2, how)); f = draw(); } return f; };
  play(3, { at: YARD });
  assert.ok(seen.has('stayLight') && seen.has('small'));
  for (const id of ['stay', 'charge', 'awning']) g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
  play(34, { at: FAR });
  for (const k of ['canvas', 'hersOut', 'dropped0', 'okafor', 'basketBlaze0', 'wax3', 'dues']) assert.ok(seen.has(k), k);
  // Each house, with somebody in it.
  startAt(g, 'list');
  for (const at of HOUSES) play(3, { at: at.at });
  for (const k of ['engineBody', 'drill', 'oven', 'call0', 'call2', 'music']) assert.ok(seen.has(k), k);
  startAt(g, 'wire');
  play(20, { at: HERS });
  assert.ok(seen.has('herTorch') && [...seen].some((k) => k.startsWith('taper')), 'nobody comes up the stairs with a candle');
  startAt(g, 'star');
  play(1, { at: FAR });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'chain'));
  for (let i = 0; i < 40; i++) {
    const f = play(0.2, { at: [-179.9, -25.34, 713] }), plank = f.notes.find((n) => n.key === 'bridge00')!, i0 = g.world.course!.pose(0, shown(g).tick);
    assert.ok(Math.hypot(plank.position[0] - i0.p[0], plank.position[1] - i0.p[1], plank.position[2] - i0.p[2]) < 0.06);
  }
  let f = draw();
  for (let i = 0; i < 30 && act(g) === 'star'; i++) f = play(1, { at: [-179.6, -25.34, 723.6] });
  assert.equal(act(g), 'court');
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'belt'));
  play(1, { at: SILL });
  g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'waiting'));
  for (let i = 0; i < 60 && !f.has('complete'); i++) f = play(1, { at: i < 12 ? SILL : [-187, -25.1, 690] });
  assert.ok(f.has('complete') && f.has('freed/square'), g.runtime.id);
  for (const k of ['forty9', 'last', 'list', 'held']) assert.ok(seen.has(k), k);
  assert.ok(most < 330 && lights < 60, `${most} things, ${lights} lights: ${where}`);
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
  const rows = new Set([...part.matchAll(/^\| ([^|]+?) \|/gm)].flatMap((r) => r[1].split(', '))), dir = 'content/missions/10-epiphany/';
  const source = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');
  const names = [...source.matchAll(/(?:signal: |cue\(|tell\(c, )'([a-z]+\/[a-z0-9/]+)'(?! \+)/g)].map((m) => m[1]).concat(level().mission.props!.map((q) => q.id));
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

// ---- Ten small things that go on anyway. See docs/LIFE.md.
const LIFE = ['snowboy', 'snowmen', 'billet', 'king', 'watch', 'sleeper', 'lazy', 'bread', 'vigil'];
/** Everybody of a group who is alive. */
const men = (g: Game, name: string) => { const a = g.s.army, v = a.view, k = a.groups.indexOf(name); return [...Array(v.count).keys()].filter((i) => k > 0 && a.group[i] === k && a.hp[i] > 0); };
const there = (g: Game, i: number): Vec3 => { const v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const up = (g: Game, name: string) => men(g, name).filter((i) => !g.s.army.view.pose[i]).length;
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
const phases = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'mission' ? [e.phase] : []));
const NOWHERE: Vec3 = [-209, -24.2, 614];
/** From here on they have their hoods down and weapons in their hands. With the hood up nobody minds them. */
const arm = (g: Game) => { startAt(g, 'shot'); g.s.weaponsLowered = false; };

test('life: all ten go on without anybody, and nobody walks through a wall or waits for a player', () => {
  const g = start(), { world } = g, last = new Map<number, Vec3>(), went = new Map<string, number>(), still = new Map<number, number>(), told: string[] = [];
  let longest = 0, inside = 0, steps = 0;
  for (let t = 0; t < 150 * 30; t++) {
    told.push(...phases(run(g, 1 / 30, { at: NOWHERE })));
    for (const name of LIFE) for (const i of men(g, name)) {
      const p = there(g, i), q = last.get(i), d = q ? flat(p, q) : 0;
      assert.ok(d < 0.6, `${name} jumps ${d}`);
      went.set(name, (went.get(name) ?? 0) + d);
      steps++;
      if (world.blocked(p[0], p[1] + 0.1, p[2], 0.15, 1.4)) inside++;
      still.set(i, d > 0.001 ? 0 : (still.get(i) ?? 0) + 1);
      if (name !== 'sleeper' && name !== 'king' && name !== 'lazy') longest = Math.max(longest, still.get(i)!);
      last.set(i, p);
    }
  }
  assert.equal(act(g), 'market');
  for (const name of LIFE) assert.ok(men(g, name).length > 0 && up(g, name) === 0, name);
  for (const name of ['snowboy', 'snowmen', 'billet', 'king', 'watch', 'bread', 'vigil']) assert.ok(went.get(name)! > 25, `${name} went ${went.get(name)} m`);
  assert.ok(inside / steps < 0.01, `${inside} of ${steps} steps inside something`);
  assert.ok(longest < 35 * 30, `somebody stood still for ${longest / 30} s`);
  for (const k of ['snow/helmet', 'snow/straight', 'snow/third', 'chalk/0', 'chalk/4', 'count/4', 'king/bean', 'king/drinks', 'candle/covered', 'candle/clear', 'bread/given', 'vigil/round', 'vigil/wind']) assert.ok(told.includes(k), k);
  assert.ok(!told.some((k) => ['king/share', 'shop/open', 'bread/met', 'vigil/all', 'chalk/stop', 'snow/knocked'].includes(k)), 'something waited for a player');
});
test('life 1: the snowman. Seen, they send the boy away first. Whoever puts the helmet straight is left in peace', () => {
  const near: Vec3 = [-226, -23.5, 635.5], g = start();
  run(g, 10, { at: NOWHERE });
  // With a hood over their head they are somebody who looks at a snowman.
  run(g, 10, { at: near });
  assert.ok(men(g, 'snowboy').length > 0 && up(g, 'snowmen') === 0);
  arm(g);
  run(g, 3, { at: near });
  assert.equal(up(g, 'snowmen'), 0);
  run(g, 7, { at: near });
  assert.equal(up(g, 'snowmen'), 2);
  assert.equal(up(g, 'snowboy'), 0);
  const h = start();
  run(h, 20, { at: NOWHERE });
  use(h, 'snowman');
  assert.ok(phases(run(h, 1, { at: near })).includes('snow/straight'));
  run(h, 14, { at: near });
  assert.equal(up(h, 'snowmen'), 0);
  // Spoiled.
  const k = start();
  run(k, 20, { at: NOWHERE });
  use(k, 'helmet');
  assert.ok(phases(run(k, 1, { at: NOWHERE })).includes('snow/knocked'));
  assert.equal(up(k, 'snowmen'), 2);
});
test('life 2: the chalk. It is true, and it stops in the middle for whoever disturbs them', () => {
  const g = start(), [door] = DOORS;
  const events = run(g, 60, { at: NOWHERE });
  assert.ok(phases(events).includes('chalk/1') && !phases(events).includes('chalk/4'));
  arm(g);
  const [priest] = men(g, 'billet'), p = there(g, priest);
  const after = phases(run(g, 70, { at: [p[0] + 1, p[1], p[2] + 5] }));
  assert.ok(after.includes('chalk/stop') && !after.includes('chalk/4'));
  assert.equal(up(g, 'billet'), 0);
  assert.equal(men(g, 'billet').length, 0, 'they are gone');
  // Whatever the engine has written about a man who ran before, he still finds his way out.
  const h = start();
  run(h, 5, { at: NOWHERE });
  arm(h);
  for (const i of men(h, 'billet')) h.s.army.fleeX[i] = -0.7;
  assert.ok(phases(run(h, 20, { at: [DOORS[0][0], DOORS[0][1], DOORS[0][2] + 5] })).includes('chalk/stop'));
  assert.ok(g.world.ray(door[0], door[1], door[2] + 1, 0, 0, -1, 2) >= 0, 'there is a wall to write on');
});
test('life 3: the king of the bean. A stranger gets his piece, a shot ends the evening, and the king is up last', () => {
  const g = start(), guest: Vec3 = [-165, -25.4, 661.6];
  run(g, 12, { at: NOWHERE });
  assert.ok(phases(run(g, 12, { at: guest })).includes('king/share'));
  assert.equal(up(g, 'king'), 0);
  assert.deepEqual(handed(g, () => { use(g, 'slice'); run(g, 0.2, { at: NOWHERE }); }), { heal: [60], ammo: [], lies: 0 });
  run(g, 1, { at: guest, look: [guest[0], guest[1] + 9, guest[2] + 1], buttons: Button.fire });
  assert.equal(up(g, 'king'), 2);
  run(g, 1.5, { at: guest });
  assert.equal(up(g, 'king'), 3);
});
test('life 4: two watches. His friend stands before him, and the sleeper wakes last', () => {
  const g = start(), roof: Vec3 = [-226, -15.3, 670];
  run(g, 6, { at: NOWHERE });
  // Whoever comes while he is at the other end can take what lies beside the sleeper.
  assert.ok(g.s.pickups.some((p) => p.reward === 'ammo' && flat(p.position, SLEEPER) < 2));
  arm(g);
  run(g, 9.5, { at: roof });
  assert.equal(up(g, 'watch'), 1);
  assert.equal(up(g, 'sleeper'), 0);
  run(g, 3, { at: roof });
  assert.equal(up(g, 'sleeper'), 1);
});
test('life 5: the pavement. He holds the door for whoever does not shoot, and shuts it when everybody runs', () => {
  const g = start();
  run(g, 2, { at: NOWHERE });
  assert.ok(phases(run(g, 14, { at: [-215.5, -24, 679] })).includes('shop/open'));
  assert.ok(g.s.people.find((h) => h.id === 'grocer')!.position[2] < 673.5, 'he is inside');
  const h = start();
  run(h, 8, { at: NOWHERE });
  use(h, 'awning');
  run(h, 9, { at: NOWHERE });
  assert.ok(h.s.people.find((q) => q.id === 'grocer')!.position[2] < 673.5);
  assert.equal(up(h, 'lazy') + (men(h, 'lazy').length ? 0 : 1), 1, 'the man with the long legs is a soldier again');
});
test('life 6: the candle. It is covered while one of theirs walks below, and sends something down to whoever bleeds', () => {
  const g = start();
  run(g, 27, { at: NOWHERE });
  // Whoever is still fighting down there does not get anything.
  for (const name of ['supper', 'snowmen']) for (const i of men(g, name)) g.runtime.retire(g.s.army.view.id[i]);
  const got: SimEvent[] = [];
  for (let k = 0; k < 60 * 5 && !got.some((e) => e.type === 'supply' && e.reward === 'heal'); k++) { g.s.players[0].health = 40; got.push(...run(g, 0.2, { at: BASKET, mortal: true })); }
  assert.ok(phases(got).includes('candle/basket') && got.some((e) => e.type === 'supply' && e.reward === 'heal'));
  use(g, 'candle');
  assert.ok(phases(run(g, 1, { at: NOWHERE })).includes('candle/out'));
  assert.ok(!phases(run(g, 60, { at: NOWHERE })).some((k) => k.startsWith('candle/')), 'she is not lighting it again');
  assert.ok(g.world.ray(PANE[0], PANE[1], PANE[2] - 6, 0, 0, 1, 12) >= 0);
});
test('life 7: the coats. One can go in where he went out, and whoever finds his bag knows why nobody answers', () => {
  const g = start();
  run(g, 1, { at: NOWHERE });
  const p = g.s.players[0], [l] = level().mission.ladders!.filter((q) => q.id === 'coats');
  p.position = [l.foot[0], l.foot[1], l.foot[2] + 0.35];
  for (let i = 0; i < 150; i++) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.ok(p.position[1] > -21.3 && p.position[2] < 736.5, p.position.join());
  assert.ok(flat(LANDED, l.foot) < 3 && flat(BAG, LANDED) > 12);
  const names = (found: boolean) => { const h = start(); startAt(h, 'names'); if (found) use(h, 'bag'); const e = run(h, 75, { at: [-187, -25.1, 692] }); return e.some((q) => q.type === 'line' && /He got out/.test(q.id)); };
  assert.ok(names(true) && !names(false));
});
test('life 8: the tree. Dead until she has lit hers, and then whoever stands near it kneels, once', () => {
  const g = start();
  run(g, 1, { at: NOWHERE });
  assert.ok(!g.s.props.find((q) => q.id === 'plug')!.active);
  use(g, 'awning');
  run(g, 45, { at: [HERS[0], HERS[1], HERS[2]] });
  assert.ok(g.s.props.find((q) => q.id === 'plug')!.active);
  // He is already beside the tree, not arriving from a hidden street.
  g.runtime.act({ spawn: { unit: 'levy', at: [TREE[0] + 4, TREE[1], TREE[2] - 2], group: 'three', count: 1, stays: true } });
  run(g, 0.5, { at: PLUG });
  const [i] = men(g, 'three');
  assert.ok(i !== undefined && flat(there(g, i), TREE) < 18, 'the witness is by the tree');
  use(g, 'plug');
  assert.ok(phases(run(g, 2.5, { at: PLUG })).includes('tree/on'));
  assert.equal(g.s.army.view.pose[i], 8);
  run(g, 5, { at: PLUG });
  assert.equal(g.s.army.view.pose[i], 0, 'he has thought about it');
});
test('life 9: the bread. Met, he shows the other door and has seen nobody', () => {
  const g = start();
  assert.ok(phases(run(g, 29, { at: NOWHERE })).includes('bread/given'));
  assert.ok(flat(there(g, men(g, 'bread')[0]), SILL_OUT) < 1.5);
  assert.ok(phases(run(g, 2, { at: [-158, -26.8, 719.5] })).includes('bread/met'));
  assert.equal(up(g, 'bread'), 0);
  assert.ok(g.s.pickups.some((p) => p.reward === 'heal' && flat(p.position, SILL_OUT) < 3), 'he leaves the loaf');
  // Not before the dome is open: that would be a way round the whole evening.
  const nails = (h: Game) => h.s.props.find((q) => q.id === 'nails')!.active;
  assert.ok(!nails(g));
  const h = start(), c = ctx(h);
  startAt(h, 'star');
  for (let n = 0; n < 90 && !passed(c); n++) { assert.ok(!nails(h)); run(h, 1, h.s.counters['mo/go'] === undefined ? { at: WAIT } : {}); }
  run(h, 0.2);
  assert.ok(passed(c) && nails(h) && h.s.counters.opened === undefined);
  use(h, 'nails');
  run(h, 3, { at: [-159, -26.8, 725.5] });
  assert.ok(h.s.counters.opened !== undefined, 'the boards are off and the waiting room is open');
});
test('life 10: forty candles. Whoever helps gets all of them lit, and whoever runs through them starts it again', () => {
  const g = start(), beside: Vec3 = [VIGIL[0] + 4.5, VIGIL[1], VIGIL[2]];
  run(g, 30, { at: NOWHERE });
  assert.ok(phases(run(g, 1, { at: [VIGIL[0], VIGIL[1] - 1.5, VIGIL[2] + 12], look: [VIGIL[0], 20, VIGIL[2] + 20], buttons: Button.fire })).includes('vigil/round'), 'from the first one again');
  use(g, 'light');
  assert.ok(phases(run(g, 6, { at: beside })).includes('vigil/all'));
  assert.ok(!phases(run(g, 80, { at: beside })).some((k) => k === 'vigil/wind' || k === 'vigil/round'));
  assert.equal(up(g, 'vigil'), 0);
});
test('all of them stand on something, and nobody inside a parked car or a wall', () => {
  const g = start(4), a = g.s.army, v = a.view, seen = new Map<string, number>();
  for (let n = 0; n < 24; n++) {
    run(g, 2.5, { at: [NOWHERE, NOWHERE, NOWHERE, NOWHERE] });
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !a.vy[i]) {
      // On the edge of a step he may be a step off, and the boards over the lawn wall have steps of 0.25.
      const y = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4), air = Math.abs(v.y[i] - y) > 0.3, stuck = g.world.blocked(v.x[i], v.y[i] + 0.35, v.z[i], 0.08, 1);
      if (air || stuck) { const key = `${a.groups[a.group[i]]} ${i} ${air ? 'in the air' : 'inside something'} at ${[v.x[i], v.y[i], v.z[i]].map((q) => q.toFixed(1))}`; seen.set(key, (seen.get(key) ?? 0) + 1); }
    }
  }
  assert.deepEqual([...seen].filter(([, n]) => n > 3).map(([key]) => key), []);
});
test('life: whoever stands beside one of the ten sees it, and nothing is drawn twice or without an end', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { epiphany } = await import('../../src/client/stage/missions/10.ts');
  const { roles } = await import('../../src/client/stage/people.ts');
  const g = start(), time = new Timeline();
  let events: SimEvent[] = [], most = 0;
  const from = (at: Vec3) => {
    const s = shown(g);
    s.players = s.players.map((p: { position: Vec3 }) => ({ ...p, position: at })) as typeof s.players;
    const f = time.read(g.mission, s, events);
    events = [];
    common(f, null, 1);
    epiphany(f);
    const keys = f.notes.map((n) => n.key);
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); }
    most = Math.max(most, keys.length);
    return keys;
  };
  const n = (keys: string[], start: string) => keys.filter((k) => k.startsWith(start)).length;
  const wait = (seconds: number) => { for (let i = 0; i < seconds * 5; i++) { events.push(...run(g, 0.2, { at: NOWHERE })); if (i % 5 === 0) from(NOWHERE); } };
  wait(1);
  assert.ok(!from(SNOWMEN[0]).includes('snowHelmet'));
  wait(64);
  assert.ok(from(SNOWMEN[0]).includes('snowHelmet') && from(SNOWMEN[0]).includes('snowman0'));
  // Two doors are done, two have not been thought of yet.
  assert.ok(from(DOORS[0]).includes('chalk0') && n(from(DOORS[0]), 'count0/') === 2 && n(from(DOORS[4]), 'chalk4') === 0);
  for (const k of ['crown', 'cakeTray', 'slice']) assert.ok(from(CAKE).includes(k), k);
  for (const k of ['standIn', 'standInHelmet']) assert.ok(from(SLEEPER).includes(k), k);
  assert.ok(from(NOWHERE).includes('shopBroom') && from(NOWHERE).includes('sillCandle'));
  assert.ok(from(BAG).includes('coats') && n(from(BAG), 'print') === 15 && n(from(BAG), 'cell') === 13 && from(BAG).includes('bag'));
  assert.ok(!from(BAG).some((k) => k === 'ladder' + g.mission.ladders!.findIndex((l) => l.id === 'coats')), 'the coats are not a ladder of oak');
  assert.ok(n(from(TREE), 'treeString') === 14 && n(from(TREE), 'lit') === 0);
  const burning = n(from(VIGIL), 'vigil');
  wait(3);
  assert.ok(burning > 30 && n(from(VIGIL), 'vigil') < 20, `the wind has left ${n(from(VIGIL), 'vigil')} of ${burning}`);
  use(g, 'candle');
  wait(1);
  assert.ok(!from(NOWHERE).includes('sillCandle'));
  assert.ok(most < 330, `${most} things`);
});
test('the ring: whoever is pushed into the floor by it is set beside it, and nothing ends while the mast still slips', () => {
  const g = start(2), course = g.world.course!, lengths = course.def.pieces!.flatMap((p, i) => (p.id.startsWith('mast') ? [i] : []));
  startAt(g, 'star');
  let down = 0, over = 0, sunk = false;
  for (let k = 0; k < 90 * 30 && !over; k++) {
    // They run as fast as nobody can, and are in the dome as soon as it is open.
    run(g, 1 / 30, g.s.counters['mo/go'] === undefined ? { at: [WAIT, WAIT] } : {});
    if (g.s.counters['mo/run'] !== undefined && g.s.counters['mo/in'] === undefined) for (const p of g.s.players) p.position = [-177.5, -12.2, 728.1];
    if (g.s.counters['ring/down'] !== undefined && !sunk) { sunk = true; down = g.s.time; g.s.players[1].position = [HUNG[0] - 1, -26.6, HUNG[2]]; }
    if (g.s.counters['mo/done'] !== undefined) over = g.s.time;
  }
  assert.ok(down && over > down, `${down} ${over}`);
  assert.ok(g.s.players.every((p) => p.position[1] > -26), g.s.players.map((p) => p.position[1]).join());
  for (const i of lengths) assert.ok(course.state.thens[i] && (over - course.state.thens[i]) / 30 >= course.def.pieces![i].then!.keys.at(-1)!.t, `${course.def.pieces![i].id} lies still`);
});

// ---- The market in the snow
const hold = (g: Game, at: Vec3, seconds: number, buttons = 0) => run(g, seconds, { at, buttons });
test('the market: one talk is enough, and every one of them can be heard to the end', () => {
  for (const [i, talk] of TALKS.entries()) {
    const g = start(), events = hold(g, talk.near, 26, Button.crouch);
    assert.ok(phases(events).includes('heard/' + talk.id), `${talk.id} (${i}) is never heard to the end`);
    assert.ok(talk.says.every(([, l]) => 'line' in l && line(events, l.line)), talk.id);
    assert.ok(!said(events, 'trial/ends') && !said(events, 'hoods/comes'));
  }
  // One of them is enough, whichever it is, and then the way goes up: to the foot of a ladder, and only from up there to the place itself.
  for (const talk of TALKS) {
    const g = start();
    run(g, 0.2, { at: YARD });
    assert.ok(flat(g.s.objective!.target!, TALKS[1].near) < 0.1, 'the arrow goes to the two with the rope');
    run(g, 24, { at: talk.near, buttons: Button.crouch, until: () => act(g) !== 'market' });
    assert.equal(act(g), 'place', talk.id);
    run(g, 0.3, { at: talk.near });
    assert.ok(g.s.objective!.target![1] < -22 && !g.world.blocked(g.s.objective!.target![0], g.s.objective!.target![1], g.s.objective!.target![2], 0.05, 0.1), 'it points at a wall');
    run(g, 0.3, { at: [-200, -15.5, 662] });
    assert.ok(flat(g.s.objective!.target!, VIEW) < 0.1);
  }
});
test('the market: whoever does not kneel gets one warning, and then a sergeant', () => {
  const g = start(), at = TALKS[0].near, events: SimEvent[] = [];
  for (let k = 0; k < 90 && !said(events, 'hoods/looks'); k++) events.push(...hold(g, at, 1));
  assert.ok(said(events, 'hoods/comes') && said(events, 'hoods/looks'), 'nobody minds');
  // Down on their knees, late: that is all he wanted.
  hold(g, at, 9, Button.crouch);
  assert.ok(g.s.counters['hoods/deaf'] === undefined && !said(events, 'market/alarm'));
  // Four hundred people do not all turn round because somebody stays on their feet.
  const h = start(), all = hold(h, at, 100);
  assert.ok(phases(all).filter((k) => k === 'hoods/comes').length === 1 && h.s.counters['hoods/deaf'] !== undefined);
});
test('the market: a weapon that nobody sees goes back under the coat, and one that somebody sees is the end of it', () => {
  const g = start();
  run(g, 1, { at: YARD });
  run(g, 1, { at: YARD, buttons: Button.aim });
  assert.ok(!g.s.weaponsLowered, 'they cannot be raised');
  assert.ok(!said(run(g, 6, { at: YARD }), 'market/alarm') && g.s.weaponsLowered);
  const seen = run(g, 4, { at: TALKS[0].near, buttons: Button.aim, look: DOCK });
  assert.ok(said(seen, 'market/alarm'));
  assert.ok(up(g, 'rows') === 2, 'they go on talking');
});
test('three places for the first shot, and each of them counts', () => {
  for (const [how, at] of [[1, VIEW], [2, [-189.6, -25, 706.8]], [3, [-188.6, -25, 691.4]]] as [number, Vec3][]) {
    const g = start();
    startAt(g, 'place');
    run(g, 0.4, { at: YARD });
    assert.equal(act(g), 'place');
    run(g, 2, { at, look: DOCK });
    assert.ok(act(g) === 'shot' && g.s.counters.place === how, `${how}: ${act(g)}, ${g.s.counters.place}`);
  }
});
test('if nobody does anything she does it herself', () => {
  const g = start();
  startAt(g, 'shot');
  const events = run(g, 70, { at: YARD, until: (e) => line(e, 'She bit me!') });
  assert.ok(said(events, 'trial/taken') && said(events, 'trial/bit') && line(events, 'She bit me!'), phases(events).filter((k) => k.startsWith('trial')).join());
  reachesHer(g);
});

// ---- Three from the list
/** At her window, with all of them out of the way. */
function toList(players = 1) {
  const g = start(players);
  startAt(g, 'list');
  run(g, 3, { at: g.s.players.map(() => FAR) });
  for (let k = 0; k < 5; k++) assert.ok(g.s.counters['set/' + k] !== undefined, `nobody in house ${k}`);
  return g;
}
const nobodyUp = (g: Game, k: number) => assert.equal(g.s.counters['woke/' + k], undefined, `house ${k} woke up`);
test('the saloon: move while it plays, stand while it does not', () => {
  const g = toList(), p = g.s.players[0], from: Vec3 = [-181, -24.6, 655.5], to: Vec3 = [-185.6, -24.6, 646.2];
  // On foot and by hand: held in one place nobody moves.
  const walk = (stops: boolean) => {
    let d = 0;
    for (let n = 0; n < 60 * 30 && g.s.counters['free/0'] === undefined && g.s.counters['woke/0'] === undefined; n++) {
      const t = ((g.s.time - g.s.counters['set/0']) / 30) % (SONG + 3.6), goes = !stops || (t > 0.3 && t < SONG - 0.6), was = d;
      d = Math.min(1, d + (goes ? 0.0016 : 0));
      const at: Vec3 = [from[0] + (to[0] - from[0]) * d, -24.6, from[2] + (to[2] - from[2]) * d];
      run(g, 1 / 30, { at });
      // What the engine would have written if they had walked there.
      p.velocity = d > was ? [-1.4, 0, -2.6] : [0, 0, 0];
    }
  };
  walk(true);
  nobodyUp(g, 0);
  assert.ok(g.s.counters['free/0'] !== undefined);
});
test('the taproom: a generator, and a room full of men who have never heard one', () => {
  const g = toList(), events = run(g, 9, { at: [ENGINE[0] + 1, ENGINE[1], ENGINE[2] - 0.4], look: ENGINE, buttons: Button.use, until: (e) => said(e, 'engine/runs') });
  assert.ok(said(events, 'engine/runs'), 'nobody can start it');
  nobodyUp(g, 1);
  assert.ok(said(run(g, 5, { at: ENGINE }), 'free/taproom'));
  run(g, 25, { at: FAR });
  assert.equal(men(g, 'l1').length, 0, 'they are still there');
});
test('Harvers: three boys, who only listen to somebody with empty hands', () => {
  const at: Vec3 = [TABLE[0] - 0.5, TABLE[1], TABLE[2] + 4.4], g = toList();
  const calm = run(g, 20, { at, look: TABLE, until: (e) => said(e, 'free/harvers') });
  assert.ok(said(calm, 'free/harvers'));
  nobodyUp(g, 2);
  assert.ok(said(run(g, 30, { at }), 'boys/go'));
  run(g, 20, { at: FAR });
  assert.equal(men(g, 'l2').length, 0);
  const h = toList();
  assert.ok(!said(run(h, 20, { at, look: [TABLE[0], TABLE[1] + 4, TABLE[2]], buttons: Button.aim }), 'free/harvers'), 'they talk to somebody who aims at them');
});
test('the Barfish: the oven speaks once and they come, and once more and they are gone', () => {
  const g = toList(), at: Vec3 = [PANEL[0] - 0.4, PANEL[1] - 1.2, PANEL[2]], press = (seconds: number, id: string) => run(g, seconds, { at, look: PANEL, buttons: Button.use, tap: true, until: () => g.s.used.includes(id) });
  assert.ok(said(press(3, 'panel').concat(run(g, 0.2, { at })), 'oven/speaks'));
  press(24, 'again');
  assert.ok(g.s.used.includes('again'), 'it cannot be pressed again');
  nobodyUp(g, 3);
  assert.ok(said(run(g, 5, { at }), 'free/barfish'));
  run(g, 25, { at: FAR });
  assert.equal(men(g, 'l3').length, 0);
});
test('Root Collar: he rings, and rings again from further in', () => {
  const g = toList();
  for (const [k, at] of PHONES.entries()) assert.ok(phases(run(g, 6, { at: [at[0] + 0.9, at[1], at[2]], look: [at[0], at[1] + 0.8, at[2]], buttons: Button.use, tap: true, until: (e) => said(e, 'calls/up' + k) })).includes('calls/up' + k), `the telephone ${k}`);
  assert.ok(said(run(g, 4, { at: HOUSES[4].at }), 'free/root'));
});
test('in every house one can also simply fight, and afterwards they are free all the same', () => {
  for (let k = 0; k < 4; k++) {
    const g = toList(), at = HOUSES[k].at;
    run(g, 1, { at: [at[0] + 1, at[1], at[2]], look: [at[0], at[1] + 9, at[2]], buttons: Button.fire });
    const a = g.s.army, names = men(g, 'l' + k);
    // A shot in the air only makes the boys afraid.
    if (k === 2) { assert.equal(g.s.counters['woke/2'], undefined); a.hp[names[0]] -= 5; run(g, 0.2, { at: [at[0] + 1, at[1], at[2]] }); }
    assert.ok(g.s.counters['woke/' + k] !== undefined && names.some((i) => !a.view.pose[i]), `house ${k} sleeps through a shot`);
    for (const i of names) a.hp[i] = 0;
    run(g, 3, { at: [at[0] + 1, at[1], at[2]] });
    assert.ok(g.s.counters['free/' + k] !== undefined, `house ${k}`);
  }
});
test('three of five in any order, they come to her room, and the stairs are kept for as long as she works', () => {
  const g = toList();
  for (const k of [4, 2, 0]) {
    // Whatever way it went.
    g.runtime.act({ signal: 'x' });
    g.s.counters['free/' + k] = g.s.time;
    g.runtime.act({ person: HOUSES[k].who, to: HERS, pace: 'run' });
    run(g, 0.5, { at: FAR });
  }
  assert.equal(act(g), 'wire');
  run(g, 60, { at: FAR });
  assert.equal(g.s.counters['wire'], undefined, 'it begins without anybody');
  for (const k of [4, 2, 0]) assert.ok(flat(g.runtime.person(HOUSES[k].who)!.position, HERS) < 9, HOUSES[k].who + ' is not with her');
  const events: SimEvent[] = [];
  for (let n = 0; n < 200 && act(g) === 'wire'; n++) { events.push(...run(g, 1, { at: HERS })); if (n % 5 === 4) for (const i of ['stairs', 'unlit', 'beam'].flatMap((k) => men(g, k))) g.s.army.hp[i] = 0; }
  assert.ok(said(events, 'wire/dark') && phases(events).filter((s) => s === 'wire/come').length >= 2);
  assert.equal(act(g), 'drag');
});
/** Upstairs with her, so many seconds of her work done. */
function upstairs(done: number, players = 1): Game {
  const g = start(players);
  startAt(g, 'wire');
  run(g, 1, { at: HERS });
  g.s.counters.wires = done * 30;
  return g;
}
const floor = (g: Game, group: string) => men(g, group).filter((i) => Math.abs(g.s.army.view.y[i] - HERS[1]) < 0.8);
test('her stairs: they come up, one with a candle by the near gap and one without by the other, and his way ends at her', () => {
  const g = upstairs(4);
  let lit = 0, unlit = 0, east = false;
  for (let n = 0; n < 18 * 30; n++) {
    // In the corner of her room, out of everybody's way.
    run(g, 1 / 30, { at: [-150.5, HERS[1], 665.5] });
    lit = Math.max(lit, floor(g, 'stairs').length);
    for (const i of floor(g, 'unlit')) { unlit++; const v = g.s.army.view; if (v.x[i] > -154 && v.z[i] > 651 && v.z[i] < 654.5) east = true; }
  }
  assert.ok(lit >= 1, 'the one with the candle does not get up');
  assert.ok(unlit > 0 && east, 'the one in the dark does not come through the other gap');
  assert.ok(g.s.counters.wires < 20 * 30 && g.s.counters['said/elbow'] !== undefined, 'he does not get to her');
});
/** Lets them carry it up. Everybody who comes without it is taken away. Where it was when it fell. */
function carryUp(g: Game, at: Vec3 | null, buttons = 0, each?: (n: number) => void) {
  const events: SimEvent[] = [], beam = () => g.s.props.find((p) => p.id === 'beam')!.position;
  for (let n = 0; n < 40 * 30 && !said(events, 'ladder/fall'); n++) {
    for (const k of ['stairs', 'unlit']) for (const i of men(g, k)) g.s.army.hp[i] = 0;
    events.push(...run(g, 1 / 30, { ...(at ? { at } : {}), buttons }));
    each?.(n);
  }
  return { events, at: [...beam()] as Vec3 };
}
test('the beam: up the stairs, across the landing, and it takes whoever stands there along into her room', () => {
  const g = upstairs(23), mark: Vec3 = [-158.75, HERS[1], 652.5], z: number[] = [];
  g.s.counters['wire/sent'] = 2;
  const { events, at } = carryUp(g, HERS);
  assert.ok(said(events, 'push/beam') && said(events, 'ram/blow') && said(events, 'ladder/fall'));
  assert.ok(at[2] > 656 && Math.abs(at[1] - HERS[1]) < 0.4, `it lies at ${at}`);
  assert.ok(men(g, 'beam').length === 4 && up(g, 'beam') === 4, 'they do not let go of it');
  // The same, and somebody stands in the gap.
  const h = upstairs(23);
  h.s.counters['wire/sent'] = 2;
  const p = h.s.players[0];
  p.position = [...mark];
  carryUp(h, null, 0, () => { z.push(p.position[2]); p.health = 100; });
  assert.ok(z[0] < 653 && z.at(-1)! > 656.5, `from ${z[0]} to ${z.at(-1)}`);
  assert.ok(z.every((q, i) => !i || q - z[i - 1] < 0.7), 'he is thrown');
  assert.ok(!h.world.blocked(p.position[0], p.position[1] + 0.05, p.position[2], 0.25, 1.6), 'he is in a wall');
});
test('the beam goes over whoever ducks, two of them can carry it, and one cannot', () => {
  const g = upstairs(23), p = g.s.players[0];
  g.s.counters['wire/sent'] = 2;
  p.position = [-158.75, HERS[1], 652.5];
  carryUp(g, null, Button.crouch, () => { p.health = 100; });
  assert.ok(Math.abs(p.position[2] - 652.5) < 0.6, `it takes him along to ${p.position[2]}`);
  const h = upstairs(23);
  h.s.counters['wire/sent'] = 2;
  const { at } = carryUp(h, HERS, 0, (n) => { if (n === 60) for (const i of men(h, 'beam').slice(0, 2)) h.s.army.hp[i] = 0; });
  assert.ok(at[2] > 656, 'two of them cannot');
  const j = upstairs(23);
  j.s.counters['wire/sent'] = 2;
  assert.ok(carryUp(j, HERS, 0, (n) => { if (n === 60) for (const i of men(j, 'beam').slice(0, 3)) j.s.army.hp[i] = 0; }).at[2] < 648, 'one of them can');
});
/** Takes hold of it and walks, `hands` of them. Seconds until it is out, or -1. */
function haulOut(g: Game, hands: number, seconds = 90, gone = ['looks', 'l1', 'doors'], each?: () => void): number {
  const it = g.s.props.find((p) => p.id === 'generator')!, far: Vec3 = [OUTSIDE[0], OUTSIDE[1], OUTSIDE[2] + 4];
  g.s.players.forEach((p, k) => { p.position = [ENGINE[0] + 0.2, ENGINE[1], ENGINE[2] + 0.9 + k * 0.7]; p.velocity = [0, 0, 0]; });
  // They look at it when they take hold of it. From then on it is theirs until they let go, wherever they look.
  for (const buttons of [0, Button.use]) {
    g.s.players.forEach((p, k) => g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0] - it.position[0], p.position[2] - it.position[2]), pitch: 0, weaponSlot: 0, buttons: k < hands ? buttons : 0 }));
    g.tick();
  }
  for (let i = 0; i < seconds * 30; i++) {
    // One before the other, there is no room for two between the tables.
    g.s.players.forEach((p, k) => {
      p.health = 100;
      const point = nextTo(ctx(g), p.position, TRACK), to = point === OUTSIDE || flat(point, OUTSIDE) < 0.1 ? far : point, waits = k >= hands || flat(p.position, it.position) > 1.4 + k * 0.7;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: waits ? 0 : 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: k < hands ? Button.use : 0 });
    });
    g.tick();
    for (const group of gone) for (const j of men(g, group)) g.s.army.hp[j] = 0;
    each?.();
    if (ctx(g).used('generator')) return i / 30;
  }
  return -1;
}
test('the generator: one drags it out, two are faster, and with nobody’s hand on it it still gets there', () => {
  const times = [1, 2].map((hands) => { const g = start(hands); startAt(g, 'drag'); assert.equal(act(g), 'drag'); run(g, 1); return haulOut(g, hands); });
  assert.ok(times[0] > 8 && times[0] < 24, `alone ${times[0]}`);
  assert.ok(times[1] > 0 && times[1] < times[0] * 0.75, `two ${times}`);
  // Nobody touches it, somebody is near, and a friend of hers comes down and pushes.
  const g = start(), events: SimEvent[] = [], it = g.s.props.find((p) => p.id === 'generator')!;
  startAt(g, 'drag');
  const came = new Set<number>();
  for (let n = 0; n < 120 && act(g) === 'drag'; n++) {
    const was = [...g.s.props.find((p) => p.id === 'generator')!.position];
    events.push(...run(g, 1, { at: [was[0] + 1.6, was[1], was[2] + 1.6] }));
    for (const k of ['looks', 'doors']) for (const j of men(g, k)) came.add(g.s.army.view.id[j]);
    // Whoever is near keeps the others off her.
    const { view: v, hp } = g.s.army;
    if (n % 6 === 5) for (let j = 0; j < v.count; j++) if (!v.pose[j] && flat([v.x[j], 0, v.z[j]], was) < 9) hp[j] = 0;
  }
  assert.equal(act(g), 'power');
  assert.ok(came.size >= 4 && said(events, 'engine/drags'), `${came.size} came to see`);
  assert.ok(flat(g.s.props.find((p) => p.id === 'generator')!.position, OUTSIDE) < 1.3 && it);
  // Far away nobody works for them.
  const h = start();
  startAt(h, 'drag');
  run(h, 60, { at: FAR });
  assert.ok(act(h) === 'drag' && flat(h.s.props.find((p) => p.id === 'generator')!.position, ENGINE) < 0.1);
});
const shutAt = (g: Game) => (g.s.counters['door/share'] ?? 0) / 100, leafIn = (g: Game) => g.world.blocked(SILL_A[0], SILL_A[1] + 0.1, SILL_A[2] - 0.05, 0.3, 1.6);
test('the front door: two of them shut it in front of him, wedge it, and the thing goes out by the other opening', () => {
  const g = start(), share: number[] = [];
  startAt(g, 'drag');
  assert.ok(!leafIn(g), 'it is shut from the beginning');
  // Whoever is slower than they are.
  const it = () => g.s.props.find((p) => p.id === 'generator')!.position, events: SimEvent[] = [];
  g.s.props.find((p) => p.id === 'generator')!.position = [-168.05, -25.4, 651];
  for (let n = 0; n < 30 && g.s.counters['door/shut'] === undefined; n++) { events.push(...run(g, 1, { at: [-168, -25.4, 646] })); for (const j of men(g, 'looks')) g.s.army.hp[j] = 0; share.push(shutAt(g)); }
  assert.ok(said(events, 'door/looks') && phases(events).filter((k) => k === 'door/wedge').length >= 4 && said(events, 'door/brace'));
  assert.ok(share.at(-1) === 1 && share.filter((k) => k > 0 && k < 1).length >= 3, `all at once: ${share}`);
  assert.ok(leafIn(g) && g.s.props.find((p) => p.id === 'wedge')!.active);
  for (const j of men(g, 'doors')) g.s.army.hp[j] = 0;
  // Whoever is out in the street is not sent to a door that is shut.
  g.s.players[0].position = [...CORD];
  assert.ok(flat(haulTo(ctx(g)), SILL_B) < 0.1, `sent to ${haulTo(ctx(g))}`);
  const way: Vec3[] = [];
  g.s.players[0].position = [-168.05, -25.4, 652.2];
  let out = -1;
  for (let i = 0; i < 40 * 30 && out < 0; i++) {
    const p = g.s.players[0], point = nextTo(ctx(g), p.position, TRACK), to: Vec3 = flat(point, OUTSIDE) < 0.1 ? [OUTSIDE[0] - 4, OUTSIDE[1], OUTSIDE[2]] : point;
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: flat(p.position, it()) > 1.4 ? 0 : 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: Button.use });
    g.tick();
    for (const k of ['looks', 'l1']) for (const j of men(g, k)) g.s.army.hp[j] = 0;
    way.push([...it()]);
    if (ctx(g).used('generator')) out = i / 30;
  }
  assert.ok(out > 5 && out < 32, `out after ${out} s, at ${it()}`);
  assert.ok(way.some((p) => flat(p, SILL_B) < 1) && !way.some((p) => flat(p, SILL_A) < 1), 'it goes through a shut door');
  // Then nobody needs it shut any more.
  run(g, 3, { at: CORD });
  assert.ok(shutAt(g) === 0 && !leafIn(g), 'it stays shut for the rest of the evening');
});
test('the front door: whoever stops the two keeps it, whoever stands in it as well, and from outside the wedge can be knocked away', () => {
  const begin = () => { const g = start(); startAt(g, 'drag'); run(g, 1, { at: [-168, -25.4, 646] }); g.s.props.find((p) => p.id === 'generator')!.position = [-168.05, -25.4, 651]; return g; };
  const g = begin();
  run(g, 20, { at: [-168, -25.4, 646], until: () => shutAt(g) > 0.3 });
  assert.ok(shutAt(g) > 0.3);
  for (const j of men(g, 'doors')) g.s.army.hp[j] = 0;
  run(g, 3, { at: [-168, -25.4, 646] });
  assert.ok(shutAt(g) === 0 && g.s.counters['door/shut'] === undefined);
  const h = begin();
  run(h, 15, { at: SILL_A });
  assert.ok(shutAt(h) < 0.1 && !leafIn(h), 'they shut it on him');
  const j = begin();
  run(j, 30, { at: [-168, -25.4, 646], until: () => j.s.counters['door/shut'] !== undefined });
  assert.equal(shutAt(j), 1);
  run(j, 3, { at: [WEDGE[0], -25.3, WEDGE[2] + 1], buttons: Button.use });
  assert.ok(shutAt(j) === 0 && !leafIn(j) && !j.s.props.find((p) => p.id === 'wedge')!.active, 'the wedge stays');
});
/** Living men of those who come through the dark, and how far each of them is from the engine. */
const inTheDark = (g: Game) => men(g, 'dark').map((i) => { const v = g.s.army.view; return { i, d: flat([v.x[i], 0, v.z[i]], OUTSIDE), at: [v.x[i], v.y[i], v.z[i]] as Vec3 }; });
const CORD: Vec3 = [OUTSIDE[0] - 0.4, OUTSIDE[1], OUTSIDE[2] + 0.8];
test('three pulls at the cord: one man far off, twelve half way, all of them within reach, and then the light stays on', () => {
  const g = start();
  startAt(g, 'power');
  assert.equal(act(g), 'power');
  const events = run(g, 2, { at: CORD });
  assert.ok(flat(g.s.props.find((p) => p.id === 'generator')!.position, OUTSIDE) < 1.3, 'it still stands inside');
  const seen: number[][] = [];
  for (let n = 0; n < PULLS; n++) {
    const pull = run(g, 12, { at: CORD, buttons: Button.use, mortal: true, until: (e) => said(e, 'engine/coughs') || said(e, 'engine/runs') });
    events.push(...pull);
    assert.ok(said(pull, n < 2 ? 'engine/coughs' : 'engine/runs'), `pull ${n}`);
    const lit = inTheDark(g);
    seen.push(lit.map((m) => m.d));
    // Whatever is lit stands still.
    run(g, 1, { at: CORD, mortal: true });
    for (const [k, m] of inTheDark(g).entries()) assert.ok(flat(m.at, lit[k].at) < 0.05, `one of them walks in the light, pull ${n}`);
  }
  assert.ok(seen[0].length === 1 && seen[0][0] > 22, `the first pull shows ${seen[0]}`);
  assert.ok(seen[1].length === 12 && seen[1].every((d) => d > 9 && d < 32) && seen[1].filter((d) => d < 21).length >= 7, `the second pull shows ${seen[1]}`);
  assert.ok(seen[2].length >= 10 && seen[2].filter((d) => d < 7).length >= 8, `the third pull shows ${seen[2]}`);
  assert.ok(g.s.players[0].health > 0, 'whoever holds on has the light');
  assert.ok(!said(events, 'star/on'));
  assert.ok(said(run(g, 3, { at: CORD }), 'star/on'));
  assert.equal(act(g), 'star');
  run(g, 16, { at: CORD });
  assert.equal(inTheDark(g).length, 0, 'they are still there');
});
test('whoever stands in the corner beside the front door is led out by the doorway, and everybody else to the cord', () => {
  const g = start();
  startAt(g, 'power');
  run(g, 1, { at: CORD });
  const from = (at: Vec3) => { g.s.players[0].position = [...at]; return cordAt(ctx(g)); };
  for (const at of [CORD, [-168.5, -25.4, 660], [-170.1, -25.4, 665.9], [-164, -25.4, 663], [-172, -25.4, 668]] as Vec3[]) assert.ok(flat(from(at), OUTSIDE) < 0.1, `from ${at}`);
  for (const at of [[-171.5, -25.4, 665.4], [-172.4, -25.4, 664.6]] as Vec3[]) {
    const to = from(at), x = at[0] + (to[0] - at[0]) * (665.95 - at[2]) / (to[2] - at[2]);
    assert.ok(x > -170.5 && x < -169.4, `from ${at} the way goes into the wall at ${x.toFixed(1)}`);
  }
});
test('the first of them can be seen from the cord, and none of them appears in view', () => {
  const g = start(), known = new Set<number>(), { world } = g;
  startAt(g, 'power');
  run(g, 1, { at: CORD, look: ENGINE });
  const [him] = inTheDark(g);
  assert.ok(him && !world.covered(CORD[0], CORD[1] + 1.6, CORD[2], him.at[0], him.at[1] + 1.5, him.at[2]), 'nobody sees him');
  known.add(g.s.army.view.id[him.i]);
  // Somebody who looks at the Square the whole time.
  const look: Vec3 = [-165, -24, 700];
  for (let n = 0; n < 1100 && act(g) === 'power'; n++) {
    run(g, 1 / 30, { at: CORD, look, buttons: Button.use });
    for (const { i, at } of inTheDark(g)) if (!known.has(g.s.army.view.id[i])) {
      known.add(g.s.army.view.id[i]);
      const ahead = (at[0] - CORD[0]) * (look[0] - CORD[0]) + (at[2] - CORD[2]) * (look[2] - CORD[2]) > 0;
      assert.ok(!ahead || world.covered(CORD[0], CORD[1] + 1.65, CORD[2], at[0], at[1] + 1.4, at[2]), `one appears at ${at.map(Math.round)}`);
    }
  }
  assert.ok(known.size >= 6, `only ${known.size} came`);
});
test('whoever pulls once and then waits has them round him in the dark, and shooting them does not empty the street', () => {
  const g = start();
  startAt(g, 'power');
  run(g, 12, { at: CORD, buttons: Button.use, until: (e) => said(e, 'engine/coughs') });
  const hurt = run(g, 45, { at: CORD, mortal: true, until: (e) => e.some((q) => q.type === 'playerHurt') });
  assert.ok(hurt.some((e) => e.type === 'playerHurt'), 'nobody touches somebody who stands still');
  // All of them fall, again and again, and somebody steps into the gap. Not for ever.
  let fell = 0;
  for (let n = 0; n < 80; n++) { run(g, 1, { at: CORD }); for (const { i, d } of inTheDark(g)) if (d < 12) { g.s.army.hp[i] = 0; fell++; } }
  assert.ok(fell >= 10 && fell <= 34, `${fell} fell`);
  run(g, 20, { at: CORD });
  assert.ok(inTheDark(g).length <= 4, 'it never ends');
});
test('whoever runs from them out of the dark street is let go, and they stand at the cord when he comes back', () => {
  const g = start(), v = g.s.army.view;
  startAt(g, 'power');
  run(g, 12, { at: CORD, buttons: Button.use, until: (e) => said(e, 'engine/coughs') });
  run(g, 45, { at: CORD, until: () => inTheDark(g).filter((m) => !v.pose[m.i]).length >= 2 });
  assert.ok(inTheDark(g).some((m) => !v.pose[m.i]), 'nobody gets up');
  run(g, 25, { at: [-105, -28, 715] });
  const all = inTheDark(g);
  assert.ok(all.length > 3 && all.every((m) => m.d < 45), `they are ${all.map((m) => m.d.toFixed(0))} m from the cord`);
  assert.ok(all.filter((m) => m.d < 20).length >= all.length / 2, `they do not go back: ${all.map((m) => m.d.toFixed(0))}`);
});
test('whoever has no floor left under her window is with her too, and whoever walks off to the north is brought back', () => {
  const g = start();
  startAt(g, 'wire');
  run(g, 14, { at: [HERS[0], -25.9, HERS[2] - 3] });
  assert.ok(g.s.counters['wire'] !== undefined, 'she waits for somebody who cannot come up');
  g.s.players[0].position = [-182, -27, 496];
  run(g, 24);
  assert.ok(g.s.players[0].position[2] > 600, 'he is still out there');
});

// ---- Four small things at the market
test('market 1: relics. One is sold every half minute, and a shot folds the rug', () => {
  const g = start(), events = run(g, SALE * 2 + 1, { at: YARD });
  assert.equal(phases(events).filter((k) => k === 'relic/sold').length, 2);
  assert.ok(men(g, 'relics').length === 3 && up(g, 'relics') === 0);
  // With a hood up one can stand in the queue.
  hold(g, [RUG[0], RUG[1], RUG[2] + 3.4], 6, Button.crouch);
  assert.equal(up(g, 'relics'), 0);
  arm(g);
  const after = run(g, 20, { at: [RUG[0], RUG[1], RUG[2] + 5] });
  assert.ok(said(after, 'relic/folds'));
  run(g, 14, { at: FAR });
  assert.equal(men(g, 'relics').length, 0, 'they are still there');
});
test('market 2: dry boots. They change hands without anybody, and whoever sets them back gives the sergeant something else to do', () => {
  const g = start(), prop = () => g.s.props.find((q) => q.id === 'boots')!;
  run(g, 10, { at: YARD });
  assert.ok(!prop().active);
  run(g, 12, { at: YARD });
  assert.ok(prop().active);
  run(g, 22, { at: YARD });
  assert.ok(!prop().active && g.s.counters['hoods/deaf'] === undefined, 'he has sat down again, and it is over until next time');
  run(g, 24, { at: YARD });
  const back = run(g, 5, { at: [FIRE[0] - 1.5, FIRE[1], FIRE[2] + 2.4], look: [FIRE[0] - 1.5, FIRE[1], FIRE[2] + 1.1], buttons: Button.use | Button.crouch });
  assert.ok(said(back, 'boots/back') && line(back, 'Those are my boots. Those are MY boots.') && g.s.counters['hoods/deaf'] !== undefined);
  assert.equal(up(g, 'boots'), 0);
  // Spoiled: both run in socks.
  const h = start();
  run(h, 5, { at: YARD });
  arm(h);
  run(h, 4, { at: [FIRE[0], FIRE[1], FIRE[2] + 6] });
  assert.ok(h.s.counters['boots/over'] !== undefined);
});
test('market 3: knots. She counts them, stops while somebody looks, and gives it to whoever stays', () => {
  const g = start(), her = () => g.runtime.person('counter')!.position;
  run(g, 20, { at: YARD });
  const n = g.s.counters['knot/n'];
  assert.ok(n > 500);
  const beside: Vec3 = [COUNTER[0] + 1.6, COUNTER[1], COUNTER[2]];
  assert.ok(!said(hold(g, beside, 4, Button.crouch), 'knots/given'));
  assert.ok(g.s.counters['knot/n'] - n < 5, 'she goes on counting under their eyes');
  const before = g.s.pickups.length;
  // Within two metres the ammunition goes straight into his gun's reserve.
  const gift = hold(g, beside, 5, Button.crouch);
  assert.ok(said(gift, 'knots/given'));
  assert.equal(gift.filter((e) => e.type === 'supply' && e.player === 0 && e.reward === 'ammo' && e.amount > 0).length, 1);
  assert.equal(g.s.pickups.length, before);
  run(g, 45, { at: YARD });
  assert.ok(flat(her(), COUNTER) > 30, 'she stands there still');
  const h = start();
  run(h, 5, { at: YARD });
  arm(h);
  const gone = run(h, 15, { at: [COUNTER[0] + 5, COUNTER[1], COUNTER[2]] });
  assert.ok(!said(gone, 'knots/given') && flat(h.runtime.person('counter')!.position, COUNTER) > 20);
});
test('market 4: a place that is kept. He brushes the snow off it, and pours for whoever asks', () => {
  const g = start(), v = g.s.army.view;
  let nearest = Infinity;
  for (let k = 0; k < 42; k++) { run(g, 1, { at: YARD }); nearest = Math.min(nearest, flat(there(g, men(g, 'seat')[0]), SEAT)); }
  assert.ok(nearest < 0.95 && v.count > 0, `he never comes closer than ${nearest}`);
  assert.deepEqual(handed(g, () => assert.ok(said(run(g, 2, { at: [SEAT[0] - 0.2, SEAT[1], SEAT[2] + 1.7], look: SEAT, buttons: Button.use | Button.crouch }), 'seat/shared'))), { heal: [60], ammo: [], lies: 0 });
  assert.equal(up(g, 'seat'), 0);
  const h = start();
  run(h, 1, { at: YARD });
  arm(h);
  run(h, 3, { at: [SEAT[0] - 5, SEAT[1], SEAT[2]] });
  assert.ok(h.s.counters['seat/over'] !== undefined && h.s.props.find((q) => q.id === 'flask')!.active, 'it stays where it is');
  // He has run, and his flask is as good as before.
  assert.ok(said(run(h, 2, { at: [SEAT[0] - 0.2, SEAT[1], SEAT[2] + 1.7], look: SEAT, buttons: Button.use | Button.crouch }), 'seat/shared'), 'it is offered and gives nothing');
});
test('nobody is lost: whoever walks out of town hears it, and is back with the others after twenty seconds', () => {
  for (const far of [[40, 0, 636], [-180, 0, 860], [-190, 0, 540]] as Vec3[]) {
    const g = start(), p = g.s.players[0], y = g.world.groundHeight(far[0], far[2], 0);
    const early = run(g, 10, { at: [far[0], y, far[2]] });
    assert.ok(!said(early, 'moment/hauled'), 'ten seconds are a look round, not a stray');
    assert.ok(said(run(g, 14, { until: () => flat(p.position, YARD) < 60 }), 'moment/hauled') && flat(p.position, YARD) < 60, `still out there at ${p.position}`);
  }
  // A back yard with walls all round it, and nobody comes out of there.
  const h = start(), p = h.s.players[0];
  run(h, 1, { at: [-148, -27, 599] });
  assert.ok(said(run(h, 50, { until: () => flat(p.position, YARD) < 60 }), 'moment/hauled'), `still in there at ${p.position}`);
  // On the edge of the Square nobody is fetched.
  const g = start();
  assert.ok(!said(run(g, 30, { at: [-100, g.world.groundHeight(-100, 680, 0), 680] }), 'moment/hauled'));
});
for (const crew of [1, 4]) for (const [name, pace] of [['standing', 0], ['walking', 0.45], ['running', 1]] as const)
  test(`before the mast drops: ${crew} ${name} on the saloon roof without a cut`, () => {
    const g = start(crew);
    startAt(g, 'star');
    const people = g.s.players;
    // The bare roof on both sides of the deck. Look away until all four are up.
    const places: Vec3[] = [[-178.74, -16.89, 656.86], [-185.22, -16.89, 658.62], [-181, -16.89, 650], [-179, -16.89, 664]];
    const events = run(g, 1 / 30, { at: places, look: [-182, -30, 640] });
    let steps = 0, distance = 0;
    for (; steps < 25 * 30; steps++) {
      const before = people.map((p) => [...p.position]);
      people.forEach((p, k) => {
        const yaw = [-Math.PI / 2, Math.PI / 2, Math.PI, 0][(k + Math.floor(steps / 120)) % 4];
        g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: steps < 66 ? 0 : pace, yaw: steps < 66 ? 0 : yaw, pitch: 0, buttons: pace === 1 ? Button.sprint : 0, weaponSlot: 0 });
      });
      const tick = g.tick().events;
      events.push(...tick);
      for (const [i, p] of people.entries()) {
        const d = Math.hypot(...p.position.map((v, j) => v - before[i][j]));
        distance += d;
        assert.notEqual(p.stunt?.kind, 'hang', 'caught the upright mast from the roof');
        assert.ok(d < 0.7 && p.position[1] > -17.6, `${steps} player ${i}: ${before[i]} to ${p.position}`);
      }
      if (said(tick, 'mast/gable')) break;
    }
    if (pace) assert.ok(distance > 5, 'they actually crossed the roof');
    assert.ok(steps >= 20 * 30 && said(events, 'mast/gable'), `on roof for ${steps} ticks`);
    assert.ok(!said(events, 'moment/hauled') && !events.some((e) => e.type === 'brought' || e.type === 'moved'));
  });

test('all of them on the roof, and nobody looks up: it begins all the same, wherever on that roof they are', () => {
  for (const spots of [[WAIT, WAIT], [[-185.6, -16.9, 657.6], [-178, -16.9, 655]]] as Vec3[][]) {
    const g = start(2);
    startAt(g, 'star');
    // The boots, not the star.
    const up = run(g, 6, { at: spots, look: [-182, -30, 640], until: (e) => said(e, 'big/light') });
    assert.ok(said(up, 'big/light'), 'they stand on the roof and wait for nothing');
  }
  // One alone up there, with a friend down in the street, is told where to look: straight up.
  const h = start(2);
  startAt(h, 'star');
  run(h, 2, { at: [WAIT, FAR] });
  const to = h.s.objective!.target!;
  assert.ok(to[1] > WAIT[1] + 15 && flat(to, WAIT) < 1, `the arrow points at ${to}`);
});
test('her stairs are gone: nobody is sent up steps that are not there, not to her and not to the star', () => {
  const gone = (act: string, landing = false) => {
    const g = start();
    startAt(g, act);
    const hit = new Map<number, number[]>();
    for (const q of g.world.boxes) { const [x, y, z] = q.panel.center; if (landing ? q.panel.kind === 'floor' && x > -164 && x < -159 && z > 645 && z < 650 && y > -22.5 && y < -20.5 : q.panel.kind === 'stair' && x > -162.8 && x < -160 && z > 637 && z < 649 && y > -26.5 && y < -20) hit.set(q.b, [...(hit.get(q.b) ?? []), q.id]); }
    assert.ok(hit.size, 'which stairs?');
    for (const [building, panels] of hit) ctx(g).act({ collapse: building, panels });
    return g;
  };
  const inside: Vec3 = [-158, -25.9, 641], ladder = ladders.find((l) => l.id === 'mast')!.foot;
  // The steps, or only the floor they lead to.
  for (const landing of [false, true]) {
    const g = gone('star', landing);
    run(g, 2, { at: inside });
    assert.ok(flat(g.s.objective!.target!, ladder) < 1, `the star: the arrow points at ${g.s.objective!.target}`);
  }
  const h = gone('wire');
  run(h, 1, { at: inside });
  const to = h.s.objective!.target!;
  assert.ok(flat(to, HERS) < 9 && to[1] < -25, `her: the arrow points at ${to}`);
  // The same from the other end of the room, or one would go to and fro.
  run(h, 1, { at: [-157, -25.9, 654] });
  assert.ok(flat(h.s.objective!.target!, to) < 0.1);
});
/** They run south as soon as it lies, `late` seconds one after the other. Whoever is in `idle` never touches a key. */
function cross(crew: number, { idle = [] as number[], pace = 1 } = {}) {
  const g = start(crew), c = ctx(g), events: SimEvent[] = [], knees = new Set<string>();
  startAt(g, 'star');
  run(g, 60, { at: g.s.players.map((_, k): Vec3 => [WAIT[0] + k * 0.8 - 1, WAIT[1], WAIT[2] - k * 0.5]), until: (e) => said(e, 'dome/whistle') });
  let jump = 0, where = '';
  for (let n = 0; n < 60 * 30 && !passed(c); n++) {
    const t = (g.s.time - c.counters['mo/go']) / 30 - 2.6, was = g.s.players.map((p) => [...p.position]);
    g.s.players.forEach((p, k) => {
      const go = t > 6.3 + k * 0.4 && !idle.includes(k) && g.s.counters['mo/in'] === undefined, [x, , z] = p.position, to = z < 661.5 ? [FOOT[0], 663] : [FOOT[0] + (k % 2 ? 0.3 : -0.3), Math.min(z + 6, 731)];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: go ? pace : 0, yaw: Math.atan2(x - to[0], z - to[1]), pitch: 0, weaponSlot: 0, buttons: go && pace === 1 ? Button.sprint : 0 });
    });
    events.push(...g.tick().events);
    if (t > 6 && g.s.counters['ring'] === undefined) g.s.players.forEach((p, k) => { const d = Math.hypot(...p.position.map((v, i) => v - was[k][i])); if (d > jump) { jump = d; where = `${k} at ${t.toFixed(1)} s from ${was[k].map((v) => v.toFixed(1))} to ${p.position.map((v) => v.toFixed(1))}, ${p.stunt?.kind ?? p.stance}`; } if (p.floored) SINKS.forEach((s, i) => { if (t > s && t < s + 1.4) knees.add(`${k}/${i}`); }); });
  }
  return { g, c, events, jump, where, knees };
}
for (const [name, crew, how] of [['alone', 1, {}], ['four of them', 4, {}], ['four, and one who only looks', 4, { idle: [2] }], ['alone at a walk', 1, { pace: 0.45 }], ['alone, and he does nothing at all', 1, { idle: [0] }]] as const)
  test(`the mast, ${name}: into the dome in one movement, nobody set down anywhere, nobody hurt`, () => {
    const { g, c, events, jump, where, knees } = cross(crew, how as { idle?: number[]; pace?: number });
    assert.ok(passed(c), 'it ends');
    assert.equal(events.filter((e) => e.type === 'brought').length, 0, 'a black picture');
    assert.ok(!events.some((e) => e.type === 'playerHurt'), 'hurt');
    // The fastest a person moves in a tick is the slide. Anything longer is a cut.
    assert.ok(jump < 1.1, `somebody jumps ${jump.toFixed(2)} m in one tick: ${where}`);
    assert.ok(knees.size >= crew, `thrown onto their knees: ${[...knees].join(' ')}`);
    for (const p of g.s.players) assert.ok(p.health > 0 && p.position[1] < -21 && flat(p.position, HUNG) < 8, `player ${p.id} at ${p.position.map(Math.round)}`);
  });
test('the street under the mast: they look up, they run to both sides, and nobody walks there afterwards', () => {
  const g = start(), c = ctx(g), clock = () => (g.s.time - (c.counters['mo/go'] ?? Infinity)) / 30 - 2.6;
  startAt(g, 'star');
  run(g, 60, { at: WAIT, until: (e) => said(e, 'dome/whistle') });
  const men = () => slots(c, 'below').filter((i) => g.s.army.hp[i] > 0);
  const under = () => men().filter((i) => Math.abs(g.s.army.view.x[i] + 180.3) < 2.5).length;
  run(g, 1, { at: WAIT });
  const many = men().length;
  assert.ok(many >= 13, `${many} in the street`);
  while (clock() < 5.6) run(g, 0.1, { at: WAIT });
  assert.ok(men().length >= many - 1 && under() <= 2, `${men().length} there, ${under()} still under it as it strikes`);
  while (clock() < 9) run(g, 0.1, { at: WAIT });
  assert.equal(under(), 0, 'under it as the first length goes');
  assert.ok(men().length >= many - 3, `${many - men().length} of ${many} are dead or gone`);
});
test('the mast bends, and its lengths hold together until they tear', () => {
  const g = start(), course = g.world.course!, ids = [0, 1, 2, 3, 4, 5].map((k) => course.piece(k ? 'mast' + k : 'mast'));
  for (const i of ids) course.state.starts[i] = 1;
  const high = [] as number[];
  for (let t = 0; t < 18; t += 0.05) {
    const tick = 1 + t * 30, ends = ids.map((i) => { const { r, p } = course.poseAt(i, tick); return { a: p, b: p.map((v, n) => v + r[6 + n] * 10) }; });
    for (let k = 1; k < 6; k++) assert.ok(Math.hypot(...ends[k].a.map((v, n) => v - ends[k - 1].b[n])) < 0.12, `a gap of ${Math.hypot(...ends[k].a.map((v, n) => v - ends[k - 1].b[n])).toFixed(2)} m before length ${k} at ${t.toFixed(2)} s`);
    if (SINKS.some((s) => Math.abs(t - s - 0.45) < 0.026)) high.push(ends[3].a[1]);
  }
  // Three times lower.
  assert.ok(high[0] > high[1] + 0.8 && high[1] > high[2] + 0.8, high.map((v) => v.toFixed(2)).join());
  assert.equal(along(course, 1, [0, 0, 0]), -1);
});
