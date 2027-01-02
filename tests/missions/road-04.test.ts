import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { DOOR, FIRES, FOOT, KERB, PEOPLE, ROAD, TOWN, WAYS, bears, championAt, front, groupPace, limps, members, rides, roadGoal, sleeps, verdict } from '../../content/missions/04-new-year/road.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// The last act of mission 4: ten people, a car park full of men without orders, and the road on the other side of it.
// Run a part of it with --test-name-pattern "^way", "^riders", "^camp", "^group" or "^life of the save".
const installed = existsSync('assets/built/' + INDEX_PATH), skip = !installed;
const level = installed ? await levelFor(mission.id) : () => ({ mission });
/** What happens inside the next tick, like a real hand. */
const next: ((g: Game) => void)[] = [];
for (const act of mission.acts!) act.beats!.unshift({ id: 'next', when: (c) => { for (const does of next.splice(0)) does((c as unknown as { g: Game }).g); return false; }, actions: [] });
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, ACT = mission.acts!.findIndex((a) => a.id === ROAD);
type P = readonly [number, number];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

interface Setup { /** With torches and dogs behind them (hunt.ts). Most tests here ask about the camp and leave them out. */ hunt?: boolean; n?: number; people?: number; love?: number; spared?: boolean; from?: P }
interface How { seconds?: number; until?(): boolean; /** Sprints. */ runs?: boolean; buttons?: number; /** Metres in front of the first of them at which he waits. */ lead?: number; each?(): void }
function game({ hunt = false, n = 1, people = 10, love = 0, spared = false, from = DOOR }: Setup = {}) {
  const g = new Game({ mission: mission.id, seed: 5, players: Array.from({ length: n }, (_, id) => ({ id, character: CREW[id], name: '' })) }, level());
  const said: string[] = [], lines: string[] = [], down = (x: number, z: number, y = -34): Vec3 => { const q = bowl(x, z); return [q[0], g.world.groundHeight(q[0], q[2], y), q[2]]; };
  let seq = 0;
  g.tick();
  enterAct(g, ACT);
  g.s.players.forEach((p, i) => (p.position = down(from[0] + (i % 2), from[1] + i)));
  PEOPLE.forEach((id, i) => { const h = g.runtime.person(id)!; h.position = i < people ? down(from[0] - 3 - (i % 3), from[1] - 4 + i) : down(-60, 100); });
  if (spared) { g.s.counters.spared = 0; g.runtime.act({ spawn: { boss: 'champion', role: 'foot', unit: 'boss', at: down(from[0] - 7, from[1] - 3), group: 'champion' } as never }); }
  g.runtime.act({ moveProp: 'love', at: [love, 0, 0] });
  g.s.counters['rd/h/off'] = hunt ? 0 : 1;
  const tick = () => { for (const e of g.tick().events) { if (e.type === 'mission') said.push(e.phase); if (e.type === 'line') lines.push(e.id); } };
  const aim = (p: { position: Vec3 }, to?: P) => { if (!to) return 0; const q = bowl(...to); return Math.atan2(p.position[0] - q[0], p.position[2] - q[2]); };
  /** On foot, like somebody at the keys. He waits for them when they fall behind. */
  const walk = (way: readonly P[], { seconds = 300, until, runs = false, buttons = 0, lead = 6, each }: How = {}) => {
    let leg = 0, k = 0;
    for (; k < seconds * 30 && !until?.() && g.s.objective; k++) {
      const p = g.s.players[0], [x, , z] = local(p.position), f = front(g.runtime);
      if (leg < way.length && Math.hypot(way[leg][0] - x, way[leg][1] - z) < 1.5) leg++;
      const go = leg < way.length && (runs || !f || !members(g.runtime).length || flat(f, p.position) < lead);
      for (const q of g.s.players) {
        const mine = !way.length ? undefined : q.id ? [way[Math.min(leg, way.length - 1)][0] + q.id * 0.8, way[Math.min(leg, way.length - 1)][1] - q.id * 0.6] as P : way[Math.min(leg, way.length - 1)];
        g.input(q.id, { seq: ++seq, moveX: 0, moveY: go ? 1 : 0, yaw: aim(q, mine), pitch: 0, weaponSlot: 0, buttons: buttons | (runs && go ? Button.sprint : 0) });
      }
      each?.();
      tick();
    }
    return k / 30;
  };
  const stand = (seconds: number, how: How = {}) => walk([], { seconds, ...how });
  const at = (id: string) => g.runtime.person(id)!.position;
  const heat = (k: number) => g.s.counters['rd/heat' + k] ?? 0;
  const up = () => { const { hp, view: v } = g.s.army; return [...Array(v.count).keys()].filter((i) => hp[i] > 0 && !v.pose[i] && !v.engine[i]).length; };
  const men = (group: string) => { const a = g.s.army, code = a.groups.indexOf(group); return [...Array(a.view.count).keys()].filter((i) => code > 0 && a.group[i] === code && a.hp[i] > 0); };
  const put = (x: number, z: number, i = 0) => { g.s.players[i].position = down(x, z); };
  const drive = (tag: string, way: readonly P[], speed: number, seconds = 300) => {
    const v = g.s.vehicles.find((q) => q.tag === tag)!;
    let k = 0;
    // The road is not what is asked here. It goes where a hand would steer it, at the speed that is asked for.
    for (let leg = 0; k < seconds * 30 && leg < way.length; k++) {
      const [x, , z] = local(v.position), d = Math.hypot(way[leg][0] - x, way[leg][1] - z), f = front(g.runtime)!;
      if (d < 0.6) { leg++; continue; }
      const waits = members(g.runtime).some((id) => rides(g.runtime, id) === undefined) && flat(f, v.position) > 12, go = waits || g.s.counters['rd/r/answer'] !== undefined && g.s.counters['rd/r/leave'] === undefined ? 0 : speed;
      const to = down(x + ((way[leg][0] - x) / d) * (go / 30), z + ((way[leg][1] - z) / d) * (go / 30), v.position[1] + 1);
      g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      next.push(() => { v.yaw = aim(v, way[leg] ?? way[way.length - 1]); v.velocity = [(to[0] - v.position[0]) * 30, 0, (to[2] - v.position[2]) * 30]; v.position = [...to]; g.s.players[0].position = [...to]; });
      tick();
    }
    return k / 30;
  };
  const sit = (tag: string) => next.push(() => { const v = g.s.vehicles.find((q) => q.tag === tag)!, p = g.s.players[0]; p.vehicle = v.id; p.stance = 'driving'; v.occupants.push(p.id); });
  return { g, tick, c: g.runtime, n: () => g.s.counters, said, lines, walk, stand, at, heat, up, men, put, drive, sit, down, aim };
}
const over = (t: ReturnType<typeof game>) => t.said.includes('complete');

test('way: begun afresh from an old saved game, he stands outside the east door and they are with him', { skip }, () => {
  const g = new Game({ mission: mission.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  startAt(g, ROAD);
  for (let i = 0; i < 40; i++) g.tick();
  const p = g.s.players[0].position;
  assert.ok(flat(p, bowl(...DOOR)) < 4, String(local(p)));
  assert.equal(members(g.runtime).length, 10);
  // The cart was put 59 cm into the ground, which threw it four metres up.
  const cart = g.s.vehicles.find((q) => q.tag === 'walter')!, [x, y, z] = cart.position;
  assert.ok(Math.abs(y - g.world.groundHeight(x, z, y + 1)) < 0.1 && Math.abs(cart.velocity[1]) < 0.1, `the cart is at ${y}, the ground at ${g.world.groundHeight(x, z, y + 1)}`);
  for (const id of PEOPLE) { const at = g.runtime.person(id)!.position; assert.ok(local(at)[0] > 80 && !g.world.blocked(at[0], at[1] + 0.02, at[2], 0.28, 1.6), `${id}: ${local(at)}`); }
});
// ---- The ways
for (const [name, way] of Object.entries(WAYS)) test(`way: ${name}, on foot, everybody arrives and nobody has been fought`, { skip }, () => {
  const t = game({ love: 30 }), long = t.walk(way);
  assert.ok(over(t) && t.said.includes('road/town') && t.said.includes('road/end'));
  assert.equal(t.n()['rd/brought'], 10);
  assert.ok(long > 120 && long < 200, `${long.toFixed(0)} s`);
  assert.equal(t.up(), 0);
  assert.ok(!t.said.some((s) => /^road\/(turn|up)\d/.test(s)), 'whoever walks is let through');
  assert.ok(FIRES.every((f, k) => t.men('road/fire' + k).length === f.men.length));
});
test('way: whoever only follows the marker comes up the ramp to the road, from every side', { skip }, () => {
  const t = game({ people: 0 }), p = t.g.s.players[0];
  for (const from of [[186, -76], [199, -86], [213, -86], [206, -74]] as P[]) {
    t.put(...from);
    let k = 0;
    for (; k < 30 * 25 && local(p.position)[2] > -94; k++) {
      const q = roadGoal(t.c);
      t.g.input(0, { seq: 1e5 + t.g.s.time, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - q[0], p.position[2] - q[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
      t.tick();
    }
    assert.ok(k < 30 * 25, `from ${from}: still at ${local(p.position).map((v) => v.toFixed(1))}`);
  }
});
test('way: it takes its two and a half minutes, because they are as fast as the slowest', { skip }, () => {
  const t = game({ love: 30 }), long = t.walk(WAYS.fires); assert.ok(over(t) && long > 120 && long < 190, `${long.toFixed(0)} s`);
});
/** From beside the car up the ramp, with the marker and nothing else, and waiting for them as they come. */
const climb = (t: ReturnType<typeof game>) => {
  const p = t.g.s.players[0];
  for (let k = 0; k < 90 * 30 && t.g.s.objective && !over(t); k++) {
    const q = roadGoal(t.c), f = front(t.c), there = flat(q, p.position) < 1, go = !there && (!f || flat(f, p.position) < 6);
    t.g.input(0, { seq: 1e6 + t.g.s.time, moveX: 0, moveY: go ? 1 : 0, yaw: Math.atan2(p.position[0] - q[0], p.position[2] - q[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    t.tick();
  }
};
test('way: with the old man’s cart. Those who cannot walk lie down in it, and the others are faster', { skip }, () => {
  const t = game({ love: -30, from: [82, 27] }), { c } = t;
  t.stand(3);
  const slow = groupPace(c), lame = limps(c)!, asleep = sleeps(c)!;
  t.sit('walter');
  t.stand(4);
  const inside = members(c).filter((id) => rides(c, id) !== undefined);
  assert.equal(inside.length, 3);
  assert.ok(inside.includes(lame) && inside.includes(asleep) && groupPace(c) > slow + 0.2);
  assert.ok(t.said.includes('road/ride'));
  t.drive('walter', WAYS.south.slice(1, 6), 2);
  assert.ok(FIRES.every((_, k) => t.heat(k) < 0.3), 'a cart at the pace of a walk is not looked at');
  // The bank is too steep for it. They get out, and it is slow again.
  // Whoever sleeps goes on sleeping in it until somebody has him on his back, and nobody is anywhere in one tick.
  const was = new Map<string, Vec3>();
  let most = 0;
  t.stand(5, { each: () => { for (const id of members(c)) { const now = t.at(id), then = was.get(id); if (then) most = Math.max(most, Math.hypot(...now.map((v, i) => v - then[i]))); was.set(id, [...now]); } } });
  assert.ok(most < 0.25, 'somebody goes ' + most.toFixed(2) + ' m in one tick');
  assert.ok(t.said.includes('road/out') && members(c).every((id) => rides(c, id) === undefined));
  next.push((g) => { const p = g.s.players[0]; g.s.vehicles[p.vehicle!].occupants.length = 0; p.vehicle = null; p.stance = 'stand'; p.position = t.down(203, -84); });
  climb(t);
  assert.ok(over(t));
  assert.equal(t.n()['rd/brought'], 10 - (t.n()['rd/lost'] ?? 0));
});
test('way: with the truck out of the south tunnel, six lie in the back and four walk behind', { skip }, () => {
  const t = game({ from: [2, 152], love: 30 }), { c } = t;
  next.push((g) => g.runtime.act({ vehicle: 'pickup', at: t.down(4, 158), yaw: 0, tag: 'mine' }));
  t.stand(1);
  t.sit('mine');
  t.stand(6);
  assert.equal(members(c).filter((id) => rides(c, id) !== undefined).length, 6);
  t.drive('mine', [[40, 160], [80, 130], [100, 95], [106, 60], [125, 30], ...WAYS.south.slice(2, 6)], 2.6, 260);
  t.stand(8);
  next.push((g) => { const p = g.s.players[0]; g.s.vehicles[p.vehicle!].occupants.length = 0; p.vehicle = null; p.stance = 'stand'; p.position = t.down(203, -84); });
  climb(t);
  assert.ok(over(t), t.said.join());
  assert.equal(t.n()['rd/brought'], 10);
});
test('way: from "Out" through the real door, and the mission ends only up there', { skip }, () => {
  const g = new Game({ mission: mission.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), said: string[] = [];
  let seq = 0;
  g.tick();
  enterAct(g, ACT - 1);
  const run = (seconds: number, until?: () => boolean) => { for (let k = 0; k < seconds * 30 && !until?.(); k++) { const p = g.s.players[0], q = bowl(90, 14); if (g.runtime.id === 'Out') { p.position = [q[0], g.world.groundHeight(q[0], q[2], -34), q[2]]; p.health = 100; } g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase); } };
  run(5);
  // It does not appear out of nothing when they come to the door.
  const code = g.s.army.groups.indexOf('road/fire0');
  assert.ok(g.runtime.id === 'Out' && code > 0 && g.s.army.group.filter((x) => x === code).length === FIRES[0].men.length);
  // Seven of them are out with him.
  PEOPLE.slice(0, 7).forEach((id, i) => { const h = g.runtime.person(id)!, q = bowl(88, 10 + i); h.position = [q[0], g.world.groundHeight(q[0], q[2], -34), q[2]]; });
  run(90, () => g.runtime.id === ROAD);
  assert.equal(g.runtime.id, ROAD);
  assert.ok(!said.includes('complete'));
  run(4);
  assert.ok(members(g.runtime).length >= 7 && g.s.weaponsLowered);
  const { hp, view: v } = g.s.army;
  assert.equal([...Array(v.count).keys()].filter((i) => hp[i] > 0 && !v.pose[i] && !v.engine[i] && flat([v.x[i], 0, v.z[i]], g.s.players[0].position) < 100).length, 0, 'whoever still ran after them has given up');
});

// ---- Behind them, above them, and the one who has to be carried
/** Goes down while they ride past, and shoots at whatever comes near. `lifts`: takes the one who lies there on his shoulders. */
function home(t: ReturnType<typeof game>, { lifts = true, hides = true, seconds = 230 } = {}) {
  let seq = 5e6, leg = 0, wounds = 0;
  const way = WAYS.fires, n = t.n(), g = t.g;
  let k = 0, carried = false;
  for (; k < seconds * 30 && !over(t); k++) {
    const p = g.s.players[0], [x, , z] = local(p.position), f = front(t.c), v = g.s.army.view, s = sleeps(t.c), hp = p.health;
    if (leg < way.length - 1 && Math.hypot(way[leg][0] - x, way[leg][1] - z) < 1.6) leg++;
    // With somebody on his shoulders he goes round the end of the wall, as anybody would, and not straight at it.
    if (p.carrying && !carried) leg = way.length - 2;
    carried = !!p.carrying;
    const passing = hides && n['rd/h/above'] !== undefined && n['rd/h/passed'] === undefined, lies = lifts && n['rd/h/laid'] !== undefined && n['rd/h/again'] === undefined && !p.carrying && s ? t.at(s) : null;
    let foe = -1, near = 22;
    for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) { const d = flat([v.x[i], 0, v.z[i]], p.position); if (d < near) { near = d; foe = i; } }
    const to = lies ?? bowl(way[leg][0], way[leg][1]), go = !passing && foe < 0 && flat(to, p.position) > 1 && (!!lies || !f || flat(f, p.position) < 6);
    let yaw = Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), buttons = passing ? Button.crouch : 0;
    if (foe >= 0) {
      yaw = Math.atan2(p.position[0] - v.x[foe], p.position[2] - v.z[foe]);
      if (p.carrying) { if (k % 20 === 0) buttons |= Button.use; }
      else if (k % 9 < 2) next.push(() => { g.s.army.hp[foe] = Math.max(0, g.s.army.hp[foe] - 9); });
    } else if (lies && flat(lies, p.position) < 1.8 && k % 20 === 0) buttons |= Button.use;
    g.input(0, { seq: ++seq, moveX: 0, moveY: go ? 1 : 0, yaw, pitch: 0, weaponSlot: 0, buttons });
    t.tick();
    if (g.s.players[0].health < hp) wounds++;
  }
  if (!over(t)) t.said.push(`leg ${leg} of ${way.length}, to ${way[leg].join('/')}`);
  return { seconds: k / 30, wounds };
}
/** Where everybody is when it does not come to an end. */
const stuck = (t: ReturnType<typeof game>) => {
  const v = t.g.s.army.view, m = (p: ArrayLike<number>) => local([p[0], p[1], p[2]]).map((q) => q.toFixed(0)).join('/'), p = t.g.s.players[0];
  const men = [...Array(v.count).keys()].filter((i) => t.g.s.army.hp[i] > 0 && !v.pose[i] && flat([v.x[i], 0, v.z[i]], p.position) < 80).map((i) => `${v.unit[i]}.${v.anim[i]}@${m([v.x[i], v.y[i], v.z[i]])}`);
  return `${t.said.filter((q) => q !== 'road/bark').join()} | me ${m(p.position)} ${p.stance} ${p.health.toFixed(0)} ${p.carrying ?? ''} | front ${front(t.c) ? m(front(t.c)!) : '-'} | up ${men.join(' ')} | ${JSON.stringify(Object.fromEntries(Object.entries(t.n()).filter(([k]) => /^rd\/(h|at|n|bear|leader|limp|sleep)/.test(k)).map(([k, q]) => [k.slice(3), Math.round(q)])))}`;
};
test('home: torches far behind, riders above, and the one who has to be carried, in two and a half minutes', { skip }, () => {
  const t = game({ hunt: true, love: 30 }), { seconds, wounds } = home(t), order = ['road/hunt', 'road/hooves', 'road/passed', 'road/laid', 'road/lifted', 'road/turned', 'road/end'].map((q) => t.said.indexOf(q));
  assert.ok(over(t), stuck(t));
  assert.ok(order.every((q, k) => q >= 0 && (!k || q > order[k - 1])), order.join());
  assert.equal(t.n()['rd/brought'], 10);
  assert.ok(!t.said.includes('road/caught') && !t.said.includes('road/seen'));
  console.log(`home: ${seconds.toFixed(0)} s, ${wounds} wounds`);
  assert.ok(seconds > 120 && seconds < 185, seconds.toFixed(0));
});
for (const love of [0, 30]) test(`home: whoever stands up there when they come is seen${love ? ', and they ride on if they have liked the evening' : ''}`, { skip }, () => {
  const t = game({ hunt: true, love });
  t.walk(WAYS.fires, { seconds: 200, until: () => t.said.includes('road/hooves') });
  next.push((g) => { g.s.players[0].position = t.down(203, -100, -26); });
  t.stand(12, { until: () => t.said.includes('road/seen') });
  if (love) { assert.ok(t.said.includes('road/looks') && !t.said.includes('road/seen') && !t.up()); return; }
  t.stand(0.5);
  assert.ok(t.said.includes('road/seen') && t.up() >= 3, `${t.up()} up, ${local(t.g.s.players[0].position).map((q) => q.toFixed(0))} after ${t.said.filter((q) => q !== 'road/bark').join()}`);
});
test('home: whoever dawdles is caught', { skip }, () => {
  const t = game({ hunt: true, love: 30 });
  t.walk(WAYS.fires, { seconds: 40 });
  assert.ok(t.said.includes('road/hunt') && !t.said.includes('road/caught'));
  t.stand(75, { until: () => t.said.includes('road/caught') });
  assert.ok(t.said.includes('road/caught'));
});
test('home: nobody lifts him, so two of them do, and nobody is left behind', { skip }, () => {
  const t = game({ hunt: true, love: 30 });
  home(t, { lifts: false });
  assert.ok(t.said.includes('road/again') && over(t), stuck(t));
  assert.equal(t.n()['rd/brought'], 10);
});

// ---- The riders, and the man at the fire
const ASK = WAYS.fires;
/** The rest of that way: from the loaded cart, from the buried one, and from the last fire. By place, so that a new bend in it does not send somebody back. */
const from = (x: number) => ASK.slice(ASK.findIndex((p) => p[0] === x)), ON = { cart: from(146), graves: from(174), after: from(190) };
const until = (t: ReturnType<typeof game>, cue: string, seconds = 160, how: How = {}) => { t.walk(ASK, { seconds, until: () => t.said.includes(cue), ...how }); assert.ok(t.said.includes(cue), `no ${cue} in ${t.said.filter((s) => s.startsWith('road')).join()}`); };
test('riders: love decides what he says, and there is something in between', { skip }, () => {
  for (const [love, what] of [[-40, 'tells'], [-13, 'tells'], [0, 'silent'], [12, 'silent'], [25, 'away'], [100, 'away']] as const) {
    const t = game({ love });
    t.stand(1);
    assert.equal(verdict(t.c, 4), what, `${love}`);
  }
  const t = game({ love: 25 });
  t.stand(1);
  t.n()['rd/heat4'] = 0.6;
  assert.equal(verdict(t.c, 4), 'silent', 'and how one has just walked past him');
});
test('riders: he liked it, so they ride to the river and nobody is asked anything', { skip }, () => {
  const t = game({ love: 40 });
  until(t, 'road/ask');
  assert.equal(t.men('road/riders').length, 3);
  until(t, 'road/away', 12);
  // On 1 January they rode at a row of parked cars in a straight line and stood before it for forty seconds.
  const still = new Map<number, number>(); let most = 0;
  t.walk(ON.after, { each: () => { if (!t.said.includes('road/leave') || t.n()['rd/r/out'] !== undefined) return; const a = t.g.s.army; for (const i of t.men('road/riders')) { const id = a.view.id[i], n = a.stride[i] < 0.02 ? (still.get(id) ?? 0) + 1 : 0; still.set(id, n); const to = bowl(143, -90); if (Math.hypot(a.view.x[i] - to[0], a.view.z[i] - to[2]) > 6) most = Math.max(most, n); } } });
  assert.ok(most < 90, `one of them stood for ${(most / 30).toFixed(1)} s on his way back`);
  assert.ok(over(t) && !t.said.includes('road/found') && t.said.includes('road/leave'));
  assert.equal(t.men('road/riders').length, 0);
  assert.equal(t.said.filter((s) => s === 'road/come').length, 1, 'they come once');
});
test('riders: he did not like it, and points. Nobody stands up for the last one, and they take him along', { skip }, () => {
  const t = game({ love: -30 });
  until(t, 'road/tells');
  until(t, 'road/found', 40);
  const id = PEOPLE[t.n()['rd/r/one']];
  t.walk([], { seconds: 14, until: () => t.said.includes('road/taken') });
  assert.ok(t.said.includes('road/taken'));
  t.stand(6);
  assert.ok(flat(t.at(id), t.at(members(t.c)[0])) > 5 && !members(t.c).includes(id));
  t.walk(ON.graves);
  assert.ok(over(t));
  assert.equal(t.n()['rd/brought'], 9);
  assert.equal(t.g.runtime.person(id), undefined);
});
test('riders: somebody puts himself in between with empty hands, and he has no answer to that', { skip }, () => {
  const t = game({ love: -30 });
  until(t, 'road/found');
  const one = () => t.at(PEOPLE[t.n()['rd/r/one']]);
  t.stand(12, { until: () => t.said.includes('road/let'), each: () => { const q = one(); t.g.s.players[0].position = [q[0] + 1, q[1], q[2]]; } });
  assert.ok(t.said.includes('road/let') && !t.said.includes('road/taken') && t.up() === 0);
  t.stand(3);
  assert.equal(members(t.c).length, 10);
});
test('riders: in the dark, down on the ground, they are not found', { skip }, () => {
  const t = game({ love: -30 });
  t.walk(WAYS.south, { seconds: 200, until: () => t.said.includes('road/tells') });
  assert.ok(t.said.includes('road/tells'));
  // On into the dark first: whoever lies down in the light of a fire is found.
  const lit = () => members(t.c).some((id) => FIRES.some((q) => { const h = local(t.at(id)); return Math.hypot(h[0] - q.at[0], h[2] - q.at[1]) < 15; }));
  t.walk(WAYS.south.slice(2), { seconds: 12, until: () => !lit() });
  assert.ok(!lit());
  t.stand(40, { buttons: Button.crouch, until: () => t.said.includes('road/leave') });
  assert.ok(t.said.includes('road/leave') && !t.said.includes('road/found'));
});
test('riders: a cart with everybody in it is looked at. Whoever stays where he is has blankets, whoever drives off has not', { skip }, () => {
  for (const flees of [false, true]) {
    const t = game({ love: -30, people: 3, from: [82, 27] });
    t.stand(1);
    t.sit('walter');
    t.stand(3);
    assert.equal(members(t.c).filter((id) => rides(t.c, id) !== undefined).length, 3);
    t.drive('walter', [[104, 12], [122, 2], [140, -16], [150, -24]], 2);
    t.stand(80, { until: () => t.said.includes('road/under') });
    assert.ok(t.said.includes('road/under'), t.said.join());
    if (flees) for (let k = 0; k < 100 && !t.said.includes('road/found'); k++) { const v = t.g.s.vehicles.find((q) => q.tag === 'walter')!; next.push(() => { v.velocity = [3, 0, 0]; }); t.stand(1 / 30); }
    else t.stand(12, { until: () => t.said.includes('road/leave') });
    assert.equal(t.said.includes('road/found'), flees);
    if (!flees) assert.ok(t.lines.includes('Blankets.') && t.said.includes('road/leave'));
  }
});
test('riders: whoever is alone is not the one they are looking for', { skip }, () => {
  const t = game({ love: -30, people: 0 });
  t.walk(ASK);
  assert.ok(over(t) && !t.said.includes('road/found') && t.n()['rd/brought'] === 0);
  assert.ok(t.lines.includes('I said ten.'));
});
test('riders: struck, all three fight, and it is over when they are down', { skip }, () => {
  const t = game({ love: -30 });
  until(t, 'road/ask');
  next.push((g) => { const [i] = t.men('road/riders'); g.s.army.hp[i] -= 10; });
  t.stand(1);
  assert.ok(t.said.includes('road/strikes') && t.men('road/riders').every((i) => !t.g.s.army.view.pose[i]));
  next.push((g) => { for (const i of t.men('road/riders')) g.s.army.hp[i] = 0; });
  t.stand(12);
  t.g.s.players[0].health = 100;
  t.walk(ON.cart);
  assert.ok(over(t), t.said.join());
});

// ---- The Champion
test('riders: the Champion is with them, and nobody takes anybody', { skip }, () => {
  const t = game({ love: -60, spared: true });
  until(t, 'road/found');
  t.stand(8);
  assert.ok(t.said.includes('road/sir') && t.lines.includes('Go home, boys.') && t.said.includes('road/leave') && !t.said.includes('road/taken'));
});
test('camp: the Champion walks behind them, slower than they are, and people make room', { skip }, () => {
  const t = game({ love: 40, spared: true }), far: number[] = [];
  t.walk(ASK, { seconds: 90, each: () => { const him = championAt(t.c)!, f = front(t.c); if (f && t.g.s.time % 300 === 0) far.push(flat(him, f)); } });
  assert.ok(far.length > 6 && far.at(-1)! > far[1] + 4 && far.slice(1).every((d) => d > 5 && d < 45), far.map((d) => d.toFixed(0)).join());
  assert.ok(t.said.includes('road/room'));
  const him = championAt(t.c)!, v = t.g.s.army.view;
  for (const k of FIRES.keys()) for (const i of t.men('road/fire' + k)) assert.ok(flat([v.x[i], 0, v.z[i]], him) > 1);
  const without = game();
  without.stand(5);
  assert.equal(championAt(without.c), null);
  assert.ok(!without.said.includes('road/room') && without.men('champion').length === 0);
});

// ---- The camp
test('camp: somebody who runs is noticed, and it goes from fire to fire and runs out', { skip }, () => {
  const t = game({ people: 0 });
  t.walk([[100, 8], [117, 0], [100, -4], [117, 0], [100, -4]], { runs: true, seconds: 10 });
  assert.ok(t.heat(0) > 0.5 && t.said.some((s) => /^road\/turn\d/.test(s)));
  t.put(60, 60);
  t.stand(4);
  const near = [t.heat(1), t.heat(2)], last = t.heat(6);
  assert.ok(near.every((h) => h > 0.15) && last < near[0], [0, 1, 2, 3, 4, 5, 6].map((k) => t.heat(k).toFixed(2)).join());
  t.stand(25);
  assert.ok(FIRES.every((_, k) => t.heat(k) < 0.1), 'and it is forgotten');
  assert.equal(t.up(), 0);
});
test('camp: in the dark round the outside running is not seen', { skip }, () => {
  const t = game({ people: 0 });
  t.put(150, 14);
  t.walk([[162, 8], [178, -8], [162, 8]], { runs: true, seconds: 6 });
  assert.ok(FIRES.every((_, k) => t.heat(k) < 0.1), FIRES.map((_, k) => t.heat(k).toFixed(2)).join());
});
test('camp: a blow brings a few of them to their feet, never many, and empty hands end it', { skip }, () => {
  const t = game({ people: 4 });
  t.put(112, 2);
  t.stand(1);
  let most = 0;
  for (let k = 0; k < 90; k++) { t.stand(1 / 30, { buttons: k % 12 < 3 ? Button.melee : 0 }); t.g.s.players[0].health = 100; most = Math.max(most, t.up()); }
  assert.ok(most >= 2 && most <= 7, `${most}`);
  assert.ok(members(t.c).every((id) => t.g.runtime.person(id)!.mode !== 'follow'));
  assert.ok(!t.g.s.weaponsLowered);
  t.stand(16, { each: () => { t.g.s.players[0].health = 100; } });
  assert.ok(t.g.s.weaponsLowered && t.said.includes('road/enough'));
  assert.equal(t.up(), 0);
});
test('camp: a blade in the hand is noticed at a fire, even if nobody is struck', { skip }, () => {
  const t = game({ people: 0 });
  t.put(112, 2);
  t.stand(3, { buttons: Button.aim });
  assert.ok(!t.g.s.weaponsLowered && t.heat(0) > 0.3, `${t.heat(0)}`);
  t.stand(5);
  assert.ok(t.g.s.weaponsLowered, 'it goes down by itself');
});
test('camp: the other end of the cart. They are easier with whoever has helped', { skip }, () => {
  const t = game({ people: 3 }), was = verdict(t.c, 4);
  // Coming down the way, a step before the cart.
  t.put(129.6, -20.6);
  t.stand(4, { buttons: Button.use, until: () => t.said.includes('road/helped') });
  assert.ok(t.said.includes('road/helped') && t.lines.includes('That’s it. That’s the lot.'));
  t.stand(0.2);
  assert.ok(!t.c.prop('road/lift')!.active && was === 'silent');
  t.g.runtime.act({ moveProp: 'love', at: [8, 0, 0] });
  assert.equal(verdict(t.c, 4), 'away');
});
test('camp: they do something else at every fire, and somebody looks for Thomas', { skip }, () => {
  const t = game({ love: 40 });
  t.stand(2);
  const shown = new Set(FIRES.flatMap((_, k) => t.men('road/fire' + k).map((i) => (t.g.s.army.view as unknown as { gesture: Uint8Array }).gesture[i])));
  assert.ok(shown.size >= 12 && !shown.has(0), [...shown].join());
  for (const k of FIRES.keys()) for (const i of t.men('road/fire' + k)) { const v = t.g.s.army.view, high = v.y[i] - t.g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.5, true); assert.ok(high < 0.2, `fire ${k}: somebody ${high.toFixed(2)} m up, on a car`); }
  t.walk(ASK, { until: () => t.said.includes('road/asks'), seconds: 200, each: () => { if (t.n()['rd/n'] > 30 && !t.said.includes('road/asks')) { const [i] = t.men('road/seeker0'), v = t.g.s.army.view; t.g.s.players[0].position = [v.x[i] + 1.5, v.y[i], v.z[i]]; } } });
  assert.ok(t.lines.some((l) => l.startsWith('Have you seen Thomas')));
});

test('way: the cart drives up the ramp to the road in one go, and down again', { skip }, () => {
  // At 33 degrees it drove its nose into the foot of the ramp, stood there for five seconds and crept up.
  for (const up of [true, false]) {
    const t = game({ people: 0 }); t.stand(1);
    const v = t.g.s.vehicles.find((q) => q.kind === 'golfCart')!, from = t.down(206, up ? -66 : -101, up ? -34 : -28), to = t.down(206, up ? -101 : -60), yaw = Math.atan2(from[0] - to[0], from[2] - to[2]);
    v.position = [from[0], from[1] + 0.05, from[2]]; v.velocity = [0, 0, 0]; v.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; v.yaw = yaw; const health = v.health;
    v.occupants = [0]; t.g.s.players[0].vehicle = v.id; t.g.s.players[0].stance = 'driving';
    let k = 0, slow = 0;
    for (; k < 300 && (up ? local(v.position)[2] > -97 : local(v.position)[2] < -72); k++) {
      t.g.input(0, { seq: 1e6 + k, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); t.tick();
      if (k > 45 && Math.hypot(...v.velocity) < 1.5) slow++;
    }
    assert.ok(k < 300 && !slow, `${up ? 'up' : 'down'}: ${(k / 30).toFixed(1)} s, slow for ${slow} ticks, at ${local(v.position).map((q) => q.toFixed(1))}`);
    assert.equal(v.health, health);
  }
});

// ---- The people
test('group: one is lame and one asleep on somebody’s back, and all of them are as fast as he is', { skip }, () => {
  const t = game({ love: 40 }), { c } = t;
  t.walk(ASK, { seconds: 20 });
  const lame = limps(c)!, asleep = sleeps(c)!, back = bears(c)!;
  assert.equal(new Set([lame, asleep, back]).size, 3);
  assert.ok(flat(t.at(asleep), t.at(back)) < 0.05);
  const a = [...t.at(lame)] as Vec3, b = PEOPLE.map((id) => [...t.at(id)] as Vec3);
  t.walk(ASK.slice(1), { seconds: 10 });
  const speed = flat(a, t.at(lame)) / 10;
  assert.ok(speed > 1.1 && speed < 1.7, speed.toFixed(2));
  // Measured against the lame one: with an arm round him all of them do 1.65, without it 1.45.
  PEOPLE.forEach((id, k) => { const own = flat(b[k], t.at(id)) / 10; assert.ok(Math.abs(own - speed) < 0.1, `${id} ${own.toFixed(2)}, the lame one ${speed.toFixed(2)}`); });
  // Nobody stands in anybody, and nobody has got lost.
  const all = members(c).filter((id) => id !== asleep), f = front(c)!;
  all.forEach((id, i) => { assert.ok(flat(t.at(id), f) < 8); all.slice(i + 1).forEach((other) => assert.ok(flat(t.at(id), t.at(other)) > 0.35, id + other)); });
  const p = t.g.s.players[0];
  assert.equal(groupPace(c), flat(p.position, t.at(lame)) < 2.3 ? 1.65 : 1.45);
  p.position = [...t.at(lame)];
  assert.equal(groupPace(c), 1.65, 'with an arm round him it is a little faster');
});
test('group: whoever runs ahead is called, and in the end they come by themselves', { skip }, () => {
  const t = game({ love: 40 });
  t.walk(ASK, { seconds: 8 });
  t.walk(ASK.slice(1), { seconds: 12, runs: true });
  assert.ok(t.said.includes('road/wait') && t.lines.includes('Wait! We can’t go that fast!'));
  const f = [...front(t.c)!];
  t.stand(10);
  assert.ok(flat(f, front(t.c)!) < 0.1, 'they stand and wait');
  // The goal is where they are, until somebody has gone back to them.
  assert.ok(flat(t.g.s.objective!.target!, f) < 1);
  const long = t.walk([[190, -76], FOOT, KERB, TOWN], { runs: true, seconds: 300 });
  assert.ok(over(t) && t.said.includes('road/late'));
  assert.ok(long < 215, `${long.toFixed(0)} s, and nobody stands up there for five minutes`);
  assert.equal(t.n()['rd/brought'], 10);
});
test('group: whoever turns round gets back through his own people', { skip }, () => {
  const t = game({ love: 40 });
  t.walk(ASK, { seconds: 45 });
  // Until they stand right behind him.
  t.stand(4);
  const p = t.g.s.players[0], from = [...p.position], last = t.at('far/2');
  assert.ok(flat(front(t.c)!, p.position) < 2, 'they stand behind him');
  t.walk([[127.5, -20.5]], { seconds: 6, lead: 99 });
  assert.ok(flat(from, p.position) > 7, `he comes ${flat(from, p.position).toFixed(1)} m in six seconds`);
  assert.ok(flat(last, p.position) < 12);
});
test('group: when he goes down on his knees, they do as well', { skip }, () => {
  const t = game();
  t.walk(ASK, { seconds: 8 });
  t.stand(2, { buttons: Button.crouch });
  assert.ok(members(t.c).filter((id) => id !== sleeps(t.c)).every((id) => t.g.runtime.person(id)!.mode === 'hide'));
  t.stand(1);
  assert.ok(members(t.c).filter((id) => id !== sleeps(t.c)).every((id) => t.g.runtime.person(id)!.mode === 'wait'));
});
test('group: any number of them, down to one', { skip }, () => {
  for (const people of [1, 2, 4]) {
    const t = game({ people, love: 40 });
    t.walk(ASK);
    assert.ok(over(t), `${people}`);
    assert.equal(t.n()['rd/brought'], people);
    assert.equal(limps(t.c) !== undefined, people > 1);
    assert.equal(sleeps(t.c) !== undefined, people > 3);
  }
});
test('group: four players, and they follow somebody else when the first one is far away', { skip }, () => {
  const t = game({ n: 4, love: 40 });
  t.walk(ASK, { seconds: 20 });
  // The first of them, who waits for the others in walk(), stays.
  const one = (t.n()['rd/leader'] = 3);
  t.g.s.players[one].position = t.down(190, -76);
  t.stand(1);
  assert.notEqual(t.n()['rd/leader'], one);
  const f = [...front(t.c)!];
  t.walk(ASK.slice(1), { seconds: 200 });
  assert.ok(flat(f, front(t.c)!) > 20);
  t.walk([TOWN], { seconds: 120 });
  assert.ok(over(t));
  assert.equal(t.n()['rd/brought'], 10);
});

test('group: somebody who only stands there does not hold them up when a friend walks on', { skip }, () => {
  const t = game({ n: 2, people: 4, love: 40 });
  t.stand(5);
  assert.equal(t.n()['rd/leader'], 0);
  let seq = 1e6;
  const f = [...front(t.c)!];
  for (let k = 0; k < 40 * 30; k++) { const p = t.g.s.players[1], [x] = local(p.position), w = WAYS.fires[x < 134 ? 1 : 2]; t.g.input(1, { seq: ++seq, moveX: 0, moveY: flat(front(t.c)!, p.position) < 6 ? 1 : 0, yaw: t.aim(p, w), pitch: 0, weaponSlot: 0, buttons: 0 }); t.g.tick(); }
  assert.equal(t.n()['rd/leader'], 1);
  assert.ok(flat(f, front(t.c)!) > 25, flat(f, front(t.c)!).toFixed(0));
});
// ---- Checkpoints and friends
test('life of the save: a checkpoint in the middle goes on as if nobody had saved', { skip }, () => {
  for (const cue of ['road/lift/asks', 'road/ask', 'road/found']) {
    const t = game({ love: -30, spared: false });
    until(t, cue);
    const save = structuredClone(t.g.save());
    const state = () => [...PEOPLE.map((id) => t.g.runtime.person(id)?.position ?? [0, 0, 0]), ...['road/riders', ...FIRES.map((_, k) => 'road/fire' + k)].flatMap((id) => t.men(id).map((i) => [t.g.s.army.view.x[i], t.g.s.army.view.y[i], t.g.s.army.view.z[i]]))].flat().map((x) => x.toFixed(3)).join();
    const go = () => { t.walk(ON.graves, { seconds: 12 }); return state(); };
    const first = go();
    t.g.restore(save);
    const again = go();
    assert.equal(again, first, cue);
  }
});
test('life of the save: whoever joins late is told who is lame and who sleeps, and nothing begins again', { skip }, () => {
  const t = game({ love: 40 });
  until(t, 'road/away');
  const men = t.g.s.army.view.count, before = t.said.length;
  t.g.join({ id: 1, character: 'aadin', name: '' });
  t.stand(4);
  assert.equal(t.g.s.army.view.count, men);
  assert.ok(!t.said.slice(before).some((s) => ['road/begin', 'road/come', 'road/ask'].includes(s)));
  assert.deepEqual(t.c.prop('road/who')!.position, [limps, sleeps, bears].map((who) => PEOPLE.indexOf(who(t.c)!)));
  assert.ok(t.g.s.told.some((q) => q.id === 'road/away'));
  assert.equal(members(t.c).length, 10);
  t.walk(ON.graves);
  assert.ok(over(t));
});
test('life of the save: the stage has seven fires, one who limps, one on a back and three under blankets', { skip }, async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { road } = await import('../../src/client/stage/missions/04-road.ts');
  const t = game({ love: 40, from: [82, 27] }), time = new Timeline();
  let last: Parameters<typeof common>[1] = null;
  const look = () => { let events: SimEvent[] = []; for (let k = 0; k < 2; k++) { t.g.input(0, { seq: 1e6 + t.g.s.time, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); const s = t.g.tick(); events = s.events; if (!k) last = structuredClone(s.snapshot) as never; else { const f = time.read(t.g.mission, s.snapshot, events); common(f, last, 1); road(f); return f; } } throw Error(); };
  t.walk([[86, 22], ...ASK.slice(1)], { seconds: 12 });
  // Somebody walks on while one looks.
  t.g.s.players[0].position = t.down(100, 6);
  let f = look();
  const pose = (id: string) => f.notes.find((q) => q.key === 'person:' + id)!;
  assert.equal(f.notes.filter((q) => q.model === 'blaze' && /^road\/\d/.test(q.key)).length, FIRES.filter((q) => !q.lantern).length);
  assert.ok(f.notes.some((q) => q.model === 'grave'));
  assert.equal(pose(limps(t.c)!).pose, 'limp');
  assert.ok(pose(sleeps(t.c)!).pose === 'borne' && pose(sleeps(t.c)!).position[1] > pose(bears(t.c)!).position[1] + 0.05 && pose(bears(t.c)!).pose === 'bears');
  const keys = f.notes.map((q) => q.key);
  assert.equal(new Set(keys).size, keys.length);
  next.push((g) => { const v = g.s.vehicles.find((q) => q.tag === 'walter')!; v.position = [...t.at(limps(t.c)!)]; v.position[0] += 2; });
  t.sit('walter');
  t.stand(4);
  f = look();
  assert.equal(members(t.c).filter((id) => pose(id).pose === 'lie').length, 3);
  assert.equal(f.notes.filter((q) => q.key.startsWith('road/over')).length, 3);
});
test('way: whoever has seen the town and turns round for the others meets them on the road, and that is the end', { skip }, () => {
  const t = game(), up = (x: number, z: number) => { const q = bowl(x, z); return [q[0], t.g.world.groundHeight(q[0], q[2], -26), q[2]] as Vec3; };
  t.stand(2);
  t.g.s.players[0].position = up(...TOWN);
  t.stand(1);
  assert.ok(t.n()['rd/first'] !== undefined && t.n()['rd/end'] === undefined);
  for (const id of PEOPLE) t.g.runtime.person(id)!.position = up(186, -101);
  t.g.s.players[0].position = up(178, -101);
  t.stand(2);
  assert.equal(t.n()['rd/brought'], 10);
  // Or they have walked past him, and he looks for them down among the cars.
  const u = game(), high = (x: number, z: number) => { const q = bowl(x, z); return [q[0], u.g.world.groundHeight(q[0], q[2], -26), q[2]] as Vec3; };
  u.stand(2);
  u.g.s.players[0].position = high(...TOWN);
  u.stand(1);
  for (const id of PEOPLE) u.g.runtime.person(id)!.position = high(152, -102);
  u.put(159, -72);
  u.stand(2);
  assert.equal(u.n()['rd/brought'], 10);
});
test('life of the save: without the marker there is a light at every corner, and a voice from where they are held', { skip }, async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { newYear } = await import('../../src/client/stage/missions/04.ts'), { locate } = await import('../../src/client/stage/lines.ts');
  const t = game({ from: [180, -101] }), look = () => { const { snapshot, events } = t.g.tick(), f = new Timeline().read(mission, snapshot, events); newYear(f); return f; };
  const near = (f: ReturnType<typeof look>, x: number, z: number, r: number) => { const q = bowl(x, z); return f.notes.some((n) => n.model === 'light' && Math.hypot(n.position[0] - q[0], n.position[2] - q[2]) < r); };
  let f = look();
  assert.ok(near(f, KERB[0], KERB[1], 6) && near(f, TOWN[0], TOWN[1], 7));
  // Nothing behind them calls them back into the stadium.
  assert.ok(!f.notes.some((n) => n.model === 'light' && /^(life\/.*Light|way\/glow|breakerLamp)$/.test(n.key) && !n.key.includes('usher')));
  enterAct(t.g, mission.acts!.findIndex((a) => a.id === 'Out'));
  f = look();
  assert.ok(near(f, 41, 46, 4) && near(f, 59, 44, 3) && near(f, DOOR[0], DOOR[1], 5));
  const from = local(locate({ type: 'line', speaker: 'student', id: 'Don’t leave us!' } as never, f).position!);
  assert.ok(Math.hypot(from[0] - 41, from[2] - 47.5) < 2, from.join());
});

test('way: a late prisoner stays on the east landing until the slope begins', { skip }, () => {
  const t = game({ people: 0, n: 4 });
  const h = t.g.runtime.person('ours/4')!;
  // Four players, seed 3. The map joins the level landing and the ramp below
  // in a single straight segment, with a second floor beneath the landing.
  h.position = [1358.0665, -23.11035, -211.9215];
  for (const p of t.g.s.players) p.position = [1370.5, -35.87, -217.5];
  Object.assign(t.n(), { 'rd/n': 0, 'rd/at': 0, 'rd/x0': 1346.5, 'rd/y0': -26.769, 'rd/z0': -215.5 });
  let y = h.position[1];
  t.stand(1.5, { each: () => {
    assert.ok(Math.abs(y - h.position[1]) < 0.6, `lost the landing from ${y} to ${h.position[1]}`);
    y = h.position[1];
  } });
  assert.ok(members(t.c).includes(h.id));
  assert.ok(h.position[0] < 1356, 'walked towards the ramp');
});
test('the end: the Champion who was spared comes up the bank after them while they look at the lights', { skip }, () => {
  const t = game({ love: 40, spared: true }), v = t.g.s.army.view;
  home(t);
  const [i] = t.men('champion'), least = Math.min(...members(t.c).map((id) => Math.hypot(t.at(id)[0] - v.x[i], t.at(id)[2] - v.z[i])));
  assert.ok(over(t) && least < 9, `${least.toFixed(1)} m behind the last of them`);
});
test('the Champion walks to the road without a jump even when nobody looks', { skip }, () => {
  const t = game({ love: 40, spared: true }), v = t.g.s.army.view, [i] = t.men('champion'), p = t.g.s.players[0];
  // He stands in the open, twenty metres in front of somebody who looks at him (yaw 0 looks along -z).
  t.put(112, -6);
  const [x, y, z] = p.position;
  [v.x[i], v.y[i], v.z[i]] = [x, t.g.world.groundHeight(x, z - 20, y + 1), z - 20];
  let was = [v.x[i], v.z[i]], most = 0;
  const each = () => { most = Math.max(most, Math.hypot(v.x[i] - was[0], v.z[i] - was[1])); was = [v.x[i], v.z[i]]; };
  t.stand(6, { each });
  assert.ok(most < 0.3, `${most.toFixed(1)} m in one step`);
  assert.ok(Math.hypot(v.x[i] - x, v.z[i] - z + 20) > 1, 'he sets off without waiting for the camera');
  // Past him, with their backs to him and to the door.
  const behind: Vec3 = [v.x[i], t.g.world.groundHeight(v.x[i], v.z[i] - 20, v.y[i] + 1), v.z[i] - 20];
  t.stand(3, { each: () => { each(); p.position = [...behind]; } });
  assert.ok(most < 0.3, 'turning away does not move him to the door');
});
test('group: whoever sleeps is lifted onto a back, not there from one step to the next', { skip }, () => {
  const t = game({ love: 40 }), was = new Map(PEOPLE.map((id) => [id, [...t.at(id)] as Vec3]));
  let most = 0, who = '';
  t.stand(4, { each: () => PEOPLE.forEach((id) => { const d = flat(was.get(id)!, t.at(id)); if (d > most) [most, who] = [d, id]; was.set(id, [...t.at(id)] as Vec3); }) });
  assert.ok(sleeps(t.c) && flat(t.at(sleeps(t.c)!), t.at(bears(t.c)!)) < 0.05, 'he is on it in the end');
  assert.ok(most < 0.3, `${who} ${most.toFixed(2)} m in one step`);
});

test('way: a runner can leave town without waiting for a party still below', { skip }, () => {
  const t = game();
  t.stand(2);
  assert.ok(!t.c.prop('road/home')?.active);
  const [x, , z] = bowl(...TOWN);
  t.g.s.players[0].position = [x, t.g.world.groundHeight(x, z, -26), z];
  t.stand(0.2);
  assert.ok(t.c.prop('road/home')?.active);
  assert.equal(t.n()['rd/end'], undefined);
  t.stand(0.8, { buttons: Button.use });
  assert.ok(t.c.used('road/home') && t.n()['rd/end'] !== undefined);
  assert.ok(t.n()['rd/brought'] < PEOPLE.length);
});
