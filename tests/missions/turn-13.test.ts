import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { called, everybody, held, PATIENCE } from '../../content/missions/13-bus-loop/crowd.ts';
import { groups, ids, type GroupId } from '../../content/missions/13-bus-loop/places.ts';
import { ASIDE, bearer, BORED, FIGHT, how, LED, off, OTHERS, sign, STAND, TAXES } from '../../content/missions/13-bus-loop/turn.ts';

// The other line: the turn in the middle of act `queue` of mission 13, on the real loop. Every way through it, alone and four.
const level = await levelFor('13-bus-loop');
type G = Game;
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, LOOP: Vec3 = [-583, 13.8, -34];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const name = (g: G, i: number) => g.s.army.groups[g.s.army.group[i]];
const men = (g: G) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0 && name(g, i) === OTHERS);
const where = (g: G, i: number): Vec3 => { const v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const prop = (g: G, id: string) => g.s.props.find((p) => p.id === id)!;
const told = (g: G) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot.told!.map((t) => t.id);
/** Only the other line and what the author put there without weapons in hand: nobody else interferes, unless he is asked to. */
const clear = (g: G) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && !['nineteen', 'cross', 'porter', 'lamp', 'drill', 'hours', OTHERS].includes(name(g, i))) g.runtime.retire(a.view.id[i]); };
interface How { at?: Vec3; buttons?: number; look?: Vec3; who?: number; each?(events: SimEvent[]): void }
/** Everybody stands at `at`. With `who` only that player presses anything. */
function run(g: G, seconds: number, { at, buttons = 0, look, who, each }: How = {}) {
  const phases: string[] = [];
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    g.s.players.forEach((p, k) => {
      const to = who === undefined || who === k ? at : undefined;
      if (to) { p.position = [to[0], g.world.groundHeight(to[0], to[2], to[1] + 0.7), to[2]]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const d = look && [look[0] - p.position[0], look[1] - p.position[1] - 1.6, look[2] - p.position[2]];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: who === undefined || who === k ? (buttons & Button.fire && i % 10 ? 0 : buttons) : 0 });
    });
    const { events } = g.tick();
    for (const e of events) if (e.type === 'mission') phases.push(e.phase);
    each?.(events);
  }
  return phases;
}
/** On foot, at so many metres a second, over the ground as it is. */
function walk(g: G, who: number, to: Vec3, pace: number, each?: () => void) {
  const from = [...g.s.players[who].position] as Vec3, long = flat(from, to), phases: string[] = [];
  for (let d = 0; d < long; d += pace / 30) { const t = d / long; phases.push(...run(g, 1 / 30, { who, at: [from[0] + (to[0] - from[0]) * t, g.s.players[who].position[1], from[2] + (to[2] - from[2]) * t] })); each?.(); }
  return phases;
}
function start(players = 1) {
  const g = new Game({ seed: 5, mission: '13-bus-loop', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  g.runtime.act({ director: false }); clear(g);
  g.runtime.act({ goto: 'queue' });
  for (let i = 0; i < 4; i++) { g.runtime.act({ director: false }); run(g, 0.3, { at: LOOP }); clear(g); }
  // The tower brings its own crew. They have nothing to do with this.
  g.s.counters.crew ??= g.s.time;
  return g;
}
/** Somebody has fetched the first two. The first of them stand in the line, the last ones are still up there. */
function fetched(g: G, two: GroupId[] = ['jackson', 'ballroom']) {
  // Beside them, not on the spot: the roof has a gap right there.
  for (const id of two) { const [x, y, z] = groups[id].way[0]; run(g, 0.2, { at: id === 'deck' ? [x - 2.2, y, z + 1] : [x, y, z] }); assert.ok(g.s.counters['met/' + id] !== undefined, id); }
  return run(g, 0.2, { at: LOOP });
}
/** They have come and stand behind the sign. */
function stands(players = 1, two?: GroupId[], at = LOOP) {
  const g = start(players);
  fetched(g, two);
  for (let s = 0; s < 80 && !told(g).includes('other/stands'); s++) run(g, 1, { at });
  assert.ok(told(g).includes('other/stands'), 'they never stood in line');
  return g;
}
const tap = (g: G, who = 0) => { const at = [...g.s.players[who].position] as Vec3; return [...run(g, 0.1, { who, at }), ...run(g, 0.2, { who, at, buttons: Button.use }), ...run(g, 0.1, { who, at })]; };
/** At the end of every way: all eighteen are at the bus, the arrows are back, and the next act begins. */
function finishes(g: G, result: number, seconds = PATIENCE + 75) {
  assert.equal(how(g.runtime), result);
  assert.ok(!held(g.runtime));
  assert.ok(!prop(g, 'stopsign').active && !prop(g, 'first').active);
  for (let s = 0; s < seconds && g.s.objective?.id === 'queue'; s++) run(g, 1, { at: LOOP });
  assert.ok(everybody(g.runtime), 'somebody is missing');
  assert.equal(g.s.objective?.id, 'tower');
}

test('a second line forms once two groups are on their way, and only then', () => {
  const g = start();
  run(g, 0.2, { at: groups.jackson.way[0] });
  run(g, 40, { at: LOOP });
  assert.ok(!told(g).includes('other/comes'));
  assert.equal(men(g).length, 0);
  run(g, 0.2, { at: groups.ballroom.way[0] });
  run(g, 1, { at: LOOP });
  assert.ok(told(g).includes('other/comes'));
  assert.equal(men(g).length, 4);
  // The last ones have seen who stands there. They wait until the line is gone, and one minute more for somebody who fetches them.
  for (let s = 0; s < 120 && held(g.runtime); s++) { assert.equal(g.s.counters['go/deck'], undefined); run(g, 1, { at: LOOP }); }
  run(g, PATIENCE + 2, { at: LOOP });
  assert.ok(g.s.counters['go/deck'] !== undefined && g.s.counters['met/deck'] === undefined);
});
test('whoever is slow has them before three minutes are over, with one group in the line, and everybody still gets to the bus', () => {
  const g = start(), [x, y, z] = groups.ballroom.way[0];
  run(g, 0.2, { at: [x, y, z] });
  let since = 0;
  for (; since < 180 && !told(g).includes('other/stands'); since++) run(g, 1, { at: LOOP });
  // Those on the deck have come by themselves by then, six seconds after the tower stood over them.
  assert.ok(since > 110 && since < 180, `after ${since} s`);
  assert.ok(ids.filter((id) => called(g.runtime, id)).length <= 2);
  for (let s = 0; s < 150 && held(g.runtime); s++) run(g, 1, { at: LOOP });
  finishes(g, BORED);
});
test('they come from where nobody looks, walk, and stand one behind the other', () => {
  const g = start();
  fetched(g);
  for (let s = 0; s < 40 && !men(g).length; s++) run(g, 1, { at: LOOP });
  let last = men(g).map((i) => where(g, i)), inside = 0, steps = 0;
  assert.ok(last.every((at) => flat(at, LOOP) > 25));
  run(g, 45, { at: LOOP, each: () => {
    const now = men(g).map((i) => where(g, i));
    now.forEach((p, k) => { steps++; assert.ok(flat(p, last[k]) < 0.25, `jumps ${flat(p, last[k])} m at ${p}`); if (g.world.blocked(p[0], p[1] + 0.15, p[2], 0.15, 1.4)) inside++; });
    last = now;
  } });
  assert.ok(inside < steps * 0.02, `inside something for ${inside} of ${steps} steps`);
  assert.ok(told(g).includes('other/stands'));
  const file = men(g).map((i) => where(g, i));
  assert.ok(Math.abs(flat(file[0], STAND) - 2.4) < 0.4);
  for (let k = 1; k < file.length; k++) assert.ok(flat(file[k], file[k - 1]) > 0.8 && flat(file[k], file[k - 1]) < 2.2, `gap ${flat(file[k], file[k - 1])}`);
});
test('no arrow falls while they stand there', () => {
  const g = stands();
  assert.ok(!run(g, 20, { at: LOOP }).includes('queue/down'));
});
for (const players of [1, 4]) {
  const crew = players > 1 ? `${players} players` : 'alone';
  test(`the sign, ${crew}: they follow whoever carries it, and stay where it stands`, () => {
    const g = stands(players, undefined, [-583, 13.8, -44]), who = players - 1;
    assert.equal(men(g).length, 3 + players);
    run(g, 0.3, { who, at: [STAND[0], STAND[1], STAND[2] + 1] });
    assert.ok(tap(g, who).includes('other/up'));
    assert.equal(bearer(g.runtime), who);
    walk(g, who, [-582, 13.8, -54], 1.6);
    walk(g, who, [-578, 13.8, -56], 1.6);
    walk(g, who, ASIDE.jackson, 1.6);
    assert.ok(flat(where(g, men(g)[0]), ASIDE.jackson) < 9, 'they do not follow');
    if (held(g.runtime)) tap(g, who);
    for (let s = 0; s < 20 && held(g.runtime); s++) run(g, 1, { who, at: ASIDE.jackson });
    assert.ok(told(g).includes('other/led'));
    assert.ok(flat(sign(g.runtime), ASIDE.jackson) < 8);
    finishes(g, LED);
    assert.ok(men(g).length === 3 + players && men(g).every((i) => g.s.army.view.pose[i] && off(where(g, i)) > 6));
  });
  test(`the talk, ${crew}: a line for taxes is a short one`, () => {
    const g = stands(players), at = prop(g, 'first').position;
    const from: Vec3 = [at[0], at[1] - 0.9, at[2] + 1.1];
    const phases = run(g, players > 1 ? 3.4 : 7, { at: from, buttons: Button.use });
    assert.ok(phases.includes('other/asks') && phases.includes('other/taxes'), phases.join());
    finishes(g, TAXES);
    run(g, 25, { at: LOOP });
    assert.equal(men(g).length, 0, 'they are still there');
  });
  test(`the fight, ${crew}: a shot beside them ends the misunderstanding`, () => {
    const g = stands(players), at = where(g, men(g)[1]);
    const phases = run(g, 1, { at: [at[0], at[1], at[2] + 3], look: [at[0], at[1] + 1.2, at[2]], buttons: Button.fire });
    assert.ok(phases.includes('other/fight'));
    assert.ok(men(g).every((i) => !g.s.army.view.pose[i]));
    for (const i of men(g)) g.s.army.hp[i] = 0;
    run(g, 2, { at: LOOP });
    finishes(g, FIGHT);
  });
  test(`nothing, ${crew}: after a while they have had enough`, () => {
    const g = stands(players);
    for (let s = 0; s < 80 && held(g.runtime); s++) run(g, 1, { at: LOOP });
    finishes(g, BORED);
  });
}
test('they do not care about a war that is not about them', () => {
  const g = stands();
  run(g, 3, { at: [-583, 13.8, -36], look: [-583, 60, -30], buttons: Button.fire });
  assert.ok(!told(g).includes('other/fight'));
  assert.ok(men(g).every((i) => g.s.army.view.pose[i]));
});
test('the war around them stops while they stand there, and goes on afterwards', () => {
  const g = stands(), at: Vec3 = [-566, 13.8, -50];
  // The two fighting here are already on the loop. Reinforcements would
  // start outside the 70 m in which the line quiets the fighting.
  g.runtime.act({ spawn: { unit: 'manAtArms', at, group: 'enemy', count: 2, stays: true } });
  const enemy = () => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0 && name(g, i) === 'enemy');
  assert.ok(enemy().length === 2 && enemy().every((i) => !g.s.army.view.pose[i]));
  assert.ok(enemy().every((i) => flat(where(g, i), STAND) < 70));
  const began = new Map(enemy().map((i) => [g.s.army.view.id[i], where(g, i)]));
  run(g, 1, { at: LOOP });
  assert.ok(enemy().every((i) => g.s.army.view.pose[i]), 'they fight on');
  run(g, 5, { at: LOOP });
  assert.ok(enemy().every((i) => flat(where(g, i), began.get(g.s.army.view.id[i])!) < 6));
  for (let s = 0; s < 80 && held(g.runtime); s++) run(g, 1, { at: LOOP });
  assert.ok(enemy().every((i) => !g.s.army.view.pose[i]), 'they have forgotten the war');
});
test('somebody can still fetch the last ones while the others lead the line away', () => {
  const g = stands(2), [x, y, z] = groups.deck.way[0];
  run(g, 0.3, { who: 1, at: [x - 2.2, y, z + 1] });
  assert.ok(g.s.counters['met/deck'] !== undefined);
  run(g, 0.3, { who: 1, at: LOOP });
  // They stand in the line, but they are not counted in before the door is free.
  for (let s = 0; s < 45 && !told(g).includes('queue/deck'); s++) run(g, 1, { at: LOOP });
  if (held(g.runtime)) assert.ok(!everybody(g.runtime));
  for (let s = 0; s < 90 && g.s.objective?.id === 'queue'; s++) run(g, 1, { at: LOOP });
  assert.ok(everybody(g.runtime));
});
test('the way to the roof leads over the stair, not through three ceilings', () => {
  const g = start(), [x, y, z] = groups.deck.way[0], target = () => g.s.objective!.target as Vec3;
  for (const id of ['jackson', 'ballroom'] as const) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1; }
  run(g, 0.2, { at: [x, 14.05, z] });
  // Its foot first, and then landing after landing.
  assert.ok(target()[1] < 18 && flat(target(), [-609.27, 24.91, -7.64]) < 6, String(target()));
  run(g, 0.2, { at: [-609.27, 24.91, -9.6] });
  assert.ok(g.s.players[0].position[1] > 24 && flat(target(), [x, y, z]) < 0.1);
});
test('somebody leaves: the sign stays with whoever has it, and stands where it was if that was him', () => {
  for (const gone of [0, 1]) {
    const g = stands(2, undefined, [-583, 13.8, -44]);
    run(g, 0.3, { who: 1, at: [STAND[0], STAND[1], STAND[2] + 1] });
    tap(g, 1);
    assert.equal(bearer(g.runtime), 1);
    g.leave(gone);
    run(g, 0.3);
    assert.equal(bearer(g.runtime), gone ? -1 : 1);
    if (gone) assert.ok(flat(sign(g.runtime), STAND) < 3);
    else assert.ok(flat(sign(g.runtime), g.s.players[0].position) < 0.2);
  }
});
test('afterwards the last group waits a minute to be fetched, and then comes by itself. Only those under the tower do not wait', () => {
  for (const fetched of [true, false]) {
    const g = stands(1), last = ids.find((id) => !called(g.runtime, id))!;
    for (let i = 0; i < 150 && held(g.runtime); i++) run(g, 1, { at: LOOP });
    // The tower stands over the deck. Whoever sits there needs no more persuading.
    if (last === 'deck' && g.s.counters['keep/stands'] !== undefined) { run(g, 8, { at: LOOP }); assert.ok(called(g.runtime, last)); continue; }
    assert.ok(!held(g.runtime) && !called(g.runtime, last));
    for (let t = 0; t < PATIENCE - 5 && !(last === 'deck' && g.s.counters['keep/stands'] !== undefined); t++) run(g, 1, { at: LOOP });
    // It may also come to stand there while they wait.
    if (last === 'deck' && g.s.counters['keep/stands'] !== undefined) { run(g, 8, { at: LOOP }); assert.ok(called(g.runtime, last)); continue; }
    assert.ok(!called(g.runtime, last), 'it did not wait');
    if (fetched) { const [x, y, z] = groups[last].way[0]; run(g, 0.3, { at: last === 'deck' ? [x - 2.2, y, z + 1] : [x, y, z] }); assert.ok(g.s.counters['met/' + last] !== undefined); }
    else { run(g, 6, { at: LOOP }); assert.ok(called(g.runtime, last) && g.s.counters['met/' + last] === undefined); }
  }
});
test('whoever runs loses them, and they wait until the sign comes back or stands', () => {
  const g = stands(1, undefined, [-583, 13.8, -44]);
  run(g, 0.3, { at: [STAND[0], STAND[1], STAND[2] + 1] });
  tap(g);
  const phases = [...walk(g, 0, [-582, 13.8, -54], 6), ...walk(g, 0, [-577, 13.8, -64], 6)];
  assert.ok(phases.includes('other/waits') || run(g, 1).includes('other/waits'));
  const at = where(g, men(g)[0]);
  run(g, 3);
  assert.ok(flat(at, where(g, men(g)[0])) < 0.5);
  assert.ok(flat(g.s.objective!.target as Vec3, where(g, men(g)[0])) < 3, 'the way does not lead back to them');
  tap(g);
  for (let s = 0; s < 25 && held(g.runtime); s++) run(g, 1);
  finishes(g, LED);
});
test('pressed twice it stays in the hand, and dropped too close it can be taken again', () => {
  const g = stands(1, undefined, [-583, 13.8, -44]);
  run(g, 0.3, { at: [STAND[0], STAND[1], STAND[2] + 1] });
  tap(g);
  walk(g, 0, [-583, 13.8, -52], 1.6);
  assert.ok(!prop(g, 'stopsign').active);
  tap(g);
  assert.equal(bearer(g.runtime), 0);
  // Somebody runs him over, or he gets into the bus: it stands where he was.
  const at = [...g.s.players[0].position] as Vec3;
  g.s.players[0].health = 0;
  g.tick();
  assert.equal(bearer(g.runtime), -1);
  run(g, 5, { at });
  assert.ok(held(g.runtime) && prop(g, 'stopsign').active);
  assert.ok(tap(g).includes('other/up'));
});
test('whoever is knocked out, or shoots, does not carry a sign any more', () => {
  for (const what of ['down', 'fire'] as const) {
    const g = stands(2, undefined, [-583, 13.8, -44]);
    run(g, 0.3, { who: 0, at: [STAND[0], STAND[1], STAND[2] + 1] });
    tap(g, 0);
    assert.equal(bearer(g.runtime), 0);
    if (what === 'down') { g.s.players[0].health = 0; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
    else run(g, 0.3, { who: 0, buttons: Button.fire, look: [-583, 60, -44] });
    assert.equal(bearer(g.runtime), -1, what);
    assert.equal(told(g).includes('other/fight'), what === 'fire');
  }
});
test('every pair of groups can be the first two, and everybody arrives', () => {
  for (const two of [['deck', 'jackson'], ['ballroom', 'deck'], ['jackson', 'ballroom']] as GroupId[][]) {
    const g = stands(1, two);
    for (let s = 0; s < 150 && g.s.objective?.id === 'queue'; s++) run(g, 1, { at: LOOP });
    assert.ok(everybody(g.runtime), two.join());
    assert.equal(how(g.runtime), BORED);
  }
});
test('nobody is left standing if the crew walks on to the tower', () => {
  const g = stands();
  g.runtime.act({ goto: 'tower' });
  run(g, PATIENCE + 60, { at: LOOP });
  assert.ok(!held(g.runtime));
  assert.ok(everybody(g.runtime));
  assert.ok(!prop(g, 'stopsign').active);
});
test('somebody who joins late sees the same line and the same sign', () => {
  const g = stands(2, undefined, [-583, 13.8, -44]);
  run(g, 0.3, { who: 0, at: [STAND[0], STAND[1], STAND[2] + 1] });
  tap(g, 0);
  walk(g, 0, [-583, 13.8, -51], 1.6);
  const snapshot = (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
  const seen = snapshot.props!.find((p) => p.id === 'stopsign')!;
  assert.ok(flat(seen.position, g.s.players[0].position) < 0.2);
  const ups = snapshot.told!.map((t) => t.id);
  for (const id of ['other/comes', 'other/stands', 'other/up']) assert.ok(ups.includes(id), id);
});
test('saved in the middle of it, put back and played again: the same', () => {
  const g = stands(1, undefined, [-583, 13.8, -44]);
  run(g, 0.3, { at: [STAND[0], STAND[1], STAND[2] + 1] });
  tap(g);
  walk(g, 0, [-583, 13.8, -50], 1.6);
  const saved = g.save(), picture = () => JSON.stringify([men(g).map((i) => where(g, i).map((x) => x.toFixed(3))), prop(g, 'stopsign'), Object.entries(g.s.counters).filter(([k]) => k.startsWith('other/')).sort(), ids.map((id) => g.runtime.person(id)?.position.map((x) => x.toFixed(3)))]);
  const on = () => { walk(g, 0, [-582, 13.8, -55], 1.6); tap(g); run(g, 40); return picture(); };
  const once = on();
  g.restore(saved);
  assert.equal(bearer(g.runtime), 0);
  assert.equal(on(), once);
});
