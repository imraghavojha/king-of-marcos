import type { Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { gestures } from '../../../src/sim/gesture.ts';
import { lure } from '../../../src/sim/lure.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, reach, since } from '../06-home-court/host.ts';
import { cast, dismiss, doing, engage, hurt, leave, one, play, rise, seen, tell, towards, type Step } from '../10-epiphany/cast.ts';
import { hall } from './places.ts';
import { apart } from './reins.ts';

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
export const horse = (c: C, tag: string) => c.vehicle(tag) as Horse | undefined;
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
export function lead(c: C, v: Horse, to: Vec3, pace: number, looks?: Vec3) {
  const [x, y, z] = v.position, d = Math.hypot(to[0] - x, to[2] - z);
  if (d < 0.15) { put(c, v, [x, y, z], looks ? Math.atan2(x - looks[0], z - looks[2]) : v.yaw, 0); return true; }
  const k = Math.min(1, pace / 30 / d);
  put(c, v, [x + (to[0] - x) * k, y, z + (to[2] - z) * k], Math.atan2(x - to[0], z - to[2]), pace);
  return false;
}
export function release(v: Horse | undefined) { if (!v || v.held === undefined) return; delete v.held; v.speed = 0; v.velocity = [0, 0, 0]; }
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

// Two of the grooms have brought the spare horses in. Along the edge
// of each floor the way is level, clear of the gates and the later ride.
const rail = (along: number, inset: number, y: number): Vec3 => [-1125.967 - 0.701 * along - 0.713 * inset, y, 42.478 + 0.713 * along - 0.701 * inset];
export const TIES = [
  { tag: 'mare', at: rail(-3.2, -12.5, 21.09), to: rail(6.2, -12.5, 21.09), side: -1 },
  { tag: 'grey', at: rail(3.35, -1.3, 20.19), to: rail(10.85, -1.3, 20.19), side: 1 },
].map(({ tag, at, to, side }) => {
  const yaw = Math.atan2(at[0] - to[0], at[2] - to[2]);
  return { tag, at, to, yaw, groom: beside(at, yaw, side * 1.05, -1.18), key: 'life/tie/' + tag };
});
export function ties(c: C) {
  for (const { tag, at, to, yaw, groom, key } of TIES) {
    const v = horse(c, tag);
    if (!v || c.counters[key + '/free'] !== undefined) continue;
    const id = 'tie/' + tag;
    const waiting = c.id === 'stable' || c.id === 'ready';
    if (waiting) enlist(c, id, [['levy', groom, at]]);
    else if (c.counters[key + '/in'] === undefined) continue;
    const [i] = cast(c, key);
    if (!over(c, id) && (i === undefined || v.health <= 0 || hurt(c, key) || scared(c, id) ||
        bang(c, at, 10) || !waiting)) {
      // Somebody who skipped the stampede never saw the ropes break.
      // Release the horses without playing a stable cue at the house.
      if (waiting || c.id === 'stampede') end(c, id);
      else mark(c, key + '/over');
      if (i !== undefined) { host(c).s.army.steady[i] = 0; pose(host(c), i, 'flee'); }
    }
    if (!over(c, id)) {
      put(c, v, at, yaw, 0);
      doing(c, i, 'work', at);
      continue;
    }
    const t = since(c, key + '/over'), d = flat(v.position, to);
    const pace = Math.min(6.4, 8 * t, Math.sqrt(14 * d));
    const blocked = c.players.some(p => p.health > 0 && Math.abs(p.position[1] - at[1]) < 1.8 && flat(p.position, beside(v.position, yaw, 0, -1.6)) < 1);
    if (v.health <= 0 || v.occupants.length || blocked || lead(c, v, to, pace)) {
      release(v);
      mark(c, key + '/free');
    }
  }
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
  // The lobby is the way of the ride, 2 m to each side. By then the hall is empty.
  if (after(c, 'stampede')) { if (n['life/broom/in'] !== undefined) dismiss(c, g); return; }
  if (c.id === 'stampede' && n['life/broom/in'] === undefined) return;
  // In the opening the picture has him (15.ts). From then on he is a man like the others, on the same spot.
  if (c.id === 'stable' && c.elapsed < 16) return;
  enlist(c, id, [['levy', spotOn(4), LINE[1]]]);
  // Whoever has gone home counts as fallen to the engine, so nobody asks after him from here on.
  const home = c.used('life/broom');
  if (n['herd/hush'] !== undefined && !home || !home && (hurt(c, g) || scared(c, id))) end(c, id);
  // Nobody is ever that quick without a broom in his hand.
  if (over(c, id)) { leave(c, g, [hall(-7.5, 11), hall(-16, 13), [-1123.7, 21.1, 90.4]], 4.8); return; }
  if (home) { homeward(c, g); return; }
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
  aside(c);
  const t = sweeps(since(c, 'life/broom/from')), steps: Step[] = Array.from({ length: BROOM.stations + 1 }, (_, k): Step => [k * BROOM.each, 'work', spotOn(k), LINE[1]]);
  play(c, g, 0, [...steps, [24, 'stand', hall(-4.6, 2.6), LINE[0]], [29, 'point', hall(-6.2, -2.6), BROOM.mare], [33, 'work', undefined, BROOM.mare], [38, 'stand', hall(-9.6, 2.3), LINE[1]], [44, 'stand', spotOn(0), LINE[1]]], t, 1.5);
}
/** The other grooms stand anywhere. Not on his line. */
function aside(c: C) {
  const { s } = host(c), v = s.army.view, [nx, nz] = [LINE[1][2] - LINE[0][2], LINE[0][0] - LINE[1][0]].map((d) => d / Math.hypot(LINE[1][0] - LINE[0][0], LINE[1][2] - LINE[0][2]));
  for (const i of cast(c, 'grooms')) {
    if (Math.abs(v.y[i] - LINE[0][1]) > 1 || off([v.x[i], 0, v.z[i]]) > 1) continue;
    const side = (v.x[i] - LINE[0][0]) * nx + (v.z[i] - LINE[0][2]) * nz < 0 ? -0.03 : 0.03;
    [v.x[i], v.z[i]] = [v.x[i] + nx * side, v.z[i] + nz * side];
  }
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
  if (after(c, 'stampede')) { if (n['life/tread/in'] !== undefined) dismiss(c, g); return; }
  if (c.id === 'stampede' && n['life/tread/in'] === undefined) return;
  enlist(c, id, [['penitent', TREAD.scribe], ['levy', TREAD.scribe, TREAD.at]]);
  const h = host(c), a = h.s.army, v = a.view, [pilgrim, scribe] = members(c, g), up = (i?: number) => i !== undefined && a.hp[i] > 0 && v.pose[i] > 0, ahead = beside(TREAD.at, TREAD.yaw, 0, -30);
  if (!over(c, id) && since(c, 'life/tread/rome') < 13 && (hurt(c, g) || bang(c, TREAD.at, 17) || n['herd/go'] !== undefined || scared(c, id))) { end(c, id); if (up(pilgrim)) foot(c, pilgrim, TREAD.scribe); }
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
    const [x, y, z] = TREAD.at;
    [v.x[pilgrim], v.y[pilgrim], v.z[pilgrim]] = [x, h.world.groundHeight(x, z, y + 0.1), z];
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
  const late = after(c, 'duel');
  if (!late && (hurt(c, g) || scared(c, 'groom'))) end(c, 'groom');
  if (over(c, 'groom') || late) leave(c, g, [[-1166, 16.6, 104], [-1186, 16.8, 103]], 4);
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
  if (!c.used('life/goal') && hurt(c, g)) { end(c, id); rise(c, g); return; }
  const [i] = cast(c, g), ahead = goal(0, -30);
  if (i === undefined) return;
  if (scared(c, id)) { if (!c.used('life/goal')) end(c, id); return; }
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

// ---- 5. Blanco, top floor. Three who snore, and a fourth who has not slept for two nights.
export const BEDS = {
  /** On the upper bunks of three beds. The fourth bed is his. */
  sleep: [[-1231.59, 30.94, 219.42], [-1232.33, 30.94, 220.12], [-1235.1, 30.94, 222.72]] as Vec3[], lies: 0.75,
  /** Where he stands at the foot of each of them. */
  foot: [[-1230.7, 29.39, 220.4], [-1231.4, 29.39, 221.1], [-1234, 29.39, 223.9]] as Vec3[],
  rest: [-1232.7, 29.39, 223] as Vec3, boots: [-1235.66, 29.39, 217.27] as Vec3, round: 40,
};
const TOP: Vec3[] = [[-1231.5, 29.39, 224.6], [-1227.6, 29.39, 226.6]];
function beds(c: C) {
  const id = 'beds', g = 'life/beds', n = c.counters, h = host(c), a = h.s.army, v = a.view;
  if (!from(c, 'duel') || c.id === 'last') return;
  enlist(c, id, [['levy', BEDS.rest, BEDS.sleep[1]], ['knight', BEDS.sleep[0]], ['levy', BEDS.sleep[1]], ['levy', BEDS.sleep[2]]]);
  const [awake, ...sleepers] = members(c, g), up = (i?: number) => i !== undefined && a.hp[i] > 0 && v.pose[i] > 0;
  if (!over(c, id) && (hurt(c, g) || scared(c, id) || bang(c, BEDS.sleep[1], 11))) { n['life/beds/tied'] = c.used('life/beds') ? 1 : 0; end(c, id); }
  if (over(c, id)) {
    const t = since(c, 'life/beds/over'), tied = n['life/beds/tied'] === 1;
    // He has been waiting for a reason to get up. The others need a moment, and their boots.
    if (up(awake)) rise(c, g, awake);
    sleepers.forEach((i, k) => {
      if (!up(i)) return;
      const s = t - 1.2 - k * 0.8;
      if (s < 0) { asleep(c, i, k); return; }
      if (mark(c, 'life/beds/down' + k)) foot(c, i, BEDS.foot[k]);
      if (!tied) { if (s < 1.1) { v.pose[i] = 8; v.anim[i] = anim.getUp; v.phase[i] = Math.min(0.99, s / 1.1); } else rise(c, g, i); return; }
      // Two pairs of boots, one lace. They find out one after the other, and then again.
      const u = (s + k) % 3.4;
      if (s > 15) { leaveOne(c, i, k, TOP); return; }
      v.pose[i] = 8;
      v.anim[i] = u < 1 ? anim.walk : u < 2.3 ? anim.knockdown : anim.getUp;
      v.phase[i] = u < 1 ? (v.phase[i] + 0.04) % 1 : Math.min(0.99, u < 2.3 ? (u - 1) / 0.8 : (u - 2.3) / 1.1);
    });
    if (tied && t > 2.2) tell(c, 'life/beds/laces');
    return;
  }
  sleepers.forEach((i, k) => asleep(c, i, k));
  if (!up(awake)) return;
  const guest = seen(c, position(c, awake), 5);
  if (guest) cue(c, 'life/beds/please', 14);
  // It is all he asks for. It took him since midnight.
  if (since(c, 'at/life/beds/please') >= 0 && since(c, 'at/life/beds/please') < 4) { play(c, g, 0, [[0, 'pray', undefined, guest?.position]], 0); return; }
  const [t, k] = round(c, id, BEDS.round, 6);
  [4, 13, 22].forEach((at, j) => once(c, id, k, t, at, 'life/beds/snore' + j));
  play(c, g, 0, [[0, 'sit', BEDS.rest, BEDS.sleep[1]], [4, 'stand', BEDS.foot[0], BEDS.sleep[0]], [8, 'work'], [13, 'stand', BEDS.foot[1], BEDS.sleep[1]], [16, 'work'], [22, 'stand', BEDS.foot[2], BEDS.sleep[2]], [26, 'work'], [31, 'pray', BEDS.rest, BEDS.sleep[1]]], t, 1.1);
}
function asleep(c: C, i: number, k: number) {
  const v = host(c).s.army.view;
  if (!v.pose[i] || host(c).s.army.hp[i] <= 0) return;
  [v.x[i], v.y[i], v.z[i]] = BEDS.sleep[k];
  [v.yaw[i], v.pose[i], v.anim[i], v.phase[i]] = [BEDS.lies, 8, anim.knockdown, 0.99];
}
/** One of a group goes his way alone. */
function leaveOne(c: C, i: number, k: number, way: readonly Vec3[]) {
  const key = `life/one/${host(c).s.army.view.id[i]}`, leg = c.counters[key] ?? 0;
  if (leg >= way.length) { if (reach(c, way[way.length - 1]) > 14 || k >= 0 && since(c, 'life/beds/over') > 40) host(c).runtime.retire(host(c).s.army.view.id[i]); else doing(c, i, 'duck'); return; }
  if (towards(c, i, way[leg], 2.2 - k * 0.2)) c.counters[key] = leg + 1;
}

// ---- 6. Blanco, garden floor. Two who live here. They were in the shower when the army moved in, each in the wrong room.
export const WALL = { one: [-1322.5, 20.81, 236.2] as Vec3, two: [-1324.6, 20.81, 235.4] as Vec3, way: [[-1320.1, 20.8, 236.3], [-1319.9, 20.8, 235.9], [-1319.6, 20.8, 235.2], [-1323.3, 20.8, 232.6], [-1324.2, 20.8, 232.7], [-1325.2, 20.8, 235.6]] as Vec3[], round: 34 };
function students(c: C) {
  if (!from(c, 'duel') || c.id === 'last') return;
  if (mark(c, 'life/wall/in')) { c.act({ person: 'life/one', kind: 'student', at: WALL.one }); c.act({ person: 'life/two', kind: 'student', at: WALL.two }); }
  const n = c.counters, one = c.person('life/one');
  if (!one) return;
  if (c.used('life/wall')) {
    // That was not her knock, and it was not one of theirs either. It is the first good news for nine days.
    tell(c, 'life/wall/clear');
    const t = since(c, 'life/wall/clear'), leg = n['life/wall/leg'] ?? 0;
    if (t < 1.6) return;
    if (leg < WALL.way.length - 1) { if (walk(c, 'life/one', WALL.way[leg], 2.6)) n['life/wall/leg'] = leg + 1; return; }
    if (!walk(c, 'life/one', beside(WALL.two, 0.9, 0.55, 0.2), 1.6)) return;
    if (mark(c, 'life/wall/met')) { c.act({ signal: 'life/wall/met' }); c.act({ reward: 'heal', at: [-1324.9, 20.95, 236.9] }); }
    return;
  }
  // A shot in the corridor: nobody lives here.
  if (bang(c, WALL.one, 22)) { if (!(since(c, 'at/life/wall/hush') >= 0 && since(c, 'at/life/wall/hush') < 12)) cue(c, 'life/wall/hush', 0); n['at/life/wall/hush'] = c.tick; }
  if (since(c, 'at/life/wall/hush') >= 0 && since(c, 'at/life/wall/hush') < 14) { delete n['life/wall/from']; return; }
  const [t, k] = round(c, 'wall', WALL.round);
  // Two short, one long. Then the other one.
  once(c, 'wall', k, t, 4, 'life/wall/knock');
  once(c, 'wall', k, t, 9, 'life/wall/answer');
  once(c, 'wall', k, t, 20, 'life/wall/count');
}

// ---- 7. Blanco, garden floor. He broke his leg under his horse, and has himself put where he can see her.
export const PANE = { cot: [-1251.8, 21.36, 252.47] as Vec3, looks: -2.39, side: [-1253.5, 20.81, 251.4] as Vec3, from: [-1243, 18, 255] as Vec3, under: [-1248.6, 18, 260.4] as Vec3, tag: 'life/charger', round: 40 };
function pane(c: C) {
  const id = 'pane', g = 'life/pane', h = 'life/bridle', n = c.counters, a = host(c).s.army, v = a.view;
  if (!from(c, 'duel') || c.id === 'last') return;
  if (n['life/pane/in'] === undefined) {
    c.act({ vehicle: 'horse', at: PANE.from, yaw: 0, tag: PANE.tag });
    c.act(one(h, 'levy', by(PANE.from, 0.9, 0.6)));
    settle(c, h);
    enlist(c, id, [['knight', PANE.cot]]);
  }
  const m = horse(c, PANE.tag), [he] = members(c, g), lives = he !== undefined && a.hp[he] > 0 && v.pose[he] > 0;
  if (!m) return;
  if (!over(c, id) && (hurt(c, g) || hurt(c, h) || scared(c, 'bridle') || bang(c, m.position, 14) || bang(c, PANE.cot, 9) || m.health <= 0)) end(c, id);
  const lies = (does: number, phase?: number) => {
    if (!lives) return;
    [v.x[he], v.y[he], v.z[he]] = PANE.cot;
    [v.yaw[he], v.pose[he], v.anim[he]] = [PANE.looks, does === anim.idle ? 1 : 8, does];
    v.phase[he] = phase ?? (v.phase[he] + 0.02) % 1;
  };
  if (over(c, id)) {
    // He cannot get up. He can shout, and the one he shouts at is not the one with the gun.
    const t = since(c, 'life/pane/over');
    lies(m.health <= 0 ? anim.cower : t < 6 ? anim.shout : anim.idle);
    leave(c, h, [by(PANE.from, 4, -5), [-1230, 18.6, 243]], 4.4);
    release(m);
    return;
  }
  if (c.used('life/pane')) {
    if (mark(c, 'life/pane/given')) c.act({ signal: 'life/pane/given' });
    const t = since(c, 'life/pane/given');
    // A mug of water. For that he lends you the only thing he has.
    lies(t < 2.5 ? anim.point : t < 9 ? anim.cheer : anim.idle);
    if (m.held !== undefined) {
      if (!lead(c, m, PANE.under, 1.6, PANE.cot)) { play(c, h, 0, [[0, 'stand', beside(m.position, m.yaw, 0.95, -0.4)]], 0, 2.2); return; }
      release(m);
      c.act({ signal: 'life/pane/yours' });
    }
    play(c, h, 0, [[0, 'salute', by(PANE.under, 1.6, 1.8), PANE.cot]], 0);
    return;
  }
  const [t, k] = round(c, id, PANE.round, 26), back = t >= 24, here = back ? PANE.from : PANE.under;
  const there = t < 1 || t >= 24 && t < 25 ? false : lead(c, m, here, 1.15, back ? PANE.under : PANE.cot);
  play(c, h, 0, there ? [[0, back ? 'stand' : 'salute', undefined, back ? PANE.under : PANE.cot]] : [[0, 'stand', beside(m.position, m.yaw, 0.95, -0.4)]], 0, 1.9);
  // There she is.
  const sees = !back && t > 7;
  if (sees) once(c, id, k, t, 9, 'life/pane/sees');
  lies(sees && t > 9 && t < 14 ? anim.cheer : anim.idle);
}

// ---- 8. Blanco, laundry. The banner on the roof is a new one. This is what became of the old one.
export const WASH = { sews: [-1262.69, 17.95, 265.08] as Vec3, bench: [-1262.82, 18.83, 263.69] as Vec3, dryer: [-1260.97, 17.95, 261.67] as Vec3, out: [[-1261.5, 17.95, 265], [-1260.9, 17.95, 264.3], [-1261.4, 17.95, 262.8]] as Vec3[], round: 44 };
const CELLAR: Vec3[] = [[-1266.6, 18, 268.7], [-1267.2, 18, 269], [-1271.7, 18, 262.1], [-1284, 18, 262]];
function laundry(c: C) {
  const id = 'wash', g = 'life/wash', at = WASH.sews;
  if (!from(c, 'duel') || c.id === 'last') return;
  enlist(c, id, [['engineer', at, WASH.bench]]);
  if (!over(c, id) && !c.counters['life/wash/tore'] && (hurt(c, g) || scared(c, id) || bang(c, at, 14))) end(c, id);
  if (over(c, id)) {
    const t = since(c, 'life/wash/over');
    if (t < 3) play(c, g, 0, [[0, 'duck', undefined, WASH.bench]], t); else leave(c, g, CELLAR, 4);
    return;
  }
  if (c.used('life/wash')) {
    // Two can pull harder than one. So they pull, and then each of them has half a banner.
    if (mark(c, 'life/wash/tore')) { c.act({ signal: 'life/wash/tore' }); c.act({ reward: 'ammo', at: by(WASH.sews, -1.2, 0.4, 0.05) }); }
    const t = since(c, 'life/wash/tore');
    if (t < 7) play(c, g, 0, [[0, 'duck', undefined, WASH.bench], [2, 'stand', undefined, c.nearest(at)?.position], [4, 'cheer'], [6, 'salute']], t); else leave(c, g, CELLAR, 1.7);
    return;
  }
  const [t, k] = round(c, id, WASH.round, 9), guest = seen(c, at, 4.5);
  once(c, id, k, t, 26, 'life/wash/holds');
  if (guest) cue(c, 'life/wash/dryer', 16);
  // It was not his fault. It was that thing there.
  if (guest && since(c, 'at/life/wash/dryer') < 4) { play(c, g, 0, [[0, 'point', at, WASH.dryer]], 0); return; }
  play(c, g, 0, [[0, 'work', at, WASH.bench], [17, 'stand', WASH.out[0], WASH.dryer], [18, 'stand', WASH.out[1], WASH.dryer], [19, 'work', WASH.out[2], WASH.dryer], [22, 'carry', WASH.out[1], WASH.dryer], [23.6, 'carry', WASH.out[0], WASH.dryer], [24.4, 'carry', at, WASH.bench], [33, 'pray', undefined, WASH.bench], [37, 'work']], t, 1.3);
}

// ---- 9. The road up. A helmet on a stake, and a horse that does not leave it.
export const WAITS = { stake: [-1356, 23.74, -10] as Vec3, tag: 'life/waits', runs: [-1364, 23, -30] as Vec3, round: 48 };
function waits(c: C) {
  const n = c.counters;
  if (!from(c, 'duel')) return;
  const [x, y, z] = WAITS.stake, own = by(WAITS.stake, 1.7, 0.6);
  if (mark(c, 'life/waits/in')) c.act({ vehicle: 'horse', at: own, yaw: 1.2, tag: WAITS.tag });
  const m = horse(c, WAITS.tag), prop = c.prop('life/waits');
  if (!m || !prop) return;
  if (m.health <= 0) { if (mark(c, 'life/waits/dead')) { c.act({ signal: 'life/waits/dead' }); prop.active = false; } return; }
  if (c.used('life/waits')) {
    // The helmet comes along. After that she goes wherever you go.
    if (mark(c, 'life/waits/taken')) c.act({ signal: 'life/waits/taken' });
    release(m);
    return;
  }
  if (bang(c, m.position, 26)) { if (!(since(c, 'at/life/waits/runs') >= 0 && since(c, 'at/life/waits/runs') < 14)) cue(c, 'life/waits/runs', 0); n['at/life/waits/runs'] = c.tick; }
  const scare = since(c, 'at/life/waits/runs');
  if (scare >= 0 && scare < 14) { lead(c, m, WAITS.runs, 6.5, WAITS.stake); return; }
  const guest = seen(c, WAITS.stake, 9), [t, k] = round(c, 'waits', WAITS.round);
  once(c, 'waits', k, t, 22, 'life/waits/calls');
  // Round to the other side of it, and she looks down to the field from there too.
  const side: Vec3 = [x - 1.5, y, z + 1.4], over: Vec3 = [x + 0.4, y, z + 2.4], goal = guest ? null : t < 24 ? own : t < 27 ? over : t < 45 ? side : over;
  if (goal) lead(c, m, goal, 0.9, t < 24 ? [-1242, y, 10] : [-1290, y, -28]);
  else lead(c, m, m.position as Vec3, 0.9, guest!.position);
}

// ---- 10. Below the ridge. Somebody asks Old Main something with a lantern, five times. Old Main answers twice.
export const LAMP = { at: [-1388.3, 27.4, -114.5] as Vec3, stand: [-1387.4, 27.4, -114.6] as Vec3, far: [-23.5, 19.9, 1] as Vec3, round: 24, beats: [0, 0.7, 1, 1.35, 2], reply: [3.1, 3.8] };
const AWAY: Vec3[] = [[-1398, 27.2, -110], [-1408, 27.2, -120], [-1424, 27, -140]];
function lantern(c: C) {
  const id = 'lamp', g = 'life/lamp', n = c.counters;
  if (!from(c, 'officers')) return;
  if (c.id === 'last' && n['life/lamp/in'] === undefined) return;
  enlist(c, id, [['levy', LAMP.at, LAMP.stand]]);
  if (!over(c, id) && !c.used('life/lamp') && (hurt(c, g) || scared(c, id) || bang(c, LAMP.at, 20))) end(c, id);
  if (over(c, id)) {
    leave(c, g, AWAY, 4.4);
    // Nobody is there any more to ask. It answers all the same.
    if (since(c, 'life/lamp/over') > 9) tell(c, 'life/lamp/still');
    return;
  }
  if (c.used('life/lamp')) {
    if (mark(c, 'life/lamp/yours')) c.act({ signal: 'life/lamp/yours' });
    const t = since(c, 'life/lamp/yours');
    // To him it has always said two. To you it says all five.
    if (t < 9) play(c, g, 0, [[0, 'stand', undefined, LAMP.far], [6, 'duck']], t); else leave(c, g, AWAY, 2);
    return;
  }
  const [t, k] = round(c, id, LAMP.round, 20);
  if (t < 3) once(c, id, k, t, 0, 'life/lamp/asks');
  play(c, g, 0, [[0, 'work', LAMP.at, LAMP.far], [2.6, 'stand', undefined, LAMP.far], [5, 'talk', undefined, LAMP.far], [16, 'kneel', undefined, LAMP.stand]], t);
}

// ---- What index.ts takes from here
const up = ([x, y, z]: Vec3, h: number): Vec3 => [x, y + h, z];
export const lifeProps: NonNullable<Mission['props']> = [
  { id: 'life/broom', says: 'Sweep with him', at: up(hall(-5.3, 1.2), 1), via: 'use', radius: 1.9, work: 3, actions: [] },
  { id: 'life/tread', says: 'Stop the belt', at: beside(TREAD.at, TREAD.yaw, -0.3, 0.3, 1), via: 'use', radius: 2.4, work: 0.7, actions: [] },
  { id: 'life/mare', says: 'Walk the mare', at: up(onLap(0, MARE.r), 1), via: 'use', radius: 2.2, work: 7, actions: [] },
  { id: 'life/goal', says: 'Relieve him', at: up(GOAL.at, 1), via: 'use', radius: 1.9, work: 1.5, actions: [] },
  { id: 'life/beds', says: 'Tie the laces', at: up(BEDS.boots, 0.6), via: 'use', radius: 1.9, work: 2.5, actions: [] },
  { id: 'life/wall', says: 'Knock on the wall', at: up(WALL.one, 1), via: 'use', radius: 1.7, work: 1.2, actions: [] },
  { id: 'life/pane', says: 'Give him water', at: up(PANE.cot, 0.6), via: 'use', radius: 2.8, work: 2, actions: [] },
  { id: 'life/wash', says: 'Pull with him', at: up(WASH.bench, 0.2), via: 'use', radius: 2, work: 2.5, actions: [] },
  { id: 'life/waits', says: 'Take the helmet', at: up(WAITS.stake, 1), via: 'use', radius: 1.6, work: 2, actions: [] },
  { id: 'life/lamp', says: 'Send the signal', at: up(LAMP.stand, 1), via: 'use', radius: 1.8, work: 2, actions: [] },
];
/** A noise is nothing to somebody who has something to do. Without this the engine walks him back to where he heard it. */
function deaf(c: C) {
  const { s } = host(c);
  for (let n = s.lures.length - 1; n >= 0; n--) if (s.army.steady[s.lures[n].slot] >= FOREVER) s.lures.splice(n, 1);
}
export function life(c: C) {
  // Whoever prays or sleeps gets up again only if the engine is asked in every tick.
  gestures(c);
  deaf(c);
  for (const tick of [ties, broom, treadmill, colic, keeper, beds, students, pane, laundry, waits, lantern, apart]) tick(c);
}
