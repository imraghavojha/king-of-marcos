import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { poses } from '../../src/sim/roles.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { bearerOf, companyOf, FILES, DEEP, MEN, NARROWS } from '../../content/missions/07-high-water/bed.ts';
import { across, along, areas, inBed, BANK, bays, DAM, damZ, onPool, WAGON, wedges } from '../../content/missions/07-high-water/places.ts';
import { front } from '../../content/missions/07-high-water/dam.ts';
import { SKIN } from '../../content/missions/07-high-water/drum.ts';
import { first } from '../../content/missions/07-high-water/life.ts';
import { BUS, PILE, POST, SAW, TOW } from '../../content/missions/07-high-water/posts.ts';
import { onBank, pointer } from '../../content/missions/07-high-water/moment.ts';
import { PLACES } from '../../content/missions/07-high-water/marooned.ts';
import { CLOSES } from '../../content/missions/07-high-water/course.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { toWorld } from '../../src/shared/course.ts';
import { launch } from '../../src/sim/combat.ts';
import { looks } from '../fixtures/looks.ts';
import { thumb } from '../fixtures/thumb.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Mission 7 on the real ground, because its river is the mission. One test for each way it can be played, the wrong ones included.
const level = await levelFor('07-high-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1, seed = 5) => new Game({ seed, mission: '07-high-water', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const LAWN: Vec3 = [490, -41.2, 128], WEST: Vec3 = [440, -41.2, 90], FOOT: Vec3 = [464.2, -43.8, 47.4];
interface How { at?: Vec3 | (Vec3 | undefined)[]; buttons?: number; until?(e: SimEvent[]): boolean; mortal?: true }
/** Plays. Whoever has a place in `at` is held there. */
function run(g: Game, seconds: number, { at, buttons = 0, until, mortal }: How = {}) {
  const events: SimEvent[] = [], places = at && typeof at[0] === 'number' ? g.s.players.map((_, k) => [(at as Vec3)[0] + (k ? 0.5 * k : 0), (at as Vec3)[1], (at as Vec3)[2]] as Vec3) : ((at ?? []) as (Vec3 | undefined)[]);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const spot = places[k];
      if (spot) { p.position = [spot[0], g.world.groundHeight(spot[0], spot[2], spot[1] + 0.6), spot[2]]; p.velocity = [0, 0, 0]; }
      if (!mortal) p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...(buttons & Button.use ? looks(g, p) : { yaw: 0, pitch: 0 }), weaponSlot: 0, buttons: buttons & Button.use ? (buttons & ~Button.use) | thumb(g, k) : buttons });
    });
    events.push(...g.tick().events);
    if (until?.(events)) break;
  }
  return events;
}
/** Plays as somebody does who wants to live: runs where the arrow points. Those in `idle` never touch anything. */
function race(g: Game, seconds: number, { idle = [], jump, until }: { idle?: number[]; jump?: boolean; until?(e: SimEvent[]): boolean } = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const to = pointer(ctx(g)), big = g.runtime.big;
    g.s.players.forEach((p) => {
      const base = { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 };
      if (idle.includes(p.id)) g.input(p.id, base);
      else if (p.use === 'work') g.input(p.id, { ...base, ...looks(g, p), buttons: Button.use });
      else if (to && Math.hypot(to[0] - p.position[0], to[2] - p.position[2]) > 0.6 && big !== 'gives') g.input(p.id, { ...base, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), moveY: 1, buttons: Button.sprint | (jump && big === 'bridge' && i % 9 === 0 ? Button.jump : 0) });
      else g.input(p.id, base);
    });
    events.push(...g.tick().events);
    if (until?.(events)) break;
  }
  return events;
}
const act = (g: Game) => g.runtime.id;
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const line = (events: SimEvent[], text: string) => events.some((e) => e.type === 'line' && e.id.includes(text));
const steps = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'mission' && e.phase.startsWith('big/') ? [e.phase.slice(4)] : []));
const beside = (k: number): Vec3 => [wedges[k][0], -41.35, 44.6];
const under = (k: number): Vec3 => [wedges[k][0], -43.4, 46.6];
const living = (g: Game) => { let n = 0; for (let i = 0; i < MEN; i++) if (g.s.army.hp[i] > 0) n++; return n; };
const ALL = ['pin', 'gives', 'run', 'swept', 'bridge', 'lookback', 'over'];
const holdUse = (g: Game, at: Vec3 | (Vec3 | undefined)[], phase: string, seconds = 20) => run(g, seconds, { at, buttons: Button.use, until: (e) => said(e, phase) });
/** Up on the pile: once, not held, because a second press would be a second timber. */
const lift = (g: Game, at: Vec3 = [PILE[0], PILE[1], PILE[2]]) => { run(g, 0.3, { at }); const e = run(g, 0.1, { at, buttons: Button.use }); e.push(...run(g, 0.4, { at })); return e; };
/** At the wheel, straight away from the dam, until the chain gives or the time is up. `pace` in metres per second, or all it has. */
function tow(g: Game, seconds = 9, pace = Infinity, id = 0) {
  const v = g.s.vehicles.find((o) => o.tag === 'gate')!, p = g.s.players[id], events: SimEvent[] = [];
  p.position = [v.position[0], v.position[1], v.position[2] + 1.9]; p.velocity = [0, 0, 0];
  // One press with his eyes on it, and then he walks round to its door by himself (src/shared/boards.ts).
  for (let i = 0; i < 180 && p.vehicle === null; i++) { g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0] - v.position[0], p.position[2] - v.position[2]), pitch: 0, weaponSlot: 0, buttons: !p.boards && i % 6 < 2 ? Button.use : 0 }); g.tick(); }
  assert.equal(p.vehicle, v.id, 'not at the wheel');
  for (let i = 0; i < seconds * 30 && !said(events, 'tow/out'); i++) {
    g.s.players.forEach((q) => { if (q.id !== id) { q.position = [...LAWN]; q.velocity = [0, 0, 0]; } q.health = 100; });
    g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: Math.abs(v.speed) < pace ? 1 : 0, yaw: v.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  return events;
}
const leave = (g: Game, id = 0) => { for (let i = 0; i < 60 && g.s.players[id].vehicle !== null; i++) { g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: i % 8 < 2 ? Button.use : 0 }); g.tick(); } };
const drums = (g: Game) => holdUse(g, [SKIN[0], SKIN[1], SKIN[2] - 1], 'drum/turns', 32);
const ready = new Map<number, ReturnType<Game['save']>>();
/** All three out, each its own way, and the drum beaten. Played once for each number of players. */
function toPin(players = 1) {
  const g = start(players);
  if (!ready.has(players)) {
    holdUse(g, beside(SAW), 'wedge0');
    lift(g);
    holdUse(g, beside(POST), 'wedge2');
    tow(g);
    leave(g);
    run(g, 0.2, { at: LAWN });
    assert.equal(act(g), 'drum');
    drums(g);
    run(g, 0.2, { at: LAWN });
    ready.set(players, structuredClone(g.save()));
  } else g.restore(structuredClone(ready.get(players)!));
  assert.equal(act(g), 'water');
  return g;
}
/** In front of the pin, with the moment begun. */
function toMoment(players = 1) {
  const g = toPin(players);
  assert.ok(said(run(g, 14, { at: FOOT, until: (e) => said(e, 'big/pin') }), 'big/pin'), 'it did not begin');
  return g;
}
/** The wave and its bridge are over: from here on the park is a lake, see water-lake.test.ts. */
const finished = (e: SimEvent[]) => said(e, 'tide');

// ---- The ground, and the men in it
test('everybody has a place to stand, and the bed is full of men', () => {
  const g = start();
  assert.deepEqual(problems(g), []);
  assert.equal(living(g), MEN);
  run(g, 20);
  assert.equal(living(g), MEN);
  const v = g.s.army.view;
  for (let i = 0; i < MEN; i++) assert.equal(companyOf(bearerOf(companyOf(i))), companyOf(i));
  assert.equal(new Set(Array.from({ length: MEN }, (_, i) => i).filter((i) => v.unit[i] === v.unit[bearerOf(0)])).size, MEN / (FILES * DEEP), 'one cloth for each company');
});
test('a death among them runs through the files, and the hole closes', () => {
  const g = start();
  run(g, 16);
  const v = g.s.army.view, i = 24 * FILES + 3, near = Array.from({ length: MEN }, (_, k) => k).filter((k) => k !== i && Math.hypot(v.x[k] - v.x[i], v.z[k] - v.z[i]) < 2.2), was = near.map((k) => [v.x[k], v.z[k]]), at = [v.x[i], v.z[i]];
  // Something small that goes off at his feet.
  launch(g, 'grenade', [at[0], v.y[i] + 5, at[1]], [0, -60, 0], false, 400, 0, 'grenade', 1.6);
  let far = 0;
  const events: SimEvent[] = [];
  for (let t = 0; t < 45; t++) { events.push(...run(g, 1 / 30)); far = Math.max(far, ...near.map((k, n) => Math.hypot(v.x[k] - was[n][0], v.z[k] - was[n][1]))); }
  assert.ok(events.some((e) => e.type === 'soldierDeath'), 'nobody fell');
  assert.ok(far > 0.2, `nobody moved, ${far.toFixed(2)} m`);
  run(g, 8);
  const back = near.filter((k, n) => g.s.army.hp[k] > 0 && v.pose[k] && Math.hypot(v.x[k] - was[n][0], v.z[k] - was[n][1]) < 0.3).length;
  assert.ok(back >= near.length * 0.6, `${back} of ${near.length} stand where they stood`);
});
test('without its cloth a company runs, and only that one', () => {
  const g = start(), { hp, fleeX, view: v } = g.s.army;
  run(g, 16);
  hp[bearerOf(4)] = 0;
  const events = run(g, 9);
  assert.ok(said(events, 'bed/breaks'));
  const ran = (k: number) => Array.from({ length: FILES * DEEP }, (_, i) => k * FILES * DEEP + i).filter((i) => hp[i] > 0 && fleeX[i] > 0).length;
  assert.ok(ran(4) > 18, `${ran(4)} of thirty ran`);
  for (const k of [0, 1, 2, 3, 5, 6, 7, 8, 9]) assert.equal(ran(k), 0, `company ${k} ran as well`);
  // They end up where the walls are close together, and one now and then gets out.
  run(g, 45);
  let there = 0, out = 0;
  for (let i = 4 * FILES * DEEP; i < 5 * FILES * DEEP; i++) { if (hp[i] <= 0 || v.pose[i] === 7 || !v.pose[i]) { out++; continue; } if (fleeX[i] > NARROWS[0] - 2) there++; }
  assert.ok(there > 12, `${there} at the walls, ${out} out`);
});

// ---- Ways to the last pin
const quiet = (g: Game) => !g.s.counters['life/watch/over'] && !g.s.counters['life/gang/over'];
test('the three pins, in every order: a leak, the drum stops, the wall groans, and the dam stands', () => {
  for (const order of [[SAW, POST, TOW], [TOW, POST, SAW], [POST, TOW, SAW]]) {
    const g = start(), told: string[] = [];
    for (const k of order) {
      if (k === TOW) { told.push(...tow(g).flatMap((e) => (e.type === 'mission' ? [e.phase] : []))); leave(g); }
      else { if (k === POST) lift(g); told.push(...holdUse(g, beside(k), 'wedge' + k).flatMap((e) => (e.type === 'mission' ? [e.phase] : []))); }
      told.push('|', ...run(g, 0.2, { at: LAWN }).flatMap((e) => (e.type === 'mission' ? [e.phase] : [])));
    }
    const name = order.join(), at = (cue: string) => told.indexOf(cue), out = order.map((k) => at('dam/jet' + k));
    assert.ok(out.every((n) => n >= 0) && out[0] < out[1] && out[1] < out[2], name + ' ' + told.join(' '));
    assert.ok(at('drum/stops') >= out[1] - 2 && at('drum/stops') < out[2], name + ': the drum');
    assert.ok(at('dam/groan') > out[1], name + ': the wall');
    assert.equal(act(g), 'drum', name);
  }
});
test('the saw: low and still nobody sees him, sawing under the lamp he does', () => {
  // Under the crown for two rounds of the man with the lamp. Only the buttons differ.
  const under = (crouch: boolean, saws: boolean) => { const g = start(); const e = run(g, 60, { at: [wedges[SAW][0], -43.2, 46.6], buttons: (crouch ? Button.crouch : 0) | (saws ? Button.use : 0), until: (e) => said(e, 'watch/calls') || said(e, 'wedge0') }); return { g, e }; };
  const still = under(true, false);
  assert.ok(said(still.e, 'watch/leans') && !said(still.e, 'watch/calls') && quiet(still.g));
  assert.ok(said(under(false, false).e, 'watch/calls'));
});
test('the post: a timber on the shoulder is a pass, and whoever has none is a stranger', () => {
  const g = start(), gang = first('gang'), { hp, view: v } = g.s.army;
  run(g, 2, { at: LAWN });
  assert.ok(said(lift(g), 'plank/up/0'));
  // Among them, for as long as he likes, and with their help in half the time.
  const e = run(g, 6, { at: beside(POST) });
  assert.ok(said(e, 'post/hold') && quiet(g) && !e.some((o) => o.type === 'playerHurt'));
  const from = g.s.time;
  assert.ok(said(holdUse(g, beside(POST), 'wedge2'), 'wedge2'));
  assert.ok((g.s.time - from) / 30 < 7.5, `${(g.s.time - from) / 30} s`);
  assert.ok([0, 1, 2].every((k) => hp[gang + k] > 0));
  const h = start();
  run(h, 1, { at: LAWN });
  holdUse(h, beside(POST), 'wedge2', 3);
  assert.ok(h.s.counters['life/gang/over'] !== undefined, 'three men looked on');
  assert.ok(v.count > 0);
});
test('the post: a shot, and it is only a piece of wood', () => {
  const g = start();
  lift(g);
  run(g, 1, { at: beside(POST), buttons: Button.fire });
  assert.ok(g.s.counters['plank/0'] === undefined);
});
test('the bus: whoever creeps is held, whoever drives has it', () => {
  const g = start(), bus = g.s.vehicles.find((o) => o.tag === 'gate')!, held = tow(g, 14, 2);
  assert.ok(said(held, 'tow/taut') && !said(held, 'tow/out') && g.runtime.prop('wedge1')?.active);
  assert.ok(Math.hypot(bus.position[0] - wedges[TOW][0], bus.position[2] - wedges[TOW][2]) < Math.hypot(BUS.at[0] - wedges[TOW][0], BUS.at[2] - wedges[TOW][2]) + 6.5, 'the chain is made of rubber');
  const h = start(), events = tow(h);
  assert.ok(said(events, 'tow/out') && said(events, 'dam/jet1') && !h.runtime.prop('wedge1')?.active);
  // No bus any more. Then it is half a minute by hand.
  const w = start();
  run(w, 1, { at: beside(TOW) });
  w.s.vehicles.find((o) => o.tag === 'gate')!.health = 0;
  assert.ok(said(holdUse(w, beside(TOW), 'wedge1', 34), 'wedge1'));
});
test('the drum: nobody beats it before the wall stands, and once they have heard enough he may leave', () => {
  const early = start(), g = start(), at: Vec3 = [SKIN[0], SKIN[1], SKIN[2] - 1];
  run(early, 1, { at: LAWN });
  assert.ok(!said(run(early, 20, { at, buttons: Button.use }), 'bigDrum'), 'too early');
  for (const k of [0, 1, 2]) { g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'wedge' + k)); run(g, 0.2, { at: LAWN }); }
  // Until they lean on it. Then he is interrupted for so long that they come back, and gives them the rest.
  run(g, 25, { at: LAWN });
  const beat = (seconds: number) => run(g, seconds, { at, buttons: Button.use });
  assert.ok(!said(beat(3.5), 'drum/turns'));
  assert.equal(act(g), 'drum');
  run(g, 60, { at: LAWN });
  assert.ok(!said(beat(4.4), 'drum/turns'), 'there is no room yet');
  assert.ok(said(run(g, 25, { at: LAWN, until: (e) => said(e, 'drum/turns') }), 'drum/turns'), 'he had to stay');
});
test('the drum: they come past him on both sides, and nobody touches him', () => {
  const g = start();
  for (const k of [0, 1, 2]) { g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'wedge' + k)); run(g, 0.2, { at: LAWN }); }
  run(g, 25, { at: LAWN });
  const { fleeX, hp } = g.s.army, close = () => { let n = 0; for (let i = 0; i < MEN; i++) if (hp[i] > 0 && Math.hypot(g.s.army.view.x[i] - FOOT[0], g.s.army.view.z[i] - FOOT[2]) < 14) n++; return n; }, before = close();
  assert.ok(before > 25, `${before} men lean on it`);
  assert.ok(fleeX.length > MEN);
  // Only those with the drum in their legs. The sergeant who comes for him is another matter.
  const e = run(g, 32, { at: [SKIN[0], SKIN[1], SKIN[2] - 1], buttons: Button.use, until: (e) => { for (let i = MEN; i < hp.length; i++) hp[i] = 0; return said(e, 'drum/turns'); } });
  assert.ok(said(e, 'drum/turns'));
  assert.ok(close() < 6, `${close()} are still there`);
  assert.ok(e.filter((o) => o.type === 'playerHurt').length < 3, `hurt ${e.filter((o) => o.type === 'playerHurt').length} times`);
  // Let go in the middle of it, and they are back.
  const h = start();
  for (const k of [0, 1, 2]) { h.runtime.activate(h.mission.props!.findIndex((p) => p.id === 'wedge' + k)); run(h, 0.2, { at: LAWN }); }
  run(h, 25, { at: LAWN });
  run(h, 5, { at: [SKIN[0], SKIN[1], SKIN[2] - 1], buttons: Button.use });
  run(h, 20, { at: LAWN });
  assert.equal(act(h), 'drum');
});
test('all three out, and the dam stands until somebody pulls the pin', () => {
  const g = toPin();
  assert.ok(!said(run(g, 40, { at: LAWN }), 'dam/breaks'), 'it went while nobody was there');
  assert.ok(!g.runtime.prop('pin')?.active);
});
test('from the mud as well as from the crown', () => {
  const g = start();
  assert.ok(said(holdUse(g, under(SAW), 'wedge0'), 'wedge0'));
  assert.ok(said(holdUse(g, under(POST), 'wedge2'), 'wedge2'));
});
test('one stick, one pin, and never the last one before its time', () => {
  const g = start(), bang = () => { launch(g, 'grenade', [464.2, -41.6, 46.6], [0, -30, 0], false, 400, 0, 'dynamite', 6); run(g, 5, { at: LAWN }); }, count = () => [0, 1, 2].filter((k) => !g.runtime.prop('wedge' + k)?.active).length;
  run(g, 1, { at: [464, -41.35, 44.6] });
  assert.equal(act(g), 'dam');
  bang();
  assert.equal(count(), 1);
  assert.ok(living(g) > MEN * 0.9);
  bang();
  assert.equal(count(), 2);
  bang();
  assert.equal(act(g), 'drum');
  bang();
  assert.ok(!said(run(g, 10, { at: LAWN }), 'dam/breaks'));
  // In front of it, it does the same as a hand.
  const h = toMoment();
  launch(h, 'grenade', [464.2, -41.6, 46.6], [0, -30, 0], false, 400, 0, 'dynamite', 4);
  assert.ok(said(run(h, 3), 'big/gives'));
});
test('no bullet takes out a wedge, not even one from the hunting rifle', () => {
  const g = start(), [x, y] = bays[2], at: Vec3 = [x, -43.8, 56];
  const p = g.s.players[0], eye = g.world.groundHeight(at[0], at[2], at[1] + 0.6) + 1.6, slot = g.s.kit[0].guns.indexOf('huntingRifle');
  assert.ok(slot >= 0);
  let shots = 0, hits = 0;
  for (let t = 0; t < 240; t++) {
    p.position = [at[0], eye - 1.6, at[2]];
    p.velocity = [0, 0, 0];
    p.health = 100;
    p.ammo = Math.max(p.ammo, 1);
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: Math.atan2(y - eye, at[2] - damZ), weaponSlot: slot, buttons: t % 40 < 2 ? Button.fire : Button.aim });
    const { events } = g.tick();
    shots += events.filter((e) => e.type === 'shot').length;
    hits += events.filter((e) => e.type === 'impact' && e.energy > 120 && Math.abs(e.position[2] - damZ) < 1.5).length;
  }
  assert.ok(hits >= 3, `${shots} shots, ${hits} of them into the dam`);
  assert.equal([0, 1].filter((k) => g.runtime.used('wedge' + k)).length, 0, `after ${shots} shots`);
});
test('left alone with one wedge out, the crew drives it back in', () => {
  const g = start();
  holdUse(g, beside(SAW), 'wedge0');
  g.runtime.act({ spawn: { unit: 'engineer', at: areas.crown.center, group: 'crew', pose: 'work', fixed: true } });
  assert.ok(said(run(g, 46, { at: LAWN }), 'dam/mended0'));
  assert.ok(g.runtime.prop('wedge0')?.active);
  assert.ok(said(run(g, 10, { at: beside(SAW), buttons: Button.use }), 'dam/jet0'), 'and it can be taken out again');
});
test('whoever begins at the pin has skipped nothing', () => {
  const g = start();
  startAt(g, 'water');
  run(g, 0.5);
  assert.equal(act(g), 'water');
  assert.ok([0, 1, 2].every((k) => g.runtime.used('wedge' + k)));
  assert.equal(living(g), MEN);
});

// ---- Groups with an idea
/** The one that stands, if there is one: the director may have others of the same plan asleep round a corner. */
const bandOf = (g: Game, plan: string) => { const of = g.s.bands.filter((b) => b.plan === plan); return of.find((b) => b.formed) ?? of[0]; };
const alive = (g: Game, slots: number[], unit: string) => slots.filter((i) => g.s.army.hp[i] > 0 && UNITS[g.s.army.view.unit[i]] === unit);
/** Two are out, the crew is on its way, and the player looks on from the lawn. */
function toCrew(seed = 5) {
  const g = start(1, seed);
  holdUse(g, beside(SAW), 'wedge0');
  lift(g);
  holdUse(g, beside(POST), 'wedge2');
  run(g, 90, { at: [480, -41.2, 70], until: () => !!bandOf(g, 'wedge')?.formed });
  assert.ok(bandOf(g, 'wedge')?.formed, 'no crew came');
  return g;
}
test('a repair crew puts the wedge back in', () => {
  const g = toCrew(), events = run(g, 60, { at: [480, -41.2, 70], until: (e) => said(e, 'dam/mended0') });
  assert.ok(said(events, 'band/wedge/drive') && said(events, 'dam/mended0'));
  assert.ok(g.runtime.prop('wedge0')?.active);
});
test('without its hammers the crew is only some men', () => {
  const g = toCrew(), { slots } = bandOf(g, 'wedge')!;
  for (const i of slots) if (UNITS[g.s.army.view.unit[i]] === 'engineer') g.s.army.hp[i] = 0;
  const events = run(g, 25, { at: [480, -41.2, 70] });
  assert.ok(said(events, 'band/wedge/broken') && !said(events, 'dam/mended0'));
});
test('nobody hammers with a stranger beside him', () => {
  const g = toCrew(), { slots } = bandOf(g, 'wedge')!, v = g.s.army.view;
  run(g, 60, { at: [480, -41.2, 70], until: (e) => said(e, 'band/wedge/drive') });
  let mended = false;
  // Beside whichever of them is nearest to the hole, for longer than the work takes.
  for (let n = 0; n < 130; n++) {
    const man = alive(g, slots, 'engineer').sort((a, b) => Math.hypot(v.x[a] - wedges[0][0], v.z[a] - damZ) - Math.hypot(v.x[b] - wedges[0][0], v.z[b] - damZ))[0];
    mended ||= said(run(g, 0.1, { at: [v.x[man] + 0.9, v.y[man], v.z[man]] }), 'dam/mended0');
  }
  assert.ok(!mended, 'he drove it in all the same');
});
test('a group goes on as before after a save', () => {
  const g = toCrew();
  run(g, 3, { at: [480, -41.2, 70] });
  const again = start();
  again.restore(structuredClone(g.save()));
  // Long enough for the first pin to be back in: they come on foot from the far end, and have it in after 44 s to 46 s (measured, 31 December).
  const names = (e: SimEvent[]) => e.flatMap((q) => (q.type === 'mission' && /^band|^dam/.test(q.phase) ? [q.phase] : []));
  const [a, b] = [g, again].map((q) => names(run(q, 55, { at: [480, -41.2, 70] })));
  assert.ok(a.includes('dam/mended0'));
  assert.deepEqual(b, a);
});
test('the crew sets out with the first jet, from where nobody looks', () => {
  for (const [players, yaw] of [[1, 0], [1, Math.PI / 2], [4, 0]] as const) {
    const g = start(players);
    holdUse(g, beside(SAW), 'wedge0');
    for (const p of g.s.players) p.yaw = yaw;
    let far = Infinity, turned = Infinity;
    const at = beside(SAW), t = g.s.time;
    for (let i = 0; i < 300 && !bandOf(g, 'wedge'); i++) {
      for (const p of g.s.players) { p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); }
      g.tick();
    }
    const b = bandOf(g, 'wedge'), v = g.s.army.view;
    assert.ok(b && g.s.time - t < 6 * 30, `${players}: nobody came`);
    for (const i of b.slots) {
      const dx = v.x[i] - at[0], dz = v.z[i] - at[2], d = Math.hypot(dx, dz);
      far = Math.min(far, d);
      turned = Math.min(turned, Math.acos((-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d));
    }
    assert.ok(far > 26, `${players}: ${far.toFixed(0)} m away`);
    assert.ok(turned > 1.3, `${players}: ${((turned * 180) / Math.PI).toFixed(0)} degrees beside where he looks`);
  }
});
test('one that is half out is closed as well, once nobody stands at it', () => {
  const g = toCrew();
  // They have one hole less to see to, and half of the third is work somebody has done and left.
  // On the crown behind it. Until 31 December this said 45.2, in the brace itself: since it has a body that is a place on top of it, where nobody gets a hand on it.
  run(g, 4, { at: [wedges[1][0], -41.35, 44.1], buttons: Button.use });
  const half = g.runtime.work('wedge1');
  assert.ok(half > 0.15 && g.runtime.prop('wedge1')?.active, String(half));
  const events = run(g, 150, { at: LAWN, until: (e) => said(e, 'dam/mended1') });
  assert.ok(said(events, 'dam/mended0') && said(events, 'dam/mended1'));
  assert.equal(g.runtime.work('wedge1'), 0);
});
test('whoever lets them hammer has his hands free: all three are out in the end, and nobody was shot at the dam', () => {
  const g = start(), order = [SAW, POST, SAW, POST, SAW, POST];
  const deaths: string[] = [], tick = g.tick.bind(g);
  g.tick = () => { const frame = tick(); for (const e of frame.events) if (e.type === 'soldierDeath') deaths.push(e.cause); return frame; };
  let mended = 0;
  for (const k of order) {
    if (g.runtime.used('wedge' + k) && !g.runtime.prop('wedge' + k)?.active) continue;
    if (k === POST) lift(g);
    mended += holdUse(g, beside(k), 'wedge' + k, 30).filter((e) => e.type === 'mission' && e.phase.startsWith('dam/mended')).length;
  }
  tow(g);
  run(g, 1, { at: LAWN });
  for (const k of [SAW, POST]) if (g.runtime.prop('wedge' + k)?.active) { if (k === POST) lift(g); holdUse(g, beside(k), 'wedge' + k, 30); }
  assert.equal(act(g), 'drum', `${mended} times back in`);
  // The two at the post run after the bus and over the edge of the crown, and one of them lands in front of the jets, in iron. That is the river (dam.ts), and no shot. It is that one and no more.
  assert.deepEqual(deaths.filter((cause) => cause !== 'fall'), []);
  assert.ok(deaths.length <= 1, `${deaths.length} of them went into the river`);
});
test('whoever carries a timber is one of them, also to those with the hammers', () => {
  // The same place twice, 2.4 m from the nearest of them. Without a timber it hurts.
  const [stranger, friend] = [false, true].map((timber) => {
    const g = toCrew(), { slots } = bandOf(g, 'wedge')!, v = g.s.army.view, p = g.s.players[0];
    for (let i = 0; i < g.s.army.view.count; i++) if (!slots.includes(i) && i >= MEN) g.s.army.hp[i] = 0;
    if (timber) lift(g);
    let hurt = 0, at: Vec3 | undefined;
    for (let n = 0; n < 40; n++) {
      const man = alive(g, slots, 'manAtArms')[0];
      p.health = 100;
      // The guards now circle while they wait. Once one draws back, stand
      // where he aimed instead of moving out of reach with every step.
      if (!at || !g.s.army.wind[man]) at = [v.x[man] + 2, v.y[man], v.z[man] + 1.3];
      hurt += run(g, 0.3, { at, mortal: true }).length && p.health < 100 ? 1 : 0;
    }
    assert.equal(g.s.counters['plank/0'] !== undefined, timber);
    return hurt;
  });
  assert.ok(stranger > 0, 'they let a stranger be');
  assert.equal(friend, 0);
});
test('crossbows keep to their bank, shoot in volleys, and stop when the shield is down', () => {
  const g = start();
  startAt(g, 'bed');
  const at: Vec3 = [481, -41.4, 100];
  // Those who stood there. The director may send others with the same plan.
  const { army } = g.s, there = () => g.s.bands.find((o) => o.plan === 'bank' && o.slots.some((i) => army.groups[army.group[i]] === 'boltsWest'));
  run(g, 40, { at, until: () => !!there()?.formed });
  const b = there()!, v = army.view;
  assert.ok(b?.formed, 'they never formed');
  const events = run(g, 16, { at });
  assert.ok(said(events, 'band/bank/volley'));
  for (const i of b.slots) if (g.s.army.hp[i] > 0) assert.ok(v.x[i] < 468, `one of them is at ${v.x[i].toFixed(0)}, ${v.z[i].toFixed(0)}`);
  for (const i of alive(g, b.slots, 'pavise')) g.s.army.hp[i] = 0;
  assert.ok(said(run(g, 1, { at }), 'band/bank/broken'));
});
test('a company behind its cloth runs without it', () => {
  const g = start();
  startAt(g, 'bed');
  const at: Vec3 = [480, -41.3, 118];
  for (let i = 0; i < 50 && !bandOf(g, 'cloth')?.formed; i++) { run(g, 1, { at, buttons: i % 2 ? Button.fire : 0 }); }
  const b = bandOf(g, 'cloth');
  assert.ok(b?.formed, 'nobody came up the stairs');
  for (const i of alive(g, b.slots, 'bearer')) g.s.army.hp[i] = 0;
  assert.ok(said(run(g, 1, { at }), 'band/cloth/broken'));
});

// ---- The big moment
test('pulled, run, taken, thrown on the bridge, over it, and quiet', () => {
  const g = toMoment(), events = race(g, 110, { until: finished });
  assert.deepEqual(steps(events), ALL.slice(1));
  assert.ok(finished(events));
  for (const cue of ['pin/out', 'dam/breaks', 'mast/falls', 'bridge/struck', 'wave/after']) assert.ok(said(events, cue), cue);
  assert.ok(events.filter((e) => e.type === 'mission' && e.phase === 'dam/breaks').length === 1);
  assert.ok(living(g) < 30, `${living(g)} of them are still alive`);
  assert.ok(g.s.players[0].health > 0);
});
test('the reversal: the wave they made is the one that takes them, and the player with them', () => {
  const g = toMoment();
  const ever = new Set<number>();
  let ahead = 0, riders = 0;
  race(g, 60, { until: () => {
    const v = g.s.army.view, p = g.s.players[0], me = along(p.position[0], p.position[2]).s;
    if (g.runtime.big === 'run') { let a = 0; for (let i = 0; i < MEN; i++) if (g.s.army.hp[i] > 0 && g.s.army.fleeX[i]) { ever.add(i); if (g.s.army.fleeX[i] > me && g.s.army.fleeX[i] < me + 25) a++; } ahead = Math.max(ahead, a); }
    if (p.stunt?.kind === 'borne' && me < 150) { let n = 0; for (let i = 0; i < MEN; i++) if (g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 20) n++; riders = Math.max(riders, n); }
    return g.runtime.big === 'bridge';
  } });
  assert.ok(ever.size > 250, `only ${ever.size} ran`);
  assert.ok(ahead > 30, `only ${ahead} ran in front of him`);
  assert.ok(riders > 15, `only ${riders} swam with him`);
});
test('nobody runs or swims inside somebody else', () => {
  const g = toMoment(), v = g.s.army.view, long = new Map<number, number>();
  let worst = 0;
  race(g, 60, { until: () => {
    if (g.s.time % 10 || (g.runtime.big !== 'run' && g.runtime.big !== 'swept')) return g.runtime.big === 'bridge';
    for (let i = 0; i < MEN; i++) for (let j = i + 1; j < MEN; j++) {
      const key = i * MEN + j;
      if (g.s.army.hp[i] > 0 && g.s.army.hp[j] > 0 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.22 && Math.abs(v.y[i] - v.y[j]) < 0.5) { const n = (long.get(key) ?? 0) + 1; long.set(key, n); worst = Math.max(worst, n); } else long.delete(key);
    }
    return false;
  } });
  assert.ok(worst < 10, `two of them share a place for ${(worst / 3).toFixed(1)} s`);
});
// Changed on 1 January with the design: the last pin no longer comes out by itself after 24 seconds, it wants a hand (9a45bc0a3, water-decisions.test.ts). So he pulls it, and then he never moves again.
test('whoever pulls the pin and never moves again gets there as well', () => {
  const g = toMoment();
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'pin'));
  const events = race(g, 120, { idle: [0], until: finished });
  assert.deepEqual(steps(events), ALL.slice(1));
  assert.ok(finished(events) && g.s.players[0].health > 0);
});
test('it takes somebody on the bank as well, and nobody stays on the road', () => {
  const g = toMoment();
  race(g, 40, { until: () => g.runtime.big === 'run' });
  // Out of the bed, on the west lawn, as far as he could have got.
  g.s.players[0].position = [454.5, -41.4, 66];
  assert.ok(said(race(g, 20, { idle: [0], until: () => g.s.players[0].stunt?.kind === 'borne' }), 'big/swept'));
  const h = toMoment();
  race(h, 40, { until: () => h.runtime.big === 'run' });
  h.s.players[0].position = [464, -40.4, 36];
  const events = race(h, 8, { idle: [0] });
  assert.ok(events.some((e) => e.type === 'brought') || h.s.players[0].stunt?.kind === 'borne');
});
test('the front stays behind whoever runs, and nobody wins the race', () => {
  const g = toMoment();
  let gap = Infinity, climbs = Infinity, best = 0;
  const events = race(g, 50, { until: () => { const p = g.s.players[0], { s } = along(p.position[0], p.position[2]); if (g.runtime.big === 'run' && !p.stunt) { const behind = s - front(ctx(g)); if (s > WAGON - 3 && s < WAGON) climbs = Math.min(climbs, behind); else gap = Math.min(gap, behind); } if (g.runtime.big === 'run') best = Math.max(best, s); return g.runtime.big === 'swept'; } });
  assert.ok(said(events, 'big/swept'));
  assert.ok(gap > 6, `it was ${gap.toFixed(1)} m behind him`);
  // The wagon lies across his way. For a second and a half he pushes along it, and the river does not wait: 4.7 m, measured on 31 December.
  assert.ok(climbs > 4, `at the wagon it was ${climbs.toFixed(1)} m behind him`);
  assert.ok(best > WAGON + 10 && best < 140, `caught at ${best.toFixed(0)} m`);
});
test('it comes near while he runs, and rolls on ahead of him once it has him: he is never inside it', () => {
  const g = toMoment();
  let least = Infinity, ahead = Infinity, taken = -1;
  race(g, 60, { until: () => {
    const p = g.s.players[0], gap = front(ctx(g)) - along(p.position[0], p.position[2]).s;
    if (g.runtime.big === 'run' && !p.stunt) least = Math.min(least, -gap);
    if (p.stunt?.kind === 'borne') { if (taken < 0) taken = g.s.time; if (g.s.time - taken > 60) ahead = Math.min(ahead, gap); }
    return g.runtime.big === 'bridge';
  } });
  assert.ok(least < 10.5, `never nearer than ${least.toFixed(1)} m: a noise, not a wall`);
  assert.ok(ahead > 12, `only ${ahead.toFixed(1)} m ahead of him: he swims inside it`);
});
test('those who were quicker than the river stay where they are, and the look back shows them', () => {
  const g = toMoment(), up = () => { const a = g.s.army, n = a.groups.indexOf('marooned'); return Array.from({ length: a.view.count }, (_, i) => i).filter((i) => n >= 0 && a.group[i] === n && a.hp[i] > 0); };
  race(g, 90, { until: () => g.runtime.big === 'lookback' });
  assert.equal(g.runtime.big, 'lookback');
  const men = up(), v = g.s.army.view;
  assert.equal(men.length, PLACES.length);
  men.forEach((i, k) => {
    const { at: [x, y, z], roof } = PLACES[k];
    const height = roof ? g.world.groundHeight(Math.fround(x), Math.fround(z), y + 0.4) : y;
    assert.ok(Math.hypot(v.x[i] - x, v.y[i] - height, v.z[i] - z) < 0.05, `man ${k} has left his place`);
  });
});
for (const when of ['intact', 'before', 'after'] as const) test(`the shed levy keeps real support, roof broken ${when}`, () => {
  const g = start(4, 2), a = g.s.army, v = a.view, w = g.world;
  const [x, y, z] = PLACES.find((p) => p.roof)!.at;
  const top = () => w.groundHeight(Math.fround(x), Math.fround(z), y + 0.4);
  const roof = top();
  const breakRoof = () => {
    w.collapse(g, 7384, [43]);
    assert.ok(top() < roof - 0.42, 'the test must actually remove the supporting roof');
  };
  if (when === 'before') breakRoof();
  startAt(g, 'water');
  // All four at the pin, beyond the 60 m exclusion for spawning the stranded group.
  run(g, 1, { at: FOOT });
  assert.ok(g.s.counters['marooned/up'] !== undefined);
  const i = Array.from({ length: v.count }, (_, j) => j).find((j) => a.groups[a.group[j]] === 'marooned' && Math.hypot(v.x[j] - x, v.z[j] - z) < 3);
  assert.ok(i !== undefined && a.hp[i] > 0);
  const support = () => w.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
  assert.ok(Math.abs(v.y[i] - support()) < 0.02);
  if (when === 'after') {
    breakRoof();
    run(g, 1 / 30);
    assert.ok(a.thrown[i] && v.y[i] > support(), 'the fall must take time');
    // Check the landing itself. Once he flees, runFrom divides each step into
    // four ticks. Check support at every footfall, including the last step.
    let landed = false;
    for (let n = 0; n < 63; n++) {
      const [X, Y, Z] = [v.x[i], v.y[i], v.z[i]];
      run(g, 1 / 30);
      assert.ok(Math.hypot(X - v.x[i], Y - v.y[i], Z - v.z[i]) < 0.6, 'no jump during the fall or escape');
      if (!landed) {
        assert.ok(v.y[i] <= Y && v.y[i] >= support() - 0.02, 'he falls to the surviving surface');
        landed = v.y[i] < roof - 0.42 && Math.abs(v.y[i] - support()) < 0.02;
      }
      if (landed) {
        assert.ok(v.y[i] < roof - 0.42, 'he never returns to the missing roof');
        if (!a.coast[i]) assert.ok(Math.abs(v.y[i] - support()) < 0.02, 'his feet land on a solid surface');
      }
      if (n >= 59 && !a.coast[i]) break;
    }
    assert.ok(landed && !a.coast[i], 'he landed and finished his step');
  }
  g.s.counters['lake/over'] = g.s.time;
  for (let n = 0; n < 120; n++) {
    const [X, Y, Z] = [v.x[i], v.y[i], v.z[i]];
    run(g, 1 / 30);
    assert.ok(Math.hypot(X - v.x[i], Y - v.y[i], Z - v.z[i]) < 0.6, 'no jump on release');
    assert.ok(v.y[i] >= support() - 0.4, 'no descent through a solid roof');
  }
  assert.notEqual(v.pose[i], poses.indexOf('guard'), 'the mission releases him to the army');
});
test('off the bridge and into the river: somebody has him by the collar', () => {
  const g = toMoment();
  race(g, 80, { until: () => g.runtime.big === 'bridge' });
  run(g, 1);
  // Short of the ramp.
  const p = g.s.players[0], at = across(6.9, -42.4, 0);
  p.position = at; p.velocity = [0, -2, 0]; delete p.stunt; p.stance = 'air';
  const events = race(g, 12, { idle: [0], until: () => onBank(p) });
  assert.ok(events.some((e) => e.type === 'stunt' && e.kind === 'hang'), 'he did not catch the end of it');
  assert.ok(said(events, 'hand/ramp') && line(events, 'got you'), 'nobody took his hand');
  // And in the middle of the pool, where no hand reaches.
  const h = toMoment();
  race(h, 80, { until: () => h.runtime.big === 'bridge' });
  const q = h.s.players[0];
  run(h, 1);
  q.position = across(0, -43.6, 5); delete q.stunt;
  assert.ok(race(h, 14, { idle: [0], until: () => onBank(q) }).length && onBank(q), 'he is still in it');
});
test('the bridge: a length that floats comes round to the ramp', () => {
  const g = toMoment();
  race(g, 80, { until: () => g.runtime.big === 'bridge' });
  const course = g.world.course!, i = course.piece('adrift');
  // How far down the river its ramp-side end is from the ramp.
  const away = (t: number) => onPool(toWorld(course.poseAt(i, course.state.starts[i] + Math.round(t * 30)), [2, 0, 0])).v;
  assert.ok(away(3.3) > 1.8, `it never was away, ${away(3.3).toFixed(2)} m`);
  assert.ok(Math.abs(away(CLOSES)) < 1, `it does not come back, ${away(CLOSES).toFixed(2)} m`);
});

test('no patrol goes on with its round while the river takes the army', () => {
  const g = toMoment(), v = g.s.army.view, rounds = () => g.s.acts.squads.filter((q) => !q.awake && q.going === 'walk' && v.z[q.first] > 30 && v.z[q.first] < 250 && along(v.x[q.first], v.z[q.first]).off < 90 && Array.from({ length: q.count }, (_, k) => q.first + k).some((i) => g.s.army.hp[i] > 0));
  assert.ok(rounds().length > 0, 'there was none');
  race(g, 80, { until: () => g.runtime.big === 'bridge' });
  assert.equal(rounds().length, 0);
});
test('the ramp goes, and nobody who hangs from it goes under the river with it', () => {
  // One grabs it in good time and is pulled up, one just before it slides. Both are on the bank afterwards.
  for (const when of [7, 9.9]) {
    const g = toMoment();
    race(g, 80, { until: () => g.runtime.big === 'bridge' });
    const course = g.world.course!, ramp = course.piece('ramp'), p = g.s.players[0], floor = -44.6;
    const idle = (until: () => boolean, seconds: number) => { for (let i = 0; i < seconds * 30 && !until(); i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); assert.ok(p.position[1] > floor, `${when}: ${p.position} ${JSON.stringify(p.stunt)}`); } };
    idle(() => g.s.time >= course.state.starts[ramp] + when * 30, 14);
    p.stunt = { kind: 'hang', on: 0, u: 1.6, t: 0, n: 0, face: 0 }; p.stance = 'mantle'; p.velocity = [0, 0, 0];
    idle(() => false, 9);
    assert.ok(!p.stunt && (p.stance as string) === 'stand' && p.health > 0, `${when}: ${p.stance} ${JSON.stringify(p.stunt)}`);
    assert.ok(onPool(p.position).u > BANK - 1.6, `${when}: ${p.position}`);
    // Nor does the one who came to help.
    assert.ok(onPool(ctx(g).person('ranger')!.position).u > BANK, String(ctx(g).person('ranger')!.position));
    assert.ok(finished(race(g, 60, { until: finished })) || act(g) === 'tide', `${when}: it does not end`);
  }
});

// ---- One to four
test('four players: all three pins at once, all of them in the moment, and one who stays behind is brought along', () => {
  const g = start(4);
  // Three at three pins, one of them at the wheel: one after the other would have taken twice as long.
  lift(g, [PILE[0], PILE[1], PILE[2]]);
  const pulled = run(g, 14, { at: [beside(POST), beside(SAW), LAWN, LAWN], buttons: Button.use, until: (e) => said(e, 'wedge0') && said(e, 'wedge2') });
  assert.ok(said(pulled, 'wedge0') && said(pulled, 'wedge2'), 'two at the same time');
  assert.ok(said(tow(g, 9, Infinity, 2), 'dam/groan'));
  leave(g, 2);
  // One beats, three look on.
  assert.ok(said(run(g, 32, { at: [LAWN, LAWN, LAWN, [SKIN[0], SKIN[1], SKIN[2] - 1]], buttons: Button.use, until: (e) => said(e, 'drum/turns') }), 'drum/turns'));
  const began = run(g, 14, { at: [FOOT, [465.4, -43.8, 47.8], [463, -43.8, 47.8], LAWN], until: (e) => said(e, 'big/pin') });
  assert.ok(said(began, 'big/pin'));
  assert.ok(began.some((e) => e.type === 'brought' && e.player === 3));
  const rest = race(g, 120, { idle: [2], until: finished });
  assert.deepEqual(steps(rest), ALL.slice(1));
  assert.ok(finished(rest));
  assert.ok(g.s.players.every((p) => p.health > 0));
});
test('one can do all of it, and four are not asked to press at once', () => {
  assert.equal(act(toPin(4)), 'water');
});
test('somebody joins in the middle of it', () => {
  for (const when of ['run', 'swept', 'bridge']) {
    const g = toMoment();
    race(g, 80, { until: () => g.runtime.big === when });
    assert.ok(g.join({ id: 1, name: '', character: 'aadin' }));
    const events = race(g, 110, { until: finished });
    assert.ok(finished(events), 'it did not end, joined at ' + when);
    assert.ok(g.s.players.length === 2 && g.s.players.every((p) => p.health > 0), when);
  }
});

// ---- Checkpoints
test('saved and restored in the middle of every act, it ends the same way', () => {
  const again = (g: Game, name: string) => {
    const kept = g.save(), men = living(g);
    run(g, 6);
    g.restore(kept);
    assert.equal(living(g), men, name);
  };
  const g = start();
  run(g, 5);
  again(g, 'rain');
  run(g, 1, { at: areas.edge.center });
  run(g, 2, { at: WEST });
  assert.equal(act(g), 'bed');
  again(g, 'bed');
  holdUse(g, beside(SAW), 'wedge0');
  assert.equal(act(g), 'dam');
  again(g, 'dam');
  assert.ok(!g.runtime.prop('wedge0')?.active && g.runtime.prop('wedge1')?.active);
  lift(g);
  again(g, 'timber');
  assert.ok(g.s.counters['plank/0'] !== undefined);
  holdUse(g, beside(POST), 'wedge2');
  tow(g);
  leave(g);
  run(g, 0.2, { at: LAWN });
  again(g, 'drum');
  drums(g);
  run(g, 0.2, { at: LAWN });
  assert.equal(act(g), 'water');
  again(g, 'water');
  run(g, 14, { at: FOOT, until: (e) => said(e, 'big/pin') });
  for (const step of ['pin', 'run', 'swept', 'bridge', 'lookback']) {
    race(g, 80, { until: () => g.runtime.big === step });
    race(g, 1.2);
    again(g, step);
    assert.equal(g.runtime.big, step);
  }
  assert.ok(finished(race(g, 60, { until: finished })));
});
test('a checkpoint puts the dam back, and the standard, and the bridge', () => {
  const g = start(), base = g.world.panelBase(DAM)!, stands = () => g.world.blocked(464, -43, 44.6, 0.3, 1.5);
  run(g, 1, { at: beside(1) });
  const save = g.save();
  g.restore(structuredClone((toPin(), ready.get(1)!)));
  run(g, 14, { at: FOOT, until: (e) => said(e, 'big/pin') });
  race(g, 100, { until: () => g.runtime.big === 'lookback' });
  assert.ok(!stands());
  g.restore(save);
  run(g, 0.2, { at: WEST });
  assert.ok(stands() && g.world.hp[base] > 0);
  assert.equal(living(g), MEN);
  assert.ok(g.s.course!.starts.every((t) => t === 0));
  // Lower than with any wedge out. Only the rain has been at work.
  assert.ok(g.s.flood!.drawdown > 2.4, String(g.s.flood!.drawdown));
  assert.ok(g.world.groundHeight(...([across(0, 0)[0], across(0, 0)[2]] as [number, number]), -40) > -41.5, 'the bridge is not there');
});
test('whoever runs from it sees it: at most forty between him and the wave, all of them slow ones or close to him, and lightning behind it three times', () => {
  const g = toMoment(), m = g.s.counters, v = g.s.army.view, p = g.s.players[0], strikes: number[] = [];
  let most = 0, met = 0, broke = 0;
  race(g, 40, { until: (events) => {
    for (const k of [0, 1, 2]) if (!strikes[k] && said(events, 'storm/strikes/' + k)) strikes[k] = g.s.time;
    broke ||= m['dam/breaks'] ?? 0;
    if (m['wave/took'] !== undefined) return true;
    if (!broke || g.s.time - broke < 120) return false;
    const s = along(p.position[0], p.position[2]).s, at = front(ctx(g));
    let n = 0;
    for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && v.y[i] < -41 && v.z[i] < 200) { const q = along(v.x[i], v.z[i]); if (q.off < 9 && q.s > at && q.s < s) n++; }
    most = Math.max(most, n);
    if (n) met++;
    return false;
  } });
  assert.ok(broke, 'the dam did not break');
  assert.ok(most <= 40, `${most} men between him and the wave`);
  assert.ok(met > 30, `nobody was seen to go, ${met} ticks with somebody before it`);
  assert.ok(strikes.filter(Boolean).length >= 2, `lightning ${strikes}`);
  for (let k = 1; k < strikes.length; k++) assert.ok(strikes[k] - strikes[k - 1] > 90, `two within three seconds: ${strikes}`);
});
test('dying in it costs seconds', () => {
  const g = toMoment();
  race(g, 80, { until: () => g.runtime.big === 'run' });
  race(g, 1.5);
  const p = g.s.players[0];
  p.health = 0; p.stance = 'dead';
  race(g, 1);
  assert.equal(g.runtime.big, 'run');
  assert.ok(p.health > 0 || g.s.players[0].health > 0);
  assert.ok(finished(race(g, 110, { until: finished })));
});

test('a man the engine made run comes back to his river without its map', () => {
  // Found with four friends in the tour through all acts: while the engine lets somebody run it keeps the place he runs to where we keep
  // how far down the bed he is, and 458 metres down there is no bed.
  const g = start(4);
  startAt(g, 'water');
  run(g, 1);
  const a = g.s.army, v = a.view, him = [226, 244, 257];
  for (const [n, i] of him.entries()) { v.x[i] = 470 - 4 * n; v.z[i] = 58; v.pose[i] = 7; a.fleeX[i] = 458.1; a.fleeZ[i] = 81.8; }
  startAt(g, 'after');
  for (const i of him) if (!(a.hp[i] > 0)) { a.hp[i] = 60; v.anim[i] = 0; }
  // At the start of an act the engine sits down whoever runs.
  for (const i of him) { v.pose[i] = 1; a.fleeX[i] = 458.1; a.fleeZ[i] = 81.8; }
  run(g, 1);
  for (const i of him) assert.ok(a.hp[i] <= 0 || (Number.isFinite(v.x[i]) && a.fleeX[i] < 276 && Math.hypot(v.x[i] - 466, v.z[i] - 58) < 25), `${i} at ${v.x[i]}, ${v.z[i]}, ${a.fleeX[i]} m down`);
});
test('no man in the rout is anywhere but in a place, however far beside the bed he starts', () => {
  for (const [s, off] of [[257, 14], [262, 30], [270, 13], [257, -14], [100, 30], [1, -20]]) {
    const g = start();
    startAt(g, 'dam');
    run(g, 1);
    const a = g.s.army, v = a.view, i = 120, [x, y, z] = inBed(s, off);
    ctx(g).counters['bed/rout'] = g.s.time - 900;
    v.x[i] = x; v.z[i] = z; v.pose[i] = 8; a.fleeX[i] = a.fleeZ[i] = 0;
    // Only for somebody near by does he look whose backs are in front of him.
    run(g, 0.3, { at: [x, y + 4, z] });
    assert.ok(Number.isFinite(v.x[i] + v.y[i] + v.z[i] + a.fleeX[i]), `${s}, ${off}: ${v.x[i]}, ${v.z[i]}`);
  }
});

test('the post on the bank: whoever is quiet is nobody to them, whoever is heard gets a bolt, and a friend beside them ends it', () => {
  const g = start(2), v = g.s.army.view, a = g.s.army, at: Vec3 = [457.8, -41.1, 45.9];
  // In the first three and a half seconds of a game nest.ts takes somebody who has never fired for somebody who just did.
  run(g, 4);
  startAt(g, 'dam');
  run(g, 1);
  const own = () => [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'nest'), band = () => g.s.bands.find((b) => b.plan === 'nest');
  assert.equal(own().length, 5);
  assert.ok(g.s.told.some((t) => t.id === 'fire/nest') && !g.s.told.some((t) => t.id === 'fire/nestEast'), 'one fire for two players');
  // Theirs only. What the others on the banks think of it is not the question.
  const bolts = (e: SimEvent[]) => e.filter((x) => x.type === 'projectile' && x.kind === 'bolt' && own().some((i) => Math.hypot(v.x[i] - x.origin[0], v.z[i] - x.origin[2]) < 1.2)).length;
  const far: Vec3 = [418, -41, 76];
  assert.equal(bolts(run(g, 8, { at: [at, far] })), 0, 'nobody has made a sound');
  assert.ok(band(), 'they stand there');
  const loud: SimEvent[] = [];
  for (let k = 0; k < 12; k++) loud.push(...run(g, 0.1, { at: [at, far], buttons: Button.fire }), ...run(g, 0.7, { at: [at, far] }));
  assert.ok(bolts(loud) > 0, 'now they shoot');
  run(g, 1, { at: [at, [447.5, -41.2, 64]] });
  assert.ok(!band() || band()!.phase === 'after' || (band() as { over?: unknown }).over !== undefined, 'it is broken by whoever stands beside them');
});
test('nobody shoots from the west bank at whoever beats the drum', () => {
  const g = start();
  startAt(g, 'drum');
  run(g, 2);
  const v = g.s.army.view, a = g.s.army;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'nest') assert.equal(v.pose[i], 7);
});

test('whoever sits in the bus after the drum is shown where to get out, and then the way up', () => {
  const g = start();
  startAt(g, 'water');
  run(g, 0.5);
  const bus = g.s.vehicles.find((o) => o.tag === 'gate')!, p = g.s.players[0];
  bus.position = [474.8, g.world.groundHeight(474.8, 96.3, -42), 96.3];
  p.position = [...bus.position]; p.vehicle = bus.id; p.stance = 'driving'; bus.occupants = [p.id];
  run(g, 0.2);
  const out = pointer(ctx(g))!, gap = (to: Vec3) => Math.hypot(to[0] - bus.position[0], to[2] - bus.position[2]);
  assert.ok(gap(out) < 5, `${gap(out)} m from the bus`);
  p.vehicle = null; p.stance = 'stand'; bus.occupants = [];
  assert.ok(gap(pointer(ctx(g))!) > 6);
});
test('from the drum to the pin by the arrow alone: nobody is left standing below the bank', () => {
  for (const from of [[474, -44, 101], [478, -42.6, 93], [470, -43.8, 120], [481, -41.7, 100]] as Vec3[]) {
    const g = start();
    startAt(g, 'water');
    run(g, 0.5);
    const p = g.s.players[0];
    for (let i = MEN; i < g.s.army.view.count; i++) g.s.army.hp[i] = 0;
    // Where the lab's players had left it: between the bed and the bank, right in front of whoever comes from the drum.
    const bus = g.s.vehicles.find((o) => o.tag === 'gate')!;
    bus.position = [479.4, g.world.groundHeight(479.4, 88.5, -41), 88.5]; bus.speed = 0;
    run(g, 0.1, { at: from });
    const events = race(g, 34, { until: (e) => said(e, 'big/pin') });
    assert.ok(said(events, 'big/pin'), `from ${from}: he is at ${p.position.map((q) => q.toFixed(1))}, the arrow at ${pointer(ctx(g))?.map((q) => q.toFixed(1))}`);
  }
});

test('two who have stopped on one spot after the rout make room for each other, and nobody else is moved', () => {
  const g = start(), m = ctx(g).counters;
  startAt(g, 'water');
  run(g, 1, { at: LAWN });
  g.runtime.act({ spawn: { unit: 'levy', at: [470, -41.2, 200], count: 4, group: 'lot', pose: 'spectate' } });
  run(g, 0.2, { at: LAWN });
  const a = g.s.army, v = a.view, lot = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'lot');
  assert.equal(lot.length, 4);
  m['bed/rout'] ??= g.s.time;
  const [i, j, far] = lot;
  for (const n of [i, j]) { v.x[n] = 470; v.z[n] = 200; v.y[n] = g.world.groundHeight(470, 200, -40); }
  v.x[far] = 474; v.z[far] = 200; v.y[far] = g.world.groundHeight(474, 200, -40);
  const was = [v.x[far], v.z[far]];
  run(g, 1.5, { at: LAWN });
  assert.ok(Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.3, `${Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j])}`);
  assert.ok(Math.hypot(v.x[far] - was[0], v.z[far] - was[1]) < 0.05, 'moved');
});
