import type { Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { lure } from '../../../src/sim/lure.ts';
import { poses } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, reach, since } from '../06-home-court/host.ts';
import { cast, dismiss, doing, engage, hurt, leave, one, play, rise, seen, tell, towards, type Step } from '../10-epiphany/cast.ts';
import { hall } from './places.ts';

// Ten small things that go on in the king's stable, on the field, in Blanco Hall and on the hill, whether anybody comes or not. What
// they are about is in NOTES.md, "Life". Nobody needs any of them. Each has a clock of its own in the saved counters, so a checkpoint
// and somebody who joins late see the same. Horses that somebody leads are real ones: whoever has earned one can ride it.
type C = MissionContext;
type P = readonly [x: number, z: number];
const by = ([x, y, z]: Vec3, dx: number, dz: number, dy = 0): Vec3 => [x + dx, y + dy, z + dz];
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Right, up and back of somebody who stands at `p` and looks along `yaw`. */
export const beside = ([x, y, z]: Vec3, yaw: number, right: number, back: number, up = 0): Vec3 => [x + right * Math.cos(yaw) + back * Math.sin(yaw), y + up, z + back * Math.cos(yaw) - right * Math.sin(yaw)];
const FOREVER = 4e9;
const FLEES = poses.indexOf('flee');
const ORDER = ['stable', 'ready', 'stampede', 'ride', 'field', 'duel', 'officers', 'ridge', 'last'];
const after = (c: C, act: string) => ORDER.indexOf(c.id) > ORDER.indexOf(act);
const from = (c: C, act: string) => ORDER.indexOf(c.id) >= ORDER.indexOf(act);

/** A shot or an explosion in this tick, so many metres away and on this floor. */
const bang = (c: C, at: Vec3, r: number) => host(c).events.some((e) => { const p = e.type === 'shot' ? e.origin : e.type === 'explosion' ? e.position : null; return !!p && flat(p, at) < r + (e.type === 'explosion' ? 8 : 0) && Math.abs(p[1] - at[1]) < 3.4; });
/** Seconds of the round that goes on now, and how many there have been. The first one is already under way when the mission begins. */
function round(c: C, id: string, long: number, begun = 0): [t: number, n: number] {
  mark(c, `life/${id}/from`);
  const s = since(c, `life/${id}/from`) + begun;
  return [s % long, Math.floor(s / long)];
}
/** It is over, for good. True the first time. */
const over = (c: C, id: string) => c.counters[`life/${id}/over`] !== undefined;
const end = (c: C, id: string) => { if (!mark(c, `life/${id}/over`)) return; c.act({ signal: `life/${id}/over` }); const p = c.prop('life/' + id); if (p) p.active = false; };
/** Something the picture has to know each time it happens, at most every `gap` seconds. */
const cue = (c: C, signal: string, gap = 3) => { const k = 'at/' + signal; if (since(c, k) >= 0 && since(c, k) < gap) return; c.counters[k] = c.tick; c.act({ signal }); };
/** Once in every round, at second `t` of it. */
const once = (c: C, id: string, n: number, t: number, at: number, signal: string) => { const k = `n/${id}/${at}`; if (t >= at && c.counters[k] !== n) { c.counters[k] = n; c.act({ signal }); } };
type Man = [unit: UnitId, at: Vec3, looks?: Vec3];
/** They are there from the first tick on in which the situation exists. */
function enlist(c: C, id: string, men: Man[]) {
  if (!mark(c, `life/${id}/in`)) return;
  for (const [unit, at, looks] of men) c.act(one('life/' + id, unit, at, looks ? Math.atan2(at[0] - looks[0], at[2] - looks[2]) : 0));
  settle(c, 'life/' + id);
}
/** On the ground, wherever that is, and with their minds on something else. */
function settle(c: C, group: string) {
  for (const i of cast(c, group)) foot(c, i, position(c, i));
  engage(c, group);
}
/** The engine has sent them running, because the banner fell or everything is over. They do not come back to this. */
const scared = (c: C, id: string) => { const v = host(c).s.army.view; return cast(c, 'life/' + id).some((i) => v.pose[i] === FLEES); };
const position = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };

// ---- Horses in somebody's hand
type Horse = NonNullable<ReturnType<C['vehicle']>> & { held?: number; yaw: number; speed: number };
const horse = (c: C, tag: string) => c.vehicle(tag) as Horse | undefined;
/** Whoever leads it has it, and nobody else gets on. */
function put(c: C, v: Horse, [x, y, z]: Vec3, yaw: number, speed: number) {
  const h = host(c).world.groundHeight(x, z, y + 0.9), t = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw));
  v.held = 0;
  v.position = [x, h, z];
  v.yaw += t * (speed ? 0.12 : 0.06);
  v.rotation = [0, Math.sin(v.yaw / 2), 0, Math.cos(v.yaw / 2)];
  v.velocity = [-Math.sin(v.yaw) * speed, 0, -Math.cos(v.yaw) * speed];
  v.speed = v.driveSpeed = speed;
}
/** One step towards a place. True when it is there. */
function lead(c: C, v: Horse, to: Vec3, pace: number, looks?: Vec3) {
  const [x, y, z] = v.position, d = Math.hypot(to[0] - x, to[2] - z);
  if (d < 0.15) { put(c, v, [x, y, z], looks ? Math.atan2(x - looks[0], z - looks[2]) : v.yaw, 0); return true; }
  const k = Math.min(1, pace / 30 / d);
  put(c, v, [x + (to[0] - x) * k, y, z + (to[2] - z) * k], Math.atan2(x - to[0], z - to[2]), pace);
  return false;
}
function release(v: Horse | undefined) { if (!v || v.held === undefined) return; delete v.held; v.speed = 0; v.velocity = [0, 0, 0]; }
/** Somebody from town, on his own two feet. */
function walk(c: C, id: string, [X, , Z]: Vec3, pace: number) {
  const h = c.person(id);
  if (!h) return true;
  const [x, y, z] = h.position, d = Math.hypot(X - x, Z - z);
  h.mode = 'wait';
  if (d < 0.08) return true;
  const k = Math.min(1, pace / 30 / d), nx = x + (X - x) * k, nz = z + (Z - z) * k;
  h.position = [nx, host(c).world.groundHeight(nx, nz, y + 0.7), nz];
  return false;
}

// ---- 1. The courts. A groom sweeps the free-throw line, because one does not leave a hall like that.
export const LINE: [Vec3, Vec3] = [hall(-9.9, 1.2), hall(-5.3, 1.2)];
export const BROOM = { at: hall(-4.4, 1.9), stations: 8, each: 2.6, round: 50, mare: hall(-6.6, -4.4) };
const HOME: Vec3[] = [[-1114.6, 21.1, 73.6], [-1125.6, 21.1, 64], [-1127.5, 21.1, 60.5], [-1120, 21.1, 53], [-1111.8, 21.1, 46.4]], STREET: Vec3[] = [[-1106.7, 20.9, 40.4], [-1100, 20, 30], [-1080, 19, 22], [-1052, 18, 8]];
export const spotOn = (k: number): Vec3 => { const u = k / BROOM.stations; return [LINE[0][0] + (LINE[1][0] - LINE[0][0]) * u, LINE[0][1], LINE[0][2] + (LINE[1][2] - LINE[0][2]) * u]; };
/** So many eighths of the line are clean at second `t` of his round. By the end of it the mare has been there. */
export const sweeps = (age: number) => (age + 4 * BROOM.each) % BROOM.round;
export const swept = (t: number) => (t > BROOM.round - 9 ? 0 : Math.min(BROOM.stations, Math.floor(t / BROOM.each)));
function broom(c: C) {
  const id = 'broom', g = 'life/broom', n = c.counters;
  if (after(c, 'ride')) { if (n['life/broom/in'] !== undefined) dismiss(c, g); return; }
  if (from(c, 'stampede') && n['life/broom/in'] === undefined) return;
  // In the opening the picture has him (15.ts). From then on he is a man like the others, on the same spot.
  if (c.id === 'stable' && c.elapsed < 16) return;
  enlist(c, id, [['levy', spotOn(4), LINE[1]]]);
  if (n['herd/hush'] !== undefined || hurt(c, g) || scared(c, id)) end(c, id);
  // Nobody is ever that quick without a broom in his hand.
  if (over(c, id)) { leave(c, g, [hall(-7.5, 11), hall(-16, 13), [-1123.7, 21.1, 90.4]], 4.8); return; }
  if (c.used('life/broom')) { homeward(c, g); return; }
  const at = c.players.find((p) => p.health > 0 && Math.abs(p.position[1] - LINE[0][1]) < 1.2 && off(p.position) < 0.75);
  // Boots. On the line. While he looks.
  if (at && since(c, 'life/broom/boots') < 0) { n['life/broom/boots'] = c.tick; c.act({ signal: 'life/broom/again' }); }
  const upset = since(c, 'life/broom/boots');
  if (upset >= 0) {
    play(c, g, 0, [[0, 'point', undefined, at?.position ?? LINE[1]]], upset);
    if (upset > 2.6 && !at) { delete n['life/broom/boots']; n['life/broom/from'] = c.tick; c.act({ signal: 'life/broom/from' }); }
    return;
  }
  if (mark(c, 'life/broom/from')) c.act({ signal: 'life/broom/from' });
  const t = sweeps(since(c, 'life/broom/from')), steps: Step[] = Array.from({ length: BROOM.stations + 1 }, (_, k): Step => [k * BROOM.each, 'work', spotOn(k), LINE[1]]);
  play(c, g, 0, [...steps, [24, 'stand', hall(-4.6, 2.6), LINE[0]], [29, 'point', hall(-6.2, -2.6), BROOM.mare], [33, 'work', undefined, BROOM.mare], [38, 'stand', hall(-9.6, 2.3), LINE[1]], [44, 'stand', spotOn(0), LINE[1]]], t, 1.5);
}
/** Metres from the line, on the floor. */
function off(p: readonly number[]) {
  const [a, b] = LINE, dx = b[0] - a[0], dz = b[2] - a[2], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - dx * u, p[2] - a[2] - dz * u);
}
/** The line is done, from end to end. So he hangs up his broom, takes the bar off the front doors, and goes home. */
function homeward(c: C, g: string) {
  mark(c, 'life/broom/done');
  const t = since(c, 'life/broom/done'), [i] = cast(c, g), me = c.nearest(LINE[0])?.position;
  if (i === undefined) return;
  if (t < 3) { doing(c, i, 'salute', me); return; }
  const leg = c.counters['life/broom/leg'] ?? 0;
  if (leg < HOME.length) { if (towards(c, i, HOME[leg], 1.9)) c.counters['life/broom/leg'] = leg + 1; return; }
  if (c.prop('gateFront')?.active) {
    if (mark(c, 'life/broom/bar')) c.act({ signal: 'life/broom/bar' });
    doing(c, i, 'work', STREET[0]);
    // What a player does with the bar is what he does with it.
    if (since(c, 'life/broom/bar') > 2.4) host(c).runtime.activate(host(c).s.props.findIndex((p) => p.id === 'gateFront'));
    return;
  }
  leave(c, g, STREET, 2);
}

// ---- 2. The windows over the street. A pilgrim walks to Rome on a treadmill, and somebody writes down the miles.
export const TREAD = { at: [-1137.42, 21.33, 18.75] as Vec3, yaw: -0.777, scribe: [-1138.5, 21.09, 20.1] as Vec3, round: 42, before: 7 };
const DECK: Vec3[] = [[-1134.4, 21.1, 25.2], [-1131.3, 21.1, 29.1], [-1132.9, 20.2, 31], [-1137.6, 20.2, 47.6], [-1141.1, 21.1, 59.3], [-1146.6, 21.1, 64.6], [-1152.6, 25, 70.6]];
function treadmill(c: C) {
  const id = 'tread', g = 'life/tread', n = c.counters;
  if (after(c, 'ride')) { if (n['life/tread/in'] !== undefined) dismiss(c, g); return; }
  if (from(c, 'stampede') && n['life/tread/in'] === undefined) return;
  enlist(c, id, [['penitent', TREAD.scribe], ['levy', TREAD.scribe, TREAD.at]]);
  const h = host(c), a = h.s.army, v = a.view, [pilgrim, scribe] = members(c, g), up = (i?: number) => i !== undefined && a.hp[i] > 0 && v.pose[i] > 0, ahead = beside(TREAD.at, TREAD.yaw, 0, -30);
  if (!over(c, id) && (hurt(c, g) || bang(c, TREAD.at, 17) || n['herd/go'] !== undefined || scared(c, id))) { end(c, id); if (up(pilgrim)) foot(c, pilgrim, TREAD.scribe); }
  if (over(c, id)) {
    const t = since(c, 'life/tread/over');
    if (t < 2.2 && up(pilgrim)) { v.pose[pilgrim] = 8; v.anim[pilgrim] = t < 1.1 ? anim.knockdown : anim.getUp; v.phase[pilgrim] = Math.min(0.99, (t % 1.1) / 1.1); if (up(scribe)) doing(c, scribe, 'duck'); return; }
    leave(c, g, DECK, 4.4);
    return;
  }
  if (c.used('life/tread')) {
    // It stands still. So this must be it.
    if (mark(c, 'life/tread/rome')) { if (up(pilgrim)) foot(c, pilgrim, by(TREAD.scribe, -0.8, 0.6)); c.act({ signal: 'life/tread/arrived' }); }
    const t = since(c, 'life/tread/rome');
    // The smiths have never seen anybody arrive in Rome. Some of them come up to look, and nobody looks at the saddles.
    if (t > 1 && mark(c, 'life/tread/news')) lure(h, [TREAD.at[0], 20.6, TREAD.at[2]], 26);
    if (t < 13) { play(c, g, 0, [[0, 'kneel', undefined, ahead], [4, 'pray'], [9, 'cheer']], t); play(c, g, 1, [[0, 'stand', undefined, TREAD.at], [2, 'cheer'], [7, 'kneel', undefined, ahead]], t); }
    else leave(c, g, DECK, 1.7);
    return;
  }
  const [t, k] = round(c, id, TREAD.round, 12), rests = t > 33;
  once(c, id, k, t, 30, 'life/tread/mile');
  tell(c, 'life/tread/' + Math.min(5, k));
  if (up(pilgrim)) {
    [v.x[pilgrim], v.y[pilgrim], v.z[pilgrim]] = TREAD.at;
    v.yaw[pilgrim] = TREAD.yaw;
    v.pose[pilgrim] = 8;
    v.anim[pilgrim] = rests ? anim.pray : anim.walk;
    v.phase[pilgrim] = (v.phase[pilgrim] + (rests ? 0.02 : 0.034)) % 1;
  }
  // Somebody who comes to look is somebody who can be told how far it is already.
  const guest = seen(c, TREAD.scribe, 5);
  if (guest) cue(c, 'life/tread/guest', 20);
  play(c, g, 1, guest && since(c, 'at/life/tread/guest') < 4 ? [[0, 'point', TREAD.scribe, TREAD.at]] : [[0, 'work', TREAD.scribe, TREAD.at], [6, 'stand', undefined, TREAD.at], [18, 'talk', undefined, TREAD.at], [30, 'cheer', undefined, TREAD.at], [33, 'work', undefined, beside(TREAD.scribe, TREAD.yaw, 2, 0)]], t);
}
/** All of a group in the order they came, the dead too. */
function members(c: C, group: string) { const a = host(c).s.army, k = a.groups.indexOf(group), out: number[] = []; if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k) out.push(i); return out; }
/** Down from whatever he stood or lay on. */
function foot(c: C, i: number, [x, y, z]: Vec3) { const h = host(c), v = h.s.army.view; [v.x[i], v.y[i], v.z[i]] = [x, h.world.groundHeight(x, z, y + 0.5), z]; }

// ---- 3. Behind the gymnasium. A mare with a twisted gut must not lie down. Somebody has walked with her since last night.
export const MARE = { round: [-1156, 17, 98] as Vec3, r: 4, lap: 26, stops: 8, bucket: [-1150.6, 17.6, 101.2] as Vec3, tag: 'life/mare', read: [-1243.5, 17.2, 95.5] as Vec3, seat: [-1150.2, 17.6, 99.6] as Vec3 };
const onLap = (a: number, r: number): Vec3 => [MARE.round[0] + Math.cos(a) * r, MARE.round[1], MARE.round[2] + Math.sin(a) * r];
export const well = (c: C) => c.used('life/mare');
function colic(c: C) {
  const id = 'mare', g = 'life/groom', n = c.counters, h = host(c);
  if (mark(c, 'life/mare/in')) {
    c.act({ vehicle: 'horse', at: onLap(0, MARE.r), yaw: 0, tag: MARE.tag });
    c.act({ person: 'life/vet', kind: 'student', at: onLap(0.4, MARE.r - 0.5) });
    c.act(one(g, 'levy', MARE.bucket, 0));
    settle(c, g);
  }
  const v = horse(c, MARE.tag), vet = c.person('life/vet'), prop = c.prop('life/mare');
  if (!v || !vet || !prop) return;
  if (hurt(c, g) || scared(c, 'groom')) end(c, 'groom');
  if (over(c, 'groom') || after(c, 'duel')) leave(c, g, [[-1166, 16.6, 104], [-1186, 16.8, 103]], 4);
  if (v.health <= 0) {
    if (mark(c, 'life/mare/dead')) { c.act({ signal: 'life/mare/dead' }); prop.active = false; }
    walk(c, 'life/vet', beside(v.position, v.yaw, 0.9, -0.6), 2.4);
    play(c, g, 0, [[0, 'stand', undefined, v.position]], 0);
    return;
  }
  if (well(c)) {
    const t = markSince(c, 'life/mare/well');
    if (v.occupants.length) mark(c, 'life/mare/ridden');
    // Everybody who has ever kept a horse knows what the sound means, and nobody has ever been so glad to hear it.
    if (t > 1.2) tell(c, 'life/mare/relief');
    if (t < 9) { put(c, v, v.position, v.yaw, 0); walk(c, 'life/vet', beside(v.position, v.yaw, 0.85, -0.5), 1.4); play(c, g, 0, [[0, 'stand', undefined, v.position], [1.6, 'cheer'], [6, 'sit']], t); return; }
    // Afterwards she waits where the way to the officers begins, with a saddle on. She is not a horse that owes anybody anything.
    if (from(c, 'officers') && n['life/mare/ridden'] === undefined && mark(c, 'life/mare/moved')) {
      put(c, v, MARE.read, 1.2, 0);
      vet.position = beside(v.position, v.yaw, 1, -0.4);
      c.act({ signal: 'life/mare/waits' });
      c.act({ reward: 'heal', at: beside(MARE.read, 1.2, -1.6, 0.6, 0.1) });
    }
    release(v);
    return;
  }
  const loud = bang(c, v.position, 24), shies = since(c, 'life/mare/shies');
  if (loud && !(shies >= 0 && shies < 5)) { n['life/mare/shies'] = c.tick; c.act({ signal: 'life/mare/shies' }); }
  // Whoever holds the rope for a while gives her the first moment to sit down since yesterday.
  const work = c.work('life/mare'), helped = work > (n['life/mare/work'] ?? 0);
  n['life/mare/work'] = work;
  if (helped) cue(c, 'life/mare/help', 8);
  const held = helped || since(c, 'at/life/mare/help') >= 0 && since(c, 'at/life/mare/help') < 1, still = held || since(c, 'life/mare/shies') >= 0 && since(c, 'life/mare/shies') < 5;
  if (!still) n['life/mare/clock'] = (n['life/mare/clock'] ?? 200) + 1;
  const long = 2 * MARE.lap + MARE.stops, s = (n['life/mare/clock'] ?? 200) / 30, t = s % long, k = Math.floor(s / long), moves = t < 2 * MARE.lap && !still, a = (Math.min(t, 2 * MARE.lap) / MARE.lap) * 2 * Math.PI;
  const here = onLap(a, MARE.r), next = onLap(a + 0.12, MARE.r), pace = (2 * Math.PI * MARE.r) / MARE.lap;
  // Twice round, and then she wants to lie down. She is not allowed to.
  put(c, v, [here[0], v.position[1], here[2]], Math.atan2(here[0] - next[0], here[2] - next[2]), moves ? pace : 0);
  once(c, id, k, t, 2 * MARE.lap, 'life/mare/down');
  walk(c, 'life/vet', held ? MARE.seat : moves ? onLap(a + 0.42, MARE.r - 0.45) : beside(v.position, v.yaw, 0.8, -0.9), held ? 2.2 : moves ? pace * 1.5 : 1.6);
  prop.position = beside(v.position, v.yaw, 0, -0.9, 1);
  if (!over(c, 'groom')) play(c, g, 0, still && !held ? [[0, 'duck', MARE.bucket]] : [[0, 'sit', MARE.bucket, v.position], [2 * MARE.lap, 'stand', undefined, v.position], [2 * MARE.lap + 4, 'pray', undefined, v.position]], t);
}
function markSince(c: C, key: string) { mark(c, key); return since(c, key); }

// ---- 4. The field. Somebody told him to guard the goal. He guards the goal.
export const GOAL = { at: [-1212, 21.2, -38] as Vec3, yaw: 2.473, half: 2.6, round: 40 };
const goal = (right: number, back: number): Vec3 => beside(GOAL.at, GOAL.yaw, right, back);
function keeper(c: C) {
  const id = 'goal', g = 'life/goal', n = c.counters;
  if (c.id === 'last') return;
  enlist(c, id, [['spearman', GOAL.at, goal(0, -20)]]);
  if (over(c, id)) return;
  if (hurt(c, g)) { end(c, id); rise(c, g); return; }
  const [i] = cast(c, g), ahead = goal(0, -30);
  if (i === undefined) return;
  if (scared(c, id)) return;
  if (c.used('life/goal')) {
    if (mark(c, 'life/goal/relieved')) { c.act({ signal: 'life/goal/relieved' }); c.act({ reward: 'poleaxe', at: goal(-1.1, 0.3) }); }
    const t = since(c, 'life/goal/relieved');
    if (t < 4.4) play(c, g, 0, [[0, 'salute', undefined, c.nearest(GOAL.at)?.position], [2.6, 'cheer']], t);
    else leave(c, g, [[-1190, 21.4, -24], [-1166, 20.2, -12], [-1132, 19.8, -4], [-1096, 19, 10]], t < 9 ? 1.6 : 3.4);
    return;
  }
  // In front of it, and coming on. Round it is another matter: nobody has said anything about round it.
  const who = c.players.find((p) => { if (p.health <= 0 || p.vehicle !== null) return false; const dx = p.position[0] - GOAL.at[0], dz = p.position[2] - GOAL.at[2], right = dx * Math.cos(GOAL.yaw) - dz * Math.sin(GOAL.yaw), front = -(dx * Math.sin(GOAL.yaw) + dz * Math.cos(GOAL.yaw)); return front > -0.4 && front < 7.5 && Math.abs(right) < GOAL.half + 0.7; });
  if (who) {
    cue(c, 'life/goal/halt', 12);
    n['life/goal/close'] = flat(who.position, position(c, i)) < 1.7 && !c.work('life/goal') ? (n['life/goal/close'] ?? 0) + 1 : 0;
    if (n['life/goal/close'] > 75) { end(c, id); rise(c, g); return; }
    play(c, g, 0, [[0, 'shout', GOAL.at, who.position], [1.6, 'salute', undefined, who.position]], since(c, 'at/life/goal/halt') % 6, 2.6);
    return;
  }
  const [t, k] = round(c, id, GOAL.round, 5);
  once(c, id, k, t, 15, 'life/goal/knock');
  play(c, g, 0, [[0, 'salute', GOAL.at, ahead], [12, 'work', goal(-GOAL.half + 0.35, -0.1), goal(-GOAL.half, 0)], [17, 'salute', undefined, ahead], [20, 'work', goal(GOAL.half - 0.35, -0.1), goal(GOAL.half, 0)], [25, 'stand', goal(0.4, 1), goal(0, 3)], [28, 'work', undefined, goal(0, 3)], [33, 'stand', GOAL.at, ahead]], t);
}

// ---- What index.ts takes from here
const up = ([x, y, z]: Vec3, h: number): Vec3 => [x, y + h, z];
export const lifeProps: NonNullable<Mission['props']> = [
  { id: 'life/broom', at: up(hall(-5.3, 1.2), 1), via: 'use', radius: 1.9, work: 3, actions: [] },
  { id: 'life/tread', at: beside(TREAD.at, TREAD.yaw, -0.3, 0.3, 1), via: 'use', radius: 2.4, work: 0.7, actions: [] },
  { id: 'life/mare', at: up(onLap(0, MARE.r), 1), via: 'use', radius: 2.2, work: 7, actions: [] },
  { id: 'life/goal', at: up(GOAL.at, 1), via: 'use', radius: 1.9, work: 1.5, actions: [] },
];
/** A noise is nothing to somebody who has something to do. Without this the engine walks him back to where he heard it. */
function deaf(c: C) {
  const { s } = host(c);
  for (let n = s.lures.length - 1; n >= 0; n--) if (s.army.steady[s.lures[n].slot] >= FOREVER) s.lures.splice(n, 1);
}
export function life(c: C) {
  deaf(c);
  for (const tick of [broom, treadmill, colic, keeper]) tick(c);
}
