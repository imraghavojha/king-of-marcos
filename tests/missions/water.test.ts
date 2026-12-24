import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { bearerOf, companyOf, FILES, DEEP, MEN, NARROWS } from '../../content/missions/07-high-water/bed.ts';
import { across, along, areas, BANK, DAM, damZ, onPool, WAGON, wedges } from '../../content/missions/07-high-water/places.ts';
import { front } from '../../content/missions/07-high-water/dam.ts';
import { onBank, pointer } from '../../content/missions/07-high-water/moment.ts';
import { CLOSES } from '../../content/missions/07-high-water/course.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { toWorld } from '../../src/shared/course.ts';
import { launch } from '../../src/sim/combat.ts';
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
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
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
      else if (p.use === 'work') g.input(p.id, { ...base, buttons: Button.use });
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
/** Both ends loose, and nobody has gone down yet. */
function toPin(players = 1) {
  const g = start(players);
  for (const k of [0, 1]) run(g, 9, { at: beside(k), buttons: Button.use });
  assert.equal(act(g), 'water');
  return g;
}
/** In front of the pin, with the moment begun. */
function toMoment(players = 1) {
  const g = toPin(players);
  assert.ok(said(run(g, 14, { at: FOOT, until: (e) => said(e, 'big/pin') }), 'big/pin'), 'it did not begin');
  return g;
}
const finished = (e: SimEvent[]) => said(e, 'complete');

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
test('wedges from the crown: both out, and the dam stands until somebody pulls the pin', () => {
  const g = start();
  assert.ok(said(run(g, 9, { at: beside(1), buttons: Button.use }), 'dam/jet1'));
  assert.equal(act(g), 'dam');
  const events = run(g, 9, { at: beside(0), buttons: Button.use });
  assert.ok(said(events, 'dam/groan'));
  assert.equal(act(g), 'water');
  assert.ok(!said(run(g, 40, { at: LAWN }), 'dam/breaks'), 'it went while nobody was there');
  assert.ok(!g.runtime.prop('pin')?.active);
});
test('wedges from the mud', () => {
  const g = start();
  for (const k of [1, 0]) run(g, 9, { at: under(k), buttons: Button.use });
  assert.equal(act(g), 'water');
});
test('explosions take out a wedge each, and never the pin before its time', () => {
  const g = start(), bang = () => g.runtime.act({ blast: [464.2, -42.4, 46.4], radius: 6, kind: 'dynamite' });
  run(g, 1, { at: [464, -41.35, 44.6] });
  assert.equal(act(g), 'dam');
  bang();
  run(g, 1, { at: LAWN });
  assert.equal([0, 1].filter((k) => g.runtime.used('wedge' + k)).length, 1);
  assert.ok(living(g) > MEN * 0.9);
  bang();
  run(g, 1, { at: LAWN });
  assert.equal(act(g), 'water');
  bang();
  assert.ok(!said(run(g, 10, { at: LAWN }), 'dam/breaks'));
  // In front of it, it does the same as a hand.
  run(g, 14, { at: FOOT, until: (e) => said(e, 'big/pin') });
  run(g, 1.5, { at: LAWN });
  const h = toMoment();
  h.runtime.act({ blast: [464.2, -42.6, 46.6], radius: 4, kind: 'dynamite' });
  assert.ok(said(run(h, 3), 'big/gives'));
});
test('left alone with one wedge out, the crew drives it back in', () => {
  const g = start();
  run(g, 9, { at: beside(1), buttons: Button.use });
  g.runtime.act({ spawn: { unit: 'engineer', at: areas.crown.center, group: 'crew', pose: 'work', fixed: true } });
  assert.ok(said(run(g, 46, { at: LAWN }), 'dam/mended1'));
  assert.ok(g.runtime.prop('wedge1')?.active);
  assert.ok(said(run(g, 9, { at: beside(1), buttons: Button.use }), 'dam/jet1'), 'and it can be taken out again');
});
test('whoever begins at the pin has skipped nothing', () => {
  const g = start();
  startAt(g, 'water');
  run(g, 0.5);
  assert.equal(act(g), 'water');
  assert.ok([0, 1].every((k) => g.runtime.used('wedge' + k)));
  assert.equal(living(g), MEN);
});

// ---- Groups with an idea
const bandOf = (g: Game, plan: string) => g.s.bands.find((b) => b.plan === plan);
const alive = (g: Game, slots: number[], unit: string) => slots.filter((i) => g.s.army.hp[i] > 0 && UNITS[g.s.army.view.unit[i]] === unit);
/** The first wedge is out, the crew is on its way, and the player looks on from the lawn. */
function toCrew(seed = 5) {
  const g = start(1, seed);
  run(g, 9, { at: beside(1), buttons: Button.use });
  run(g, 90, { at: [480, -41.2, 70], until: () => !!bandOf(g, 'wedge')?.formed });
  assert.ok(bandOf(g, 'wedge')?.formed, 'no crew came');
  return g;
}
test('a repair crew puts the wedge back in', () => {
  const g = toCrew(), events = run(g, 60, { at: [480, -41.2, 70], until: (e) => said(e, 'dam/mended1') });
  assert.ok(said(events, 'band/wedge/drive') && said(events, 'dam/mended1'));
  assert.ok(g.runtime.prop('wedge1')?.active);
});
test('without its hammers the crew is only some men', () => {
  const g = toCrew(), { slots } = bandOf(g, 'wedge')!;
  for (const i of slots) if (UNITS[g.s.army.view.unit[i]] === 'engineer') g.s.army.hp[i] = 0;
  const events = run(g, 25, { at: [480, -41.2, 70] });
  assert.ok(said(events, 'band/wedge/broken') && !said(events, 'dam/mended1'));
});
test('nobody hammers with a stranger beside him', () => {
  const g = toCrew(), { slots } = bandOf(g, 'wedge')!, v = g.s.army.view;
  run(g, 60, { at: [480, -41.2, 70], until: (e) => said(e, 'band/wedge/drive') });
  let mended = false;
  // Beside whichever of them is nearest to the hole, for longer than the work takes.
  for (let n = 0; n < 130; n++) {
    const man = alive(g, slots, 'engineer').sort((a, b) => Math.hypot(v.x[a] - wedges[1][0], v.z[a] - damZ) - Math.hypot(v.x[b] - wedges[1][0], v.z[b] - damZ))[0];
    mended ||= said(run(g, 0.1, { at: [v.x[man] + 0.9, v.y[man], v.z[man]] }), 'dam/mended1');
  }
  assert.ok(!mended, 'he drove it in all the same');
});
test('a group goes on as before after a save', () => {
  const g = toCrew();
  run(g, 3, { at: [480, -41.2, 70] });
  const again = start();
  again.restore(structuredClone(g.save()));
  const names = (e: SimEvent[]) => e.flatMap((q) => (q.type === 'mission' && /^band|^dam/.test(q.phase) ? [q.phase] : []));
  const [a, b] = [g, again].map((q) => names(run(q, 45, { at: [480, -41.2, 70] })));
  assert.ok(a.includes('dam/mended1'));
  assert.deepEqual(b, a);
});
test('crossbows keep to their bank, shoot in volleys, and stop when the shield is down', () => {
  const g = start();
  startAt(g, 'bed');
  const at: Vec3 = [481, -41.4, 100];
  run(g, 40, { at, until: () => !!bandOf(g, 'bank')?.formed });
  const b = bandOf(g, 'bank')!, v = g.s.army.view;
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
    if (p.stunt?.kind === 'swept' && me < 150) { let n = 0; for (let i = 0; i < MEN; i++) if (g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 20) n++; riders = Math.max(riders, n); }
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
test('whoever never moves gets there as well', () => {
  const g = toMoment(), events = race(g, 120, { idle: [0], until: finished });
  assert.deepEqual(steps(events), ALL.slice(1));
  assert.ok(finished(events) && g.s.players[0].health > 0);
});
test('it takes somebody on the bank as well, and nobody stays on the road', () => {
  const g = toMoment();
  race(g, 40, { until: () => g.runtime.big === 'run' });
  // Out of the bed, on the west lawn, as far as he could have got.
  g.s.players[0].position = [454.5, -41.4, 66];
  assert.ok(said(race(g, 20, { idle: [0], until: () => g.s.players[0].stunt?.kind === 'swept' }), 'big/swept'));
  const h = toMoment();
  race(h, 40, { until: () => h.runtime.big === 'run' });
  h.s.players[0].position = [464, -40.4, 36];
  const events = race(h, 8, { idle: [0] });
  assert.ok(events.some((e) => e.type === 'brought') || h.s.players[0].stunt?.kind === 'swept');
});
test('the front stays behind whoever runs, and nobody wins the race', () => {
  const g = toMoment();
  let gap = Infinity, best = 0;
  const events = race(g, 50, { until: () => { const p = g.s.players[0], { s } = along(p.position[0], p.position[2]); if (g.runtime.big === 'run' && !p.stunt && s < WAGON) gap = Math.min(gap, s - front(ctx(g))); if (g.runtime.big === 'run') best = Math.max(best, s); return g.runtime.big === 'swept'; } });
  assert.ok(said(events, 'big/swept'));
  assert.ok(gap > 6, `it was ${gap.toFixed(1)} m behind him`);
  assert.ok(best > WAGON + 10 && best < 140, `caught at ${best.toFixed(0)} m`);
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
    assert.ok(finished(race(g, 60, { until: finished })) || g.runtime.id === '' , `${when}: it does not end`);
  }
});

// ---- One to four
test('four players: any two wedges at once, all of them in the moment, and one who stays behind is brought along', () => {
  const g = start(4);
  // Two at the west wedge and two at the east one: one after the other would have taken twice as long.
  const events = run(g, 9, { at: [beside(0), [beside(0)[0] + 0.7, -41.35, 44.6], beside(1), [beside(1)[0] - 0.7, -41.35, 44.6]], buttons: Button.use });
  assert.ok(said(events, 'dam/groan'), 'two wedges at the same time');
  const began = run(g, 14, { at: [FOOT, [465.4, -43.8, 47.8], [463, -43.8, 47.8], LAWN], until: (e) => said(e, 'big/pin') });
  assert.ok(said(began, 'big/pin'));
  assert.ok(began.some((e) => e.type === 'brought' && e.player === 3));
  const rest = race(g, 120, { idle: [2], until: finished });
  assert.deepEqual(steps(rest), ALL.slice(1));
  assert.ok(finished(rest));
  assert.ok(g.s.players.every((p) => p.health > 0));
});
test('one can do all of it, and four are not asked to press at once', () => {
  const g = start(4);
  for (const k of [0, 1]) run(g, 9, { at: [beside(k), LAWN, LAWN, LAWN], buttons: Button.use });
  assert.equal(act(g), 'water');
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
  run(g, 9, { at: beside(0), buttons: Button.use });
  assert.equal(act(g), 'dam');
  again(g, 'dam');
  assert.ok(!g.runtime.prop('wedge0')?.active && g.runtime.prop('wedge1')?.active);
  run(g, 9, { at: beside(1), buttons: Button.use });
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
  for (const k of [0, 1]) run(g, 9, { at: beside(k), buttons: Button.use });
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
