import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter, exit } from '../../src/sim/vehicles.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { camp as drawn, atWheel } from '../../src/client/stage/missions/11-wagons.ts';
import { lastMile } from '../../src/client/stage/missions/11.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { route } from '../../tools/lab/route.ts';
import { roads, WALL } from '../../content/missions/11-last-mile/places.ts';
import { past } from '../../content/missions/11-last-mile/wall.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts';
import { HER } from '../../content/missions/11-last-mile/guest.ts';
import { BEAM, COVER, GATE, inside, PIN, right, spot, STAKES, WHEEL, YOKE } from '../../content/missions/11-last-mile/wagons.ts';

// The wagons, on foot, in the real town: two ways to open the wall, three ways to get there, and a minute in which she drives.
const level = await levelFor('11-last-mile');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
type Car = Game['s']['vehicles'][number];
/** Everybody has got out behind the wagon that stands across the street, and she sits on the truck. */
function start(players = 1, act = 'wagons') {
  const g = new Game({ seed: 5, mission: '11-last-mile', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  startAt(g, act);
  tick(g);
  return g;
}
const sent = new WeakMap<Game, ReturnType<Game['tick']>['snapshot']>();
const tick = (g: Game) => { const { snapshot, events } = g.tick(); sent.set(g, snapshot); return events; };
const act = (g: Game) => g.mission.acts![g.s.step].id;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const hers = (g: Game): Car => g.s.vehicles[g.s.counters['her/car']];
const said = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const says = (events: SimEvent[], text: string) => events.some((e) => JSON.stringify(e).includes(text));
/** Where each of them stands, or undefined for whoever is left alone. `down` stays down. */
type Where = Vec3 | undefined | null;
interface Doing { at?: Where | Where[]; buttons?: number | number[] | ((t: number) => number); pitch?: number; until?: (e: SimEvent[]) => unknown; each?: (g: Game) => void; crouch?: boolean; health?: number }
function run(g: Game, seconds: number, { at, buttons = 0, until, each, pitch = 0, health = 100 }: Doing = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const list = Array.isArray(at) && (at.length === 0 || typeof at[0] !== 'number') ? (at as Where[]) : undefined, to = list ? list[k] : (at as Where), b = typeof buttons === 'function' ? buttons(i) : Array.isArray(buttons) ? buttons[k] ?? 0 : buttons;
      if (p.health > 0) p.health = health;
      if (to && p.health > 0) {
        if (p.vehicle !== null) exit(g, p);
        p.position = [to[0], g.world.groundHeight(to[0], to[2], to[1] + 0.8), to[2]];
        p.velocity = [0, 0, 0];
      }
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch, weaponSlot: 0, buttons: b });
    });
    events.push(...tick(g));
    each?.(g);
    if (until?.(events)) break;
  }
  return events;
}
/** Nobody in the way of what the test is about. */
const alone = (g: Game) => { const { view, groups, group, hp } = g.s.army; for (let i = 0; i < view.count; i++) if (!/jury|smith/.test(groups[group[i]])) hp[i] = 0; };
const board = (g: Game) => g.world.hp[g.world.panelBase(WALL)! + GATE];
const FAR = spot(26, -6);
/** From the opened wall to the moment she stands on the brake and hands the wheel over. */
const ridden = (g: Game, how: Doing = {}) => run(g, 130, { each: alone, until: () => act(g) === 'gold', ...how });
const tailgate = (g: Game, side = 0): Vec3 => { const v = hers(g); return [v.position[0] + Math.sin(v.yaw) * 3.3 + Math.cos(v.yaw) * side, v.position[1], v.position[2] + Math.cos(v.yaw) * 3.3 - Math.sin(v.yaw) * side]; };
/** As somebody does it: to the tailgate, and use. */
const board2 = (g: Game, who = [0]) => { for (const k of who) { const p = g.s.players[k]; if (p.vehicle !== null) continue; const [x, y, z] = tailgate(g, k * 0.3 - 0.4); p.position = [x, g.world.groundHeight(x, z, y + 0.8), z]; } };

test('no car gets through the wall, however fast, and none gets round it', () => {
  const g = start(), car = hers(g);
  run(g, 0.2, { each: alone });
  for (const at of [spot(0, -9), spot(4.8, -9), spot(14, -9, -0.6), spot(18, -9, -0.6)]) {
    let deepest = -Infinity;
    const yaw = Math.atan2(at[0] - spot(right(at), 9)[0], at[2] - spot(right(at), 9)[2]);
    for (let i = 0; i < 60; i++) {
      if (i === 0) { car.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 1), at[2]]; car.health = 540; g.s.players[0].position = [...car.position]; if (g.s.players[0].vehicle === null) assert.ok(enter(g, g.s.players[0])); }
      if (past(car.position) < -2.5 && i < 14) { car.yaw = yaw; car.speed = 24; }
      run(g, 1 / 30, { each: alone });
      deepest = Math.max(deepest, past(car.position));
    }
    // On real tyres it slides on along the wagons into the corner beside them: 1.53 m at the deepest, and then it comes back out, to 1.1. Through is fourteen metres.
    assert.ok(deepest < 2, `at ${right(at).toFixed(0)} it was ${deepest.toFixed(1)} in`);
    assert.ok(past(car.position) < 1.5, `through at ${right(at).toFixed(0)}: ${past(car.position).toFixed(1)}`);
    assert.ok(board(g) > 1e5);
  }
  assert.equal(act(g), 'wagons');
  assert.equal(STAKES.length, 3);
});
test('there are three ways in on foot, and all of them end at the pin and at the oxen', () => {
  const { world } = start(), G = ([x, y, z]: Vec3): Vec3 => [x, world.groundHeight(x, z, y + 0.4), z];
  const from = spot(8, -31, -0.4), ways: Vec3[][] = [[from, PIN], [from, spot(23.5, -12, -0.8), spot(33, 3, -1), spot(33, 15, -1), spot(20, 30, -0.9), YOKE], [from, [-1111, 21, 44], [-1160, 21, 36], spot(-14, 30, 0.4), YOKE]];
  for (const way of ways) for (let i = 1; i < way.length; i++) {
    const r = route(world, G(way[i - 1]), G(way[i]), 1.9, 200000);
    assert.ok(r.reached, `way ${ways.indexOf(way)}, stretch ${i}`);
  }
});
test('up the middle of the street they shoot, and behind the wagon and in the gardens they do not', () => {
  const g = start(), street = run(g, 7, { at: spot(1, -15) });
  assert.ok(said(street, 'wall/aims') >= 1 && said(street, 'wall/volley') >= 1);
  assert.ok(street.some((e) => e.type === 'projectile' && e.kind === 'bolt'));
  const h = start(), quiet = [...run(h, 8, { at: [...COVER] as Vec3 }), ...run(h, 5, { at: spot(28, 1, -1) })];
  assert.equal(said(quiet, 'wall/volley'), 0);
});
test('whoever they shoot at from the wall has seen who aims at him', () => {
  const g = start(), events: { t: number; e: SimEvent }[] = [];
  for (let t = 0; t < 210; t++) for (const e of run(g, 1 / 30, { at: spot(1, -15) })) events.push({ t, e });
  const volleys = events.filter(({ e }) => e.type === 'mission' && e.phase === 'wall/volley').map((x) => x.t);
  assert.ok(volleys.length >= 1);
  for (const t of volleys) assert.ok(events.some((x) => x.e.type === 'rangedWarning' && x.e.player === 0 && x.e.ticks === 25 && t - x.t === 25), `the volley at ${t}`);
});
test('alone nobody on the wall shoots while he has his air after a fall', () => {
  const h = start();
  h.s.counters['air/until'] = h.s.time + 240;
  assert.equal(said(run(h, 7.5, { at: spot(1, -15) }), 'wall/volley'), 0);
  assert.ok(said(run(h, 5, { at: spot(1, -15) }), 'wall/volley') >= 1, 'and then they do again');
});
test('through the gardens, crouched, nobody notices, and one slap opens the wall', () => {
  const g = start();
  for (const at of [spot(18, -22, -0.7), spot(23.5, -12, -0.8), spot(28, 1, -1), spot(33, 3, -1), spot(33, 15, -1), spot(27, 26, -0.9)]) assert.equal(said(run(g, 3, { at, buttons: Button.crouch }), 'camp/alarm'), 0);
  assert.equal(act(g), 'wagons');
  const e = [...run(g, 0.4, { at: YOKE }), ...run(g, 0.2, { at: YOKE, buttons: Button.use }), ...run(g, 5, { at: YOKE, until: () => act(g) === 'bed' })];
  assert.equal(said(e, 'oxen/bolt'), 1);
  assert.equal(act(g), 'bed');
  assert.ok(!(board(g) > 0), 'the wagon is still in the way');
  assert.ok(says(e, 'cows'));
  // Somebody else's joke. A wagon that is pulled away does not break.
  assert.equal(said(e, `wagon/${GATE}/gone`), 0);
});
test('a gun beside their ears does it too, and one further off does not', () => {
  for (const [at, opens] of [[spot(-4.6, 10), 1], [spot(6, 14), 0]] as const) {
    const g = start();
    run(g, 0.3, { at, each: alone });
    const e = run(g, 1.5, { at, pitch: 0.9, buttons: (t) => (t % 8 < 3 ? Button.fire : 0), each: alone });
    assert.ok(e.some((x) => x.type === 'shot'));
    assert.equal(said(e, 'oxen/bolt'), opens);
  }
});
test('the pin takes four seconds alone, a quarter less with four, and then the wagon is only a wagon', () => {
  const time = (n: number) => { const g = start(n), from = g.s.time, e = run(g, 15, { at: Array.from({ length: n }, (_, k) => [PIN[0] + 0.3 * k, PIN[1], PIN[2] + 0.4] as Vec3), buttons: Button.use, each: alone, until: (e) => said(e, 'wagons/loose') }); assert.equal(said(e, 'wagons/loose'), 1); assert.ok(board(g) > 0 && board(g) <= 130); return (g.s.time - from) / 30; };
  const one = time(1), four = time(4);
  assert.ok(one > 3 && one < 5, `alone ${one}`);
  assert.ok(four < one * 0.75, `four ${four}`);
});
test('she takes the wheel, goes through the loose wagon, and waits for whoever wants to come', () => {
  const g = start(), car = hers(g), e = run(g, 15, { at: PIN, buttons: Button.use, each: alone, until: () => act(g) === 'bed' });
  assert.ok(says(e, 'Chain’s off'));
  const through = run(g, 14, { at: spot(6, 4), each: alone });
  assert.equal(car.occupants[0], WHEEL);
  assert.equal(said(through, 'hers/wheel'), 1);
  assert.ok(says(through, 'It’s me. Get clear of the wheels.'));
  assert.equal(said(through, `wagon/${GATE}/gone`), 1);
  assert.equal(said(through, 'wall/breaks'), 1);
  assert.ok(past(car.position) > 5);
  // Nobody wins by accident: as long as nobody gets on, she stands in the camp and waits.
  run(g, 45, { at: spot(8, 6), each: alone });
  assert.equal(act(g), 'bed');
  assert.ok(past(car.position) < 50 && Math.abs(car.speed) < 0.5);
  assert.equal(g.s.counters.her, HER.car);
  board2(g);
  run(g, 1, { buttons: Button.use, each: alone, until: () => act(g) === 'ride' });
  assert.equal(act(g), 'ride');
  assert.equal(g.s.players[0].vehicle, car.id);
  assert.ok(car.occupants.indexOf(0) >= 2, 'on the bed, not in the cab');
});
test('whoever stands in her way is beside her a moment later', () => {
  const g = start(), at = spot(0.3, 9);
  run(g, 5, { at: YOKE, each: alone, buttons: Button.use, until: () => act(g) === 'bed' });
  let hit = 0;
  const p = g.s.players[0];
  p.position = [...at];
  run(g, 14, { each: (g) => { alone(g); if (p.vehicle === null && withinVehicle(hers(g), p.position[0], p.position[2], -0.2) && Math.abs(hers(g).speed) > 1) hit++; } });
  assert.ok(hit < 3, `${hit} ticks inside the car`);
  assert.equal(p.health, 100);
});
test('she drives for about a minute, by a way of her own, and gives the wheel back past the wall', () => {
  const g = start(1, 'bed'), p = g.s.players[0], car = () => hers(g);
  run(g, 10, { at: spot(6, 8), each: alone });
  board2(g);
  let top = 0, away = 0, from = 0;
  const t = track(roads.round);
  const e = ridden(g, { buttons: 0, each: (g) => { alone(g); if (p.vehicle === null) return void (g.s.players[0].position = tailgate(g)); from ||= g.s.time; top = Math.max(top, car().speed); away = Math.max(away, Math.min(...t.x.map((x, i) => Math.hypot(x - car().position[0], t.z[i] - car().position[2])))); } });
  const seconds = (g.s.time - from) / 30;
  assert.equal(act(g), 'gold');
  assert.ok(seconds > 32 && seconds < 90, `${seconds} s`);
  assert.ok(top > 9 && top < 17 && away < 4, `top ${top}, off her way ${away}`);
  for (const line of ['That was our turn!', 'I know where I live.', 'Your turn.']) assert.ok(says(e, line), line);
  assert.deepEqual(car().occupants, [0], 'somebody of you is at the wheel, and nobody else');
  assert.ok(past(car().position) > 14 && !car().route);
  assert.equal(g.s.counters.her, HER.car);
});
test('they come for her while she drives, and she has a brake', () => {
  const g = start(1, 'ride'), riders: number[] = [];
  // docs/CONTACT.md: whoever comes from the front begins as a dot, 62 m away or more, and not out of nothing.
  const met = new Map<number, number>();
  const e = run(g, 90, { until: () => act(g) === 'gold', each: (g) => { const { view, groups, group, hp } = g.s.army; let n = 0; for (let i = 0; i < view.count; i++) if (hp[i] > 0 && /pack|camp.meet/.test(groups[group[i]])) { n++; if (groups[group[i]] === 'camp/meet' && !met.has(view.id[i])) met.set(view.id[i], Math.hypot(view.x[i] - g.s.players[0].position[0], view.z[i] - g.s.players[0].position[2])); } riders.push(n); if (g.s.players[0].vehicle === null && g.s.players[0].health > 0) g.s.players[0].position = tailgate(g); } });
  assert.equal(act(g), 'gold');
  assert.ok(Math.max(...riders) >= 3, 'nobody comes');
  assert.ok(met.size >= 2 && Math.min(...met.values()) > 60, `from the front, first seen at ${[...met.values()].map((d) => d.toFixed(0)).join()} m`);
  assert.ok(said(e, 'bed/lands') >= 1 && said(e, 'hers/brakes') >= 1 && says(e, 'Hold on, dears.'));
  assert.ok(g.s.counters.her === HER.car && hers(g).health > 0, 'she is as safe as she ever was');
});
test('her truck was left with its nose in a wagon: she gets it onto the street, and nobody sees it jump', () => {
  // As in a counted game with four: 13.6 m beside the street, against the wood. After two and a half seconds it stood in the lane.
  for (const [x, z] of [[-1110.7, 0.9], [-1109, -2]]) {
    const g = start(1, 'bed');
    run(g, 0.2, { each: alone });
    const car = hers(g), t = track(roads.round);
    car.position = [x, g.world.groundHeight(x, z, 21), z];
    car.yaw = Math.atan2(x - t.x[24], z - t.z[24]);
    car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)];
    car.speed = 0;
    let was: Vec3 = [...car.position], worst = 0, held = false;
    for (let i = 0; i < 25 * 30 && Math.hypot(car.position[0] - x, car.position[2] - z) < 60; i++) {
      const p = g.s.players[0];
      p.health = 100;
      if (p.vehicle === null) p.position = [x + 8, g.world.groundHeight(x + 8, z, 21), z];
      // She has had her foot down for two and a half seconds already, and it does not move.
      if (g.s.counters['hers/stuck'] > 0 && !held) [held, car.speed, g.s.counters['hers/stuck']] = [true, 0, 76];
      const events = tick(g), d = flat(car.position, was);
      if (!events.some((e) => e.type === 'brought')) worst = Math.max(worst, d);
      was = [...car.position];
    }
    assert.ok(held, 'she was stuck');
    assert.ok(worst < 1.2, `from ${x} ${z}: ${worst.toFixed(1)} m in one step`);
  }
});
test('four of them: one drives nobody, all four are on it, and all four get to `gold`', () => {
  const g = start(4);
  run(g, 9, { at: [YOKE, spot(3, 14), spot(5, 18), spot(-3, 18)], buttons: [Button.use, 0, 0, 0], each: alone, until: () => act(g) === 'bed' });
  assert.equal(act(g), 'bed');
  run(g, 9, { at: [spot(5, 4), spot(5, 8), spot(5, 11), spot(-5, 14)], each: alone, until: () => g.s.counters['hers/in'] !== undefined });
  for (let i = 0; i < 40 && act(g) === 'bed'; i++) { board2(g, [0, 1, 2, 3]); run(g, 0.4, { buttons: Button.use, each: alone }); }
  assert.equal(act(g), 'ride');
  assert.deepEqual([...hers(g).occupants].filter((id) => id < 4).sort(), [0, 1, 2, 3]);
  ridden(g);
  assert.equal(act(g), 'gold');
  assert.deepEqual([...hers(g).occupants].sort(), [0, 1, 2, 3]);
  assert.ok(g.s.players.every((p) => p.vehicle === hers(g).id));
});
test('two far apart: one opens it, one is still at the river, and nobody is left there', () => {
  const g = start(2), river: Vec3 = [-600, 0, -300];
  run(g, 6, { at: [YOKE, river], buttons: [Button.use, 0], each: alone, until: () => act(g) === 'bed' });
  assert.equal(act(g), 'bed');
  run(g, 9, { at: [spot(6, 5), river], each: alone });
  board2(g);
  // The one who is there gets on. She gives the other a quarter of a minute, and then somebody has fetched him.
  const e = run(g, 30, { at: [undefined, river], buttons: [Button.use, 0], each: alone, until: () => act(g) === 'ride' });
  assert.equal(act(g), 'ride');
  assert.ok(said(e, 'hers/up') >= 1);
  assert.ok(g.s.players.every((p) => p.vehicle === hers(g).id));
});
test('whoever goes down on the way or falls off is fetched, she stops for that', () => {
  const g = start(2, 'ride');
  run(g, 1, { each: (g) => { alone(g); for (const p of g.s.players) if (p.vehicle === null) p.position = tailgate(g); } });
  run(g, 14, { each: alone, until: () => g.s.players.every((p) => p.vehicle !== null) });
  run(g, 5, { each: alone });
  const p = g.s.players[1];
  exit(g, p);
  const slow: number[] = [];
  const e = run(g, 9, { each: (g) => { alone(g); if (p.vehicle === null) slow.push(Math.abs(hers(g).speed)); } });
  assert.ok(Math.min(...slow) < 4, `she drives on: ${slow.map((x) => x.toFixed(0)).join()}`);
  assert.equal(p.vehicle, hers(g).id);
  assert.ok(said(e, 'hers/up') >= 1);
});
test('taken while the wall is still shut: she comes back by herself, and she has bitten somebody', () => {
  const g = start(), k = g.s.counters;
  const e = [...run(g, 5, { at: YOKE, buttons: Button.use, each: (g) => { alone(g); k.her = HER.taken; k['her/by'] = -1; }, until: () => act(g) === 'bed' }), ...run(g, 6, { at: spot(6, 5), each: alone })];
  assert.equal(k.her, HER.car);
  assert.equal(hers(g).occupants[0], WHEEL);
  assert.ok(says(e, 'I bit one of them.') && !says(e, 'It’s me. Get clear of the wheels.'));
});
test('three men on a beam remember how you drove', () => {
  for (const [sign, cue] of [['life/jury/3', 'camp/jury/points'], ['life/jury/spoiled', 'camp/jury/shouts'], ['', 'camp/jury/looks']]) {
    const g = start(), c = g.runtime;
    run(g, 0.5, { at: FAR, each: alone });
    if (sign) c.act({ signal: sign });
    const e = run(g, 5, { at: spot(-4, 17), each: (g) => { const { groups, group, hp, view } = g.s.army; for (let i = 0; i < view.count; i++) if (!/jury/.test(groups[group[i]])) hp[i] = 0; } });
    assert.equal(said(e, cue), 1, cue + JSON.stringify([...new Set(e.filter((x) => x.type === 'mission').map((x) => (x as { phase: string }).phase))]));
    assert.equal(said(e, 'camp/alarm'), sign === 'life/jury/spoiled' ? 1 : 0);
  }
});
test('a saved game goes on where it was: with the pin half out, and with her at the wheel', () => {
  const g = start();
  run(g, 3, { at: PIN, buttons: Button.use, each: alone });
  const half = structuredClone(g.save());
  const finish = () => { const from = g.s.time; run(g, 12, { at: PIN, buttons: Button.use, each: alone, until: () => act(g) === 'bed' }); return g.s.time - from; };
  const once = finish();
  g.restore(half);
  assert.ok(board(g) > 1e5, 'the wall stands again');
  assert.equal(finish(), once);
  // In the middle of her minute.
  const h = start(1, 'ride');
  run(h, 25, { each: (g) => { alone(g); if (g.s.players[0].vehicle === null) g.s.players[0].position = tailgate(g); } });
  const saved = structuredClone(h.save()), at = [...hers(h).position];
  ridden(h);
  const end = [...hers(h).position];
  h.restore(saved);
  assert.ok(flat(hers(h).position, at) < 0.1 && hers(h).occupants[0] === WHEEL);
  ridden(h);
  assert.equal(act(h), 'gold');
  assert.ok(flat(hers(h).position, end) < 3);
  assert.ok(!(board(h) > 0), 'the gate has grown back');
});
test('whoever joins late sees the wall as open as it is, and her at the wheel', () => {
  const g = start(2), always = new Timeline();
  const see = (t: Timeline, events: SimEvent[] = []) => { const f = t.read(g.mission, sent.get(g)!, events); lastMile(f); return f; };
  const e = run(g, 5, { at: YOKE, buttons: Button.use, each: alone, until: () => act(g) === 'bed' });
  see(always, e);
  for (const wait of [1, 6]) {
    const more = run(g, wait, { at: [spot(6, 5), spot(6, 7)], each: alone }), was = see(always, more), late = see(new Timeline());
    assert.ok(atWheel(was) && atWheel(late));
    for (const key of ['ybarra', 'cold', 'ox-1', 'ox1', 'gate', 'campBeam1', 'camp/mare']) assert.ok(late.notes.some((n) => n.key === key), key);
    assert.ok(!late.notes.some((n) => n.key === 'pin' || n.key === 'wain' + GATE));
    const [a, b] = [was, late].map((f) => f.notes.find((n) => n.key === 'ox1')!.position);
    assert.ok(flat(a, b) < 0.2, 'the oxen are somewhere else for whoever came late');
  }
  const before = new Timeline().read(g.mission, sent.get(start())!, []);
  drawn(before);
  assert.ok(flat(BEAM, YOKE) > 5 && before.notes.some((n) => n.key === 'pin') && before.notes.some((n) => n.model === 'ironChain'));
});
test('with everybody down it begins again at the wall, and never on the other side of town', () => {
  const g = start(2);
  run(g, 3, { at: spot(8, -30) });
  for (const p of g.s.players) p.health = 0;
  const e = run(g, 8, { until: (e) => e.some((x) => x.type === 'mission' && x.phase === 'restore') });
  assert.equal(said(e, 'restore'), 1);
  run(g, 1);
  assert.equal(act(g), 'wagons');
  for (const p of g.s.players) assert.ok(flat(p.position, PIN) < 90 && p.health > 0);
  assert.equal(g.s.counters.her, HER.car);
  assert.ok(flat(hers(g).position, COVER) < 60);
});
test('somebody who has found a way round it has found a way round it', () => {
  const g = start(), car = hers(g), p = g.s.players[0];
  run(g, 0.5, { each: alone });
  p.position = [...car.position];
  assert.ok(enter(g, p));
  const at = spot(2, 30);
  car.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 1), at[2]];
  run(g, 0.5, { each: alone });
  assert.equal(act(g), 'gold');
  assert.deepEqual(car.occupants, [0]);
});
test('somebody who joins in the middle of her minute is on the truck a few seconds later, and somebody who leaves is missed by nobody', () => {
  const g = start(1, 'ride');
  run(g, 14, { each: (g) => { alone(g); if (g.s.players[0].vehicle === null) g.s.players[0].position = tailgate(g); } });
  assert.ok(g.join({ id: 1, name: '', character: 'aadin' }));
  run(g, 14, { each: alone, until: () => g.s.players.length > 1 && g.s.players[1].vehicle === hers(g).id });
  assert.equal(g.s.players[1].vehicle, hers(g).id);
  assert.equal(hers(g).occupants[0], WHEEL);
  g.leave(0);
  ridden(g);
  assert.equal(act(g), 'gold');
  assert.deepEqual(hers(g).occupants, [1]);
});
test('somebody left behind on foot a kilometre away is behind the wagon a few seconds later, and somebody with a car drives', () => {
  const g = start(2), far: Vec3 = [-583, 0, 167], p = g.s.players[1];
  run(g, 0.2, { at: [spot(8, -30), far], each: alone });
  for (const v of g.s.vehicles) if (v !== hers(g)) v.health = 0;
  const e = run(g, 12, { at: [spot(8, -30), undefined], each: alone, until: (e) => e.some((x) => x.type === 'brought') });
  assert.ok(e.some((x) => x.type === 'brought'));
  assert.ok(flat(p.position, COVER) < 12);
  assert.equal(act(g), 'wagons');
  // With a car beside him he is left to it.
  const h = start(2), q = h.s.players[1], car = h.s.vehicles.find((v) => v !== hers(h))!;
  car.health = 540;
  run(h, 0.2, { at: [spot(8, -30), far], each: alone });
  car.position = [far[0] + 5, h.world.groundHeight(far[0] + 5, far[2], 30), far[2]];
  run(h, 11, { at: [spot(8, -30), undefined], each: alone });
  assert.ok(flat(q.position, COVER) > 300);
});
test('the three on the beam run when one of them is hurt, each his own way, and nobody fights', () => {
  const g = start(1), a = g.s.army, v = a.view, jury = () => { const k = a.groups.indexOf('camp/jury'), out: number[] = []; for (let i = 0; i < v.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i); return out; };
  run(g, 1, { at: [spot(8, -30)], each: alone });
  assert.equal(jury().length, 3);
  a.hp[jury()[0]] -= 5;
  let together = 0, longest = 0;
  run(g, 40, { at: [spot(8, -30)], each: (g) => {
    alone(g);
    const men = jury();
    together = men.some((i) => men.some((j) => j > i && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.22)) ? together + 1 : 0;
    longest = Math.max(longest, together);
  } });
  assert.ok(longest < 60, `${longest} ticks in one place`);
  for (const i of jury()) {
    assert.ok(v.pose[i], 'no soldier');
    assert.ok(flat([v.x[i], 0, v.z[i]], BEAM) > 15, 'away from the beam');
  }
});
test('whoever stands about in a garden is told of a way in, and whoever goes on hears nothing', () => {
  const g = start(1), told = (e: ReturnType<typeof run>) => e.filter((x) => x.type === 'line' && (x.id === 'Through the yards. Get behind the wagons.' || x.id === 'Through the stadium. Pull the chain pin.')).length;
  run(g, 1, { at: [spot(-30, -61)], each: alone });
  assert.equal(told(run(g, 26, { each: alone })), 2);
  assert.equal(act(g), 'wagons');
  const h = start(1);
  let t = 0;
  run(h, 0.2, { at: [spot(-13, -60)], each: alone });
  // Measured from here, not from the first moment behind the wagon.
  delete h.s.counters['camp/near'];
  // The first of the two everybody hears once, three seconds after they have seen the wall. The second is only for whoever stands about.
  assert.equal(run(h, 20, { each: (h) => { alone(h); h.s.players[0].position = spot(-13, -60 + (t += 1 / 30) * 1.6); } }).filter((x) => x.type === 'line' && x.id === 'Through the stadium. Pull the chain pin.').length, 0);
});

test('beside the gardens the mark does not jump to and fro: once past the ditch it stays on the chain', () => {
  const g = start(), mark = () => inside(g.runtime as never), at = (on: number) => { run(g, 0.1, { at: spot(13, on), each: alone }); return flat(mark(), PIN) < 1; };
  assert.equal(at(-20), false, 'from the street first to the end of the ditch');
  assert.equal(at(-0.5), true);
  for (const on of [-1.3, -0.8, -2.6, -4.5]) assert.equal(at(on), true, `${on} m past the wall`);
  assert.equal(at(-20), false, 'and from the street again the same way as before');
});

test('whoever stands at the mark beside the gardens is sent on to the chain, and so is whoever stands at the wagons', () => {
  // He stops a step before the mark, as everybody does. It lay on the line behind which it goes on, and he stood there till he crossed it by chance.
  const to = (right: number, on: number) => { const g = start(); run(g, 0.2, { at: spot(right, on), each: alone }); return flat(inside(g.runtime as never), PIN) < 1; };
  for (const [right, on] of [[14, -2], [13.4, -2.1], [15, -2.6], [2, -1.3], [-4.8, -1.1]]) assert.ok(to(right, on), `${right} ${on}: goes on`);
  for (const [right, on] of [[14, -8], [4, -9], [9, -25]]) assert.ok(!to(right, on), `${right} ${on}: first past the end of the ditch`);
});

test('the abandoned pickup stays put when the first of four reaches the wagons', () => {
  const g = start(4, 'run'), truck = g.runtime.vehicle('truck')!;
  const old: Vec3 = [-600, 0, -300];
  truck.position = [...old];
  g.s.counters.lid = g.s.time;
  run(g, 0.4, { at: spot(0, -240) });
  const waiting = g.s.vehicles.find(v => v.kind === 'pickup' && flat(v.position, COVER) < 5);
  assert.ok(waiting && waiting.id !== truck.id, 'a separate pickup is already under cover');
  // The original pickup is abandoned. She arrived in another vehicle.
  Object.assign(g.s.counters, { her: HER.car, 'her/car': waiting.id });
  run(g, 0.4, { at: [spot(0, -60), spot(0, -180), spot(2, -180), spot(4, -180)] });
  assert.equal(act(g), 'wagons');
  assert.ok(flat(truck.position, old) < 1);
  assert.ok(flat(waiting.position, COVER) < 5);
});

test('nobody at the fire of the camp sits in a wall, and no two in one place', () => {
  for (const players of [1, 2, 4]) {
    const g = start(players), { army: a } = g.s, v = a.view, men: number[] = [];
    for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'camp') men.push(i);
    assert.equal(men.length, 2 + players);
    for (const i of men) {
      assert.ok(!g.world.blocked(v.x[i], v.y[i] + 0.1, v.z[i], 0.28, 1.5), `${players} players: ${v.x[i].toFixed(1)}, ${v.z[i].toFixed(1)}`);
      for (const j of men) if (j < i) assert.ok(Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.8, 'two in one place');
    }
  }
});
test('beside the last wagon on the right somebody walks in, where the mark points, and no car does', () => {
  const g = start(), land = g.land!, from = land.near(spot(8, -31), 6), to = land.near(PIN, 6, land.part[from]);
  land.spread(from, 4000, to);
  const way = land.route(to)!, length = way.reduce((sum, _, i) => (i % 3 || i < 3 ? sum : sum + Math.hypot(way[i] - way[i - 3], way[i + 2] - way[i - 1])), 0);
  assert.ok(length < 55, `${length.toFixed(0)} m round the wall`);
  assert.ok(Math.hypot(STAKES[0][0][0] - spot(12.4, 1)[0], STAKES[0][0][2] - spot(12.4, 1)[2]) < 2.4, 'wide enough for a person only');
});
