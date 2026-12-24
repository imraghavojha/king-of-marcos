import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { BENCH, BUTTON, DOOR, FAR, LAST, NEAR, POSTS, SIGN } from '../../content/missions/13-bus-loop/life.ts';
import { ids } from '../../content/missions/13-bus-loop/places.ts';

// The ten small situations of mission 13, on the real loop. Each: nobody there, watched, used, spoiled.
const level = await levelFor('13-bus-loop');
type G = Game;
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
/** Somewhere on the loop from where nothing of this is seen, heard or touched. */
const AWAY: Vec3 = [-583, 13.8, -28];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const start = (players = 1, act = 'queue', quiet = true) => {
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
const use = (g: G, id: string, from: Vec3 = prop(g, id).position) => run(g, 2, { at: [from[0], prop(g, id).position[1] - 0.9, from[2]], buttons: Button.use });
const shoot = (g: G, at: Vec3, seconds = 1, look: Vec3 = [at[0] + 1, at[1] + 30, at[2]]) => run(g, seconds, { at, look, buttons: Button.fire });
/** So many groups stand in the line already. */
const line = (g: G, n: number) => { for (const id of ids.slice(0, n)) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; } };
const told = (g: G) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot.told!.map((t) => t.id);
/** Watches over somebody: no jump, nothing walked through. */
function watch(g: G, seconds: number, place: () => Vec3 | undefined, what: string, at: Vec3 = AWAY) {
  // The tower brings its own crew. They have nothing to do with this.
  g.s.counters.crew ??= g.s.time;
  let last: Vec3 | undefined, went = 0, inside = 0, steps = 0;
  const phases = run(g, seconds, { at, each: () => {
    const p = place();
    if (p && last) { const d = flat(p, last); assert.ok(d < 0.4, `${what} jumps ${d} m`); went += d; }
    if (p) { steps++; if (g.world.blocked(p[0], p[1] + 0.12, p[2], 0.15, 1.4)) inside++; assert.ok(Math.abs(p[1] - g.world.groundHeight(p[0], p[2], p[1] + 0.7)) < 0.35, `${what} floats at ${p}`); }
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
  const before = g.s.pickups.length;
  assert.ok(use(g, 'nineteenth', [LAST[0] + 1, 0, LAST[2]]).includes('count/handed'));
  assert.equal(g.s.pickups.length, before + 1);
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
  const g = start(), { phases, went } = watch(g, 90, () => [...prop(g, 'waiter').position], 'she');
  assert.ok(went > 8 && !phases.some((p) => p.startsWith('number/')), `${went} ${phases.join()}`);
  run(g, 20, { at: [BENCH[0] + 2, BENCH[1], BENCH[2] + 1.5] });
  assert.ok(!told(g).some((p) => p.startsWith('number/')), 'watching changes nothing');
  // Nobody has helped her, and the bus leaves.
  g.runtime.act({ goto: 'out' });
  run(g, 20, { at: AWAY });
  assert.ok(flat(prop(g, 'waiter').position, BENCH) < 4 && !told(g).includes('number/aboard'));
});
test('2 number: with her number in the window it is her bus', () => {
  const g = start(), before = g.s.pickups.length;
  assert.ok(use(g, 'card', [-567.8, 0, -42.6]).includes('number/up'));
  const { phases } = watch(g, 40, () => [...prop(g, 'waiter').position], 'she');
  assert.ok(phases.includes('number/aboard'));
  assert.ok(flat(prop(g, 'waiter').position, DOOR) < 2);
  assert.equal(g.s.pickups.length, before + 1);
});
test('2 number: shots beside her, twice she hides, the third time she goes home', () => {
  const g = start(), beside: Vec3 = [BENCH[0] + 3, BENCH[1], BENCH[2] + 3];
  for (let i = 0; i < 3; i++) { shoot(g, beside, 0.5); assert.equal(told(g).includes('number/gone'), i === 2); run(g, 12, { at: AWAY }); }
  assert.ok(!prop(g, 'card').active);
  watch(g, 20, () => [...prop(g, 'waiter').position], 'she');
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

test('saved and restored in the middle, everything goes on the same', () => {
  const g = start();
  line(g, 1);
  run(g, 20, { at: AWAY });
  twice(g, 25);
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
  assert.ok(most < 90, `${most} things`);
});
