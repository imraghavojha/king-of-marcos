import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { hidden } from '../../src/sim/director.ts';
import { problems } from '../../src/sim/population.ts';
import { guideOf, led, startAt } from '../../src/lab/adapter.ts';
import { toLocal, toWorld } from '../../src/shared/course.ts';
import { inTheWay, Lens, sight } from '../../tools/lab/view.ts';
import { PACE } from '../../src/shared/gait.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { areas, court, held, inHall, LINE, row, seat, sides, start, table, WALK, type Side } from '../../content/missions/06-home-court/places.ts';
import { HOLDS, LEANS, unseen } from '../../content/missions/06-home-court/army.ts';
import { boardAt, CLOCK, course, T } from '../../content/missions/06-home-court/board.ts';
import { BARS, BELT, BOX, FRONT, HOOP, HORN, LEASH, LINE as THROW, PHONES, SAINT, WALL } from '../../content/missions/06-home-court/life.ts';
import { lines } from '../../content/missions/06-home-court/lines.ts';
import { Group } from 'three/webgpu';
import { CORNER, OVERLOOK, POST2 } from '../../content/missions/06-home-court/horn.ts';
import { DOOR, eight, GATE, PASSAGE } from '../../content/missions/06-home-court/lead.ts';
import { LOCKER, NOOK, ONE } from '../../content/missions/06-home-court/missing.ts';
import { BALLS, holds, things } from '../../content/missions/06-home-court/ready.ts';
import { above } from '../../content/missions/06-home-court/roof.ts';
import { EDGE, FOOT, HORNS, roofAt } from '../../content/missions/06-home-court/ladder.ts';
import { drawLoose, drawPiece } from '../../src/client/stage/heave-look.ts';
import { shape } from '../../src/client/stage/things/index.ts';
import { camp } from '../../src/client/stage/missions/06-camp.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { wayOut } from '../../content/missions/06-home-court/fall.ts';
import { RAIL } from '../../content/missions/06-home-court/board.ts';
import { ways, WAYS } from '../../src/client/combat/pall.ts';
import { halted } from '../../content/missions/06-home-court/people.ts';

// Mission 6 in the real hall. One test for each way it can be played, the wrong ones included.
const level = await levelFor('06-home-court');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, ACTS = ['yard', 'doors', 'keys', 'pens', 'out', 'missing', 'ready', 'board', 'dark', 'zero', 'roof', 'star'] as const, STEPS = ['brake', 'snaps', 'tears', 'drops', 'swings', 'runs', 'hits', 'shuts', 'quiet'] as const;
const BRIDGE = court(-1, WALK, LINE), BOARD = court(0, 9.5, 0), UP = seat(-21.4, 5), STAR = areas.star.center;
const begin = (players = 1, seed = 3) => new Game({ seed, mission: '06-home-court', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const shown = (g: Game) => (g as unknown as { output: { snapshot: Snapshot } }).output.snapshot;
const act = (g: Game) => g.runtime.id;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
interface How { at?: Vec3 | (Vec3 | undefined)[]; look?: Vec3; buttons?: number; forward?: number; holds?: true; until?(e: SimEvent[], g: Game): boolean; each?(g: Game): void }
/** Plays. Whoever has a place in `at` is held there. Everybody stays healthy. */
function run(g: Game, seconds: number, { at, look, buttons = 0, forward = 0, holds, until, each }: How = {}) {
  const events: SimEvent[] = [], places = at && typeof at[0] === 'number' ? g.s.players.map(() => at as Vec3) : ((at ?? []) as (Vec3 | undefined)[]);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const spot = places[k];
      if (spot) { p.position = [spot[0], g.world.groundHeight(spot[0], spot[2], spot[1] + 0.6), spot[2]]; p.velocity = [0, 0, 0]; }
      p.health = 100;
      const e = [p.position[0], p.position[1] + 1.62, p.position[2]], d = look && [look[0] - e[0], look[1] - e[1], look[2] - e[2]];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: forward, yaw: d ? Math.atan2(-d[0], -d[2]) : 0, pitch: d ? Math.atan2(d[1], Math.hypot(d[0], d[2])) : 0, weaponSlot: 0, buttons: !holds && buttons & (Button.fire | Button.use) && i % 10 ? 0 : buttons });
    });
    each?.(g);
    events.push(...g.tick().events);
    if (until?.(events, g)) break;
  }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const when = (events: SimEvent[], phase: string) => events.findIndex((e) => e.type === 'mission' && e.phase === phase);
const soldiers = (g: Game, test: (group: string, at: Vec3, i: number) => boolean) => { const a = g.s.army, v = a.view, out: number[] = []; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && test(a.groups[a.group[i]] ?? '', [v.x[i], v.y[i], v.z[i]], i)) out.push(i); return out; };
const alive = (g: Game, group: string) => soldiers(g, (name) => name === group).length;
const indoors = (at: Vec3) => { const [x, y, z] = inHall(at); return Math.abs(x) < 28 && Math.abs(z) < 35 && y > -1 && y < 12; };
const clear = (g: Game) => { const v = g.s.army.view; for (const i of soldiers(g, () => true).reverse()) ctx(g).retire(v.id[i]); };
const use = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
/** From an act on, as a checkpoint or somebody's save would begin it. */
function from(id: (typeof ACTS)[number], players = 1, seed = 3) {
  const g = begin(players, seed);
  startAt(g, id);
  run(g, 0.2);
  assert.equal(act(g), id);
  return g;
}
/** Onto the bridge, and as far as `step`. From there on they do nothing at all. */
function drop(g: Game, step = 'over', places: How['at'] = BRIDGE) {
  const events = run(g, 24, { at: places, look: BOARD, until: (e) => said(e, 'big/brake') });
  assert.ok(said(events, 'big/brake'), 'it has not begun');
  if (step !== 'brake') events.push(...run(g, 90, { until: (e) => said(e, 'big/' + step) }));
  assert.ok(said(events, 'big/' + step), 'never came to ' + step);
  return events;
}

test('under the roof nothing is drawn across his chest: rails to the hip, and above them only what holds him in', () => {
  for (const [id, floor] of [['span', 0], ['wayWest', 0], ['wayEast', 0], ['board', 1.98]] as const) {
    const bars = course.pieces!.find((p) => p.id === id)!.blocks.filter((b) => b.half.filter((h) => h <= 0.07).length > 1 && b.half[1] < 0.07);
    const high = (all: typeof bars) => Math.max(...all.map((b) => b.at[1] - floor));
    assert.ok(high(bars) > 2, `${id}: one climbs out over it`);
    assert.ok(high(bars.filter((b) => b.look !== 'none')) < 1.2, `${id}: a bar runs across the picture`);
  }
});
test('what they left in the stands lies on the stands, and goes in and out with the rows', () => {
  const g = begin(), notes = () => { const f = new Frame(g.mission, shown(g), new Map(), 'board', 0); homeCourt(f); return f.notes; };
  startAt(g, 'board');
  run(g, 0.2);
  const all = notes(), laid = all.filter((n) => n.model in camp && n.model !== 'standRails'), names = Object.keys(camp).length;
  assert.equal(laid.length, 8);
  assert.equal(new Set(all.filter((n) => n.model in camp).map((n) => n.model)).size, names);
  for (const n of laid) {
    const p = shape(n.model as keyof typeof camp).getAttribute('position'), c = Math.cos(n.yaw), z = Math.sin(n.yaw);
    for (let i = 0; i < p.count; i += 5) {
      const at: Vec3 = [n.position[0] + p.getX(i) * c + p.getZ(i) * z, n.position[1] + p.getY(i), n.position[2] - p.getX(i) * z + p.getZ(i) * c], [x, y, along] = inHall(at);
      // The cloth hangs over the rail at the end.
      if (Math.abs(along) > 15) continue;
      const under = at[1] - g.world.groundHeight(at[0], at[2], at[1] + 0.6);
      assert.ok(under > -0.15 && under < 1.25, `${n.key}: ${under.toFixed(2)} over what is under it, at ${x.toFixed(1)}, ${y.toFixed(1)}, ${along.toFixed(1)}`);
    }
  }
  const moving = (key: string) => inHall(notes().find((n) => n.key === key)!.position)[0], before = moving('campRows-11');
  for (const piece of ['rowsSouth', 'slideSouth']) ctx(g).act({ piece, do: 'start' });
  run(g, 7);
  assert.ok(Math.abs(before - moving('campRows-11') - 6.2) < 0.2, `in by ${(before - moving('campRows-11')).toFixed(2)} m`);
  assert.ok(Math.abs(moving('campRows-1-1') - before) < 0.01, 'the other side has gone too');
});
test('everybody has a place to stand', () => assert.deepEqual(problems(begin()), []));
test('nobody runs through the benches of their table: they are solid once those on them have got up, and go with the table', () => {
  const g = from('pens'), firm = (x: number, z: number) => { const [X, Y, Z] = court(x, 0, z); return g.world.blocked(X, Y, Z, 0.28, 1.7); };
  clear(g);
  run(g, 1, { at: UP });
  for (const x of [-2.6, 0, 2.6]) for (const z of [-0.9, 0.9]) assert.ok(firm(x, z), `one runs through the bench at ${x}, ${z}`);
  // And one gets round it, on every side.
  for (const [x, z] of [[-4.6, 0], [4.6, 0], [-2.6, 1.6], [0, 1.6], [2.6, 1.6], [-2.6, -1.6], [0, -1.6], [2.6, -1.6]]) assert.ok(!firm(x, z), `no way at ${x}, ${z}`);
  ctx(g).act({ collapse: 5, panels: [532] });
  run(g, 1, { at: UP });
  assert.ok(!firm(0, 0.9) && firm(2.6, 0.9), 'the bench of a broken table stands there, or that of a whole one does not');
});

test('four ways in, and nobody has to shoot for any of them', () => {
  for (const at of [court(27, 0, -2), court(-28, 0, 0.4), court(1, 0, 35), court(0, 0, -35)]) {
    const g = from('doors');
    assert.ok(!said(run(g, 1), 'keys'));
    // Each of them leads into the hall, and it counts once somebody stands on its floor.
    run(g, 0.5, { at });
    assert.equal(act(g), 'doors');
    run(g, 0.5, { at: court(0, 0, -14) });
    assert.equal(act(g), 'keys', inHall(at).map(Math.round).join());
  }
});
test('a shot outside empties the yard towards them, and half the table with it', () => {
  const shoot = (players: number) => {
    const g = begin(players), table = alive(g, 'mess'), came = new Set<number>();
    assert.ok(!said(run(g, 3), 'host/early'));
    const events = run(g, 3, { look: [STAR[0], -30, STAR[2] - 40], buttons: Button.fire });
    run(g, 24, { each: (h) => { for (const i of soldiers(h, (name) => name === 'early')) came.add(h.s.army.view.id[i]); if (h.s.time % 60 === 0) clearOut(h); } });
    assert.ok(said(events, 'host/early') && alive(g, 'mess') < table);
    return came.size;
  };
  const one = shoot(1), four = shoot(4);
  assert.ok(one >= 4 && four > one, `${one} alone, ${four} for four`);
});
/** The horn is in somebody's hand, and he has walked to where one hears it. */
function blows(g: Game, at: Vec3 = OVERLOOK, n = 0) {
  use(g, n ? 'horn2' : 'horn');
  const id = n ? 'blow2' : 'blow', events = run(g, 1, { at });
  assert.ok(prop(g, id).active, 'one cannot blow it');
  events.push(...run(g, 7, { at, buttons: Button.use, holds: true, until: (e) => said(e, 'horn/call') }));
  assert.ok(said(events, 'horn/call'), 'nobody hears it');
  return events;
}
test('both horn straps stay on the grounded stakes while drying and waiting for pickup', () => {
  const g = begin(2);
  for (const seconds of [1, 7]) {
    run(g, seconds, { at: [HORN, POST2] });
    const f = new Frame(g.mission, shown(g), new Map(), 'yard', 0);
    homeCourt(f);
    for (const suffix of ['', '2']) {
      const post = f.notes.find((n) => n.key === 'hornPost' + suffix);
      const horn = f.notes.find((n) => n.key === 'hornItself' + suffix);
      assert.ok(post?.ground && horn?.ground);
      assert.equal(post.model, 'hornStake');
      assert.equal(horn.model, 'hungHorn');
      assert.deepEqual(horn.position, post.position);
    }
  }
});
test('the horn: taken off its post, and blown where the yard hears it. They go, and those from the table come', () => {
  const g = begin();
  use(g, 'horn');
  assert.ok(said(run(g, 2, { at: [600, -36.1, 110] }), 'horn/have') && !prop(g, 'blow').active, 'between the houses nobody hears it');
  const events = run(g, 7, { at: OVERLOOK, buttons: Button.use, holds: true, until: () => act(g) === 'doors' });
  assert.ok(when(events, 'horn/toot') >= 0 && when(events, 'horn/toot') < when(events, 'horn/call'), 'the first two notes are his');
  // Four seconds in which nobody says anything.
  assert.ok(!run(g, 3.8, { at: OVERLOOK }).some((e) => e.type === 'line'));
  const table = alive(g, 'mess'), more = run(g, 9, { at: OVERLOOK });
  assert.ok(g.s.counters['host/leaves'] !== undefined && alive(g, 'shift0') >= 4 && table <= 5, `${alive(g, 'shift0')} come, ${table} sit there still`);
  assert.deepEqual(more.flatMap((e) => (e.type === 'line' ? [e.id] : [])).slice(0, 2), [lines.march.line, lines.shot.line]);
  // They come to where it was. And the door they have come out of is not the one the arrow means.
  const far = flat(place(g, 'shift0'), OVERLOOK);
  run(g, 14, { at: [588, -36.1, 122] });
  assert.ok(flat(place(g, 'shift0'), OVERLOOK) < far - 6);
  assert.ok(flat(shown(g).objective!.target!, GATE) > 20);
});
test('he with the shoes is sent out with them: his keys are in the lane now, on his belt while he kneels, or back at the bars after a while', () => {
  const inside = begin();
  blows(inside);
  run(inside, 5, { at: OVERLOOK });
  const events = run(inside, 4, { at: court(-9, 0, -12) });
  assert.equal(act(inside), 'keys');
  assert.ok(events.some((e) => e.type === 'line' && e.id === lines.went.line) && !events.some((e) => e.type === 'line' && e.id === lines.first.line));
  assert.ok(flat(place(inside, 'jailer'), BARS) > 25);
  assert.ok(said(run(inside, 30, { at: court(-20, 5, -12), until: () => prop(inside, 'keys').active }), 'shoe/kneels'));
  assert.ok(flat(prop(inside, 'keys').position, place(inside, 'jailer')) < 1);
  // Whoever has time waits for him where he always stands.
  const later = run(inside, 130, { at: court(-20, 5, -12), until: (e) => said(e, 'laces/up') });
  assert.ok(said(later, 'laces/up') && flat(place(inside, 'jailer'), BARS) < 2, 'he never comes home');
  run(inside, 2, { at: court(-20, 5, -12) });
  assert.ok(prop(inside, 'keys').active);
  use(inside, 'keys');
  run(inside, 0.3);
  assert.equal(act(inside), 'pens');
});
test('two of us, two horns: the yard gets up for the first and waits, and marches for the second. A friend who comes late changes nothing any more', () => {
  const g = begin(2), yard = () => g.s.counters['host/leaves'] !== undefined;
  run(g, 7);
  assert.ok(prop(g, 'horn2').active);
  assert.ok(said(blows(g), 'horn/waits'));
  const waits = run(g, 6, { at: [OVERLOOK, POST2] });
  assert.ok(act(g) === 'yard' && !yard() && waits.some((e) => e.type === 'line' && e.id === lines.other.line));
  assert.ok(flat(shown(g).objective!.target!, POST2) < 60 && prop(g, 'horn2').active);
  blows(g, CORNER, 1);
  run(g, 3, { at: CORNER });
  assert.ok(act(g) === 'doors' && yard());
  const alone = begin();
  run(alone, 7);
  assert.ok(!prop(alone, 'horn2').active);
  blows(alone);
  alone.join({ id: 1, name: '', character: 'aadin' });
  run(alone, 3);
  assert.equal(act(alone), 'doors');
});
test('without any horn: whoever walks in and has his keys has them, and somebody else blows it at four', () => {
  const g = begin(), events = run(g, 60, { at: court(-9.4, 0, -9.4), until: () => prop(g, 'keys').active });
  assert.ok(act(g) === 'yard' && !said(events, 'host/leaves'));
  use(g, 'keys');
  run(g, 0.5, { at: court(-9.4, 0, -9.4) });
  assert.equal(act(g), 'pens');
  assert.ok(said(run(g, 12, { at: court(-20, 5, -12) }), 'host/leaves'));
});
test('the arrow into the hall does not turn round on anybody: six metres behind a door it still leads on', () => {
  for (const [door, on] of [[areas.dock.center, [573, -36, 82]], [areas.northGate.center, court(0.6, 0, -33)]] as [Vec3, Vec3][]) {
    const g = from('doors');
    run(g, 0.3, { at: door });
    run(g, 0.3, { at: on });
    assert.ok(flat(shown(g).objective!.target!, areas.court.center) < 1, inHall(door).map(Math.round).join());
  }
});
test('two hundred men in the yard, and all of them march off', () => {
  const g = begin(), all = alive(g, 'host');
  assert.ok(all >= 190, `${all} men`);
  blows(g);
  assert.ok(said(run(g, 3, { at: court(0, 0, -14) }), 'host/leaves'));
  run(g, 72, { at: court(20, 7, -20), each: tidy(1) });
  assert.equal(alive(g, 'host'), 0);
});
test('two hundred men on the march: whoever ducks from a shot falls in again and goes on', () => {
  const g = begin(), v = g.s.army.view;
  blows(g);
  run(g, 6, { at: court(0, 0, -14) });
  for (const i of soldiers(g, (name) => name === 'host')) v.pose[i] = 0;
  run(g, 62, { at: court(20, 7, -20), each: tidy(1) });
  const left = soldiers(g, (name, at) => name === 'host' && at[0] > 520).length;
  assert.ok(left < 20, `${left} still stand in the yard`);
});
test('seventy seconds after the horn those of them who are still in the yard go only when nobody sees them', () => {
  const g = begin(), v = g.s.army.view, still = () => soldiers(g, (name, at) => name === 'host' && at[0] > 506);
  blows(g);
  run(g, 5, { at: court(0, 0, -14) });
  // The horn was long ago, and he stands behind them and looks after them.
  g.s.counters['host/leaves'] -= 62 * 30;
  const men = still(), [x, z] = [v.x, v.z].map((l) => men.reduce((n, i) => n + l[i], 0) / men.length), at: Vec3 = [x + 26, v.y[men[0]], z];
  let before = new Map<number, Vec3>(), seen = 0;
  const lost: string[] = [];
  run(g, 9, { at, look: [x, at[1] + 1, z], each: (h) => {
    const now = new Map(still().map((i) => [v.id[i], [v.x[i], v.y[i], v.z[i]] as Vec3]));
    for (const [id, p] of before) if (!now.has(id) && p[0] > 507 && !hidden(h, ...p)) lost.push(p.map(Math.round).join());
    before = now;
    seen = Math.max(seen, [...now.values()].filter((p) => !hidden(h, ...p)).length);
    tidy(1)(h);
  } });
  assert.ok(seen > 10, `he sees only ${seen} of ${men.length}`);
  assert.equal(lost.length, 0, `${lost.length} of ${men.length} go before his eyes: ${lost.slice(0, 4).join(' | ')}`);
  // Nobody stays for ever.
  run(g, 60, { at: court(20, 7, -20), each: tidy(1) });
  assert.equal(alive(g, 'host'), 0);
});
/** Whoever hunts them outside is gone, the yard and the hall stay as they are. */
const clearOut = (g: Game) => { const v = g.s.army.view; for (const i of soldiers(g, (name, at) => !indoors(at) && name !== 'host').reverse()) ctx(g).retire(v.id[i]); };
const clearHall = (g: Game) => { const v = g.s.army.view; for (const i of soldiers(g, (_, at) => indoors(at)).reverse()) ctx(g).retire(v.id[i]); };

/** One pen after another, with nobody there who could disturb. */
function openPens(g: Game, order: Side[]) {
  const events: SimEvent[] = [];
  for (const s of order) { clear(g); use(g, 'cell/' + s); events.push(...run(g, 5, { at: areas.guardSouth.center })); }
  return events;
}
test('whom to take first is a decision: who is out already changes what comes', () => {
  const dogs = from('pens'), first = openPens(dogs, ['NE']);
  assert.ok(said(first, 'dogs/loose') && alive(dogs, 'dogs') >= 3);
  const calm = from('pens'), west = openPens(calm, ['NW']);
  assert.ok(said(west, 'help/coach') && alive(calm, 'west') >= 3);
  const second = openPens(calm, ['NE']);
  assert.ok(said(second, 'dogs/home') && !said(second, 'dogs/loose') && alive(calm, 'dogs') === 0, 'his own dogs come all the same');
  const shut = openPens(calm, ['SE']);
  assert.ok(said(shut, 'front/locked') && alive(calm, 'front') === 0);
  const wide = from('pens');
  openPens(wide, ['SE']);
  assert.ok(alive(wide, 'front') >= 5);
  const bag = from('pens'), before = bag.s.pickups.length;
  openPens(bag, ['SW']);
  assert.ok(bag.s.pickups.length > before && alive(bag, 'south') >= 3);
});
test('the student has the microphone: everybody of theirs stands still for four seconds', () => {
  const g = from('pens');
  run(g, 6, { at: court(0, 0, 14) });
  use(g, 'cell/SE');
  run(g, 0.5, { at: court(0, 0, 14) });
  assert.ok(halted(ctx(g)));
  const v = g.s.army.view, inside = soldiers(g, (_, at) => indoors(at)), was = inside.map((i) => [v.x[i], 0, v.z[i]]), ids = inside.map((i) => v.id[i]);
  assert.ok(inside.length > 3);
  run(g, 2, { at: court(0, 0, 14) });
  const far = ids.map((id, k) => { for (let i = 0; i < v.count; i++) if (v.id[i] === id) return flat(was[k], [v.x[i], 0, v.z[i]]); return 0; });
  assert.ok(far.filter((d) => d > 0.8).length <= inside.length * 0.2, far.map((d) => d.toFixed(1)).join(' '));
  run(g, 3, { at: court(0, 0, 14) });
  assert.ok(!halted(ctx(g)));
});
test('when they come home everybody who was locked up sits high in the west stand', () => {
  const g = from('pens');
  openPens(g, ['SE', 'NW', 'SW', 'NE']);
  run(g, 1);
  assert.equal(act(g), 'out');
  startAt(g, 'ready');
  assert.ok(said(run(g, 1), 'host/returns') || g.s.counters.back !== undefined);
  run(g, 24, { at: areas.guardSouth.center, each: (h) => { if (h.s.time % 60 === 0) clearHall(h); } });
  for (const s of sides) for (const id of held[s]) { const p = inHall(ctx(g).person(id)!.position); assert.ok(p[0] < -23 && p[1] > 6, `${id} at ${p.map(Math.round)}`); }
});

/** Somebody who plays: where the arrow leads, and over whatever he runs against. */
function plays(g: Game, seconds: number, until: How['until'], each?: How['each'], idle: readonly number[] = []) {
  const events: SimEvent[] = [], was = g.s.players.map((p) => [...p.position] as Vec3);
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const to = led(g, shown(g)).objective?.target ?? p.position, x = to[0] - p.position[0], z = to[2] - p.position[2], far = Math.hypot(x, z), stuck = i % 15 === 0 && flat(p.position, was[k]) < 0.3 && far > 1;
      if (i % 15 === 0) was[k] = [...p.position];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: far > 0.6 && !idle.includes(k) ? 1 : 0, yaw: far > 0.2 ? Math.atan2(-x, -z) : p.yaw, pitch: 0, weaponSlot: 0, buttons: !idle.includes(k) && stuck ? Button.jump : 0 });
    });
    each?.(g);
    events.push(...g.tick().events);
    if (until?.(events, g)) break;
  }
  return events;
}
const FALL = ['board/brake', 'board/cable', 'board/tears', 'board/falls', 'board/swings', 'board/runs', 'board/hits', 'board/lies'];
test('four on the gangway can press forward and jump without walking through each other or on heads', () => {
  const g = from('board', 4), c = g.world.course!, board = c.piece('board');
  drop(g, 'brake', g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)));
  let gap = Infinity, heads = 0, together = 0, worst = '';
  for (let i = 0; i < 180 && c.age(board) < T.snaps; i++) {
    for (const p of g.s.players) {
      const x = BRIDGE[0] - p.position[0], z = BRIDGE[2] - p.position[2];
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: Math.hypot(x, z) > 0.1 ? 1 : 0, yaw: Math.atan2(-x, -z), pitch: 0, weaponSlot: 0, buttons: i === 48 && p.id === 2 ? Button.jump : 0 });
    }
    g.tick();
    for (const p of g.s.players) for (const q of g.s.players) if (p.id < q.id) {
      const d = flat(p.position, q.position), high = Math.abs(p.position[1] - q.position[1]);
      if (d < gap) { gap = d; worst = p.id + '/' + q.id + ' at ' + i; }
      if (d < 0.6) together++;
      if (d < 0.45 && high > 0.8) heads++;
    }
  }
  assert.equal(heads, 0);
  assert.equal(together, 0, gap.toFixed(3) + ' m ' + worst + ', ' + together + ' ticks');
});
test('the big moment, alone and with four: whoever plays gets off the rows on his own feet and hands, and the board lies in the tunnel', () => {
  for (const players of [1, 4]) {
    const g = from('board', players), at = g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)), events = drop(g, 'brake', at);
    events.push(...plays(g, 90, (e) => said(e, 'big/over')));
    FALL.slice(1).forEach((name, i) => assert.ok(when(events, FALL[i]) >= 0 && when(events, FALL[i]) < when(events, name), `${FALL[i]} before ${name}`));
    assert.ok(said(events, 'seats/shut') && said(events, 'court/quiet'));
    assert.ok(!events.some((e) => e.type === 'playerDowned'));
    assert.equal(act(g), 'dark');
    const up = g.s.players.filter((p) => { const h = inHall(p.position); return h[0] < -15 && h[0] > -27 && h[1] > row(h[0]) - 0.8 && h[1] < 9.5; });
    assert.ok(up.length >= players - 1, `${up.length} of ${players} are up there: ${g.s.players.map((p) => inHall(p.position).map((v) => v.toFixed(1))).join(' | ')}`);
    // Four tons across the tunnel.
    const [x, , z] = boardAt;
    assert.ok(g.world.blocked(x, -35.9, z, 0.3, 1.7), 'nothing lies there');
  }
});
test('nobody is towed through the blow: no line leads him, lying he gains no height that nothing gives him, and he is seen from near by', () => {
  for (const players of [1, 4]) for (const idle of [[], [0]]) {
    const g = from('board', players), course = g.world.course!, board = course.piece('board'), was = new Map<number, number>(), wrong: string[] = [];
    assert.ok(!course.def.lines!.some((l) => ['up', 'thrown', 'catch', 'grabs', 'drag'].includes(l.id)), 'a line to be drawn along');
    drop(g, 'brake', g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)));
    const events = plays(g, 90, (e) => said(e, 'big/over'), () => {
      const t = course.age(board);
      for (const p of g.s.players) {
        if (t > T.hits - 6 && p.stunt?.kind === 'swept') wrong.push(`${t.toFixed(1)} ${p.id} is drawn along ${course.def.lines![p.stunt.on].id}`);
        const h = p.position[1], old = was.get(p.id) ?? h;
        was.set(p.id, h);
        // A step or two that he still rolls up with the speed he has, and no more.
        if (p.floored && t > T.hits + 1.2 && h > old + 0.02) wrong.push(`${t.toFixed(1)} ${p.id} goes up lying, ${(h - old).toFixed(2)} m in a tick`);
      }
      assert.ok(!g.world.course!.state.gaze?.stands, 'the lens leaves him');
    }, idle);
    assert.ok(said(events, 'big/over'), `${players}, idle ${idle}: it never ends`);
    assert.ok(wrong.length < 4, `${players}, idle ${idle}: ${wrong.length}, ${wrong.slice(0, 6).join('; ')}`);
  }
});
test('alone he goes over the handrail before turning up the aisle', () => {
  const g = from('board'), p = g.s.players[0];
  drop(g, 'shuts');
  p.position = seat(-16.5, 4.6);
  const [x, y, z] = inHall(wayOut(ctx(g)));
  assert.ok(Math.abs(x + 16.5) < 0.5 && z > RAIL.z && y > row(x) + 1.3, [x, y, z].join('/'));
  p.position = seat(-16.5, 8.2);
  const [up, , side] = inHall(wayOut(ctx(g)));
  assert.ok(up < -20 && side > RAIL.z, [up, side].join('/'));
});
test('after the blow each comes down in the open rows: more than a metre from the handrail and from the hole over the tunnel, and beside the others', () => {
  for (const [players, seed] of [[1, 2], [1, 5], [2, 3], [4, 1], [4, 6]]) {
    const g = from('board', players, seed), board = g.world.course!.piece('board'), lies = new Map<number, Vec3>();
    drop(g, 'brake', g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)));
    plays(g, 60, () => lies.size === players || g.world.course!.age(board) > T.hits + 5, () => {
      if (g.world.course!.age(board) > T.hits + 0.8) for (const p of g.s.players) if (p.floored && !lies.has(p.id) && Math.hypot(...p.velocity) < 0.3) lies.set(p.id, inHall(p.position));
    });
    const all = [...lies.values()], told = `${players} seed ${seed}: ${all.map((h) => h.map((v) => v.toFixed(1)).join('/')).join(' ')}`;
    assert.ok(all.length >= players - 1 && all.length, told);
    for (const [x, , z] of all) assert.ok(x < -13.5 && x > -18.2 && RAIL.z - z > 1.1 && z - 1.7 > 1, told);
    all.forEach((h, i) => all.slice(i + 1).forEach((o) => assert.ok(Math.hypot(h[0] - o[0], h[2] - o[2]) > 0.6, 'in each other. ' + told)));
  }
});
test('the blow goes down the board: four different beats and room for each until the last one stands', () => {
  const g = from('board', 4, 1), c = g.world.course!, board = c.piece('board'), leaves = new Map<number, number>();
  drop(g, 'brake', g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)));
  let gap = Infinity, closest = '', stood = false;
  plays(g, 60, () => stood || c.age(board) > T.hits + 5, () => {
    const t = c.age(board), all = g.s.players;
    if (t < T.hits - 0.4) return;
    for (const p of all) if (p.floored && !leaves.has(p.id)) leaves.set(p.id, g.s.time);
    if (!leaves.size) return;
    stood = leaves.size === 4 && all.every((p) => !p.floored);
    for (const p of all) for (const q of all) if (p.id < q.id) {
      const d = Math.hypot(...p.position.map((v, i) => v - q.position[i]));
      if (d < gap) { gap = d; closest = p.id + '/' + q.id + ' at ' + t.toFixed(2); }
    }
  });
  const ticks = [...leaves.values()].sort((a, b) => a - b);
  assert.equal(ticks.length, 4, ticks.join(', '));
  assert.ok(ticks.slice(1).every((t, i) => t - ticks[i] >= 3 && t - ticks[i] <= 9), ticks.join(', '));
  assert.ok(stood, 'somebody did not get up');
  assert.ok(gap >= 0.8 && Number.isFinite(gap), gap.toFixed(3) + ' m ' + closest);
});
test('the dust of the crash rolls out over the court and leaves the rows alone, where they lie', () => {
  const def = course.pieces!.find((p) => p.id === 'board')!, [front] = def.fronts!, from = court(-9.5, 0, 1.4), east = court(1, 0, 0).map((v, i) => v - court(0, 0, 0)[i]);
  assert.deepEqual(front.side, [1, 0]);
  // Nothing in the way anywhere: what is short is short because of its side.
  ways(from, front.far, { world: { raycast: () => null } } as never, [east[0], east[2]]).forEach((far, k) => {
    const a = (k / WAYS) * 2 * Math.PI, out = inHall([from[0] + Math.cos(a) * far, 0, from[2] + Math.sin(a) * far]);
    assert.ok(out[0] > -10.3, `it comes to ${out.map((v) => v.toFixed(1))}`);
    if (Math.cos(a) * east[0] + Math.sin(a) * east[2] > 0.1) assert.equal(far, front.far);
  });
});
test('while the rope goes nobody on the lid looks down at his own feet through the truss', () => {
  const g = from('board', 4), pictures = [0, 0, 0, 0], shut = [0, 0, 0, 0];
  drop(g, 'snaps');
  // Where they end up by themselves (the middle) and where they jump over to. What counts is the whole board, wherever the view is led to.
  const lens = g.s.players.map(() => new Lens(g.world)), spots = [[0, 0.3], [0.7, 0.7], [-0.7, 0.4], [0, 2.8]];
  // Until the second cable goes. From then on the lens stands beside the board.
  for (let t = 0; t < 100; t++) {
    const course = g.world.course!, pose = course.poseAt(course.piece('board'), g.s.time), places = spots.map(([x, z]) => toWorld(pose, [x, 1.98, z]));
    run(g, 1 / 30, { at: places });
    const s = shown(g), whole = { step: 'snaps', middle: toWorld(pose, [0, 0.9, 0.3]), half: [2.7, 2.1, 3.1] as Vec3, r: pose.r };
    g.s.players.forEach((p, i) => {
      // He leaves the mouse alone, so it looks from the height of his head to where the view is led, as in follow() of the camera.
      const guide = guideOf(g)!, d = guide.at.map((v, k) => v - p.position[k] - (k === 1 ? 1.6 : 0)), pitch = Math.max(-1.15, Math.min(0.6, Math.atan2(d[1], Math.hypot(d[0], d[2]))));
      const eye = lens[i].step(s, p, [Math.atan2(-d[0], -d[2]), pitch], [], guide), sent: Vec3[] = [];
      if (t < 60) return;
      sight(g.world, eye, p, whole, sent);
      pictures[i]++; if (!sent.length || inTheWay(g.world, s, p, eye, [], sent, 'board').blocked) shut[i]++;
    });
  }
  assert.ok(shut.every((n, i) => n < 0.05 * pictures[i]), `${shut} of ${pictures} pictures`);
});
// One test for each case, so that they can run beside each other.
const CABLE: [string, How][] = [['nothing', {}], ['forward', { forward: 1 }], ['back', { forward: -1 }], ['jump', { buttons: Button.jump }], ['crouch', { buttons: Button.crouch, forward: 1 }]];
for (const players of [1, 4]) for (const [does, how] of CABLE) test(`the second cable: whoever slides over the rim hangs from it by his hands, comes up after the jerk, and nobody is held inside anybody (${players} ${does})`, () => {
  const g = from('board', players), course = g.world.course!, board = course.piece('board'), edges = course.def.edges!, inside = new Map<string, number>(), hung = new Set<number>(), stood = new Set<number>();
  drop(g, 'snaps', g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)));
  run(g, 40, { ...how, look: BOARD, until: () => course.age(board) > T.hits + 3, each: () => {
    const t = course.age(board), pose = course.poseAt(board, g.s.time);
    for (const p of g.s.players) {
      if (p.stunt?.kind === 'hang' && edges[p.stunt.on].on === 'board' && t > T.tears && t < T.up) hung.add(p.id);
      if (t > T.up && t < T.hits && p.stunt?.kind !== 'hang' && p.position[1] > toWorld(pose, [0, 1.2, 0])[1]) stood.add(p.id);
    }
    g.s.players.forEach((p, i) => g.s.players.slice(i + 1).forEach((q) => { const key = `${p.id} ${q.id}`; if (p.stunt && q.stunt && Math.hypot(...p.position.map((v, k) => v - q.position[k])) < 0.25) inside.set(key, (inside.get(key) ?? 0) + 1); }));
  } });
  // Whoever hangs comes up again. Whoever found a hold on the lid needs no rim.
  for (const id of hung) assert.ok(stood.has(id), `${players} ${does}: ${id} hung there and never came up`);
  assert.ok(stood.size >= players - 1, `${players} ${does}: ${[...stood]} of ${players} are on it after the jerk, ${[...hung]} hung`);
  assert.ok([...inside.values()].every((n) => n < 15), `${players} ${does}: in each other ${[...inside].join(' ')}`);
});
test('everything that lies on a piece or belongs to it is something the stage can draw', () => {
  const missing: string[] = [];
  for (const p of course.pieces ?? []) {
    try { drawPiece(p); } catch (e) { missing.push(`${p.id}: ${(e as Error).message.slice(0, 40)}`); }
    for (const l of p.loose ?? []) try { drawLoose(l); } catch (e) { missing.push(`${p.id}: ${(e as Error).message.slice(0, 40)}`); }
  }
  assert.deepEqual(missing, []);
});
test('eighty men come in under it, stare, and run apart as it falls; the last who push in are too late', () => {
  const g = from('board'), men = () => soldiers(g, (name) => /^(flood|pushers)/.test(name)), court_ = () => soldiers(g, (name, at) => { const p = inHall(at); return name.startsWith('flood') && Math.abs(p[0]) < 11.5 && Math.abs(p[2]) < 13 && p[1] < 1; }).length;
  drop(g, 'snaps');
  run(g, 3);
  assert.ok(men().length > 75 && court_() > 60, `${court_()} of ${men().length} stand under it`);
  run(g, 20, { until: (e) => said(e, 'board/tears') });
  assert.ok(court_() > 60, 'it tips over all of them: ' + court_());
  run(g, 20, { until: (e) => said(e, 'board/falls') });
  assert.ok(court_() > 40, 'and falls over those who have not got away: ' + court_());
  run(g, 6);
  assert.ok(court_() < 30, 'and then there is room: ' + court_());
  const events = run(g, 60, { until: (e) => said(e, 'big/over') }), killed = events.filter((e) => e.type === 'soldierDeath' && e.cause === 'crush').length;
  assert.ok(killed >= 3, `it hits ${killed}`);
  run(g, 8, { at: UP });
  assert.equal(men().length, 0);
});
test('on the rim you keep the side you caught, even if you arrived in the opposite order', () => {
  const g = from('board', 4), c = g.world.course!, on = c.def.edges!.findIndex((e) => e.id === 'west');
  drop(g, 'drops', g.s.players.map(() => BRIDGE));
  const e = c.edge(on);
  g.s.players.forEach((p, i) => {
    const u = e.length / 2 + (i - 1.5) * 1.1;
    p.position = [e.a[0] + e.tx * u + e.ox * 0.34, e.a[1] + e.ty * u - 2, e.a[2] + e.tz * u + e.oz * 0.34];
    p.stunt = { kind: 'hang', on, u, t: 8, n: 0, face: Math.atan2(e.ox, e.oz) };
  });
  let nearest = Infinity;
  run(g, 1.2, { each: () => {
    for (let i = 1; i < 4; i++) {
      const a = g.s.players[i - 1].stunt!, b = g.s.players[i].stunt!;
      nearest = Math.min(nearest, b.u - a.u);
    }
  } });
  assert.ok(nearest >= 0.8 && Number.isFinite(nearest), 'gap along rim ' + nearest);
});
test('four at the rim of the board: each has a place of his own, also while a friend holds one of them by the arm', () => {
  const g = from('board', 4), course = g.world.course!, board = course.piece('board'), rim = course.def.edges!.findIndex((e) => e.id === 'west');
  drop(g, 'drops', [0, 1, 2, 3].map(() => BRIDGE));
  // One of them is still up there. He gets hold of the second while that one is on his way along the rim, in the middle of the first one's place.
  const e = course.edge(rim), at = (u: number, up = 0): Vec3 => [e.a[0] + e.tx * u - e.ox * up, e.a[1] + e.ty * u, e.a[2] + e.tz * u - e.oz * up], face = Math.atan2(e.ox, e.oz), [a, b, c, d] = g.s.players;
  a.stunt = { kind: 'hang', on: rim, u: 4.1, t: 8, n: 0, face };
  b.stunt = { kind: 'held', on: rim, u: 3.24, t: 0, n: 0, face, with: c.id };
  c.stunt = { kind: 'grip', on: rim, u: 3.24, t: 0, n: 0, face: face + Math.PI, with: b.id };
  d.stunt = { kind: 'hang', on: rim, u: 2.1, t: 8, n: 0, face };
  for (const [p, u, up] of [[a, 4.1, 0], [b, 3.24, 0], [c, 3.24, 0.4], [d, 2.1, 0]] as const) p.position = at(u, up);
  let near = Infinity, steps = 0, held = 0;
  run(g, 2.2, { buttons: Button.use, holds: true, until: () => {
    const all = g.s.players.filter((p) => p.stunt?.on === rim && ['hang', 'held', 'pull', 'lift'].includes(p.stunt.kind));
    held += Number(b.stunt?.kind === 'held');
    // Half a second for everybody to get where he belongs.
    if (++steps > 15) for (const p of all) for (const q of all) if (p.id < q.id) near = Math.min(near, Math.abs(p.stunt!.u - q.stunt!.u));
    return course.age(board) > T.up - 0.1;
  } });
  assert.ok(held > 15, `he is held for ${held} steps only`);
  assert.ok(near > 0.8, `two of them ${near.toFixed(2)} m apart`);
  assert.ok(c.stunt?.kind !== 'grip' || Math.abs(c.stunt.u - g.s.players[c.stunt.with!].stunt!.u) < 0.1, 'his friend has stayed behind');
});
test('nobody of the crowd goes while a picture can still show him: the lens hangs four metres off and looks at the board, not where the man faces', () => {
  const g = from('board'), v = g.s.army.view, up = court(-20, 5, -2);
  drop(g, 'hits');
  // In the upper stand over the tunnel. The floor under his feet hides the concourse from him, and the lens beside him looks down past it.
  const spot: Vec3 = [up[0], g.world.groundHeight(up[0], up[2], up[1]), up[2]], look: Vec3 = [spot[0] - 7, spot[1] + 1.6, spot[2] - 7];
  run(g, 1, { at: spot, look });
  const lens = (k: number): Vec3 => [spot[0] + 3.8 * Math.cos((k * Math.PI) / 4), spot[1] + 2, spot[2] + 3.8 * Math.sin((k * Math.PI) / 4)], shows = (at: Vec3, k = 3) => !g.world.covered(spot[0], spot[1] + 1.6, spot[2], ...lens(k)) && [0.54, 1.08, 1.62].some((h) => !g.world.covered(...lens(k), at[0], at[1] + h, at[2]));
  const cells = Array.from({ length: 11 * 22 }, (_, k) => court(-25 + (k % 11), 0, -10 + Math.floor(k / 11))).filter((at) => !g.world.blocked(...at, 0.4, 1.8)), nobody = cells.filter((at) => inHall(at)[0] < -15 && unseen(ctx(g), ...at));
  const seen = nobody.filter((at) => shows(at)).slice(0, 8), dark = nobody.filter((at) => ![0, 1, 2, 3, 4, 5, 6, 7].some((k) => shows(at, k))).slice(0, 8);
  const men = soldiers(g, (name) => name.startsWith('flood')).slice(0, Math.min(seen.length, dark.length)), ids = men.map((i) => v.id[i]), here = (k: number) => v.id[men[k]] === ids[k] && g.s.army.hp[men[k]] > 0, wrong = new Set<number>();
  assert.ok(men.length >= 4, `${men.length} men, ${seen.length} places only the lens sees, ${dark.length} nobody sees`);
  const stay = (at: readonly Vec3[]) => () => men.forEach((i, k) => { if (here(k)) { [v.x[i], v.y[i], v.z[i]] = at[k]; g.s.army.herd[i] = 0; } });
  run(g, 3, { at: spot, look, each: stay(seen), until: () => { men.forEach((_, k) => { if (!here(k) && shows(seen[k])) wrong.add(k); }); return false; } });
  assert.equal(wrong.size, 0, `${wrong.size} of ${men.length} go in the picture`);
  run(g, 4, { at: spot, look, each: stay(dark) });
  assert.equal(men.filter((_, k) => here(k)).length, 0, 'they never go');
});
test('whoever of the crowd would come where one of us sees it waits, and stays away if nobody turns round', () => {
  for (const turns of [true, false]) {
    // One is on the bridge. The other stands below in the mouth of the tunnel, between the places where they wait.
    const g = from('board', 2), v = g.s.army.view, was = new Set<number>(), wrong: string[] = [], below = court(-15, 0, 0.4), age = () => g.world.course!.age(g.world.course!.piece('board'));
    // After the step, where he really is: some versions of the moment fetch him up to the bridge, and from up there the floor hides them.
    const looks = () => {
      const p = g.s.players[1], sees = (at: Vec3) => p.position[1] < below[1] + 2 && !hidden({ s: { ...g.s, players: [p] }, world: g.world } as unknown as Game, ...at);
      for (const i of soldiers(g, (name) => name.startsWith('flood'))) if (!was.has(v.id[i])) { was.add(v.id[i]); const at: Vec3 = [v.x[i], v.y[i], v.z[i]]; if (sees(at)) wrong.push(`${g.s.army.groups[g.s.army.group[i]]} ${inHall(at).map(Math.round)} at ${age().toFixed(1)}`); }
      return false;
    };
    assert.ok(said(run(g, 75, { at: [BRIDGE, below], look: court(-30, 1, 0), until: (e) => (looks(), said(e, 'big/brake')) }), 'big/brake'), 'it has not begun');
    run(g, turns ? 2.5 : 7, { at: [BRIDGE, below], look: court(-30, 1, 0), until: looks });
    if (turns) run(g, 3, { at: [BRIDGE, court(20, 0, 10)], look: court(40, 1, 10), until: looks });
    assert.equal(wrong.length, 0, `${wrong.length} come out of nothing: ${wrong.slice(0, 4).join(' | ')}`);
    assert.ok(!turns || was.size > 20, `he has turned round, and only ${was.size} have come`);
  }
});
test('the last who push in come only where nobody sees them, and stay away if somebody stands there', () => {
  for (const there of [true, false]) {
    const g = from('board', 2), course = g.world.course!, board = course.piece('board'), v = g.s.army.view, spot = court(-26, 0, -1), seen = new Set<number>();
    drop(g, 'tears', [BRIDGE, BRIDGE]);
    // One of them round the corner on the concourse, right before the place, or far up in the other stand.
    const p = g.s.players[1]; delete p.stunt; delete p.floored; p.stance = 'stand';
    run(g, 11, { at: [undefined, there ? spot : seat(21.4, 5)], look: court(-27.4, 1, -7.4), until: () => { for (const i of soldiers(g, (name) => name === 'pushers')) seen.add(v.id[i]); return course.age(board) > T.runs - 1; } });
    assert.ok(there ? !seen.size : seen.size >= 10, `${seen.size} come ${there ? 'before his eyes' : 'though nobody is there'}`);
  }
});
test('nobody of the crowd under the board comes out of nothing or goes into nothing while somebody sees the place', () => {
  const g = from('board'), was = new Map<number, Vec3>(), wrong: string[] = [], stuck: string[] = [];
  // Whoever comes stands in the open and not in a wall, a post or the side of an aisle.
  const inWall = ([x, y, z]: Vec3) => [0.6, 1.2].some((h) => [0, 1, 2, 3].some((k) => g.world.covered(x, y + h, z, x + 0.3 * Math.cos(k * 1.571), y + h, z + 0.3 * Math.sin(k * 1.571))));
  const each = () => {
    const a = g.s.army, v = a.view, now = new Set<number>(), above = ([x, y, z]: Vec3) => { const [X, Y, Z] = g.s.players[0].position; return Y - y > 2.4 && [0.3, 1, 1.7].every((h) => g.world.covered(X, Y + 1.6, Z, x, y + h, z)); }, seen = (at: Vec3) => !hidden(g, ...at) && !above(at) && flat([at[0], 0, at[2]], g.s.players[0].position) < 60, where = (at: Vec3) => inHall(at).map(Math.round).join(' ');
    for (const i of soldiers(g, (name) => /^(flood|pushers)/.test(name))) {
      const id = v.id[i], at: Vec3 = [v.x[i], v.y[i], v.z[i]];
      now.add(id);
      if (!was.has(id) && inWall(at)) stuck.push(`${a.groups[a.group[i]]} at ${where(at)}`);
      if (!was.has(id) && seen(at)) wrong.push(`${a.groups[a.group[i]]} comes at ${where(at)}`);
      was.set(id, at);
    }
    const lying = new Set(soldiers(g, () => true).map((i) => v.id[i]).concat(Array.from({ length: v.count }, (_, i) => (a.hp[i] > 0 ? -1 : v.id[i]))));
    for (const [id, at] of was) if (!now.has(id)) { was.delete(id); if (!lying.has(id) && seen(at)) wrong.push(`one goes at ${where(at)}, second ${g.world.course!.age(g.world.course!.piece('board')).toFixed(1)}`); }
  };
  drop(g, 'brake');
  run(g, 90, { each, until: (e) => said(e, 'big/over') });
  run(g, 8, { at: UP, each });
  assert.ok(wrong.length < 2, wrong.length + ': ' + wrong.slice(0, 12).join('; '));
  assert.deepEqual(stuck, [], 'they come out of a wall');
});
test('somebody alone who stays on the court finds rounds at the foot of the way up and is told about the board once more, and nobody else is', () => {
  for (const players of [1, 2]) {
    const g = from('board', players), at = court(0, 0, 12), foot = () => g.s.pickups.filter((p) => p.reward === 'ammo' && Math.abs(Math.abs(inHall(p.position)[0]) - 13.2) < 0.5);
    g.s.players.forEach((p) => (p.position = [...at]));
    const events = run(g, 24), said = events.filter((e) => e.type === 'line' && e.id === lines.plan.line).length;
    assert.equal(said, players === 1 ? 2 : 1, `${players} players hear it ${said} times`);
    assert.equal(foot().length, players === 1 ? 2 : 0, `${players} players`);
    for (const p of foot()) { const [x, y, z] = p.position; assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.3) - y) < 0.1, 'it hangs in the air or lies in the step'); }
  }
});
for (const players of [1, 2]) test(`whoever falls off it is on the court and stays there: nobody puts him back, and it goes in and ends all the same (${players})`, () => {
  // Demanded until 26 December: that he is fetched. The law of the movements (reports/handoff/STUNTS.md) forbids it, and a friend saw a black picture for it in the middle of the moment.
  const g = from('board', players), p = g.s.players[0];
  drop(g, 'swings');
  run(g, 1);
  if (p.stunt?.kind === 'pull') run(g, 0.5, { until: () => !p.stunt }); // he is just coming up over the rim: let him finish
  assert.ok(!p.stunt, 'he hangs on to something and cannot jump');
  p.position = court(-4.7, 0, 0.4);
  let was = [...p.position], leap = 0;
  const events = run(g, 45, { until: (e) => said(e, 'big/over'), each: () => { leap = Math.max(leap, Math.hypot(...p.position.map((v, k) => v - was[k]))); was = [...p.position]; } });
  assert.ok(!events.some((e) => e.type === 'brought'), 'somebody is put somewhere');
  assert.ok(leap < 0.8, `he goes ${leap.toFixed(1)} m in one tick`);
  assert.ok(said(events, 'big/hits') && said(events, 'big/over'), 'it does not go on without him');
});
test('whoever falls off it climbs up again by the frame under the step, is up there before it runs, and is thrown with the others', () => {
  const g = from('board', 1), p = g.s.players[0], c = g.world.course!, board = c.piece('board');
  drop(g, 'swings');
  while (c.age(board) < T.up - 0.7) run(g, 1 / 30);
  delete p.stunt; p.position = court(1, 0, 7); p.velocity = [0, 0, 0];
  let was = [...p.position], leap = 0, rungs = false, up = -1;
  const events: SimEvent[] = [];
  while (c.age(board) < T.hits + 5) {
    const pose = c.pose(board, g.s.time), up0 = toLocal(pose, p.position)[1] > 1.9;
    if (up0 && up < 0) up = c.age(board);
    const held = g.s.players[0].stunt;
    if (held?.kind === 'climb' && c.def.lines![held.on].id.startsWith('rungs')) rungs = true;
    events.push(...run(g, 1 / 30, { look: toWorld(pose, up0 ? [0.7, 3, 2.5] : [0, 0, 2.4]), forward: up0 && c.age(board) > T.hits - 1 ? 0 : 1 }));
    leap = Math.max(leap, Math.hypot(...p.position.map((v, k) => v - was[k]))); was = [...p.position];
  }
  assert.ok(rungs, 'he never took hold of the frame');
  assert.ok(up > 0 && up < T.hits - 0.5, `up there at ${up.toFixed(1)} s, it goes in at ${T.hits}`);
  assert.ok(!events.some((e) => e.type === 'brought'), 'somebody is put somewhere');
  assert.ok(leap < 0.8, `he goes ${leap.toFixed(1)} m in one tick`);
  assert.ok(inHall(p.position)[0] < -13, `after the blow he is at ${inHall(p.position).map((n) => n.toFixed(1))}`);
});
test('whoever stands under it as it comes down is struck aside, and is hurt', () => {
  const g = from('board', 2), p = g.s.players[0], course = g.world.course!, board = course.piece('board');
  drop(g, 'drops');
  p.position = court(-1.5, 0, 0.5); p.velocity = [0, 0, 0]; delete p.stunt;
  let down = false;
  // The helper keeps everybody healthy, so the blow itself is asked for and not what is left of him.
  const events = run(g, 3, { until: () => course.age(board) > T.swings + 1, each: () => { down ||= !!p.floored; } });
  assert.ok(events.some((e) => e.type === 'playerHurt' && e.player === p.id), 'four tons come down on him and nothing happens');
  assert.ok(down, 'they hurt him, and he stands');
});
test('whoever has slid over the rim and is in the air beside it is not struck by it: that is for those who stand under it', () => {
  const g = from('board', 4), course = g.world.course!, board = course.piece('board');
  drop(g, 'drops');
  while (course.age(board) < T.drops + 0.35) run(g, 1 / 30);
  g.s.players.forEach((p, i) => { delete p.stunt; delete p.floored; p.position = toWorld(course.pose(board, g.s.time), [-2.85, -0.6, -1.5 + i]); p.velocity = [0, -5, 0]; });
  const events = run(g, 0.4);
  assert.ok(!events.some((e) => e.type === 'playerHurt'), 'it strikes somebody who was on it');
});
test('the rows wait for whoever still flies: they go only when he has landed and is up, or has had his time', () => {
  // Alone he flew higher than the edge of the upper stand when they looked for the first time, counted as up, and the edge swept him down twice.
  const g = from('board'), course = g.world.course!, board = course.piece('board'), slide = course.piece('slideSouth');
  drop(g, 'hits');
  let early = '';
  run(g, 10, { until: () => course.age(slide) > 0, each: () => { const p = g.s.players[0], t = course.age(board); if (course.age(slide) > 0 && t < T.hits + 6.4 && (p.floored || inHall(p.position)[0] > -18.2)) early = `${(t - T.hits).toFixed(1)} s after the blow, he is ${inHall(p.position).map((v) => v.toFixed(1))}`; } });
  assert.equal(early, '');
  assert.ok(course.age(slide) > 0, 'they never go');
});
test('the brake holds for whoever is still on his way up, and nobody is ever put on the board: not at the beginning, and not from an outer end of the bridge', () => {
  // Demanded until 26 December: that he is brought. For him that was a black picture in the middle of the moment. Now it waits half a minute and then goes without him.
  const late = from('board', 2), lockers = areas.lockers.center, events = run(late, 40, { at: [BRIDGE, lockers], look: BOARD, until: (e) => said(e, 'big/brake') });
  assert.ok(said(events, 'big/brake'), 'it waits for ever');
  assert.ok(events.length && late.s.players.length === 2 && !events.some((e) => e.type === 'brought'), 'somebody is put somewhere');
  events.push(...run(late, 45, { until: (e) => said(e, 'big/over') }));
  assert.ok(said(events, 'big/over') && !events.some((e) => e.type === 'brought'), 'it does not end without him, or it fetches him');
  const quick = from('board', 2);
  let waits = 0;
  run(quick, 20, { at: BRIDGE, look: BOARD, until: (e) => said(e, 'big/brake'), each: () => { waits++; } });
  assert.ok(waits < 15 * 30, 'both are there and it still waits');
  const far = from('board'), log = drop(far, 'brake', court(-10.5, WALK, LINE));
  let was = [...far.s.players[0].position], leap = 0;
  log.push(...run(far, 14, { each: () => { const p = far.s.players[0].position; leap = Math.max(leap, Math.hypot(...p.map((v, k) => v - was[k]))); was = [...p]; } }));
  assert.ok(!log.some((e) => e.type === 'brought') && leap < 0.8, `from the end of the bridge he goes ${leap.toFixed(1)} m in one tick`);
});
test('at the rails: four hold on in four places, nobody inside anybody, all with their faces to the stand, and it is torn from them one after the other', () => {
  const g = from('board', 4), course = g.world.course!, board = course.piece('board'), lost = new Map<number, number>(), places = new Set<string>(), wrong: string[] = [];
  let most = 0, slid = 0;
  const was = new Map<number, Vec3>();
  drop(g, 'brake', g.s.players.map((_, i) => court(-1.8 + i * 1.1, WALK, LINE)));
  plays(g, 60, () => course.age(board) > T.hits + 0.3, () => {
    const t = course.age(board), pose = course.pose(board, g.s.time), hold = g.s.players.filter((p) => p.stunt?.kind === 'climb');
    if (t < T.runs - 2.3) return;
    most = Math.max(most, hold.length);
    for (const p of hold) {
      places.add(course.def.lines![p.stunt!.on].id);
      lost.set(p.id, t);
      const on = toLocal(pose, p.position), old = was.get(p.id);
      // Once he has it he stays there.
      if (old && p.stunt!.t > 10) slid = Math.max(slid, Math.hypot(...on.map((v, k) => v - old[k])));
      was.set(p.id, on);
      const west = inHall([p.position[0] - Math.sin(p.stunt!.face), p.position[1], p.position[2] - Math.cos(p.stunt!.face)])[0] - inHall(p.position)[0];
      if (p.stunt!.t > 10 && west > -0.8) wrong.push(`${t.toFixed(1)} ${p.id} looks away from the stand`);
      for (const q of hold) if (q.id > p.id && Math.hypot(...p.position.map((v, k) => v - q.position[k])) < 0.9) wrong.push(`${t.toFixed(1)} ${p.id} and ${q.id} in one place`);
    }
  });
  assert.ok(most >= 3, `${most} of four hold on`);
  assert.ok(places.size >= 2, `all at one rail: ${[...places]}`);
  assert.equal(wrong.length, 0, wrong.slice(0, 5).join('; '));
  assert.ok(slid < 0.05, `drawn along the rail, ${slid.toFixed(2)} m in a tick`);
  const ends = [...lost.values()].sort((p, q) => p - q);
  assert.ok(ends.every((t, i) => !i || t - ends[i - 1] > 0.05) && ends.at(-1)! - ends[0] > 0.2, `they let go together: ${ends.map((t) => t.toFixed(2))}`);
});
test('nobody goes up: the door holds for as long as it can, then they are in, and the way up stays open', () => {
  const g = from('board'), keep = (h: Game) => { if (h.s.time % 90 === 0) clearHall(h); }, floor = court(6, 0, 12);
  const events = run(g, HOLDS + 3, { at: floor, each: keep });
  assert.ok(events.filter((e) => e.type === 'mission' && e.phase === 'dock/ram').length > 8);
  assert.ok(said(events, 'dock/breaks') && act(g) === 'board' && ctx(g).big === '');
  clearHall(g);
  drop(g);
  assert.equal(act(g), 'dark');
});
test('from the floor to the bridge on foot, by the west stairs', () => {
  const g = from('board');
  clear(g);
  g.s.players[0].position = court(-11, 0, 9.4);
  const way = [court(-18, 3.5, 9.4), court(-25.6, 7.4, 10), court(-25.68, 11, 4.2), court(-23.6, 11, LINE), court(-9, 11, LINE)], p = g.s.players[0];
  for (const spot of way) run(g, 14, { look: [spot[0], spot[1] + 1.6, spot[2]], forward: 1, until: () => flat(p.position, spot) < 0.7, each: () => { if (g.s.time % 30 === 0) clear(g); } });
  const h = inHall(p.position);
  assert.ok(Math.abs(h[1] - WALK) < 0.3 && h[0] > -11, h.map((v) => v.toFixed(1)).join(' '));
});
test('nobody gets in under the floors, neither from the lawn nor through the slit between the houses', () => {
  const g = from('pens'), w = g.world, step = 0.6, seen = new Set<string>(), open: Vec3[] = [];
  const height = (x: number, z: number, y: number) => { const p = court(x, 0, z); return w.groundHeight(p[0], p[2], y); };
  const add = (x: number, z: number, y: number) => { const k = `${x.toFixed(1)},${z.toFixed(1)},${Math.round(y)}`; if (!seen.has(k)) { seen.add(k); open.push([x, y, z]); } };
  for (const [x, z] of [[46.2, 24], [41.4, 48], [46.2, -20.4]]) add(x, z, height(x, z, -35.6));
  while (open.length) {
    const [x, y, z] = open.pop()!;
    for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const X = x + a, Z = z + b, Y = height(X, Z, y + 1.1), p = court(X, 0, Z);
      if (X < 30 || X > 52 || Z < -40 || Z > 80 || Y > y + 1.1 || w.blocked(p[0], Math.max(Y, y) + 0.05, p[2], 0.3, 1.2)) continue;
      assert.ok(X > 38 || Y > -37.2, `under the floor at ${X.toFixed(1)}, ${Z.toFixed(1)}`);
      add(X, Z, Y);
    }
  }
  assert.ok(seen.size > 1500, `only ${seen.size} places looked at`);
});

/** Eighty seconds in the dark, with somebody who sees to it that nobody of theirs stays long. */
const tidy = (seconds: number) => (g: Game) => { if (g.s.time % (seconds * 30) === 0) clearHall(g); };
test('the reversal: the clock runs to zero, they stop, and only the horn sends them home', () => {
  const g = from('dark'), v = g.s.army.view, busy: How = { at: UP, each: (h) => { if (h.s.time % 90 === 0 && soldiers(h, (n, at) => n.startsWith('night') && indoors(at)).length > 6) for (const i of soldiers(h, (n) => n.startsWith('night')).reverse().slice(6)) ctx(h).retire(v.id[i]); }, until: (e) => said(e, 'zero/nothing') };
  const events = run(g, CLOCK + 3, busy), none = said(events, 'zero/nothing');
  assert.ok(none && !said(events, 'buzzer/zero'));
  assert.ok(new Set(events.flatMap((e) => (e.type === 'mission' && e.phase.startsWith('door/') ? [e.phase] : []))).size >= 2, 'all by the same door');
  assert.equal(act(g), 'zero');
  // Zero, and no horn. They stand where they stand and wait for it.
  const after = run(g, 12, { at: UP });
  assert.ok(!after.some((e) => e.type === 'playerHurt'), 'one of them has not seen the clock');
  assert.equal(alive(g, 'home0'), 0);
  startAt(g, 'star');
  run(g, 12, { at: UP });
  assert.ok(alive(g, 'home0') > 30 && alive(g, 'home1') > 30);
});
test('the reversal: a blow that has begun when the clock runs out does not land after it', () => {
  const g = from('dark'), army = g.s.army, v = army.view, p = g.s.players[0];
  let who = -1;
  // As soon as somebody beside the player has his arm up the clock has only a moment left, and he keeps it up until then.
  const events = run(g, CLOCK, { at: UP, each: (h) => {
    if (who < 0) who = soldiers(h, (n) => n.startsWith('night')).find((i) => v.unit[i] < 2 && army.wind[i] > 1 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 2) ?? -1;
    if (who >= 0) { army.wind[who] = 2; h.s.counters.night = Math.min(h.s.counters.night, h.s.time - CLOCK * 30 + 3); }
  }, until: (e) => said(e, 'zero/nothing') });
  assert.ok(who >= 0 && said(events, 'zero/nothing') && army.hp[who] > 0, 'nobody raised his arm');
  assert.ok(!run(g, 2, { at: UP }).some((e) => e.type === 'playerHurt'), 'he strikes although the clock has run out');
});
test('three ways not to wait for zero: lean on it yourself, clear the court for the student, or let the rows out', () => {
  const lean = from('dark'), on = run(lean, 40, { at: [605.9, -36, 84.6], look: [605.9, -35.1, 83.2], buttons: Button.use, each: tidy(2), until: (e) => said(e, 'zero/nothing') });
  assert.ok(said(on, 'buzzer/on'), 'the horn is silent');
  const hers = from('dark'), was = [...ctx(hers).person('student')!.position];
  let way = 0, runs = 0, leans = 0;
  const events = run(hers, 75, { at: UP, each: (g) => { tidy(1)(g); const her = ctx(g).person('student')!.position; way += flat(her, was); was.splice(0, 3, ...her); if (g.s.counters.leans) leans++; else if (g.s.counters['student/down']) runs++; }, until: (e) => said(e, 'zero/nothing') });
  assert.ok(said(events, 'student/leans') && said(events, 'zero/nothing'), 'she does not go');
  // The way down takes her as long as it is. But she runs it, then only the buzzer is left, and all of it is over before the clock is.
  assert.ok(way / (runs / 30) > (PACE.walk + PACE.jog) / 2, `she strolls: ${way} m in ${runs / 30} s`);
  assert.ok(Math.abs(leans / 30 - LEANS) < 0.5, `she leans for ${leans / 30} s`);
  assert.ok(hers.s.time - hers.s.counters.night < CLOCK * 30, 'and it is no use');
  const rows = from('dark');
  clear(rows);
  run(rows, 7, { at: UP });
  for (let i = 0; i < 8; i++) ctx(rows).act({ spawn: { at: court(-14.4 + (i % 2) * 1.2, 0, 2.6 + (i >> 1) * 1.2), unit: 'levy', group: 'night', fixed: true, pose: 'guard' } });
  use(rows, 'motor');
  const out = run(rows, 3, { at: UP });
  assert.ok(said(out, 'seats/out') && out.filter((e) => e.type === 'soldierDeath' && e.cause === 'crush').length >= 5);
});
test('whoever leans on it is seen: she turns back when they come near, and what she did counts', () => {
  const g = from('dark');
  run(g, 60, { at: UP, each: tidy(1), until: () => (g.s.counters.leans ?? 0) > 60 });
  const done = g.s.counters.leans;
  assert.ok(done > 60);
  ctx(g).act({ spawn: { at: court(4, 0, 6), unit: 'levy', group: 'night', fixed: true, pose: 'guard' } });
  run(g, 4, { at: UP });
  assert.ok(flat(ctx(g).person('student')!.position, table) > 6 && g.s.counters.leans >= done && act(g) === 'dark');
});
test('the breaker holds for five seconds and blinds everybody, again and again', () => {
  const g = from('dark');
  run(g, 1, { at: UP });
  use(g, 'breaker');
  const events = run(g, 7, { at: UP });
  assert.ok(said(events, 'breaker/on') && said(events, 'breaker/off'));
  run(g, 24, { at: UP, each: tidy(2) });
  assert.ok(g.s.props.find((p) => p.id === 'breaker')!.active, 'only once');
});
test('a crew of four: other doors and other men, and never more health', () => {
  const count = (players: number) => {
    const g = from('dark', players), kinds = new Set<number>(), hp = new Map<number, number>(), doors = new Set<string>();
    let men = 0; const known = new Set<number>();
    run(g, CLOCK - 4, { at: UP, each: (h) => { const a = h.s.army, v = a.view; for (const i of soldiers(h, (n) => n.startsWith('night'))) if (!known.has(v.id[i])) { known.add(v.id[i]); men++; kinds.add(v.unit[i]); hp.set(v.unit[i], a.max[i]); } if (h.s.time % 60 === 0) clearHall(h); } }).forEach((e) => { if (e.type === 'mission' && e.phase.startsWith('door/')) doors.add(e.phase); });
    return { men, kinds, hp, doors };
  };
  const one = count(1), four = count(4);
  assert.ok(four.men > one.men && four.kinds.size > one.kinds.size, `${one.men} and ${four.men}`);
  for (const [unit, hp] of one.hp) assert.equal(four.hp.get(unit) ?? hp, hp);
});
test('out by the front: everybody on the star, or everybody but one who has all the time in the world', () => {
  const g = from('star');
  assert.ok(!said(run(g, 20, { at: UP }), 'complete'), 'it ends without them');
  // At most fourteen seconds longer, for the father.
  assert.ok(said(run(g, 15, { at: STAR, until: (e) => said(e, 'complete') }), 'complete'));
  const two = from('star', 2), events = run(two, 24, { at: [STAR, UP] });
  assert.ok(!said(events, 'complete'));
  assert.ok(said(run(two, 12, { at: [STAR, UP], until: (e) => said(e, 'complete') }), 'complete'), 'one of them can lock up the others');
});

test('under the star he has her in his arms before it ends, and without him nobody waits longer than fourteen seconds', () => {
  // As in a real game: he has gone round to the front while it was night in there, and she is a few steps behind them.
  const g = from('star'), k = g.s.counters, away = () => { const [x, , z] = ctx(g).person('student')!.position; return Math.hypot(x - STAR[0], z - STAR[2]); };
  ctx(g).person('father')!.position = [...FRONT];
  for (let i = 0; i < 90 && away() > 11.5; i++) run(g, 0.5, { at: AWAY });
  assert.ok(away() < 12 && k['father/meets'] === undefined, `she is ${away()} m away`);
  const events = run(g, 60, { at: STAR, until: (e) => said(e, 'complete') });
  assert.ok(said(events, 'father/meets') && said(events, 'complete'), 'they do not meet');
  const [arms, there] = [k['father/meets'], k.there].map((t) => (ctx(g).tick - t) / 30);
  assert.ok(arms > 8 && there <= 14.2, `${arms} s after they meet, ${there} s after the first one is there`);
  for (const how of ['dead', 'nowhere'] as const) {
    const h = from('star');
    if (how === 'dead') ctx(h).person('father')!.health = 0;
    else h.s.people = h.s.people.filter((p) => p.id !== 'father');
    const e = run(h, 60, { at: STAR, until: (e) => said(e, 'complete') });
    assert.ok(said(e, 'complete') && !said(e, 'father/meets'), how);
    assert.ok(ctx(h).tick - h.s.counters.there < 14.2 * 30, `${how}: ${(ctx(h).tick - h.s.counters.there) / 30} s`);
  }
});

test('a saved game goes on where it was, in the middle of every act and of the fall', () => {
  const after = (g: Game) => [act(g), g.runtime.big, g.s.army.view.count, ...g.s.players[0].position.map((v) => Math.round(v * 100)), Math.round((g.s.counters.leans ?? 0) * 10), g.s.used.length];
  const middle: [string, () => Game][] = [
    ...ACTS.map((id): [string, () => Game] => [id, () => { const g = from(id); run(g, 9); return g; }]),
    ...STEPS.map((step): [string, () => Game] => ['big/' + step, () => { const g = from('board'); drop(g, step); run(g, 1.5); return g; }]),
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
test('somebody who joins late is put with the others, on the board and in the dark', () => {
  const g = from('board');
  drop(g, 'snaps');
  run(g, 2);
  assert.ok(g.join({ id: 1, name: '', character: 'aadin' }));
  const events = run(g, 80, { until: (e) => said(e, 'big/over') });
  assert.ok(said(events, 'big/over') && flat(g.s.players[0].position, g.s.players[1].position) < 14);
  run(g, 3, { at: UP });
  assert.ok(g.join({ id: 2, name: '', character: 'mohit' }));
  run(g, 3);
  assert.ok(indoors(g.s.players[2].position) && flat(g.s.players[2].position, UP) < 14, 'outside in the yard');
});
test('begun in the dark by a save: the stands are shut, the board lies in the tunnel, and nobody of the first acts is left', () => {
  const g = from('dark');
  run(g, 2, { at: UP });
  assert.equal(alive(g, 'mess') + alive(g, 'towers') + alive(g, 'host'), 0);
  run(g, 28, { at: UP, each: tidy(2) });
  assert.ok(g.world.blocked(boardAt[0], -35.9, boardAt[2], 0.3, 1.7));
  assert.ok(ctx(g).piece('board') > T.lies);
});

test('every signal and every prop of the mission has a staging direction', () => {
  const file = readFileSync('content/missions/SIGNALS.md', 'utf8'), part = file.slice(file.indexOf('## 06 ·')).split(/\n## /)[0];
  const rows = new Set([...part.matchAll(/^\| ([^|]+?) \|/gm)].flatMap((r) => r[1].split(', '))), dir = 'content/missions/06-home-court/';
  const source = ['army', 'siege', 'fall', 'index', 'life', 'people'].map((f) => readFileSync(`${dir}${f}.ts`, 'utf8')).join('\n');
  const names = [...source.matchAll(/(?:signal: |cue\((?:c, )?)'([a-z]+\/[a-z0-9/]+)'(?! \+)/g)].map((m) => m[1]).concat(level().mission.props!.map((q) => q.id));
  assert.ok(names.length > 30 && readdirSync(dir).includes('fall.ts'));
  assert.deepEqual([...new Set(names)].filter((n) => !rows.has(n) && !rows.has(n.replace(/\d$/, 'n'))), []);
});

test('the board is cover once it lies there, and the way under it is shut', () => {
  const g = from('board'), solid = () => { const at = court(-11.4, 0.2, 0.5); return g.world.blocked(...at, 0.3, 1.2); };
  assert.ok(!solid());
  drop(g);
  run(g, 4);
  assert.ok(solid());
});
test('nobody can end an act for people who all lie on the floor', () => {
  for (const id of ['board', 'dark'] as const) {
    const g = from(id);
    for (let i = 0; i < 30 * 95; i++) { for (const p of g.s.players) { p.health = 0; p.stance = 'downed'; } g.s.retry = false; if (i % 30 === 0) clear(g); g.tick(); if (act(g) !== id) break; }
    assert.equal(act(g), id);
  }
});
test('the stage follows a whole game: every thing somewhere, once, eight different people, and a clock one can read', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { homeCourt } = await import('../../src/client/stage/missions/06.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const g = begin(2), time = new Timeline(), seen = new Set<string>();
  let most = 0, lights = 0, events: SimEvent[] = [];
  const draw = () => {
    const f = time.read(g.mission, shown(g), events), keys = (events = [], common(f, null, 1), homeCourt(f), f.notes.map((n) => n.key));
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) {
      assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1, n.cd ?? 1].every(Number.isFinite), n.key);
      if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role);
      seen.add(n.key);
    }
    [most, lights] = [Math.max(most, f.notes.length), Math.max(lights, f.notes.filter((n) => n.model === 'light').length)];
    return f;
  };
  const play = (seconds: number, how: How = {}) => { for (let i = 0; i < seconds * 5; i++) { events.push(...run(g, 0.2, how)); draw(); } return draw(); };
  const seenAll = (...names: string[]) => names.forEach((k) => assert.ok(seen.has(k), k)), people = (f: ReturnType<typeof draw>) => f.notes.filter((n) => n.key.startsWith('person:'));
  const first = play(2);
  assert.equal(new Set(people(first).map((n) => n.role)).size, 10);
  const penned = people(first).filter((n) => !/father|mascot/.test(n.key));
  assert.ok(penned.length === 8 && penned.filter((n) => n.pose === 'floor').length > 6, penned.map((n) => n.pose).join());
  seenAll('fire0', 'breadCart', 'shaft0', 'mote00', 'cell/NW', 'cell/SE-lamp', 'soup10', 'list', 'scoringBox', 'standRails', 'camp-1-1', 'camp11', 'campRows-11', 'tunnelLight', 'boardGlow');
  play(1, { at: areas.guardSouth.center });
  assert.equal(act(g), 'keys');
  seenAll('keyRing');
  clearHall(g); use(g, 'keys'); play(1, { at: areas.guardSouth.center });
  assert.equal(act(g), 'pens');
  for (const s of sides) { use(g, 'cell/' + s); play(2, { at: areas.guardSouth.center }); }
  seenAll('cell/NW-link', 'cell/NW-dust');
  assert.equal(act(g), 'out');
  play(1, { at: GATE });
  seenAll('lastBar', 'lockerDoor');
  startAt(g, 'missing'); clear(g); play(1, { at: NOOK });
  assert.ok(people(draw()).some((n) => n.key === 'person:' + ONE && n.pose === 'breathless'), 'she stands there and waits');
  startAt(g, 'ready'); clear(g); play(1, { at: UP });
  seenAll('weight0', 'waxBucket', 'ballCage');
  for (const t of things) { use(g, t.id); play(0.6, { at: UP }); }
  seenAll('gateChain1', 'wet0');
  startAt(g, 'board');
  play(6, { at: areas.guardSouth.center });
  seenAll('landing-1', 'landing1');
  for (let i = 0; i < 40 && !g.s.course?.starts[g.world.course!.piece('board')]; i++) play(1, { at: BRIDGE, look: BOARD });
  for (let i = 0; i < 90 && act(g) === 'board'; i++) play(1);
  seenAll('bar0.5', 'hoist1', 'whip1/0', 'roofLights0', 'ram', 'seat0', 'climbs0', 'rowTorn0', 'heap0', 'skin0', 'torn0', 'span0', 'snap1', 'faces1', 'roofDust0', 'floorboard0', 'splinter0', 'fold0');
  play(6, { at: UP });
  assert.equal(act(g), 'dark');
  seenAll('digit-120', 'digit120', 'colon11', 'clock-1', 'breakerBox', 'motorBox', 'buzzerKnob');
  use(g, 'breaker'); play(2, { at: UP });
  use(g, 'motor'); play(4, { at: UP });
  seenAll('lamps0', 'push0');
  use(g, 'balls'); play(4, { at: UP });
  seenAll('caged0', 'caged23');
  startAt(g, 'zero'); play(6, { at: UP });
  seenAll('buttonWire0');
  startAt(g, 'roof'); play(2, { at: court(0, roofAt(0), 3) });
  seenAll('roofLadder', 'hatchSky', 'roofHorn1', 'hornCable1', 'bannerRope00');
  use(g, 'splice'); play(2, { at: HORNS });
  assert.equal(act(g), 'star');
  play(6, { at: STAR });
  seenAll('doorSun', 'hallLight', 'coats');
  assert.ok(most < 330 && lights < 60, `${most} things, ${lights} lights`);
});
test('every camera of the film stands in free air and sees what it looks at', async () => {
  const { zero, lights, ZERO, OFF } = await import('../../src/client/stage/film/scenes/home-court.ts'), { Timeline } = await import('../../src/client/stage/score.ts');
  const early = begin(), late = from('star');
  run(early, 1);
  for (const [name, scene, g] of [['zero', zero, early], ['lights', lights, late]] as const) {
    for (const [i, shot] of scene.shots.entries()) for (const k of [0, shot.eye.length - 1]) {
      const eye = shot.eye[k][1], aim = shot.look[Math.min(k, shot.look.length - 1)][1], far = Math.hypot(aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]), t = Math.max(0, 1 - 1.4 / far);
      assert.ok(eye[1] > g.world.groundHeight(eye[0], eye[2], eye[1] + 0.3) + 0.15, `${name} ${i} is under the ground`);
      assert.ok(!g.world.blocked(eye[0], eye[1] - 0.15, eye[2], 0.15, 0.3), `${name} ${i} stands in a wall`);
      assert.ok(!g.world.covered(...eye, eye[0] + (aim[0] - eye[0]) * t, eye[1] + (aim[1] - eye[1]) * t, eye[2] + (aim[2] - eye[2]) * t), `${name} ${i} looks at a wall`);
    }
    // Whoever walks through the picture has a floor under his feet, and nothing stands twice.
    const set = scene.dress!(new Group(), null as never), time = new Timeline();
    for (let t = 0; t < scene.shots.at(-1)!.eye.at(-1)![0]; t += 0.25) {
      const f = time.read(g.mission, shown(g), []);
      set.staged!(f, t);
      assert.equal(new Set(f.notes.map((n) => n.key)).size, f.notes.length);
      for (const n of f.notes.filter((x) => x.model === 'actor')) assert.ok(Math.abs(g.world.groundHeight(n.position[0], n.position[2], n.position[1] + 0.4) - n.position[1]) < 0.12 && !g.world.blocked(n.position[0], n.position[1] + 0.05, n.position[2], 0.2, 1.6), `${n.key} at ${t}: ${inHall(n.position as Vec3).map((v) => v.toFixed(1))}`);
    }
    set.end?.();
  }
  assert.ok(ZERO < zero.shots[1].at && OFF[0] > lights.shots[1].at + 3 && lights.black! > OFF[1] + 1 && zero.control > 10 && zero.control < 13);
});
test('no slit in the stands, and nobody gets in under the seats once the rows are shut', () => {
  const g = from('dark'), w = g.world, floor = (x: number, z: number, y: number) => { const p = court(x, 0, z); return w.groundHeight(p[0], p[2], -36.05 + y) + 36.05; };
  for (const side of [-1, 1]) for (const x of [side < 0 ? 19 : 13, 21, 24.6]) for (let z = -13; z <= 13; z += 0.01) if (Math.abs(z) > 2) assert.ok(floor(side * x, z, row(x) + 1.2) > row(x) - 0.75, `${side * x}, ${z.toFixed(2)}`);
  run(g, 8, { at: UP });
  // Beside the aisles there is wood down to the floor.
  for (const z of [7.55, -6.55]) for (let x = -14; x > -18; x -= 0.4) { const p = court(x, 0.1, z); assert.ok(w.blocked(p[0], p[1], p[2], 0.2, 0.4), `${x.toFixed(1)}, ${z}`); }
});
test('the shutters of the bridge do not come down on anybody', () => {
  const g = from('board'), door = court(-7.8, WALK, LINE);
  drop(g, 'brake', door);
  run(g, 1.4, { at: door });
  assert.equal(g.s.course!.starts[g.world.course!.piece('shutWest')], 0);
  run(g, 1.5, { at: BRIDGE });
  assert.ok(g.s.course!.starts[g.world.course!.piece('shutWest')] > 0);
});
test('whoever lies in a ditch a long way off is back in front of the hall after forty seconds, and nobody nearer is moved', () => {
  const g = from('pens', 2), ditch: Vec3 = [455.5, -42.6, 27], near = areas.front.center;
  const events = run(g, 38, { at: [ditch, near], each: (h) => { if (h.s.time % 60 === 0) clear(h); } });
  assert.ok(!events.some((e) => e.type === 'brought'));
  const back = run(g, 6, { until: (e) => e.some((x) => x.type === 'brought') });
  assert.ok(back.some((e) => e.type === 'brought' && e.player === 0) && !back.some((e) => e.type === 'brought' && e.player === 1));
  assert.ok(flat(g.s.players[0].position, start) < 12);
});
test('each pen has its own idea to beat: smoke, shields, and a drum, and in the dark a drum again', () => {
  for (const [side, plan, look] of [['NW', 'smoke', court(-6, 0, -1)], ['SW', 'shields', court(2, 0, 14)], ['SE', 'drum', court(0, 0, 3)]] as const) {
    const g = from('pens');
    clear(g);
    run(g, 0.2);
    use(g, 'cell/' + side);
    // Formed is not enough: they have to come nearer as a band. They do so when the middle of it sees him, so he stands clear of the pens.
    const phases = new Set(run(g, 30, { at: look }).flatMap((e) => (e.type === 'mission' && e.phase.startsWith('band/') ? [e.phase] : [])));
    assert.ok(phases.has(`band/${plan}/${{ smoke: 'near', shields: 'volley', drum: 'roll' }[plan]}`), side + ': ' + [...phases].join(' '));
  }
  // In the dark everybody is free, so the front is locked in every game. No wave may hang on that door.
  const dark = run(from('dark'), 60, { at: court(-2, 0, 0) });
  assert.ok(dark.some((e) => e.type === 'mission' && e.phase === 'front/locked'));
  assert.ok(dark.some((e) => e.type === 'mission' && e.phase === 'band/drum/walk'));
});
test('what lies in the hall can be picked up: every bag of every act, and there is never a heap of them', () => {
  for (const [id, seconds] of [['pens', 2], ['board', 45], ['dark', 60]] as const) {
    const g = from(id);
    // A hundred seconds of a hurt player who takes nothing, because he is somewhere else.
    run(g, seconds, { at: id === 'dark' ? court(0, 0, 12) : court(0, 0, -6), each: (h) => { if (h.s.time % 30 === 0) clear(h); } });
    const bags = g.s.pickups.filter((q) => { const [x, y, z] = inHall(q.position); return (q.reward === 'heal' || q.reward === 'ammo') && Math.abs(x) < 28 && Math.abs(z) < 34 && y > -2; });
    assert.ok(bags.length >= 2, `${id}: only ${bags.length}`);
    for (const b of bags) assert.ok(bags.filter((q) => q.reward === b.reward && flat(q.position, b.position) < 1).length === 1, id + ': a heap');
    for (const b of bags.filter((q) => q.reward === 'heal')) {
      const p = g.s.players[0], w = g.world;
      p.position = [b.position[0], w.groundHeight(b.position[0], b.position[2], b.position[1] + 0.5), b.position[2]];
      p.velocity = [0, 0, 0];
      p.health = 40;
      const e = g.tick().events;
      assert.ok(e.some((x) => x.type === 'supply' && x.reward === 'heal'), `${id}: nobody can take the one at ${inHall(b.position).map((v) => v.toFixed(1))}`);
    }
  }
});
test('after the horn nobody in the hall goes on fighting, whoever sent him', () => {
  const g = from('dark');
  run(g, 0.2, { at: UP });
  for (const group of ['mess', 'north', 'hunt']) ctx(g).act({ spawn: { at: court(3, 0, 8), unit: 'levy', group, fixed: true } });
  run(g, CLOCK + 20, { at: UP, until: (e) => said(e, 'zero/nothing') });
  run(g, 1, { at: UP });
  const v = g.s.army.view, left = soldiers(g, (_, at) => indoors(at)).filter((i) => !v.pose[i]);
  assert.deepEqual(left.map((i) => g.s.army.groups[g.s.army.group[i]]), []);
});
test('whoever finds no room before the horn does not come in after it', () => {
  const g = from('dark');
  run(g, CLOCK - 4, { at: UP });
  // A last group that is still waiting outside when it sounds.
  ctx(g).act({ send: ['levy', 'levy', 'levy'], from: court(-1, 0, 23), group: 'night99' });
  g.s.acts.sends.at(-1)!.at = g.s.time + 30 * 8;
  run(g, 24, { at: UP, until: (e) => said(e, 'zero/nothing') });
  run(g, 14, { at: UP });
  assert.equal(alive(g, 'night99'), 0);
  assert.ok(!g.s.acts.sends.some((o) => o.group.startsWith('night')));
});
test('the hold before the fall: a plank, ropes, and the door he used himself, each heard before anybody is in, and nothing more once the brake is off', () => {
  const g = from('board'), told: Record<string, number> = {}, seen: Record<string, number> = {};
  clear(g);
  const events = run(g, 40, { at: court(-9, 0, 4), each: (h) => { for (const [n, way] of ['door', 'stands', 'behind'].entries()) if (seen[way] === undefined && alive(h, 'siege' + n)) seen[way] = h.s.time; }, until: (e, h) => { for (const way of ['door', 'stands', 'behind']) if (said(e, 'siege/' + way)) told[way] ??= h.s.time; return false; } });
  const order = ['door', 'stands', 'behind'].map((way) => when(events, 'siege/' + way));
  assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], order.join(' '));
  for (const way of ['door', 'stands', 'behind']) assert.ok((seen[way] - told[way]) / 30 >= 2, `${way}: ${(seen[way] - told[way]) / 30} s`);
  // Set pieces has the court from here on.
  const h = from('board');
  clear(h);
  run(h, 12, { at: court(-9, 0, 4) });
  clearHall(h);
  const fall = drop(h);
  assert.ok(!fall.slice(when(fall, 'big/brake')).some((e) => e.type === 'mission' && e.phase.startsWith('siege/')));
  assert.equal(soldiers(h, (n, at) => n.startsWith('siege') && indoors(at)).length, 0);
});
test('eleven of them for one of us in the first half minute, and twenty for four', () => {
  const men = (crew: number) => { const g = from('board', crew), ids = new Set<number>(); clear(g); run(g, 30, { at: court(-9, 0, 4), each: (h) => { for (const i of soldiers(h, (n) => n.startsWith('siege'))) ids.add(h.s.army.view.id[i]); if (h.s.time % 120 === 0) clearHall(h); } }); return ids.size; };
  assert.deepEqual([men(1), men(4)], [11, 20]);
});
test('whoever needs long for the way up does not have it harder and harder, and never meets the same group twice running', () => {
  // Nine who were at dinner are up already and nobody has beaten them: that is enough, no wave on top.
  const full = from('board');
  run(full, 60, { at: court(0, 0, 14) });
  assert.equal(soldiers(full, (n) => /^siege/.test(n)).length, 0);
  // Beaten, as they are when the act begins after the pens.
  const g = from('board'), plans: string[] = [];
  clear(g);
  let most = 0, came = 0;
  const events = run(g, 200, { at: court(0, 0, 14), each: (h) => {
    const now = soldiers(h, (n, at) => /^siege/.test(n) && indoors(at));
    if (now.length > most) { most = now.length; }
    // Beaten a quarter of a minute after they have come. Whoever does not beat them gets no more of them, see above.
    came = now.length ? came || h.s.time : 0;
    if (came && h.s.time - came > 450) clear(h);
  } });
  for (const e of events) if (e.type === 'mission' && /^band\/\w+\/form$/.test(e.phase)) plans.push(e.phase.split('/')[1]);
  assert.ok(most > 3 && most <= 9, `${most} at once`);
  assert.ok(plans.length >= 2 && plans.every((name, i) => name !== plans[i - 1]), plans.join(' '));
});

// ---- Small things (life.ts): they run without anybody, and each can be watched, used or spoiled.
const SMALL = ['jailer', 'server', 'pilgrim', 'beadle', 'hornman', 'keeper', 'hound'] as const;
const first = (g: Game, group: string) => soldiers(g, (name) => name === group)[0];
const pose = (g: Game, group: string) => g.s.army.view.pose[first(g, group)];
const place = (g: Game, group: string): Vec3 => { const v = g.s.army.view, i = first(g, group); return [v.x[i], v.y[i], v.z[i]]; };
const until = (g: Game, phase: string, how: How = {}, seconds = 60) => { const e = run(g, seconds, { ...how, until: (x) => said(x, phase) }); assert.ok(said(e, phase), 'never ' + phase); return e; };
const lying = (g: Game, reward: string, at: Vec3, far = 3) => g.s.pickups.filter((q) => q.reward === reward && flat(q.position, at) < far).length;
const AWAY: Vec3 = [660, -36.2, 76];
test('life runs by itself: nobody comes, everybody has something to do, and nobody gets up for it', () => {
  const g = begin(), events = run(g, 96, { at: AWAY });
  for (const phase of ['laces/up', 'laces/bow', 'laces/count', 'laces/open', 'names/right', 'names/again', 'mill/mile', 'mill/slows', 'mill/verse', 'saint/bread', 'saint/eats', 'saint/still', 'father/goes', 'father/turned', 'father/back', 'father/writes', 'hound/hears', 'hound/scratches', 'horn/hangs', 'horn/toot', 'horn/answer', 'phones/lights/7', 'phones/covers', 'phones/answers'])
    assert.ok(said(events, phase), phase);
  assert.equal(act(g), 'yard');
  for (const id of SMALL) assert.ok(pose(g, id) > 0, id);
  // Nothing of it says anything to somebody who is not there.
  assert.ok(!events.some((e) => e.type === 'line' && [lines.laces, lines.saint, lines.father].some((x) => e.id === x.line)));
});
test('the laces: whoever waits until he stands at the bars has one man less, for a while. Walking, he is there at once', () => {
  const g = begin();
  until(g, 'laces/bow', { at: AWAY });
  const events = run(g, 3, { at: court(8, 0, 0) });
  assert.ok(said(events, 'laces/falls'));
  assert.equal(pose(g, 'jailer'), 1);
  run(g, 17, { at: court(8, 0, 0) });
  assert.equal(pose(g, 'jailer'), 0);
  const h = begin();
  until(h, 'laces/open', { at: AWAY });
  assert.ok(!said(run(h, 1, { at: court(8, 0, 0) }), 'laces/falls'));
  assert.ok(!said(run(h, 1, { at: court(8, 0, 0) }), 'laces/falls'));
  assert.ok(flat(place(begin(), 'jailer'), BARS) < 2);
});
test('the book: with it eight names are read out right under the star, and without it nobody reads', () => {
  for (const takes of [true, false]) {
    const g = begin();
    assert.ok(!ctx(g).prop('register')!.active);
    run(g, 3, { at: court(8, 0, 0) });
    assert.ok(ctx(g).prop('register')!.active, 'they are awake, and he has left it there');
    if (takes) { use(g, 'register'); assert.ok(said(run(g, 0.2, { at: court(8, 0, 0) }), 'names/book')); assert.ok(!ctx(g).prop('register')!.active); }
    startAt(g, 'star');
    const events = run(g, 20, { at: AWAY, until: (e) => said(e, 'names/true/7') || said(e, 'complete') });
    assert.equal(said(events, 'names/true/7'), takes);
  }
});
test('the pilgrim: stopped he has arrived. Hurt, the other one gets up', () => {
  const g = begin();
  run(g, 1, { at: AWAY });
  use(g, 'belt');
  assert.ok(said(run(g, 0.2, { at: AWAY }), 'mill/arrived'));
  assert.ok(lying(g, 'heal', BELT) === 1 && !ctx(g).prop('belt')!.active && pose(g, 'pilgrim') === 1);
  run(g, 10, { at: AWAY });
  assert.ok(pose(g, 'pilgrim') === 5 && pose(g, 'beadle') === 5);
  const h = begin();
  run(h, 1, { at: AWAY });
  ctx(h).retire(h.s.army.view.id[first(h, 'pilgrim')]);
  assert.ok(said(run(h, 0.5, { at: AWAY }), 'mill/empty'));
  assert.equal(pose(h, 'beadle'), 0);
});
test('the saint: he speaks, and whoever believes in him does not fight. A shot, and he runs and leaves his head', () => {
  const g = begin();
  run(g, 1, { at: AWAY });
  // As long as somebody kneels before him one had better not.
  until(g, 'saint/bread', { at: AWAY });
  run(g, 0.2, { at: AWAY });
  assert.ok(!ctx(g).prop('saint')!.active);
  run(g, 20, { at: AWAY, until: (_, h) => ctx(h).prop('saint')!.active });
  use(g, 'saint');
  const events = run(g, 1, { at: AWAY });
  assert.ok(said(events, 'saint/speaks') && lying(g, 'heal', SAINT) === 1 && lying(g, 'ammo', SAINT) === 1);
  assert.equal(pose(g, 'pool'), 6);
  run(g, 9, { at: [604, -36.1, 128] });
  assert.equal(pose(g, 'pool'), 6, 'they look, and do nothing');
  run(g, 25, { at: AWAY });
  assert.ok(flat(ctx(g).person('mascot')!.position, areas.passage.center) < 3);
  const h = begin(), near: Vec3 = [SAINT[0] - 5, SAINT[1], SAINT[2]];
  assert.ok(said(run(h, 2, { at: near, look: [SAINT[0], SAINT[1] + 6, SAINT[2]], buttons: Button.fire }), 'saint/bolts'));
  assert.ok(!ctx(h).prop('saint')!.active);
});
test('the coat: she leans for nine seconds and not twelve, and he is there when they come out. After a shot too', () => {
  const g = begin();
  run(g, 1, { at: WALL });
  use(g, 'coat');
  assert.ok(said(run(g, 0.3, { at: WALL }), 'father/gives'));
  const h = begin();
  assert.ok(said(run(h, 1.5, { at: [WALL[0] + 3, WALL[1], WALL[2] - 2], look: [660, -30, 80], buttons: Button.fire }), 'father/hides'));
  assert.ok(ctx(h).prop('coat')!.active, 'he has left it lying');
  for (const q of [g, h]) { startAt(q, 'star'); assert.ok(said(run(q, 60, { at: AWAY, until: (e) => said(e, 'father/meets') }), 'father/meets')); }
});
test('row fourteen: the box is found up there, and asked for under the star', () => {
  const g = from('board');
  assert.ok(ctx(g).prop('ringBox')!.active);
  assert.ok(!g.world.blocked(BOX[0], BOX[1] + 0.3, BOX[2], 0.1, 0.2));
  use(g, 'ringBox');
  assert.ok(said(run(g, 0.2, { at: UP }), 'ring/found'));
  startAt(g, 'star');
  assert.ok(said(run(g, 60, { at: AWAY, until: (e) => said(e, 'ring/yes') }), 'ring/yes'));
  const h = from('star');
  assert.ok(!said(run(h, 24, { at: AWAY }), 'ring/asks'));
});
test('the ball: whoever looks at the ring hits it, and two who take turns have a game', () => {
  const g = from('star', 2), at = [court(0, 0, 8.2), court(1.4, 0, 8.2)], throws = (who: number, look: Vec3) => {
    run(g, 0.1, { at: at[who], look });
    g.s.players[1 - who].position = [...AWAY];
    use(g, 'ball');
    return run(g, 1.6, { at: who ? [AWAY, at[1]] : [at[0], AWAY], look });
  };
  assert.ok(said(throws(0, [THROW[0], THROW[1] - 0.4, THROW[2]]), 'ball/rim'));
  assert.ok(!ctx(g).prop('ball')!.active, 'it has to roll back first');
  run(g, 3, { at: AWAY });
  const good = throws(0, HOOP);
  assert.ok(said(good, 'ball/in') && said(good, 'ball/helmet') && lying(g, 'ammo', HOOP) === 1 && !said(good, 'ball/game'));
  run(g, 3, { at: AWAY });
  assert.ok(said(throws(1, HOOP), 'ball/game'));
});
test('no small thing is in the way of one that matters', () => {
  const g = from('pens'), near = (id: string) => ctx(g).prop(id)!;
  run(g, 1, { at: court(8, 0, 0) });
  assert.ok(!near('ball').active, 'two gates beside it are still shut');
  const props = level().mission.props!, small = ['register', 'belt', 'saint', 'coat', 'ringBox', 'ball', 'leash', 'horn', 'phones', 'bread', 'throw', 'leaf'], spot = (id: string) => near(id).position, wide = (id: string) => (props.find((q) => q.id === id) as { radius: number }).radius;
  for (const id of small) for (const q of props) if (!small.includes(q.id) && !/^blow/.test(q.id) && q.id !== 'horn2' && !(id === 'ball' && /cell.S/.test(q.id)) && !(id === 'leaf' && q.id === 'wave') && !(id === 'register' && /buzzer|button/.test(q.id))) assert.ok(flat(spot(id), spot(q.id)) > wide(id) + wide(q.id) || Math.abs(spot(id)[1] - spot(q.id)[1]) > 3, `${id} and ${q.id}`);
  use(g, 'cell/SW'); use(g, 'cell/SE');
  run(g, 0.2, { at: court(8, 0, 0) });
  assert.ok(near('ball').active);
  const h = from('dark');
  run(h, 0.2, { at: UP });
  assert.ok(!ctx(h).prop('register')!.active && ctx(h).prop('buzzer')!.active);
  const z = from('zero');
  run(z, 7, { at: UP });
  assert.ok(!ctx(z).prop('register')!.active && ctx(z).prop('button')!.active);
});
test('the dog: untied he runs to the pen, then up to his master, and in the dark he knows the door first', () => {
  const g = begin();
  run(g, 1, { at: AWAY });
  use(g, 'leash');
  assert.ok(said(run(g, 0.2, { at: AWAY }), 'hound/free'));
  run(g, 25, { at: AWAY });
  assert.ok(flat(place(g, 'hound'), areas.gateNW.center) < 4, `${place(g, 'hound')}`);
  startAt(g, 'ready');
  run(g, 30, { at: areas.guardSouth.center, each: (h) => { if (h.s.time % 30 === 0) for (const i of soldiers(h, (n) => n !== 'hound' && n !== 'host').reverse()) ctx(h).retire(h.s.army.view.id[i]); } });
  assert.ok(place(g, 'hound')[1] > -31 && flat(place(g, 'hound'), ctx(g).person('coach')!.position) < 4, `${place(g, 'hound')}`);
  startAt(g, 'dark');
  const events = run(g, 30, { at: UP });
  assert.ok(when(events, 'hound/growls') >= 0 && when(events, 'hound/growls') < when(events, 'door/2'));
  assert.ok(alive(g, 'hound') === 1);
});
test('the horn: whoever has it can shoot, and the yard does not hear of it', () => {
  const shoots: How = { at: AWAY, look: [690, -30, 76], buttons: Button.fire };
  const g = begin();
  assert.ok(said(run(g, 3, shoots), 'host/early'));
  const h = begin();
  run(h, 8, { at: AWAY });
  assert.ok(ctx(h).prop('horn')!.active && flat(place(h, 'hornman'), HORN) < 3);
  use(h, 'horn');
  const events = run(h, 40, { at: AWAY });
  assert.ok(said(events, 'horn/have') && said(events, 'horn/looks'));
  assert.ok(!said(run(h, 6, shoots), 'host/early'));
});
test('the box in the lobby: two to throw at once, and eight small lights in the dark', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { homeCourt } = await import('../../src/client/stage/missions/06.ts');
  const g = begin(), time = new Timeline();
  run(g, 1, { at: AWAY });
  use(g, 'phones');
  const events = run(g, 0.3, { at: AWAY });
  assert.ok(said(events, 'phones/have') && lying(g, 'phone', PHONES) === 2);
  time.read(g.mission, shown(g), events);
  startAt(g, 'dark');
  const f = time.read(g.mission, shown(g), [...events, ...run(g, 1, { at: UP })]);
  homeCourt(f);
  assert.equal(f.notes.filter((n) => n.key.startsWith('heldPhone')).length, 8);
});
test('when the horn sounds in the west nobody is left at his small business, and the dog stays where he is tied', () => {
  const g = begin();
  run(g, 1, { at: AWAY });
  for (const s of sides) use(g, 'cell/' + s);
  startAt(g, 'ready');
  run(g, 16, { at: UP });
  for (const id of SMALL) assert.equal(alive(g, id), id === 'hound' ? 1 : 0, id);
});
test('the small things on the stage: each once, each in its place, and nothing left over', async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { homeCourt } = await import('../../src/client/stage/missions/06.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const g = begin(), time = new Timeline(), seen = new Set<string>();
  const play = (seconds: number, at: Vec3) => { for (let i = 0; i < seconds * 3; i++) { const f = time.read(g.mission, shown(g), run(g, 1 / 3, { at })); homeCourt(f); const keys = f.notes.map((n) => n.key); assert.equal(new Set(keys).size, keys.length); for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!)); seen.add(n.key); } } };
  play(42, AWAY);
  for (const key of ['coatParcel', 'phoneBox', 'taken3', 'overIt', 'drying', 'hornItself', 'hornPost']) assert.ok(seen.has(key), key);
  play(3, [612, -36.1, 128]);
  for (const key of ['belt', 'beltMarks', 'beltBox', 'saintHead', 'offering', 'candle1']) assert.ok(seen.has(key), key);
  play(2, [599, -36.1, 50]);
  for (const key of ['leashPost', 'leashRope']) assert.ok(seen.has(key), key);
  play(2, court(8, 0, 0));
  for (const key of ['stroke0', 'stake', 'score19', 'ball', 'seatCoat1', 'banner', 'ringCase']) assert.ok(seen.has(key), key);
});

// ---- The long evening: keys, the way out by the pool, the one who is missing, what one prepares, zero, and the roof
const squadOf = (g: Game, group: string) => { const a = g.s.army, n = a.groups.indexOf(group); return n < 1 ? [] : g.s.acts.squads.filter((q) => a.group[q.first] === n); };
const awake = (g: Game, group: string) => squadOf(g, group).some((q) => q.awake);
const prop = (g: Game, id: string) => g.s.props.find((p) => p.id === id)!;
test('the keys: whoever waits until he kneels takes them off his belt, and he does not even look up', () => {
  const g = from('keys'), events = run(g, 60, { at: court(-9.4, 0, -9.4), until: () => prop(g, 'keys').active });
  assert.ok(prop(g, 'keys').active && !said(events, 'keys/rattle'), 'he never kneels');
  use(g, 'keys');
  const after = run(g, 1, { at: court(-9.4, 0, -9.4) });
  assert.ok(said(after, 'keys/have') && act(g) === 'pens');
  assert.ok(g.s.counters.wake === undefined && !awake(g, 'jailer'), 'somebody has noticed');
});
test('the keys, loud: once he is up they are out of reach, and after forty seconds he throws them away', () => {
  const g = from('keys');
  const events = run(g, 2, { at: court(0, 0, -14), look: court(0, 6, 30), buttons: Button.fire });
  assert.ok(g.s.counters.wake !== undefined, 'nobody has heard it');
  events.push(...run(g, 60, { at: court(20, 7, -20), until: (e) => said(e, 'keys/thrown') }));
  assert.ok(said(events, 'keys/rattle') && said(events, 'keys/thrown'), 'one has to run after him for ever');
  run(g, 0.3);
  assert.ok(prop(g, 'keys').active);
  use(g, 'keys');
  run(g, 0.5);
  assert.equal(act(g), 'pens');
});
test('the keys: he dies where nobody gets to, and after a minute the ring lies at the bars, but not while somebody looks', () => {
  for (const looks of [false, true]) {
    const g = from('keys'), v = g.s.army.view, [i] = soldiers(g, (name) => name === 'jailer'), far = court(0, 14, 60), at = court(-9.4, 0, 12), look: Vec3 = looks ? BARS : court(-9.4, 1.6, 40);
    run(g, 0.2, { at, look, each: () => { [v.x[i], v.y[i], v.z[i]] = far; } });
    g.s.army.hp[i] = 0;
    run(g, 50, { at, look });
    assert.ok(flat(prop(g, 'keys').position, far) < 2, 'it does not wait for whoever is on his way');
    run(g, 20, { at, look });
    assert.equal(flat(prop(g, 'keys').position, BARS) < 0.1, !looks, looks ? 'it comes out of nothing before his eyes' : 'nobody has the keys');
    run(g, 60, { at, look });
    assert.ok(flat(prop(g, 'keys').position, BARS) < 0.1 && prop(g, 'keys').active, 'nobody ever has the keys');
    use(g, 'keys');
    run(g, 0.5, { at });
    assert.equal(act(g), 'pens');
  }
});
test('the one who is missing gets to her corner though somebody breaks the order off, and is found though she never can', () => {
  const stop = (g: Game) => ctx(g).act({ person: ONE, mode: 'wait' }), she = (g: Game) => ctx(g).person(ONE)!, ends = (g: Game) => { run(g, 1, { at: she(g).position }); assert.ok(g.s.counters['one/found'] !== undefined, 'nobody can find her'); use(g, 'locker'); run(g, 1, { at: she(g).position }); assert.ok(g.s.counters['one/runs'] !== undefined, 'she does not come along'); };
  const once = from('missing');
  stop(once);
  run(once, 29, { at: UP });
  assert.ok(flat(she(once).position, NOOK) < 2, 'she stands where she was stopped');
  ends(once);
  // Held all the time, and nobody looks: she sits in her corner.
  const held = from('missing'), away: Vec3 = [UP[0] - 40, UP[1] + 1.6, UP[2]];
  run(held, 28, { at: UP, look: away, each: stop });
  assert.ok(flat(she(held).position, NOOK) > 2);
  run(held, 4, { at: UP, look: away, each: stop });
  assert.ok(flat(she(held).position, NOOK) < 0.5, 'she never gets there');
  ends(held);
  // Held, and somebody stands before her: she is found where she is.
  const seen = from('missing'), by = [...she(seen).position] as Vec3;
  run(seen, 28, { at: by, each: stop });
  assert.ok(seen.s.counters['one/found'] === undefined);
  run(seen, 4, { at: by, each: stop });
  assert.ok(flat(she(seen).position, by) < 1, 'she goes into nothing before his eyes');
  ends(seen);
});
test('out by the pool: four waves, four and four, and what stands behind the last door ends the plan', () => {
  const g = from('out'), events: SimEvent[] = [];
  clear(g);
  for (let n = 0; n < 4; n++) {
    const at = n < 2 ? PASSAGE : DOOR;
    events.push(...run(g, 30, { at, until: () => prop(g, 'wave').active && flat(prop(g, 'wave').position, at) < 1 }));
    assert.ok(!prop(g, 'bar').active, 'the door before the people');
    use(g, 'wave');
    events.push(...run(g, 1, { at }));
    assert.ok(said(events, 'out/wave/' + n));
  }
  events.push(...run(g, 30, { at: DOOR, until: () => prop(g, 'bar').active }));
  for (const id of eight) assert.ok(flat(ctx(g).person(id)!.position, DOOR) < 9, `${id} is not at the door`);
  use(g, 'bar');
  events.push(...run(g, 1, { at: DOOR }));
  assert.ok(said(events, 'out/opens') && alive(g, 'host2') + alive(g, 'van') > 50);
  run(g, 6, { at: DOOR });
  assert.equal(act(g), 'missing');
});
test('whoever looks through the last door does not see the column come, even when all four groups have gone: it waits until he looks away', () => {
  const g = from('out'), look: Vec3 = [598, -34.6, 185], had = new Set<number>(), wrong: string[] = [];
  const each = () => {
    const a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (/^(host2|van)$/.test(a.groups[a.group[i]] ?? '') && !had.has(v.id[i])) { had.add(v.id[i]); if (!hidden(g, v.x[i], v.y[i], v.z[i])) wrong.push([v.x[i], v.y[i], v.z[i]].map(Math.round).join(' ')); }
  };
  run(g, 1, { at: DOOR, look, each });
  Object.assign(g.s.counters, { 'out/n': 4, 'out/waved': g.s.time - 600 });
  run(g, 2, { at: DOOR, look, each });
  assert.equal(had.size, 0, `they come while he looks: ${wrong.slice(0, 3).join(', ')}`);
  run(g, 0.5, { at: DOOR, look: [598, -34.6, 100], each });
  assert.ok(had.size > 50, `${had.size} stand behind it`);
  assert.deepEqual(wrong, []);
});
test('the column behind the last door stands there before anybody sees the place, and nobody of it goes while he is looked at', () => {
  const g = from('out'), was = new Map<number, Vec3>(), wrong: string[] = [], look: Vec3 = [598, -34.6, 185];
  const seen = (at: Vec3) => !hidden(g, ...at) && flat(at, g.s.players[0].position) < 60, where = (at: Vec3) => at.map(Math.round).join(' ');
  const each = () => {
    const a = g.s.army, v = a.view, now = new Set<number>();
    for (let i = 0; i < v.count; i++) if (/^(host2|van)$/.test(a.groups[a.group[i]] ?? '')) {
      const id = v.id[i], at: Vec3 = [v.x[i], v.y[i], v.z[i]];
      now.add(id);
      if (!was.has(id) && seen(at)) wrong.push(`${a.groups[a.group[i]]} comes at ${where(at)}, he is at ${where(g.s.players[0].position)}`);
      was.set(id, at);
    }
    for (const [id, at] of was) if (!now.has(id)) { was.delete(id); if (seen(at)) wrong.push(`one goes at ${where(at)}, he is at ${where(g.s.players[0].position)}`); }
  };
  each();
  // From the hall to the passage nobody takes less than that.
  run(g, 1, { each });
  for (let n = 0; n < 4; n++) {
    const at = n < 2 ? PASSAGE : DOOR;
    run(g, 30, { at, look, each, until: () => prop(g, 'wave').active && flat(prop(g, 'wave').position, at) < 1 });
    use(g, 'wave');
    run(g, 1, { at, look, each });
  }
  run(g, 30, { at: DOOR, look, each, until: () => prop(g, 'bar').active });
  use(g, 'bar');
  run(g, 1, { at: DOOR, look, each });
  assert.ok(was.size > 50, `${was.size} stand behind it`);
  run(g, 5, { at: DOOR, look, each });
  run(g, 25, { at: UP, each });
  assert.deepEqual([wrong.length, ...wrong.slice(0, 4)], [0]);
});
test('the two houses that wait outside at the end stand on the terrace and go home on the ground, not through the air', () => {
  const g = from('star'), air = new Map<number, number>(), high: string[] = [];
  let most = 0;
  run(g, 60, { at: UP, each: () => {
    const a = g.s.army, v = a.view;
    let n = 0;
    for (let i = 0; i < v.count; i++) if (/^home[01]$/.test(a.groups[a.group[i]] ?? '') && a.hp[i] > 0) {
      n++;
      const over = v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.5);
      if (over < 0.4) { air.delete(v.id[i]); continue; }
      const ticks = (air.get(v.id[i]) ?? 0) + 1;
      air.set(v.id[i], ticks);
      if (ticks === 15) high.push(`${a.groups[a.group[i]]} ${over.toFixed(1)} m over the ground at ${v.x[i].toFixed(0)} ${v.z[i].toFixed(0)}`);
    }
    most = Math.max(most, n);
  } });
  assert.ok(most > 60, `${most} wait outside`);
  assert.deepEqual([high.length, ...high.slice(0, 4)], [0]);
});
test('the lanterns: nobody is seen who crouches behind them, and whoever stands in the light has company, more of it for more', () => {
  const seen = (players: number) => {
    const g = from('out', players), m = squadOf(g, 'lane')[0], v = g.s.army.view;
    const before = () => [v.x[m.first] - Math.sin(v.yaw[m.first]) * 5, v.y[m.first], v.z[m.first] - Math.cos(v.yaw[m.first]) * 5] as Vec3;
    const events = run(g, 4, { each: () => { g.s.players[0].position = before(); }, until: (e) => said(e, 'out/seen/0') });
    assert.ok(said(events, 'out/seen/0'), 'he looks through people');
    run(g, 1);
    return alive(g, 'called/lane');
  };
  const one = seen(1), four = seen(4);
  assert.ok(one >= 2 && four > one, `${one} alone, ${four} for four`);
  const quiet = from('out');
  assert.ok(!said(run(quiet, 20, { at: GATE }), 'out/seen/0'), 'he sees round the corner');
});
/** In front of the first four, and then the second four are in the pool: from here on there is a dog on their heels. */
function hunted(players = 1, at: Vec3 = DOOR) {
  const g = from('out', players);
  for (const i of soldiers(g, (n) => n !== 'scent' && !n?.startsWith('host')).reverse()) ctx(g).retire(g.s.army.view.id[i]);
  for (let n = 0; n < 2; n++) {
    run(g, 30, { at: PASSAGE, until: () => prop(g, 'wave').active });
    use(g, 'wave');
    run(g, 0.2, { at });
  }
  return { g, events: run(g, 24, { at, until: (e) => said(e, 'scent/gate') }) };
}
test('the dog: one hears it and sees it before it runs, and it runs only after the second four', () => {
  const before = from('out');
  run(before, 8, { at: GATE });
  assert.ok(alive(before, 'scent') >= 3 && !awake(before, 'scent') && flat(place(before, 'scent'), GATE) > 14, 'he stands there from the beginning');
  const { g, events } = hunted(), more = run(g, 24, { at: DOOR, until: () => awake(g, 'scent') });
  assert.ok(said(events, 'scent/hears'));
  assert.ok(when(more, 'scent/runs') >= 0 && awake(g, 'scent'), 'it never comes');
});
test('the dog and the door: shut behind the last of them, it goes round by the weights and needs twice as long. Then it stands open again, for whoever has to run home', () => {
  const long = (shuts: boolean) => {
    const { g } = hunted();
    if (shuts) { assert.ok(prop(g, 'leaf').active, 'nobody can shut it'); assert.ok(flat(prop(g, 'wave').position, prop(g, 'leaf').position) > 10, 'he waves when he wants to shut it'); use(g, 'leaf'); }
    const events = run(g, 60, { at: [598.3, -36.1, 143], look: [598.3, -35, 130], until: () => awake(g, 'scent') });
    assert.equal(said(events, 'scent/claws'), shuts);
    return { g, t: events.length ? g.s.time : 0, blocked: g.world.blocked(597, -36.1, 116.05, 0.3, 1.6) };
  };
  const open = long(false), closed = long(true);
  assert.ok(!open.blocked && closed.blocked);
  assert.ok(awake(open.g, 'scent') && closed.t > open.t + 8 * 30, `${open.t} ${closed.t}`);
  for (let n = 0; n < 2; n++) {
    run(closed.g, 40, { at: DOOR, until: () => prop(closed.g, 'wave').active });
    use(closed.g, 'wave');
    run(closed.g, 1, { at: DOOR });
  }
  run(closed.g, 40, { at: DOOR, until: () => prop(closed.g, 'bar').active });
  assert.ok(prop(closed.g, 'bar').active && closed.g.world.blocked(597, -36.1, 116.05, 0.3, 1.6), 'with the door shut they do not get to the end');
  use(closed.g, 'bar');
  run(closed.g, 2, { at: DOOR });
  assert.ok(!closed.g.world.blocked(597, -36.1, 116.05, 0.3, 1.6), 'they run against a shut door');
});
test('the dog and the bread: thrown to it, it eats, forgets, and goes home, and nobody is called. Not even when it had somebody by the leg', () => {
  for (const late of [false, true]) {
    const { g } = hunted();
    use(g, 'bread');
    if (late) run(g, 14, { at: [598.3, -36.1, 140], until: () => awake(g, 'scent') });
    run(g, 6, { at: [598.3, -36.1, 128], until: () => prop(g, 'throw').active });
    assert.ok(prop(g, 'throw').active, 'it does not want it');
    use(g, 'throw');
    const events = run(g, 24, { at: [598.3, -36.1, 144] });
    assert.ok(said(events, 'scent/eats') && said(events, 'scent/over') && !awake(g, 'scent') && !said(events, 'scent/again'));
    if (!late) assert.ok(!said(events, 'scent/calls') && alive(g, 'called/scent0') === 0);
  }
});
test('the dog and a gun: whoever is quick and quiet has it behind him, a shot brings those behind, and nine seconds later those in front. With four there are more of them, and they are not the same', () => {
  const shot = (players: number) => {
    const { g } = hunted(players), at: Vec3 = [598.3, -36.1, 121];
    run(g, 10, { at: Array.from({ length: players }, () => at), until: () => awake(g, 'scent') });
    const events = run(g, 1, { at: Array.from({ length: players }, () => at), look: [598.3, -30, 110], buttons: Button.fire });
    assert.ok(said(events, 'scent/calls'));
    const first = soldiers(g, (n) => n === 'called/scent0').length;
    for (const i of soldiers(g, (n) => n === 'scent').reverse()) ctx(g).retire(g.s.army.view.id[i]);
    run(g, 9, { at: Array.from({ length: players }, () => at) });
    return [first, soldiers(g, (n) => n === 'called/scent1').length];
  };
  const one = shot(1), four = shot(4);
  assert.ok(one[0] >= 3 && one[1] >= 1 && four[0] > one[0] && four[1] > one[1], `${one} ${four}`);
  const { g } = hunted();
  for (const i of soldiers(g, (n) => n === 'scent').reverse()) ctx(g).retire(g.s.army.view.id[i]);
  const quiet = run(g, 14, { at: DOOR });
  assert.ok(said(quiet, 'scent/over') && !said(quiet, 'scent/calls'));
});
test('the dog and whoever does nothing at all: after three quarters of a minute it comes into the hall', () => {
  const g = from('out');
  const events = run(g, 100, { at: court(0, 0, 0), until: () => awake(g, 'scent'), each: () => { g.s.players[0].health = 100; } });
  assert.ok(said(events, 'scent/hears') && (awake(g, 'scent') || alive(g, 'scent') < 3));
});
test('the one who is missing: first the nook, then the locker, then she runs with whoever is nearest, and home is where the others are', () => {
  const g = from('missing', 2), seven = eight.filter((id) => id !== ONE);
  clear(g);
  assert.ok(!said(run(g, 20, { at: GATE, each: () => { if (g.s.time % 60 === 0) clear(g); } }), 'one/found'));
  assert.ok(flat(ctx(g).person(ONE)!.position, NOOK) < 2, 'she is not where she should be');
  assert.ok(!prop(g, 'locker').active);
  assert.ok(said(run(g, 1, { at: NOOK }), 'one/found') && prop(g, 'locker').active);
  use(g, 'locker');
  assert.ok(!said(run(g, 1, { at: LOCKER }), 'one/breathes'), 'at twelve metres');
  assert.ok(said(run(g, 1, { at: [NOOK, LOCKER] }), 'one/breathes'));
  // Through the weights. Nobody waits for her longer than she needs.
  const way: Vec3[] = [[615, -36.1, 137], [615, -36.1, 130], [614.6, -36.1, 122], [614.6, -36.1, 114.2], [606, -36.1, 109], [600.5, -36.05, 102], court(1, 0, 16)];
  for (const at of way) run(g, 5, { at: [at, GATE], each: () => { if (g.s.time % 60 === 0) clear(g); } });
  assert.equal(act(g), 'ready');
  for (const id of seven) assert.ok(ctx(g).person(id)!.position[2] < 105, id);
});
test('a column of men: whoever hits one of them has the first row after him and not all fifty-five', () => {
  const g = from('out');
  clear(g);
  Object.assign(g.s.counters, { 'out/n': 4, 'out/waved': g.s.time - 600 });
  run(g, 0.2, { at: GATE });
  use(g, 'bar');
  run(g, 1, { at: GATE });
  ctx(g).act({ group: 'host2', pose: 'join' });
  ctx(g).act({ group: 'van', pose: 'join' });
  run(g, 8, { at: GATE });
  assert.equal(act(g), 'missing');
  const standing = (group: string) => soldiers(g, (n) => n === group).map((i) => g.s.army.view.pose[i]);
  assert.ok(standing('van').every((p) => !p) && standing('host2').filter((p) => p).length > 40, `${standing('van')} / ${standing('host2')}`);
});
test('what one prepares: each of the four things does its work once, and whoever has none of them has a harder evening', () => {
  const ready = (...ids: string[]) => { const g = from('ready'); for (const id of ids) { use(g, id); run(g, 0.2, { at: UP }); } return g; };
  // Whoever tries a barred gate goes away again, and only the first.
  for (const [id, way] of [['rack', 'weights'], ['chain', 'northGate']] as const) {
    const g = ready(id), c = ctx(g);
    assert.ok(holds(c, way) && !holds(c, way), id);
    assert.ok(!holds(ctx(ready()), way), `${way} is barred by nobody`);
  }
  const fall = (g: Game) => { startAt(g, 'dark'); run(g, 5, { at: UP }); clear(g); ctx(g).act({ spawn: { at: court(-8, 0, 0), unit: 'levy', count: 4, group: 'night', fixed: true, pose: 'guard' } }); return run(g, 1, { at: UP }); };
  const slips = (h: Game) => (fall(h), h.s.counters['wax/first'] !== undefined);
  assert.ok(slips(ready('wax')) && !slips(ready()));
  const g = ready('cage');
  fall(g);
  assert.ok(prop(g, 'balls').active);
  use(g, 'balls');
  let down = 0;
  assert.ok(said(run(g, 5, { at: UP, each: () => { down = Math.max(down, soldiers(g, (n, _, i) => n === 'night' && g.s.army.stun[i] > 8).length); } }), 'balls/go'));
  assert.ok(down >= 3, `${down} of 4 on the floor`);
  assert.ok(!prop(g, 'balls').active, 'sixty more');
});
test('everything done, and then one sits there and listens to the ram; and whoever does nothing at all is not kept for ever', () => {
  const g = from('ready');
  clear(g);
  for (const t of things) use(g, t.id);
  const keep = () => { if (g.s.time % 60 === 0) clear(g); };
  const events = run(g, 11, { at: UP, each: keep });
  assert.ok(act(g) === 'ready' && events.filter((e) => e.type === 'mission' && e.phase === 'dock/ram').length >= 1);
  run(g, 3, { at: UP, each: keep });
  assert.equal(act(g), 'board');
  const idle = from('ready');
  run(idle, 64, { at: UP, each: () => { if (idle.s.time % 60 === 0) clear(idle); } });
  assert.equal(act(idle), 'board');
});
test('what one has built is there when the lights go out: nobody tries a barred door before that, and then the rack holds at the first door and the chain at the second', () => {
  const g = from('ready'), alone = (n: string | undefined) => /^(ram|siege|night)/.test(n ?? '');
  // Where each of them is first seen: by the door he came in at.
  const doors = (h: Game, met: Map<number, string>) => { const v = h.s.army.view; for (const i of soldiers(h, (n) => alone(n))) if (!met.has(v.id[i])) met.set(v.id[i], (['dock', 'weights', 'northGate', 'passage'] as const).reduce((a, b) => (flat(areas[b].center, [v.x[i], 0, v.z[i]]) < flat(areas[a].center, [v.x[i], 0, v.z[i]]) ? b : a))); return met; };
  clear(g);
  for (const t of things) use(g, t.id);
  const met = new Map<number, string>(), calm = (h: Game) => { doors(h, met); if (act(h) === 'ready') assert.equal(met.size, 0, 'somebody is in before the ram has had its say'); if (h.s.time % 60 === 0) clear(h); };
  const before = run(g, 60, { at: UP, each: calm });
  assert.ok(act(g) === 'board' && met.size > 0 && [...met.values()].every((d) => d === 'dock') && !said(before, 'rack/holds') && !said(before, 'chain/holds'), [...met.values()].join(' '));
  startAt(g, 'dark');
  const events = run(g, 28, { at: UP }), rack = when(events, 'rack/holds'), chain = when(events, 'chain/holds');
  assert.ok(rack >= 0 && chain > rack, `${rack} ${chain}`);
  // With nothing across them they are the doors they come through, and only once the ram has had its say.
  const open = from('ready'), through = new Map<number, string>();
  clear(open);
  const events2 = run(open, 100, { at: UP, each: () => { doors(open, through); if (act(open) === 'ready') assert.equal(through.size, 0); if (open.s.time % 60 === 0) clear(open); } });
  assert.ok(!events2.some((e) => e.type === 'mission' && e.phase.endsWith('/holds')));
  assert.deepEqual([...new Set(through.values())].sort(), ['dock', 'northGate', 'weights']);
});
test('now: when the drum comes in he asks once and the arrow goes to the balls, and after a minute he lets them go himself', () => {
  const g = from('ready');
  clear(g);
  use(g, 'cage');
  run(g, 0.3, { at: UP });
  startAt(g, 'dark');
  const lasts: How = { at: UP, each: (h) => { h.s.players[0].health = 100; } }, before = run(g, 30, lasts), now = run(g, 5, lasts);
  const asks = (events: SimEvent[]) => events.filter((e) => e.type === 'line' && e.id === lines.when.line).length;
  assert.ok(asks(before) === 0 && asks(now) === 1);
  assert.ok(flat(shown(g).objective!.target!, BALLS) < 0.5);
  run(g, 6, lasts);
  assert.ok(flat(shown(g).objective!.target!, BALLS) > 0.5 && prop(g, 'balls').active);
  assert.ok(said(run(g, 25, { ...lasts, until: (e) => said(e, 'balls/go') }), 'balls/go'));
  const none = from('dark');
  assert.equal(asks(run(none, 40, lasts)), 0);
});
test('zero: whoever walks is one of them, whoever runs is looked at once, and whoever shoots has begun it again', () => {
  const calm = from('zero');
  assert.ok(!said(run(calm, 40, { at: court(7, 0, 1) }), 'wait/over'));
  assert.ok(alive(calm, 'torch0') >= 3 && pose(calm, 'torch0') > 0);
  const at = place(calm, 'torch0'), pace: How = { look: [at[0] - 40, at[1] + 1.6, at[2] + 2], forward: 1, buttons: Button.sprint, each: (h) => { if (h.s.time % 45 === 0) h.s.players[0].position = [at[0] + 5, at[1], at[2] + 2]; } };
  assert.ok(said(run(calm, 3, { ...pace, until: (e) => said(e, 'torch/looks') }), 'torch/looks') && pose(calm, 'torch0') > 0);
  run(calm, 9, pace);
  assert.equal(pose(calm, 'torch0'), 0, 'one can run up and down before him');
  // Whoever still has his finger on the trigger at zero has not begun it again. Seven seconds nobody moves, and nobody can press anything.
  const loudly = from('zero'), hit = () => { const { army } = loudly.s, v = army.view, i = first(loudly, 'torch1'); return { at: [v.x[i], v.y[i] + 1.2, v.z[i]] as Vec3, i }; };
  const first6 = run(loudly, 5.5, { at: court(7, 0, 1), look: court(7, 9, -20), buttons: Button.fire });
  assert.ok(!said(first6, 'wait/some') && !said(first6, 'wait/over') && !prop(loudly, 'button').active);
  assert.deepEqual(first6.flatMap((e) => (e.type === 'line' ? [e.id] : [])), [lines.nothing.line, lines.still.line]);
  run(loudly, 2, { at: court(7, 0, 1) });
  assert.ok(prop(loudly, 'button').active);
  // Then only whoever is hit gets up, with those who came in with him.
  const waits = [...new Set(Object.keys(loudly.s.counters).filter((k) => loudly.s.counters[k] === 1 && k.startsWith('wait/')).map((k) => k.slice(5)))];
  if (waits.length) {
    const n = loudly.s.army.groups.indexOf(waits[0]);
    loudly.s.army.hp[loudly.s.army.group.findIndex((q, i) => q === n && loudly.s.army.hp[i] > 0)] -= 5;
    assert.ok(said(run(loudly, 1, { at: court(7, 0, 1) }), 'wait/some') && pose(loudly, waits[0]) === 0);
    for (const other of waits.slice(1)) assert.ok(pose(loudly, other) > 0, other);
  }
  void hit;
  const g = from('zero');
  run(g, 7, { at: court(7, 0, 1) });
  use(g, 'button');
  const events = run(g, 5, { at: court(7, 0, 1) });
  assert.ok(said(events, 'zero/click') && act(g) === 'roof' && events.some((e) => e.type === 'line' && e.id === lines.cut.line));
});
test('the banner rope is at the lip, takes his weight and lets him brake, then let go', () => {
  const g = from('star'), p = g.s.players[0];
  clearHall(g);
  run(g, 0.5, { at: court(26.6, 15.32, -1.6) });
  assert.equal(g.runtime.interact(p.position, 'use', false), false);
  run(g, 0.2);
  const action = () => p.stunt?.kind;
  assert.equal(action(), undefined);
  let across = false;
  for (let i = 0; i < 180 && flat(p.position, EDGE) > 0.45; i++) {
    run(g, 1 / 30, { look: EDGE, forward: 1, buttons: i % 15 === 14 && Math.hypot(...p.velocity) < 0.8 ? Button.jump : 0 });
    if (p.stance === 'mantle') across = true;
    assert.equal(action(), undefined);
  }
  assert.ok(across && flat(p.position, EDGE) < 0.5, 'he did not vault the parapet and walk to the lip');
  assert.ok(g.runtime.interact(p.position, 'use'));
  run(g, 1.2);
  assert.equal(action(), 'climb');
  const down = p.position[1];
  assert.ok(EDGE[1] - down > 1 && EDGE[1] - down < 5);
  run(g, 0.6, { forward: 1, look: HORNS });
  assert.ok(Math.abs(p.position[1] - down) < 0.1, 'his hands did not stop him: ' + (down - p.position[1]));
  run(g, 0.5);
  assert.ok(p.position[1] < down - 0.4);
  run(g, 0.1, { buttons: Button.crouch });
  assert.ok(!p.stunt);
});
test('the hatch has room for his head and a player can stop halfway up the ladder', () => {
  const g = from('roof'), p = g.s.players[0];
  run(g, 30, { at: UP });
  clearHall(g);
  run(g, 0.5, { at: FOOT });
  assert.ok(g.runtime.interact(p.position, 'use'));
  run(g, 0.6);
  assert.equal(p.stunt?.kind, 'climb');
  assert.ok(Math.abs(p.position[1] - FOOT[1]) < 0.1);
  const check = () => {
    const [x, y, z] = p.position;
    assert.ok(!g.world.blocked(x, y + 0.02, z, 0.31, 1.75), 'blocked at ' + inHall(p.position).map((v) => v.toFixed(2)).join('/'));
  };
  run(g, 1, { look: HORNS, forward: 1, each: check });
  const y = p.position[1];
  assert.ok(y > FOOT[1] + 1 && y < FOOT[1] + 3);
  run(g, 0.75, { each: check });
  assert.ok(Math.abs(p.position[1] - y) < 0.02, 'he went on without input');
  run(g, 4, { look: HORNS, forward: 1, each: check, until: () => !p.stunt });
  assert.ok(above(p.position) && !p.stunt);
  const floor = g.world.groundHeight(p.position[0], p.position[2], p.position[1] + 0.12);
  assert.ok(Math.abs(p.position[1] - floor) < 0.15);
});
test('the roof: up the ladder on foot, a man with a sword, a cable, and down by the banner', () => {
  const g = from('roof'), p = g.s.players[0];
  // Begun here, the board still has to fall for whoever loads the game.
  run(g, 30, { at: UP });
  clearHall(g);
  run(g, 0.5, { at: FOOT });
  use(g, 'hatch');
  const events = run(g, 14, { look: HORNS, forward: 1, until: (e) => said(e, 'roof/up') && !p.stunt });
  assert.ok(said(events, 'roof/up') && above(p.position), inHall(p.position).map((v) => v.toFixed(1)).join(' '));
  const all = run(g, 3, { at: court(0, roofAt(0), 3) });
  assert.ok(said(all, 'cutter/turns') || said(events, 'cutter/turns') || said(all, 'cutter/down'));
  use(g, 'splice');
  assert.ok(said(run(g, 2, { at: HORNS }), 'buzzer/zero') && act(g) === 'star');
  run(g, 0.5, { at: EDGE });
  use(g, 'rope');
  assert.ok(said(run(g, 14, { until: (e) => said(e, 'rope/down') && !p.stunt && p.position[1] < -34 }), 'rope/down'));
  assert.ok(flat(p.position, STAR) < 14 && p.position[1] < -34, p.position.map((v) => v.toFixed(1)).join(' '));
});
test('nobody has to go up there twice: whoever falls off the roof is alive, and the arrow leads him back', () => {
  const g = from('roof');
  clear(g);
  for (const at of [court(-17.7, 0, -1), court(-29, 0, 0), court(0, 0, 0), UP]) {
    run(g, 0.2, { at });
    const to = shown(g).objective!.target;
    assert.ok(to && to.every(Number.isFinite), 'no arrow');
  }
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
  assert.ok(n > 10, `only ${n} looked at`);
});

test('nobody slides into the crack by the pool, and whoever stands and waits does not stand in somebody else', () => {
  const g = from('zero');
  for (let x = 591.2; x < 595.2; x += 0.1) for (let z = 162.4; z < 162.9; z += 0.05) assert.ok(g.world.groundHeight(x, z, -35.66) > -36.2, `no floor at ${x.toFixed(1)}, ${z.toFixed(2)}`);
  run(g, 34, { at: UP });
  assert.ok(alive(g, 'torch2') > 2);
  const v = g.s.army.view, men = soldiers(g, (name) => /^torch/.test(name));
  // Two of them in one another, as the lab once found them.
  const [a, b] = men; v.x[b] = v.x[a] + 0.03; v.z[b] = v.z[a];
  run(g, 3, { at: UP });
  for (const i of men) for (const j of men) assert.ok(i >= j || Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.25, `${v.id[i]} stands in ${v.id[j]}`);
});
test('the last pen calls men as well, and they come too late: nobody shoots at whoever leads the eight out', () => {
  for (const last of ['NW', 'SW', 'SE'] as const) {
    const g = from('pens');
    g.s.counters.wake = g.s.time;
    run(g, 0.2, { at: court(0, 0, 0) });
    for (const side of (['NE', 'NW', 'SW', 'SE'] as const).filter((q) => q !== last)) { use(g, 'cell/' + side); run(g, 0.2, { at: court(0, 0, 0) }); }
    run(g, 20, { at: court(0, 0, 0), each: () => { if (g.s.time % 30 === 0) clear(g); } });
    use(g, 'cell/' + last);
    run(g, 0.3, { at: court(0, 0, 0) });
    assert.equal(act(g), 'out');
    // Upright in the passage, where the crossbows used to find him.
    const events = run(g, 45, { at: [598.3, -36.1, 121] });
    assert.ok(!events.some((e) => e.type === 'playerHurt'), last);
    for (const id of ['west', 'south', 'dogs', 'front']) assert.equal(alive(g, id), 0, `${last}: ${id} are still about`);
  }
});
