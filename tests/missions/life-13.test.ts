import { SET_ID } from '../../src/shared/stage-set.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { lure } from '../../src/sim/lure.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { BENCH, BUTTON, BURNS, CABIN, CASES, CREST, DOOR, FAR, FOOT, FREE, FUSE, HAND, HOURS, KERB, KETTLE, LAMPS, LAST, MAT, NEAR, POSTS, seated, SIGN, STOP, WHEEL } from '../../content/missions/13-bus-loop/life.ts';
import { ids } from '../../content/missions/13-bus-loop/places.ts';

// The ten small situations of mission 13, on the real loop. Each: nobody there, watched, used, spoiled.
const level = await levelFor('13-bus-loop');
type G = Game;
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
/** Somewhere on the loop from where nothing of this is seen, heard or touched. */
const AWAY: Vec3 = [-583, 13.8, -28], AWAY_LOOP = AWAY, HOME: Vec3 = [-466, 4.4, 52];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const start = (players = 1, act = 'queue') => {
  const quiet = true, AWAY = act === 'rain' ? HOME : AWAY_LOOP;
  const g = new Game({ seed: 5, mission: '13-bus-loop', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  // Only the ten: nobody else gets in the way, and nobody is sent.
  if (quiet) { g.runtime.act({ director: false }); clear(g); }
  if (act !== 'rain') g.runtime.act({ goto: act });
  // An act wakes the director again, and fills its ground one group after the other.
  if (quiet) for (let i = 0; i < 4; i++) { g.runtime.act({ director: false }); run(g, 0.3, { at: AWAY }); clear(g); }
  return g;
};
const OURS = ['nineteen', 'cross', 'porter', 'lamp', 'drill', 'hours'];
const name = (g: G, i: number) => g.s.army.groups[g.s.army.group[i]];
const clear = (g: G) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && !OURS.includes(name(g, i))) g.runtime.retire(a.view.id[i]); };
interface How { at?: Vec3; look?: Vec3; buttons?: number; each?(events: SimEvent[]): void }
function run(g: G, seconds: number, { at, look, buttons = 0, each }: How = {}) {
  const phases: string[] = [];
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    for (const p of g.s.players) {
      if (at) { p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.7), at[2]]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: buttons & Button.fire && i % 10 ? 0 : buttons });
    }
    const { events } = g.tick();
    for (const e of events) if (e.type === 'mission') phases.push(e.phase);
    each?.(events);
  }
  return phases;
}
const men = (g: G, group: string) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0 && name(g, i) === group);
const where = (g: G, i: number): Vec3 => { const v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const up = (g: G, group: string) => men(g, group).filter((i) => !g.s.army.view.pose[i]).length;
const prop = (g: G, id: string) => g.s.props.find((p) => p.id === id)!;
/** With the button held, as a player does it, not by calling the prop. */
const use = (g: G, id: string, from: Vec3 = prop(g, id).position, each?: How['each']) => (run(g, 0.1, { at: from }), run(g, 2, { at: [from[0], prop(g, id).position[1], from[2]], buttons: Button.use, each }));
/** What has been left within two metres of a place. */
const gifts = (g: G, at: Vec3) => g.s.pickups.filter((p) => flat(p.position, at) < 2 && Math.abs(p.position[1] - at[1]) < 1.8).length;
/** Count it on the handover tick. Standing beside it collects it on the next step. */
function takeAmmo(g: G, id: string, from: Vec3, at: Vec3, phase: string) {
  let received = 0;
  const phases = use(g, id, from, (events) => {
    if (events.some((e) => e.type === 'mission' && e.phase === phase)) assert.equal(gifts(g, at), 0, 'into his hand and not onto the ground');
    received += events.filter((e) => e.type === 'supply' && e.player === 0 && e.reward === 'ammo' && e.amount > 0).length;
  });
  assert.ok(phases.includes(phase));
  assert.equal(received, 1);
  assert.equal(gifts(g, at), 0);
}
const shoot = (g: G, at: Vec3, seconds = 1, look: Vec3 = [at[0] + 1, at[1] + 30, at[2]]) => run(g, seconds, { at, look, buttons: Button.fire });
/** So many groups stand in the line already. */
const line = (g: G, n: number) => { for (const id of ids.slice(0, n)) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; } };
const told = (g: G) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot.told!.map((t) => t.id);
/** Watches over somebody: no jump, nothing walked through. */
function watch(g: G, seconds: number, place: () => Vec3 | undefined, what: string, at: Vec3 = AWAY, sits: () => boolean = () => false) {
  // The tower brings its own crew. They have nothing to do with this.
  g.s.counters.crew ??= g.s.time;
  let last: Vec3 | undefined, went = 0, inside = 0, steps = 0, off = 0;
  const phases = run(g, seconds, { at, each: () => {
    const p = place();
    if (p && last) { const d = flat(p, last); assert.ok(d < 0.4, `${what} jumps ${d} m`); went += d; }
    // The chairs have bodies since 31 December. Who sits on one is in it, with his feet on the floor under it, and getting up he steps over its seat, a third of a second. Whoever stands or walks in one still fails.
    // The bench in the shelter is one too since 1 January, and belongs to the town (51 is the parking garage with its four shelters).
    const inHis = () => sits() && (g.world.boxes[g.world.stopped]?.b === 51 || g.world.holds(g.world.stopped, p![0], p![1] + 0.1, p![2]));
    if (p) { steps++; if (g.world.blocked(p[0], p[1] + 0.12, p[2], 0.15, 1.4) && !inHis()) inside++; off = Math.abs(p[1] - g.world.groundHeight(p[0], p[2], p[1] + (sits() ? 0.4 : 0.7), false, 0.4, sits() ? SET_ID : -1)) < 0.35 ? 0 : off + 1; assert.ok(off < (Math.abs(p[1] - g.world.groundHeight(p[0], p[2], p[1] + 0.7, false, 0.4, SET_ID)) < 0.35 ? 12 : 1), `${what} floats at ${p}`); }
    last = p && [...p];
  } });
  assert.ok(inside <= steps * 0.01, `${what} is inside something for ${inside} of ${steps} steps`);
  return { phases, went };
}
/** What the ten are made of: men, props, and what has been said. */
const picture = (g: G) => JSON.stringify([OURS.flatMap((o) => men(g, o).map((i) => [o, ...where(g, i).map((x) => x.toFixed(3)), g.s.army.view.anim[i], g.s.army.view.pose[i]])), g.s.props.map((p) => [p.id, p.active, ...p.position.map((x) => x.toFixed(3))]), g.s.told]);
/** Saved in the middle, played on, put back and played again: the same. */
function twice(g: G, seconds: number, at: Vec3 = AWAY) {
  const save = g.save();
  run(g, seconds, { at });
  const once = picture(g);
  g.restore(save);
  run(g, seconds, { at });
  const [a, b] = [JSON.parse(once), JSON.parse(picture(g))];
  // The clock of the signal "restore" itself is not part of the picture.
  assert.deepEqual(b, a);
}

test('1 count: he counts his line again and again, and there is one more', () => {
  const g = start();
  assert.equal(men(g, 'nineteen').length, 1);
  assert.ok(!run(g, 8, { at: AWAY }).some((p) => p.startsWith('count/')), 'nobody counts an empty line');
  line(g, 1);
  const him = () => where(g, men(g, 'nineteen')[0]);
  const { phases, went } = watch(g, 125, () => [...prop(g, 'tally').position], 'the driver');
  assert.ok(phases.filter((p) => p === 'count/again').length >= 2 && phases.includes('count/more') && !phases.includes('count/right'), phases.join());
  assert.ok(went > 60, `he went ${went} m`);
  assert.ok(flat(him(), LAST) < 0.3);
  assert.equal(up(g, 'nineteen'), 0);
  // Watched from two metres he stays where he is.
  run(g, 20, { at: [LAST[0] + 1.6, LAST[1], LAST[2] - 1.4] });
  assert.ok(flat(him(), LAST) < 0.3 && prop(g, 'nineteenth').active);
});
test('1 count: used, he hands over what he shot with, and from then on the number is right', () => {
  const g = start();
  line(g, 1);
  run(g, 14, { at: AWAY });
  takeAmmo(g, 'nineteenth', [LAST[0] + 1, 0, LAST[2]], LAST, 'count/handed');
  assert.ok(run(g, 70, { at: AWAY }).includes('count/right'));
  // He gets in with the others.
  g.runtime.act({ goto: 'out' });
  assert.ok(run(g, 1, { at: AWAY }).includes('count/rides'));
  assert.equal(men(g, 'nineteen').length, 0);
});
test('1 count: spoiled, he runs and does not come back', () => {
  const g = start();
  line(g, 1);
  run(g, 14, { at: AWAY });
  shoot(g, [LAST[0] + 2, LAST[1], LAST[2] + 2]);
  assert.ok(told(g).includes('count/ran') && !prop(g, 'nineteenth').active);
  run(g, 45, { at: [-592, 13.5, -38] });
  assert.equal(men(g, 'nineteen').length, 0);
  assert.equal(up(g, 'nineteen'), 0);
  run(g, 20, { at: AWAY });
  assert.ok(told(g).includes('count/right') && !told(g).includes('count/more'));
});

test('2 number: she gets up, looks at the front of that bus and sits down again', () => {
  const g = start(), { phases, went } = watch(g, 90, () => [...prop(g, 'waiter').position], 'she', AWAY, () => seated(prop(g, 'waiter').position));
  assert.ok(went > 8 && !phases.some((p) => p.startsWith('number/')), `${went} ${phases.join()}`);
  run(g, 20, { at: [BENCH[0] + 2, BENCH[1], BENCH[2] + 1.5] });
  assert.ok(!told(g).some((p) => p.startsWith('number/')), 'watching changes nothing');
  // Nobody has helped her, and the bus leaves.
  g.runtime.act({ goto: 'out' });
  run(g, 20, { at: AWAY });
  assert.ok(flat(prop(g, 'waiter').position, BENCH) < 4 && !told(g).includes('number/aboard'));
});
test('2 number: with her number in the window it is her bus', () => {
  const g = start();
  assert.ok(use(g, 'card', [-567.8, 0, -42.6]).includes('number/up'));
  const { phases } = watch(g, 40, () => [...prop(g, 'waiter').position], 'she', AWAY, () => seated(prop(g, 'waiter').position));
  assert.ok(phases.includes('number/aboard'));
  assert.ok(flat(prop(g, 'waiter').position, DOOR) < 2);
  assert.equal(gifts(g, BENCH), 1);
});
test('2 number: shots beside her, twice she hides, the third time she goes home', () => {
  const g = start(), beside: Vec3 = [BENCH[0] + 3, BENCH[1], BENCH[2] + 3];
  for (let i = 0; i < 3; i++) { shoot(g, beside, 0.5); assert.equal(told(g).includes('number/gone'), i === 2); run(g, 12, { at: AWAY }); }
  assert.ok(!prop(g, 'card').active);
  watch(g, 20, () => [...prop(g, 'waiter').position], 'she', AWAY, () => seated(prop(g, 'waiter').position));
  assert.ok(flat(prop(g, 'waiter').position, BENCH) > 12);
});

test('3 lookout: every flight of arrows is announced before it is heard', () => {
  const g = start();
  line(g, 1);
  const { phases, went } = watch(g, 160, () => [...prop(g, 'attendant').position], 'the lookout');
  const order = phases.filter((p) => p === 'look/warns' || p === 'queue/down');
  assert.ok(order.length >= 8 && went > 15, `${order.join()} ${went}`);
  order.forEach((p, i) => assert.equal(p, i % 2 ? 'queue/down' : 'look/warns'));
});
test('3 lookout: the saucepan turns heads below, again after nine seconds; a shot makes him hide', () => {
  const g = start(), above = POSTS[0];
  let heads = 0;
  g.runtime.act({ spawn: { unit: 'levy', at: [-603, 14.05, -30], group: 'below', pose: 'guard', fixed: true } });
  assert.ok(use(g, 'pan', above).includes('look/pan'));
  heads = g.s.lures.length;
  assert.ok(heads > 0, 'nobody turns round');
  assert.ok(!prop(g, 'pan').active);
  run(g, 10, { at: AWAY });
  assert.ok(prop(g, 'pan').active && use(g, 'pan', above).includes('look/pan'));
  line(g, 1);
  run(g, 2, { at: AWAY });
  shoot(g, [POSTS[0][0] - 3, 21.29, POSTS[0][2]], 0.5);
  assert.ok(told(g).includes('look/hides'));
  assert.ok(!run(g, 30, { at: AWAY }).includes('look/warns'), 'he warns although he hides');
  assert.ok(run(g, 70, { at: AWAY }).includes('look/warns'), 'he never comes back');
  g.runtime.act({ goto: 'tower' });
  watch(g, 15, () => [...prop(g, 'attendant').position], 'the lookout', [-617, 24.9, -36]);
  assert.ok(told(g).includes('look/leaves') && flat(prop(g, 'attendant').position, POSTS[0]) > 15);
});

test('4 crossing: they wait for the sign, cross an empty street, and wait to come back', () => {
  const g = start(), v = g.s.army.view, front = () => men(g, 'cross')[0], sides = new Set<string>();
  assert.equal(men(g, 'cross').length, 3);
  const { phases, went } = watch(g, 100, () => { const p = where(g, front()); if (flat(p, NEAR) < 1) sides.add('near'); if (flat(p, FAR) < 1) sides.add('far'); return p; }, 'the sergeant');
  assert.ok(sides.size === 2 && went > 25 && phases.filter((p) => p === 'cross/white').length === 2, `${[...sides]} ${went}`);
  assert.equal(up(g, 'cross'), 0);
  assert.ok(v.count > 0);
  // Somebody stands next to them and waits as well.
  run(g, 20, { at: [NEAR[0] - 1, NEAR[1], NEAR[2] + 3] });
  assert.equal(up(g, 'cross'), 0);
});
test('4 crossing: pressed for them they go, and do not come back', () => {
  const g = start();
  assert.ok(use(g, 'button', [BUTTON[0] - 0.8, 0, BUTTON[2] + 0.8]).includes('cross/pressed'));
  run(g, 14, { at: AWAY });
  assert.ok(men(g, 'cross').every((i) => flat(where(g, i), NEAR) > 12), 'still there');
  run(g, 30, { at: AWAY });
  assert.equal(men(g, 'cross').length, 0);
});
test('4 crossing: shot at, they are furious and still wait for the sign; without a sign they wait for ever', () => {
  const side: Vec3 = [-504, 7.6, -86], g = start();
  shoot(g, side, 0.5);
  assert.ok(told(g).includes('cross/angry'));
  assert.equal(up(g, 'cross'), 0);
  assert.ok(run(g, 40, { at: AWAY }).includes('cross/white'));
  assert.equal(up(g, 'cross'), 3);
  const h = start(), from: Vec3 = [-505, 7.7, -84];
  shoot(h, from, 3, SIGN);
  assert.ok(told(h).includes('cross/dark'), 'the sign cannot be hit');
  run(h, 60, { at: AWAY });
  assert.equal(up(h, 'cross'), 0);
  assert.ok(men(h, 'cross').every((i) => flat(where(h, i), NEAR) < 2.5));
  // One of them is hurt, and that is enough even for them. He fights, the two others go home.
  h.s.army.hp[men(h, 'cross')[1]] -= 1;
  run(h, 40, { at: AWAY });
  assert.ok(men(h, 'cross').length < 2);
});

test('5 soup: up with an empty cart, and down with it again', () => {
  const g = start(), man = () => men(g, 'porter')[0];
  assert.equal(men(g, 'porter').length, 1);
  let top = 99, bottom = 99, apart = 0;
  const { phases, went } = watch(g, 90, () => { const p = where(g, man()), cart = prop(g, 'soup').position; top = Math.min(top, flat(p, CREST)); if (top < 1) bottom = Math.min(bottom, flat(p, FOOT)); apart = Math.max(apart, flat(p, cart)); return p; }, 'the porter');
  assert.ok(top < 0.5 && bottom < 0.5 && went > 70, `${top} ${bottom} ${went}`);
  assert.ok(apart < 2.2, `the cart is ${apart} m away from him`);
  assert.ok(phases.includes('soup/up') && phases.includes('soup/down') && !phases.includes('soup/empty'));
  // Somebody stands in his way for a while: he shows what is in it, once, and goes on.
  const p = where(g, man()), met = run(g, 12, { at: [p[0] + 1.5, p[1], p[2] - 1.5] });
  assert.ok(met.includes('soup/empty'));
  assert.equal(up(g, 'porter'), 0);
});
test('5 soup: let go on the ramp it runs down by itself, and heads turn below', () => {
  const g = start();
  run(g, 34, { at: AWAY });
  g.runtime.act({ spawn: { unit: 'levy', at: [-622, 14.05, -16], group: 'below', pose: 'guard', fixed: true } });
  const from = [...prop(g, 'soup').position] as Vec3;
  assert.ok(from[1] > 16.5, `it is only at ${from}`);
  assert.ok(use(g, 'soup').includes('soup/rolls'));
  const { phases } = watch(g, 9, () => { const [x, y, z] = prop(g, 'soup').position; return [x, y - HAND, z]; }, 'the cart');
  assert.ok(phases.includes('soup/crash') && flat(prop(g, 'soup').position, FOOT) < 0.2);
  assert.ok(g.s.lures.length > 0, 'nobody hears it');
  assert.ok(gifts(g, FOOT) >= 1);
  run(g, 60, { at: [-592, 13.5, -38] });
  assert.equal(up(g, 'porter'), 0);
});
test('5 soup: at a shot he runs, and the cart stays and can still be let go', () => {
  const g = start();
  run(g, 25, { at: AWAY });
  const p = where(g, men(g, 'porter')[0]);
  shoot(g, [p[0] + 4, p[1] - 0.5, p[2] + 4], 0.5);
  assert.ok(told(g).includes('soup/flees'));
  run(g, 40, { at: [-592, 13.5, -38] });
  assert.equal(men(g, 'porter').length, 0);
  assert.ok(use(g, 'soup').includes('soup/rolls'));
  assert.ok(run(g, 12, { at: AWAY }).includes('soup/crash'));
});

test('6 camp: the kettle, the key under the mat, and four pairs of shoes that are gone when their owners have come past', () => {
  const g = start();
  assert.ok(!run(g, 40, { at: AWAY }).some((p) => p.startsWith('camp/')));
  assert.ok(!run(g, 5, { at: [KETTLE[0] + 1.5, KETTLE[1], KETTLE[2]] }).some((p) => p.startsWith('camp/')));
  assert.ok(use(g, 'kettle').includes('camp/tea') && use(g, 'mat').includes('camp/key'));
  assert.equal(gifts(g, KETTLE), 0, 'he has drunk it');
  shoot(g, KETTLE, 0.5);
  assert.ok(!told(g).includes('camp/spilt'), 'there is nothing left in it');
  g.s.counters['go/deck'] = 1;
  assert.ok(run(g, 14, { at: AWAY }).includes('camp/shoes'));
  const h = start();
  shoot(h, [KETTLE[0] + 1, KETTLE[1], KETTLE[2]], 0.5);
  assert.ok(told(h).includes('camp/spilt') && (run(h, 1, { at: AWAY }), !prop(h, 'kettle').active) && prop(h, 'mat').active);
  assert.ok(flat(MAT, KETTLE) > 2);
});

test('7 lamp: it goes out while he stands still, and on when he lifts his arms', () => {
  const g = start(), man = () => men(g, 'lamp')[0], lit: number[] = [];
  const { phases, went } = watch(g, 125, () => where(g, man()), 'the penitent');
  for (let k = 0; k < 4; k++) assert.ok(phases.filter((p) => p === 'bay/' + k).length >= 1, 'bay ' + k);
  assert.ok(went > 30, `${went}`);
  // He is under lamp k for thirty seconds: walks there, stands until it is dark, and asks for it.
  const s = g.s.counters; for (let k = 0; k < 4; k++) lit.push((g.s.time - s['bay/' + k]) / 30);
  assert.ok(lit.filter((t) => t > BURNS).length >= 2, `all of them burn: ${lit}`);
  assert.ok(!phases.some((p) => p.startsWith('lamp/')));
  // A soldier or a player who walks below it is seen as well.
  const dark = lit.findIndex((t) => t > BURNS);
  const after = run(g, 0.1, { at: AWAY }).length, a = g.s.players[0];
  a.position = [...LAMPS[dark]];
  const seen: string[] = [];
  for (let i = 0; i < 20; i++) { a.position = [LAMPS[dark][0] + 0.05 * i, LAMPS[dark][1], LAMPS[dark][2]]; a.velocity = [1.5, 0, 0]; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); for (const e of g.tick().events) if (e.type === 'mission') seen.push(e.phase); }
  assert.ok(after >= 0 && seen.includes('bay/' + dark), seen.join());
});
test('7 lamp: whoever stands still with him has a friend; whoever pulls the fuse frightens him; whoever shoots lights his way', () => {
  const g = start();
  run(g, 9, { at: AWAY });
  const p = where(g, men(g, 'lamp')[0]), beside: Vec3 = [p[0] + 2.5, p[1], p[2] + 1], before = gifts(g, p);
  const phases = run(g, 14, { at: beside });
  assert.ok(phases.includes('lamp/met') && phases.includes('lamp/both'));
  assert.equal(gifts(g, p), before + 1);
  assert.equal(up(g, 'lamp'), 0);
  const h = start();
  assert.ok(use(h, 'fuse', LAMPS[0].map((x, i) => (i === 1 ? x : FUSE[i] + (x - FUSE[i]) * 0.15)) as Vec3).includes('lamp/off'));
  assert.ok(!run(h, 45, { at: AWAY }).some((q) => q.startsWith('bay/')));
  assert.equal(men(h, 'lamp').length, 0);
  const k = start();
  run(k, 9, { at: AWAY });
  shoot(k, beside, 0.5);
  assert.ok(told(k).includes('lamp/flees'));
  const lights = run(k, 40, { at: AWAY });
  assert.ok(lights.includes('bay/2') && lights.includes('bay/3'), lights.join());
  assert.equal(men(k, 'lamp').length, 0);
});

test('8 drill: in, a curve to the left, a curve to the right, and out', () => {
  const g = start(1, 'rain'), v = g.s.army.view;
  assert.equal(men(g, 'drill').length, 5);
  let sat = 0;
  const far: Vec3 = [-466, 4.4, 52];
  const { went } = watch(g, 110, () => { const rows = men(g, 'drill').slice(1); sat = Math.max(sat, rows.filter((i) => v.pose[i] === 1).length); return where(g, rows[0]); }, 'the first', far, () => v.pose[men(g, 'drill')[1]] === 1);
  assert.equal(g.s.objective?.id, 'rain');
  assert.equal(sat, 4);
  assert.ok(went > 12, `${went}`);
  const phases = run(g, 20, { at: [CABIN[0] - 3, CABIN[1], CABIN[2] + 4] });
  assert.ok(phases.includes('drill/met'));
  assert.equal(up(g, 'drill'), 0);
});
test('8 drill: there is a seat free; and at a shot they get off in the right order', () => {
  const g = start(1, 'rain');
  assert.ok(use(g, 'seat', [FREE[0] - 0.9, 0, FREE[2]]).includes('drill/guest'));
  assert.equal(gifts(g, FREE), 0);
  assert.equal(up(g, 'drill'), 0);
  const h = start(1, 'rain');
  run(h, 14, { at: [-466, 4.4, 52] });
  shoot(h, [CABIN[0], CABIN[1], CABIN[2] + 8], 0.5);
  assert.ok(told(h).includes('drill/stop') && !prop(h, 'seat').active);
  assert.ok(flat(where(h, men(h, 'drill')[4]), CABIN) < 3, 'the last one does not push');
  for (const i of men(h, 'drill')) assert.ok(flat(where(h, i), WHEEL) < 12);
  watch(h, 8, () => (men(h, 'drill').length > 1 ? where(h, men(h, 'drill')[1]) : undefined), 'the first', [-466, 4.4, 52], () => h.s.army.view.pose[men(h, 'drill')[1]] === 1);
  run(h, 40, { at: [-466, 4.4, 52] });
  assert.equal(men(h, 'drill').length, 0);
});

test('a shot on the floor below, or outside on the Mall, frightens nobody up here', () => {
  const g = start(1, 'rain');
  shoot(g, [-523, 4.8, -1], 1);
  shoot(g, [CABIN[0], CABIN[1] - 4.7, CABIN[2]], 1);
  assert.ok(!told(g).includes('drill/stop'));
  assert.equal(men(g, 'drill').length, 5);
  const h = start(), man = men(h, 'lamp')[0], [x, , z] = where(h, man);
  shoot(h, [x + 3, 14.05, z], 1);
  assert.ok(!told(h).includes('lamp/flees'));
});

test('9 luggage: eleven, then two; the last can be opened, and a shot makes them fall', () => {
  const g = start();
  // Nothing else stands where a case stands. The case itself has a body since 31 December.
  for (const at of CASES) assert.ok(!g.world.blocked(at[0], at[1] + 0.1, at[2], 0.2, 0.6) || g.world.holds(g.world.stopped, at[0], at[1] + 0.1, at[2]), `${at}`);
  assert.ok(!run(g, 20, { at: [CASES[5][0] - 1, 14.27, CASES[5][2] - 1] }).some((p) => p.startsWith('cases/')));
  takeAmmo(g, 'case', [CASES[10][0] - 0.8, 0, CASES[10][2] - 0.4], CASES[10], 'cases/open');
  g.s.counters['go/ballroom'] = 1;
  // At the pace of the game they need 16 s; the 14 s that stood here were for the faster one the tests had until 31 December. What counts is that they are there then.
  let taken = false;
  for (let k = 0; k < 20 * 30 && !taken; k++) taken = run(g, 1 / 30, { at: AWAY }).includes('cases/taken');
  const lead = g.runtime.person('ballroom')!.position;
  assert.ok(taken, 'nobody took them');
  assert.ok(Math.hypot(lead[0] - CASES[5][0], lead[2] - CASES[5][2]) < 4, `taken from afar: ${lead}`);
  const h = start();
  shoot(h, [CASES[5][0] - 1.5, 14.27, CASES[5][2] - 1.5], 0.5);
  assert.ok(told(h).includes('cases/fall') && prop(h, 'case').active);
});

test('10 hours: they sit, they stand up when it is time, nothing comes, they sit down', () => {
  const g = start(1, 'out'), v = g.s.army.view, far: Vec3 = [-560, 0, 200], did = new Set<number>();
  // The bus stays where it is.
  g.runtime.act({ throttle: 'coach', enabled: false });
  assert.equal(men(g, 'hours').length, 4);
  const { phases, went } = watch(g, 95, () => { const i = men(g, 'hours')[1]; did.add(v.pose[i]); return where(g, i); }, 'one of them', far);
  assert.ok(did.has(1) && did.has(8) && went > 6, `${[...did]} ${went}`);
  assert.ok(!phases.some((p) => p.startsWith('hours/')), phases.join());
  run(g, 15, { at: [STOP[0] + 3, STOP[1], STOP[2] - 1] });
  assert.equal(up(g, 'hours'), 0);
});
test('10 hours: then it comes, and they kneel; and they are there for the next one', () => {
  const g = start(1, 'out'), bus = g.runtime.vehicle('coach')!, far: Vec3 = [-560, 0, 200], heard: string[] = [];
  for (let i = 0; i < 24 * 10; i++) { const t = i / 240 * 120 - 60; bus.position = [-646.5 + 0.756 * t, 7, 105.7 + 0.655 * t]; bus.route = []; bus.speed = 0; heard.push(...run(g, 0.1, { at: far })); if (Math.abs(t) < 0.3) assert.ok(men(g, 'hours').every((k, n) => flat(where(g, k), KERB[n]) < 0.6), 'they are not at the kerb'); }
  assert.ok(heard.includes('hours/comes') && heard.includes('hours/went'));
  run(g, 60, { at: far });
  assert.equal(men(g, 'hours').length, 4);
  assert.equal(up(g, 'hours'), 0);
});
test('10 hours: without their book they go after the bus; a shot sends them off', () => {
  const g = start(1, 'out');
  assert.ok(use(g, 'timetable', [HOURS[0] + 1, 0, HOURS[2] - 0.6]).includes('hours/torn'));
  run(g, 50, { at: [-560, 0, 200] });
  assert.equal(men(g, 'hours').length, 0);
  const h = start(1, 'out');
  shoot(h, [STOP[0] + 6, STOP[1], STOP[2] - 6], 0.5);
  assert.ok(told(h).includes('hours/flee'));
  run(h, 30, { at: [-560, 0, 200] });
  assert.equal(men(h, 'hours').length, 0);
});

test('a noise in the dark leads none of them away from what they do', () => {
  const g = start();
  run(g, 9, { at: AWAY });
  const i = men(g, 'lamp')[0], p = where(g, i), h = g.save();
  run(g, 12, { at: AWAY });
  const quiet = where(g, i);
  g.restore(h);
  lure(g, [p[0] + 6, p[1], p[2] + 3], 14);
  assert.ok(g.s.lures.length > 0);
  run(g, 12, { at: AWAY });
  assert.deepEqual(where(g, i), quiet);
});
test('saved and restored in the middle, everything goes on the same', () => {
  const g = start();
  line(g, 1);
  run(g, 20, { at: AWAY });
  twice(g, 25);
  // And in the middle of what somebody has begun.
  for (const id of ['card', 'button', 'soup', 'fuse', 'seat']) { const h = start(); run(h, 22, { at: AWAY }); use(h, id, id === 'fuse' ? [FUSE[0] + (LAMPS[0][0] - FUSE[0]) * 0.15, 0, FUSE[2] + (LAMPS[0][2] - FUSE[2]) * 0.15] : undefined); assert.ok(told(h).includes(id), id); twice(h, 6); }
});
test('whoever joins late is told everything and sees everybody where they are', () => {
  const g = start(2);
  line(g, 1);
  run(g, 45, { at: AWAY });
  g.leave(1);
  g.join({ id: 1, name: '', character: 'aadin' });
  run(g, 0.1, { at: AWAY });
  const s = (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
  for (const k of ['count/again', 'cross/red']) assert.ok(s.told!.some((t) => t.id === k), k);
  for (const k of ['tally', 'waiter', 'attendant']) assert.deepEqual(s.props!.find((p) => p.id === k)!.position, prop(g, k).position);
});
test('for somebody who ignores all of them nothing is any longer, and no goal waits for one', () => {
  const g = start();
  line(g, 3);
  run(g, 4, { at: AWAY });
  assert.equal(g.s.objective?.id, 'tower');
});
test('the stage draws each of them where the simulation has them, nothing twice, and nothing without a place', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { busLoop } = await import('../../src/client/stage/missions/13.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const g = start(), time = new Timeline();
  let events: SimEvent[] = [], most = 0;
  const from = (at: Vec3) => {
    const s = structuredClone((g as unknown as { output: { snapshot: Snapshot } }).output.snapshot);
    s.players = s.players.map((p) => ({ ...p, position: at }));
    const f = time.read(g.mission, s, events);
    events = [];
    common(f, null, 1);
    busLoop(f);
    const keys = f.notes.map((n) => n.key), ours = f.notes.filter((n) => n.key.startsWith('life/'));
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); }
    most = Math.max(most, ours.length);
    return f.notes;
  };
  const step = (seconds: number) => { for (let i = 0; i < seconds * 2; i++) run(g, 0.5, { at: AWAY, each: (e) => events.push(...e) }), from(AWAY); };
  line(g, 1);
  step(28);
  const who = (key: string, at: Vec3) => from(at).filter((n) => n.key === key);
  assert.equal(who('driver', AWAY).length, 1);
  assert.ok(flat(who('driver', AWAY)[0].position, prop(g, 'tally').position) < 0.1 && flat(prop(g, 'tally').position, DOOR) > 3);
  assert.equal(who('waiter', AWAY).length, 1);
  assert.equal(who('attendant', AWAY).length, 1);
  assert.ok(from(NEAR).some((n) => n.key === 'life/signLed1'));
  use(g, 'card', [-567.8, 0, -42.6]);
  step(50);
  assert.equal(who('waiter', AWAY)[0].pose, 'sit');
  for (const act of ['tower', 'out']) { g.runtime.act({ goto: act }); step(4); assert.equal(who('waiter', AWAY).length, 1); }
  // And beside each of the other six, before and after.
  const places: Record<string, Vec3> = { camp: KETTLE, lamp: LAMPS[1], drill: CABIN, cases: CASES[5], hours: STOP };
  const looks = () => { for (const [name, at] of [...Object.entries(places), ['soup', [...prop(g, 'soup').position] as Vec3] as const]) assert.ok(from(at).some((n) => n.key.startsWith('life/') && flat(n.position, at) < 6), name); };
  looks();
  for (const [signal] of Object.entries({ 'soup/rolls': 1, 'soup/crash': 1, 'soup/empty': 1, 'camp/tea': 1, 'camp/key': 1, 'camp/spilt': 1, 'camp/shoes': 1, 'lamp/off': 1, 'drill/guest': 1, 'drill/stop': 1, 'cases/open': 1, 'cases/fall': 1, 'cases/taken': 1, 'hours/torn': 1, 'hours/comes': 1 })) { g.runtime.act({ signal }); step(1); looks(); }
  step(8);
  looks();
  assert.ok(most < 110, `${most} things`);
});
test('whoever is left on the garage without a bus sees one light after the other down its stair, and what he has passed is dark', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { busLoop } = await import('../../src/client/stage/missions/13.ts');
  const g = start(1, 'out'), time = new Timeline(), p = g.s.players[0];
  const lit = (at: Vec3) => { p.position = [...at]; p.velocity = [0, 0, 0]; p.health = 100; const f = time.read(g.mission, structuredClone(g.tick().snapshot), g.events); busLoop(f); return f.notes.filter((n) => /^(roof\d|down\d+fire)$/.test(n.key) && (n.cd ?? 0) > 100).map((n) => ({ key: n.key, at: [...n.position] as Vec3 })); };
  const seen = (at: Vec3) => lit(at).filter((n) => !g.world.covered(at[0], at[1] + 1.5, at[2], n.at[0], n.at[1] + 0.2, n.at[2])).map((n) => n.key);
  // The torn wall, the roof, before the door, and then from corner to corner.
  for (const [at, next] of [
    [[-611.7, 24.9, -44.7], 'roof2'], [[-610.5, 24.9, -19], 'roof2'], [[-612.5, 24.9, -11], 'down0fire'], [[-606, 23.1, -2.6], 'down1fire'], [[-610.3, 21.3, -5.6], 'down2fire'],
    [[-609.9, 21.3, -7], 'down3fire'], [[-606, 19.5, -2.6], 'down4fire'], [[-610.3, 17.7, -5.6], 'down5fire'], [[-609.9, 17.7, -7], 'down6fire'], [[-606, 15.9, -2.6], 'down7fire'],
  ] as [Vec3, string][]) assert.ok(seen(at).includes(next), `${next} from ${at}: ${seen(at)}`);
  assert.deepEqual(lit([-610.3, 17.7, -5.6]).map((n) => n.key).filter((k) => /^(roof.|down[0-3]fire)$/.test(k)), [], 'nothing above him draws him back');
  assert.deepEqual(lit([-596, 13.9, -40]), [], 'and nothing is lit up there for whoever is down');
});
