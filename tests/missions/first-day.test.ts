import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { anim } from '../../src/sim/state.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { areas, CLASS, corridorStarts, structures, THEIRS } from '../../content/missions/16-first-day/places.ts';
import { ALL } from '../../content/missions/16-first-day/king.ts';
import { chosen } from '../../content/missions/16-first-day/fray.ts';
import { lines } from '../../content/missions/16-first-day/lines.ts';
import { FRIENDS, here } from '../../content/missions/16-first-day/friends.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// The finale on flat, empty ground, and nobody shoots back. The lab plays it in the real place.
const WALL: Vec3 = [-343, -3.7, 45];
function start(act?: string) {
  const mission = firstDay();
  // No panels under anybody: only the stockade matters here.
  mission.structures = structures.filter((b) => b.id === THEIRS);
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 2400 });
  // Flat ground lies at 0, and so must everything that is used on it. The ridge is a floor of its own.
  for (const p of g.s.props) if (p.position[1] < 3) p.position = [p.position[0], 0.5, p.position[2]];
  if (act) { g.s.next = act; run(g, 0.1); }
  return g;
}
function run(g: Game, seconds: number, at?: Vec3, buttons = 0) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const p = g.s.players[0];
    if (at) { p.position = [...at]; p.velocity = [0, 0, 0]; }
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons });
    events.push(...g.tick().events);
  }
  return events;
}
const act = (g: Game) => g.s.objective?.id;
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const men = (g: Game, group: string) => { const a = g.s.army, k = a.groups.indexOf(group); return [...a.group.subarray(0, a.view.count).keys()].filter((i) => a.group[i] === k); };

for (const [how, begin] of [
  ['the basket', (g: Game) => run(g, 0.5, [areas.basket.center[0], 0, areas.basket.center[2]], Button.use)],
  ['walking out', (g: Game) => run(g, 0.2, [-300, -8, 40])],
  ['waiting', (g: Game) => run(g, 45, WALL)],
] as const)
  test('the siege begins by ' + how, () => {
    const g = start();
    assert.equal(heard(run(g, 2, WALL), 'quad/lamps'), 0);
    assert.equal(heard(begin(g), 'quad/lamps'), 1);
  });

/** Straight to the towers. */
function towers(g: Game) { g.s.counters.lamps = g.s.time - 79 * 30; run(g, 0.2, WALL); assert.equal(men(g, 'tower0').length, 1); }
/** On the flat ground of these tests there is nothing to climb over, so only the way is tested: who comes, who goes, who falls. */
const onTheWay = (g: Game, k: number) => { const v = g.s.army.view; return men(g, 'assault').filter((i) => g.s.army.hp[i] > 0 && g.s.counters[`up/${v.id[i]}/w`] === k); };
function siege(g: Game, seconds: number) { g.s.counters.lamps = g.s.time - 18 * 30; return run(g, seconds, WALL); }
test('who may come up at the wall: four for each of three and four players, and for one and two exactly who came before', () => {
  // Forty men in a row, every seventh has a crossbow. All players stand at the same end of it.
  const bow = (i: number) => i % 7 === 6, row = (x: number) => Array.from({ length: 40 }, (_, i) => [i, Math.abs(i - x)] as const).sort((m, n) => m[1] - n[1] || m[0] - n[0]);
  // As it stood in the file before there was a difference.
  const before = (orders: ReturnType<typeof row>[], shoots: number) => orders.flatMap((order) => [...order.slice(0, 4), ...order.slice(4).filter(([i, far]) => bow(i) && far < 42).slice(0, shoots)].map(([i]) => i));
  for (const orders of [[row(0)], [row(0), row(1)], [row(3), row(30)]]) for (const shoots of [0, 1]) assert.deepEqual(chosen(orders, bow, shoots, false), before(orders, shoots));
  for (const crew of [3, 4]) {
    const orders = Array.from({ length: crew }, (_, k) => row(k)), all = chosen(orders, bow, 1, true);
    assert.equal(new Set(before(orders, 1)).size < 10, true);
    // Four each, and one more with a crossbow for each as long as there is one within reach.
    assert.ok(all.length >= crew * 5 - 1 && all.length <= crew * 5, `${all.length} for ${crew} players`);
    assert.equal(new Set(all).size, all.length, 'somebody counts twice');
    assert.ok(all.filter((i) => !bow(i)).every((i) => i < crew * 5 + 4), 'somebody from far off takes the place of one who is near');
  }
});
test('four ladders stand at the same time, and whoever comes over is a man like any other', () => {
  const g = start(), events = siege(g, 45);
  for (let k = 0; k < 4; k++) assert.ok(heard(events, `ladder/${k}/comes`) && heard(events, `ladder/${k}/up`), String(k));
  assert.ok([0, 1, 2, 3].some((k) => (g.s.counters[`lad/${k}/over`] ?? 0) > 0), 'nobody came over');
  const v = g.s.army.view;
  for (const i of men(g, 'assault')) if (g.s.army.hp[i] > 0 && g.s.counters['up/' + v.id[i]] === undefined) assert.equal(g.s.army.passive[i], 0);
});
test('a ladder that is shoved over takes down who is on it, and nobody raises it again at once', () => {
  const g = start();
  siege(g, 1);
  for (let i = 0; i < 80 && !onTheWay(g, 2).some((j) => g.s.army.view.anim[j] === anim.climb); i++) run(g, 0.25, WALL);
  const on = onTheWay(g, 2).filter((j) => g.s.army.view.anim[j] === anim.climb);
  assert.ok(on.length);
  const [x, , z] = g.s.props.find((p) => p.id === 'ladder2')!.position;
  assert.ok(heard(run(g, 1.2, [x, 0, z], Button.use), 'ladder/2/falls'), 'it still stands');
  assert.ok(on.every((j) => !(g.s.army.hp[j] > 0)));
  assert.equal(heard(run(g, 12, WALL), 'ladder/2/up'), 0);
});
test('when the wall is decided nobody is left hanging on a ladder', () => {
  const g = start();
  siege(g, 30);
  g.s.counters.last = g.s.time;
  run(g, 0.3, WALL);
  assert.deepEqual(Object.keys(g.s.counters).filter((k) => /^up\//.test(k)), []);
  assert.ok(g.s.props.filter((p) => /^ladder\d$/.test(p.id)).every((p) => !p.active));
});
test('bullets do nothing to a tower, the rockets burn both', () => {
  const g = start();
  towers(g);
  const [i] = men(g, 'tower0'), full = g.s.army.hp[i];
  g.s.army.hp[i] -= 40;
  run(g, 0.2, WALL);
  assert.equal(g.s.army.hp[i], full);
  // Not before the first bridge has been on the wall for a while: until then they have to be fought there.
  assert.ok(!g.s.props.find((p) => p.id === 'rack')!.active);
  let bridge = -1;
  for (let t = 0; t < 90 && !g.s.props.find((p) => p.id === 'rack')!.active; t++) if (heard(run(g, 1, WALL), 'tower0/bridge')) bridge = t;
  assert.ok(bridge > 0 && g.s.props.find((p) => p.id === 'rack')!.active);
  assert.equal(heard(run(g, 0.4, [areas.rack.center[0], 0, areas.rack.center[2]], Button.use), 'rack/lit'), 1);
  const events = run(g, 16, WALL);
  for (const k of [0, 1]) assert.ok(heard(events, `tower${k}/burns`), 'tower ' + k);
  assert.ok(heard(events, 'tower1/falls') && !heard(events, 'tower0/falls'), 'the first one is still needed');
  assert.ok(heard(events, 'light/runs') || act(g) === 'breach', 'then the man with the light');
});
test('the sentence about the host stands alone, and nobody talks of the rack once something burns', () => {
  const g = start();
  towers(g);
  // Everything about the towers and the gate has been said by then.
  run(g, 12, WALL);
  g.s.counters['tower0/here'] = g.s.time - 7 * 30;
  run(g, 0.1, WALL);
  g.s.army.hp[men(g, 'tower0')[0]] = 1;
  const events: [number, SimEvent][] = [];
  for (let t = 0; t < 60 * 10; t++) events.push(...run(g, 0.1, WALL).map((e): [number, SimEvent] => [t / 10, e]));
  const seen = events.find(([, e]) => e.type === 'mission' && e.phase === 'quad/seen')![0];
  const said = events.filter(([t, e]) => e.type === 'line' && t >= seen && t < seen + 5.4).map(([, e]) => (e as { id: string }).id);
  assert.deepEqual(said, ['Oh my God. Look how many.']);
  assert.ok(!events.some(([, e]) => e.type === 'line' && e.id.startsWith('The rack’s by')));
});
test('no marker while they are eating, and then the basket', () => {
  const g = start();
  run(g, 6, WALL);
  assert.equal(g.s.objective!.target, null);
  run(g, 9, WALL);
  assert.deepEqual(g.s.objective!.target, areas.basket.center);
});
test('what bursts on a rolling tower stops it for a moment, and it burns only when one sees into it', () => {
  const g = start();
  towers(g);
  run(g, 6, WALL);
  const [i] = men(g, 'tower0'), at = () => g.s.army.view.x[i], events: SimEvent[] = [];
  g.s.army.hp[i] -= g.s.army.max[i] * 0.5;
  events.push(...run(g, 0.1, WALL));
  const x = at();
  events.push(...run(g, 2, WALL));
  assert.ok(Math.abs(at() - x) < 0.1 && !heard(events, 'tower0/burns'));
  assert.equal(heard(events, 'tower0/stops'), 1);
  run(g, 3, WALL);
  assert.ok(Math.abs(at() - x) > 1, 'it rolls on');
  g.s.counters['tower0/here'] = g.s.time - 7 * 30;
  run(g, 0.1, WALL);
  g.s.army.hp[i] -= g.s.army.max[i] * 0.5;
  assert.equal(heard(run(g, 0.2, WALL), 'tower0/burns'), 1);
});
test('towers that nobody burns arrive, and the siege goes on without the players', () => {
  const g = start();
  towers(g);
  const events = run(g, 140, WALL);
  assert.ok(heard(events, 'tower0/bridge') && act(g) === 'breach');
});

test('the stockade opens by hand, and by anything that breaks two bays', () => {
  const hand = start('quad');
  run(hand, 6.5, [areas.bar.center[0] - 1, 0, areas.bar.center[2]], Button.use);
  assert.ok(hand.s.counters.stockade !== undefined);
  const blast = start('quad');
  run(blast, 1, WALL);
  const base = blast.world.panelBase(THEIRS)!;
  for (const k of [3, 4]) blast.world.hp[base + k] = 0;
  run(blast, 7, WALL);
  assert.ok(blast.s.counters.stockade !== undefined);
  assert.equal(act(blast), 'hill');
});
test('behind the stockade is the hill, whatever became of the wall', () => {
  const g = start('quad');
  run(g, 0.5, areas.behind.center);
  assert.equal(act(g), 'hill');
});

test('they kneel for a lowered weapon, a shot wakes a few, and it stops when it stops', () => {
  const g = start('hill'), at = areas.flights.center, v = g.s.army.view;
  run(g, 2, at);
  const near = men(g, 'hill').filter((i) => Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 6.7);
  assert.ok(near.length && near.every((i) => v.pose[i] === 1), 'kneeling');
  assert.equal(g.runtime.remaining(), 0);
  g.events.length = 0;
  run(g, 0.2, at, Button.aim | Button.fire);
  const awake = g.runtime.remaining();
  assert.ok(awake > 0 && awake <= 9, String(awake));
  run(g, 9, at);
  assert.equal(g.runtime.remaining(), 0);
});

/** On the ridge, and he has asked. */
function asked() {
  const g = start('king');
  run(g, 0.2, areas.rope.center);
  g.s.counters.met = g.s.time - 27 * 30;
  run(g, 0.2, areas.rope.center);
  assert.ok(g.s.counters.asked !== undefined);
  return g;
}
test('wounded, horse, king, in this order, and letting go closes the sky', () => {
  const g = asked(), order = run(g, ALL + 13, areas.rope.center, Button.use).filter((e) => e.type === 'mission').map((e) => (e as { phase: string }).phase).filter((p) => /litter|horse|crossed|thread/.test(p));
  assert.deepEqual(order, ['sky/litter', 'sky/unridden-horse', 'king/crossed', 'sky/thread']);
  const short = asked();
  run(short, ALL + 0.2, areas.rope.center, Button.use);
  assert.equal(heard(run(short, 16, areas.rope.center), 'sky/closes'), 1);
});
test('nobody has to touch the rope, but for a minute nobody else does either, and he is told how', () => {
  const lazy = asked();
  assert.equal(lazy.s.objective!.goal, 'Hold the rope');
  const said = (events: SimEvent[]) => events.filter((e) => e.type === 'line' && e.id.startsWith('The rope. Hold it')).length;
  assert.equal(said(run(lazy, 5, areas.rope.center)), 0);
  assert.equal(said(run(lazy, 52, areas.rope.center)), 1);
  assert.equal(lazy.s.counters.pull, 0);
  const events = run(lazy, ALL + 35, areas.king.center);
  assert.equal(act(lazy), 'class');
  assert.ok(!events.some((e) => e.type === 'mission' && e.phase.startsWith('rope/with/')), 'nobody joins somebody who does not hold it');
  // Whoever taps it, as one does everywhere else, is told once more.
  const taps = asked();
  assert.equal(said(run(taps, 0.2, areas.rope.center, Button.use)), 0);
  assert.equal(said(run(taps, 7, areas.rope.center)), 1);
});
test('those he has set free take hold behind him one after the other, and one of each place says a word', () => {
  const g = asked(), events = run(g, ALL - 0.5, areas.rope.center, Button.use);
  assert.deepEqual(events.filter((e) => e.type === 'mission' && e.phase.startsWith('rope/with/')).map((e) => (e as { phase: string }).phase.slice(10)), FRIENDS.map((f) => f.id));
  const words = events.filter((e) => e.type === 'line').map((e) => (e as { id: string }).id);
  for (const { line } of Object.values(lines.rope)) assert.equal(words.filter((w) => w === line).length, 1, line);
  assert.equal(new Set(Object.keys(lines.rope).map((id) => FRIENDS.find((f) => f.id === id)!.from)).size, Object.keys(lines.rope).length, 'one from each place');
});
test('a dead king is still carried home', () => {
  const dead = asked();
  dead.s.army.hp[men(dead, 'king')[0]] = 0;
  assert.equal(heard(run(dead, 1, areas.rope.center), 'king/dead'), 1);
  run(dead, ALL + 17, areas.rope.center, Button.use);
  assert.equal(act(dead), 'class');
});
test('the morning: in the corridor, nobody left, no weapon to raise, and it ends in a chair', () => {
  const g = start('class');
  assert.deepEqual(g.s.players[0].position.map(Math.round), corridorStarts[0].map(Math.round));
  run(g, 8, corridorStarts[0]);
  assert.equal(g.runtime.alive(), 0);
  assert.ok(g.s.weaponsLowered);
  run(g, 60, corridorStarts[0]);
  assert.equal(act(g), 'class');
  run(g, 0.3, areas.seat.center, Button.use);
  run(g, 16, areas.seat.center);
  assert.equal(g.s.objective, null);
});
test('in class there is a chair for each of four, and nobody else is on it', () => {
  const mission = firstDay();
  mission.structures = structures.filter((b) => b.id === THEIRS);
  const g = new Game({ seed: 5, mission: mission.id, players: (['raghav', 'aadin', 'dhruv', 'mohit'] as const).map((character, id) => ({ id, name: '', character })) }, { mission, capacity: 2400 });
  g.s.next = 'class';
  for (let t = 0; t < 30 * 9; t++) g.tick();
  // The third of them is the first to sit down.
  g.s.players[2].position = [...areas.seat.center];
  g.input(2, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use });
  for (let t = 0; t < 3 && g.s.counters.seated === undefined; t++) g.tick();
  assert.ok(g.s.counters.seated !== undefined);
  const at = g.s.players.map((p) => p.position), taken = [CLASS.free, CLASS.teacher, ...CLASS.others.slice(1)];
  at.forEach((p, i) => { for (const q of [...at.filter((_, k) => k !== i), ...taken]) assert.ok(Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.6, `${i} at ${p} and ${q}`); });
});
test('only people who were set free are at the wall', () => {
  assert.equal(FRIENDS.filter((f) => here(f, undefined)).length, FRIENDS.length);
  assert.ok(!FRIENDS.filter((f) => here(f, { kitchen: false })).some((f) => f.id === 'cook'));
});

/** Down in the hall, with somebody beside him, or with nobody. */
function hall(beside: boolean, seconds: number) {
  const g = start('king'), events: SimEvent[] = [], [i] = men(g, 'king'), v = g.s.army.view;
  for (let t = 0; t < seconds * 5 && g.s.counters.above === undefined; t++) events.push(...run(g, 0.2, beside && v.y[i] < 3 ? [v.x[i] - 2, 0, v.z[i] + 1] : [-29, 0, -7]));
  return { g, events, i };
}
test('one walks beside him: three things are laid down, he asks at the ladder, and in half a minute he is above', () => {
  const { g, events, i } = hall(true, 60);
  for (const k of [0, 1, 2]) assert.equal(heard(events, 'king/lays/' + k), 1, String(k));
  const asks = events.findIndex((e) => e.type === 'line' && e.id.startsWith('My wounded cannot'));
  assert.ok(asks > events.findIndex((e) => e.type === 'mission' && e.phase === 'king/lays/2'));
  assert.ok(g.s.counters.above !== undefined && g.s.time < 48 * 30, `${g.s.time / 30} s`);
  assert.ok(g.s.army.view.y[i] > 22);
});
test('a captain who has followed them into the house keeps the peace as well', () => {
  const g = start('king');
  g.runtime.act({ spawn: { unit: 'boss', boss: 'boarCaptain', at: [-17, 0, -8], group: 'captain/redBoar', contingent: 'redBoar', fixed: true } });
  let low = 100;
  // `run` heals, so the wound has to be seen in the tick it is made.
  for (let t = 0; t < 12 * 30; t++) { for (const e of run(g, 1 / 30, [-18, 0, -7])) if (e.type === 'playerHurt') low = 0; }
  assert.equal(low, 100);
});
test('whoever leaves the king standing does not stop him', () => {
  const { g } = hall(false, 90);
  assert.ok(g.s.counters.asked !== undefined && g.s.counters.above !== undefined);
});
test('sitting down beside him is an answer too: his own men take the rope, as fast as you would', () => {
  const g = asked();
  run(g, 0.3, areas.bench.center, Button.use);
  assert.ok(g.s.counters.sits !== undefined);
  assert.ok(heard(run(g, ALL + 11, areas.bench.center), 'king/crossed'));
});
test('any gun can kill the king, and the mission answers whenever it happens', () => {
  for (const [when, line] of [['before', 'Then he goes with them'], ['leaving', 'He was the last one']] as const) {
    const g = asked(), i = men(g, 'king')[0];
    if (when === 'leaving') run(g, ALL + 1.2, areas.rope.center, Button.use);
    assert.equal(g.s.counters.leaves !== undefined, when === 'leaving');
    assert.ok(g.s.army.hp[i] > 0);
    // As a bullet does it, not as a test does.
    for (let n = 0; n < 40 && g.s.army.hp[i] > 0; n++) wound(g, i, 34, [2, 0, 0], 'bullet');
    assert.ok(g.s.army.hp[i] <= 0, 'he can be shot');
    const events = run(g, 1, areas.rope.center, Button.use);
    assert.equal(heard(events, 'king/dead'), 1);
    assert.ok(events.some((e) => e.type === 'line' && e.id.startsWith(line)), when);
    assert.ok(!heard(run(g, ALL + 27, areas.rope.center, Button.use), 'king/crossed'));
    assert.equal(act(g), 'class');
  }
});
