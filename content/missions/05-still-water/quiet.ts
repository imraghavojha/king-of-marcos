import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { eachSoldier, host, mark, since } from '../06-home-court/host.ts';
import { pressed, squad } from '../06-home-court/small.ts';
import { WITS } from '../../../src/sim/wits.ts';
import { BELLS, COAT, LAKE, areas, bearing, hall, start } from './places.ts';
import { hidden } from '../../../src/sim/director.ts';
import { founder, pull } from './pulled.ts';
import { say, still as silence, told } from './talk.ts';

// The lake: who hears what, the three bells, the boat that searches, and the one under the water.
//
// One rule carries all of it, and it is the same for everybody on this lake: what makes a noise is found. At first the
// Lantern Brothers come to a noise. Later something else does, and it does not ask whose noise it was.
type C = MissionContext;
type Boat = NonNullable<ReturnType<C['vehicle']>>;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const n = (c: C) => Math.min(4, Math.max(1, c.players.length)) - 1;
const up = (c: C) => c.players.filter((p) => p.health > 0);
const cue = (c: C, signal: string) => c.act({ signal });
const floats = (c: C, tag: string) => { const v = c.vehicle(tag); return v && v.health > 0 && v.held === undefined ? v : undefined; };
const taken = (c: C, v: Boat) => up(c).some((p) => p.vehicle === v.id || p.deck === v.id);
/** Deep enough for a hull, or for something with a back. */
const wet = (c: C, x: number, z: number) => { const w = host(c).world; return w.waterHeight(x, z) - w.ground!.terrainHeight(x, z) > 1.6; };

/** A boat somebody could climb into from here. */
export const boatNear = (c: C, at: Vec3) => host(c).s.vehicles.some((v) => v.health > 0 && v.held === undefined && flat(v.position, at) < 6);

// ---- The fog
const WAY: Vec3[] = [start, hall(0, 0, 0), ...BELLS, areas.spring.center, areas.round.center, areas.bend.center, areas.bank.center];
/** Call a wanderer back without taking control of their feet or view. */
export function lost(c: C) {
  if (c.big !== '' || c.tick % 15) return;
  if (!up(c).some((p) => p.vehicle === null && WAY.every((w) => flat(w, p.position) >= 140))) return;
  if (mark(c, 'fog/been')) cue(c, 'fog/back');
  say(c, 'back', { fresh: 8 });
}

// ---- Noise
/** Faster than this and the motor is louder than the lake. */
export const WALK = 3.4;
/** With a wet coat over the motor. */
const MUFFLED = 5.3;
/** Glass breaks where it is thrown, and that is not where they are. */
function glass(c: C): { at: Vec3; loud: number } | null {
  const k = c.counters, m = c.projectiles.find((q) => q.kind === 'bottle');
  if (m) { k['glass/x'] = m.position[0]; k['glass/z'] = m.position[2]; k['glass/at'] = c.tick; }
  const t = since(c, 'glass/at');
  return t > 0 && t < 2.6 ? { at: [k['glass/x'], LAKE, k['glass/z']], loud: 2 } : null;
}
/** Where somebody makes a noise at this moment, and how much of one: 1 a motor, 3 a shot, a bell. */
export function noise(c: C): { at: Vec3; loud: number; bell?: boolean } | null {
  for (let i = 0; i < 3; i++) { const t = since(c, 'rang/' + i); if (t >= 0 && t < 9 && c.counters['rang/' + i] !== c.counters['watch/answer']) return { at: BELLS[i], loud: 2, bell: true }; }
  const fourth = since(c, 'rang/coat'), broken = glass(c);
  if (fourth >= 0 && fourth < 9) return { at: COAT, loud: 2, bell: true };
  if (broken) return broken;
  const loud = c.counters['coat/have'] === undefined ? WALK : MUFFLED;
  if (c.noise > 34) for (const p of up(c)) if (c.posture(p.id) === 'fire' || c.posture(p.id) === 'melee') return { at: p.position, loud: 3 };
  for (const v of host(c).s.vehicles) if (v.health > 0 && Math.abs(v.speed) > loud && taken(c, v)) return { at: v.position, loud: 1 };
  return null;
}

// ---- Bells
const RING = 7;
export const silent = (c: C, i: number) => c.counters['still/' + i] !== undefined;
export const allSilent = (c: C) => BELLS.every((_, i) => silent(c, i)) && !asked(c);
/** Off the headland, with open water to every bell, the slip and the spring. */
export const HEAD: Vec3 = [688, LAKE, -426];
/** Where the arrow points on the water. In the fog nobody sees the headland, and straight on over it one runs aground. */
export function byWater(c: C, to: Vec3): Vec3 {
  const k = c.counters, p = up(c)[0];
  if (p && (c.tick % 15 === 0 || k['way/round'] === undefined)) {
    const [x, , z] = p.position, dx = to[0] - x, dz = to[2] - z, d = Math.hypot(dx, dz), { world } = host(c);
    let land = false;
    if (p.vehicle !== null || p.swimming) for (let q = 6; q < d - 3 && !land; q += 3) land = world.groundHeight(x + (dx * q) / d, z + (dz * q) / d, LAKE + 6) > LAKE - 0.6;
    k['way/round'] = land && flat(p.position, HEAD) > 9 ? 1 : 0;
  }
  return k['way/round'] ? HEAD : to;
}
/** The nearest one that still rings. */
export function nextBell(c: C): Vec3 | null {
  const p = up(c)[0], still = asked(c);
  let best: Vec3 | null = null;
  BELLS.forEach((b, i) => { if (silent(c, i) === still && (!best || (p && flat(p.position, b) < flat(p.position, best)))) best = b; });
  return best;
}
/** Who rings: one alone, more for a crew. They have their backs to where the crew comes from. */
const RINGERS: UnitId[][] = [['lantern'], ['lantern', 'lantern'], ['lantern', 'lantern', 'crossbowman'], ['lantern', 'crossbowman', 'lantern', 'netter']];
const WATCH: UnitId[][] = [['lantern', 'crossbowman'], ['lantern', 'crossbowman', 'lantern'], ['lantern', 'crossbowman', 'crossbowman', 'lantern'], ['lantern', 'crossbowman', 'netter', 'crossbowman', 'lantern']];
/** A boat with men in it. */
/** Of these places the first that nobody can see, or else the one furthest from everybody. A boat does not come out of nothing. */
export function unseen(c: C, places: readonly Vec3[]): Vec3 {
  const off = (at: Vec3) => Math.min(...up(c).map((p) => flat(p.position, at)));
  return places.find(([x, y, z]) => hidden(host(c), x, y + 0.45, z)) ?? places.reduce((a, b) => (off(b) > off(a) ? b : a));
}
export function launch(c: C, tag: string, at: Vec3, yaw: number, units: UnitId[], pose: 'work' | 'guard' = 'guard') {
  c.act({ vehicle: 'glassBoat', tag, at, yaw });
  units.forEach((unit, i) => {
    // Stand on the boards between the rails, clear of the helm and posts.
    const along = 1.25 - i * 1.15, side = i % 2 ? 0.36 : -0.36;
    const x = at[0] - Math.sin(yaw) * along + Math.cos(yaw) * side, z = at[2] - Math.cos(yaw) * along - Math.sin(yaw) * side;
    c.act({ spawn: { unit, at: [x, at[1] + 0.45, z], deck: tag, group: tag, pose, fixed: true, yaw, wakes: 'seen', contingent: 'lantern' } });
  });
}
const LOOP: Vec3[] = [[765, LAKE, -462], [728, LAKE, -446], [690, LAKE, -412], [655, LAKE, -395], [676, LAKE, -396], [716, LAKE, -430], [752, LAKE, -448]];
/** Open water off the wreck, some fifteen metres from where their own boat lies. */
const WRECK: Vec3 = [856, LAKE, -512];
/** What lies on the lake when they come out of the wreck. A shot at the car park has already called half of them ashore. */
export function people(c: C) {
  if (!mark(c, 'lake/people')) return;
  const fewer = c.counters['shore/alarm'] !== undefined;
  // Moor alongside the drum. A bow pointed at the bell used to start
  // inside it, leaving neither boat nor ringer room to turn.
  BELLS.forEach(([x, y, z], i) => {
    const yaw = bearing + [0.2, -0.3, 0.1][i], off = outline.glassBoat.wide + 1.35;
    launch(c, 'bell' + i, [x - Math.cos(yaw) * off, y, z + Math.sin(yaw) * off], yaw, RINGERS[fewer ? 0 : n(c)], 'work');
  });
  // A house has just fallen into their lake. The nearer one comes to see, and whoever gets out of the wreck meets the rule before he knows it.
  const from = unseen(c, [[806, LAKE, -486], [797, LAKE, -480], [788, LAKE, -474]]);
  launch(c, 'watch', from, Math.atan2(from[0] - WRECK[0], from[2] - WRECK[2]), WATCH[fewer ? 0 : n(c)]);
  send(c, 'watch', WRECK);
  mark(c, 'seeks/first');
  // The other half of the lake has one of its own.
  if (!fewer) { launch(c, 'hunter2', LOOP[2], bearing, WATCH[0]); onward(c, 'hunter2', LOOP[2]); }
  c.act({ throttle: 'glass', enabled: true });
}
/** Stopping one is a hand on the clapper. After that it can be rung, and then it is a lie one can tell the whole lake. */
export function bells(c: C) {
  BELLS.forEach((_, i) => {
    const key = 'bell' + i;
    if (!silent(c, i)) {
      if (c.used(key)) { mark(c, 'still/' + i); c.counters['hand/' + i] = c.tick; cue(c, 'bell/hush/' + i); }
      // Nobody left to ring it.
      else if (since(c, 'lake/people') > 1 && !c.alive(key)) { mark(c, 'still/' + i); c.act({ setProp: key, active: false }); cue(c, 'bell/hush/' + i); }
      else if (c.tick % (RING * 30) === i * 64 + 1) cue(c, 'bell/' + i);
      return;
    }
    // Killing the last ringer or walking round the lake silences it without using the clapper.
    if (c.prop(key)?.active) c.act({ setProp: key, active: false });
    // A second touch rings it.
    // While it swings, the key beside it means the boat again.
    const can = since(c, 'still/' + i) > 2 && (since(c, 'rang/' + i) < 0 || since(c, 'rang/' + i) > 14), pull = c.prop('pull' + i)!;
    if (pull.active !== can) c.act({ setProp: 'pull' + i, active: can });
    if (pressed(c, 'pull' + i)) { c.counters['rang/' + i] = c.tick; cue(c, 'bell/rings/' + i); }
    if (since(c, 'rang/' + i) >= 0 && since(c, 'rang/' + i) < 9 && c.tick % 24 === 0) cue(c, 'bell/' + i);
  });
}

// ---- The watch asks
/** Two of three are still, and somebody has noticed. Three strokes on wood, out of the fog: is anybody there? A bell is the right answer. */
export function asks(c: C) {
  const k = c.counters, quiet = BELLS.filter((_, i) => silent(c, i)).length, boat = floats(c, 'watch');
  if (quiet < 2 || k['watch/done'] !== undefined) return;
  // First the one behind them. Six seconds after that somebody else may want something.
  if (quiet === 2 && k.asks === undefined && k.turned === undefined && since(c, 'say/stops') < 6 && since(c, 'lake/people') < 75 && up(c).some((p) => p.vehicle !== null)) return;
  if (k.asks === undefined) {
    // Nobody left to ask, or the last two at the same moment.
    if (quiet > 2 || !boat || taken(c, boat) || !c.alive('watch')) { mark(c, 'watch/done'); return; }
    mark(c, 'asks');
  }
  const t = since(c, 'asks'), done = (phase: string) => { mark(c, 'watch/done'); cue(c, phase); };
  if (t > 3 && mark(c, 'watch/asks')) { cue(c, 'watch/asks'); const at = up(c)[0]?.position; if (boat && at) c.act({ patrol: 'watch', route: [[at[0], LAKE, at[2]]], speed: flat(boat.position, at) > 40 ? CHASE : 1.6 }); }
  if (t > 3.6) say(c, 'answer', { fresh: 6 });
  if (t > 11 && mark(c, 'watch/again')) cue(c, 'watch/asks');
  if (!boat || !c.alive('watch')) return done('watch/content');
  const rang = [0, 1, 2].find((i) => since(c, 'rang/' + i) >= 0 && k['rang/' + i] > k.asks);
  // The right answer: he is all right, and nobody has to come and look.
  if (t > 3 && rang !== undefined) { k['watch/answer'] ??= k['rang/' + rang]; if (since(c, 'watch/answer') > 3.5) { BELLS.forEach((_, i) => { if (silent(c, i)) mark(c, 'seeks/' + i); }); for (const b of crewed(c)) onward(c, b.tag, b.v.position); done('watch/content'); } return; }
  // No answer is one as well.
  if (t > 21) { k['joins/watch'] ??= c.tick; k['lake/calls'] = c.tick; const at = up(c)[0]?.position; if (at) c.act({ patrol: 'watch', route: [[at[0], LAKE, at[2]]], speed: 4 }); done('watch/comes'); c.act({ group: 'watch', pose: 'join' }); }
}
/** While they wait for an answer the last bell can wait too. */
export const asked = (c: C) => c.counters.asks !== undefined && c.counters['watch/done'] === undefined;

// ---- The boats with the lamps
/** Metres round a bell at which they go about looking, and seconds they look. */
const ROUND = 10, LOOKS = 9;
/** Seconds from a sound until they have turned round. One hears them do it, and has that long and the way they still have to row. */
const TURN = 2;
/** Metres a second at which they row to a sound, and metres from which they hear a motor. */
const CHASE = 6, HEARS = 110;
/** On their round they are faster than a motor nobody hears, so whoever lets them pass has them in front of him. */
const GOES = 4;
/** Metres and seconds after which men who were after somebody have lost him in the fog. */
const LOST = 24, FORGETS = 5;
/** Seconds after the last one has been shot empty until another one can come. */
const LATER = 9;
/** Two lie on the lake from the start. The others come for whoever is loud, or when nobody is left. */
const HUNTERS = ['watch', 'hunter2', 'hunter3', 'hunter4', 'hunter5'] as const;
type Hunter = (typeof HUNTERS)[number];
const crewed = (c: C) => HUNTERS.flatMap((tag) => { const v = floats(c, tag); return v && !taken(c, v) && c.alive(tag) > 0 ? [{ tag, v }] : []; });
/** Sends one of them to a sound. `heard` false: he has heard nothing, he is only on his round. */
function send(c: C, tag: Hunter, [x, , z]: Vec3, heard = true) {
  const k = c.counters, key = 'seeks/' + tag;
  k[key + '/x'] = Math.round(x); k[key + '/z'] = Math.round(z); k[key] = c.tick;
  delete k[key + '/there'];
  if (heard) delete k[key + '/turned'];
  else { k[key + '/turned'] = c.tick; c.act({ patrol: tag, route: [[x, LAKE, z]], speed: GOES }); }
}
/**
 * One of them comes to every bell that falls silent, and to every sound after that: the last one counts, and the nearest boat goes. So a bell, a bottle or a
 * shot at the other end is a way to be rid of it. Where nothing is to be heard they go on to the next of theirs that still rings, and look whether he is all right.
 */
export function seeks(c: C) {
  const k = c.counters, boats = crewed(c);
  if (asked(c) || k.turned !== undefined) return;
  const now = noise(c), fell = BELLS.findIndex((_, i) => silent(c, i) && k['seeks/' + i] === undefined);
  if (!boats.length) return again(c, now?.at ?? BELLS[fell]);
  delete k['seeks/none'];
  const nearest = (at: Vec3) => boats.reduce((a, b) => (flat(b.v.position, at) < flat(a.v.position, at) ? b : a)), goes = (at: Vec3) => { k['seeks/x'] = Math.round(at[0]); k['seeks/z'] = Math.round(at[2]); delete k['seeks/motor']; send(c, nearest(at).tag, at); };
  const moved = now ? Math.hypot(now.at[0] - (k['seeks/x'] ?? 0), now.at[2] - (k['seeks/z'] ?? 0)) : 0;
  if (fell >= 0) { mark(c, 'seeks/' + fell); goes(BELLS[fell]); }
  else if (now && now.loud > 1 && moved > 15) goes(now.at);
  // A motor that has been too loud for longer than the warning lasts: they row after it for as long as they hear it, and then to where it was last.
  else if (now?.loud === 1 && since(c, 'lake/warned') > 4 && moved > 12) {
    const { tag, v } = nearest(now.at), key = 'seeks/' + tag;
    // Whoever is after it already does not turn round anew at every metre.
    if (flat(v.position, now.at) < HEARS && k['seeks/motor'] === HUNTERS.indexOf(tag) && since(c, key) < 30) { for (const q of ['seeks', key]) { k[q + '/x'] = Math.round(now.at[0]); k[q + '/z'] = Math.round(now.at[2]); } delete k[key + '/there']; if (k[key + '/turned'] !== undefined) c.act({ patrol: tag, route: [now.at], speed: CHASE }); }
    else if (flat(v.position, now.at) < HEARS) { goes(now.at); k['seeks/motor'] = HUNTERS.indexOf(tag); }
  }
  for (const { tag, v } of boats) {
    const key = 'seeks/' + tag;
    if (c.near(v.position, LOST)) k[key + '/near'] = c.tick;
    else if (since(c, key + '/near') > FORGETS && (since(c, 'lake/calls') < 0 || since(c, 'lake/calls') > 12)) { delete k[key + '/near']; delete k['joins/' + tag]; if (squad(c, tag)?.awake) c.act({ group: tag, pose: 'guard' }); }
    if (tag === 'watch' && k['seeks/first'] !== undefined) {
      // They are looking for what has fallen into their lake, and not for people. They stare and they call, and go on. Whoever makes a noise is somebody else.
      const { army } = host(c).s, n = army.groups.indexOf(tag), men = Array.from({ length: army.view.count }, (_, i) => i).filter((i) => army.group[i] === n && army.hp[i] > 0);
      if (now || men.some((i) => army.hp[i] < army.max[i])) delete k['seeks/first'];
      else {
        for (const i of men) army.wits[i] = Math.min(army.wits[i], WITS.sure - 40);
        // The wreck groans and somebody splashes about. It gets them to their feet, and no more than that.
        if (men.some((i) => !army.view.pose[i])) c.act({ group: tag, pose: 'guard' });
      }
    }
    if (k[key] === undefined) { onward(c, tag, v.position); continue; }
    if (since(c, key) < TURN) continue;
    const at: Vec3 = [k[key + '/x'], LAKE, k[key + '/z']];
    if (mark(c, key + '/turned')) {
      // Two strokes on wood, and a lamp turns. Not from somebody who is there already.
      if (flat(v.position, at) > ROUND * 2 && (since(c, 'seeks/calls') < 0 || since(c, 'seeks/calls') > 10)) { k['seeks/calls'] = c.tick; cue(c, 'lake/calls'); }
      c.act({ patrol: tag, route: [at], speed: CHASE });
    }
    if (flat(v.position, at) < ROUND + 4 && mark(c, key + '/there')) {
      const round = [0, 1, 2, 3, 4, 5].map((i): Vec3 => [at[0] + Math.cos(i) * ROUND, LAKE, at[2] + Math.sin(i) * ROUND]).filter(([x, , z]) => wet(c, x, z));
      c.act({ patrol: tag, route: round.length ? round : [at], speed: 1.7 });
    }
    if (since(c, key + '/there') > LOOKS) onward(c, tag, at);
  }
}
/** On to another one of theirs that still rings and that no other boat is at. If there is none, out on the lake and back. */
function onward(c: C, tag: Hunter, from: Vec3) {
  if (tag === 'watch') delete c.counters['seeks/first'];
  const k = c.counters, free = (at: Vec3) => flat(at, from) > 15 && !HUNTERS.some((o) => o !== tag && k['seeks/' + o] !== undefined && Math.hypot(k[`seeks/${o}/x`] - at[0], k[`seeks/${o}/z`] - at[2]) < 15);
  const near = (list: Vec3[]) => list.filter(free).sort((a, b) => flat(a, from) - flat(b, from))[0];
  send(c, tag, near(BELLS.filter((_, i) => !silent(c, i))) ?? near(LOOP) ?? LOOP[0], false);
}
/** Nobody is left to look. The next sound brings another one out of the fog, one at a time and never from in front. */
function again(c: C, at?: Vec3) {
  mark(c, 'seeks/none');
  if (since(c, 'seeks/none') < LATER || !at || c.tick % 15) return;
  const tag = HUNTERS.find((id) => !c.vehicle(id));
  if (!tag) return;
  behind(c, tag, at);
  if (c.vehicle(tag)) { send(c, tag, at); cue(c, 'lake/calls'); }
}

// ---- The boat that searches
/** What the noise costs. A warning, and four seconds to stop. Then they come to where it was, out of the fog and never from in front. */
export function search(c: C) {
  const k = c.counters, now = noise(c);
  if (now) { k.loud = Math.min(200, (k.loud ?? 0) + now.loud); k['loud/x'] = Math.round(now.at[0]); k['loud/z'] = Math.round(now.at[2]); }
  else if (k.loud) k.loud = Math.max(0, k.loud - 0.5);
  if (k.loud > 24 && since(c, 'lake/warned') < 0) { k['lake/warned'] = c.tick; cue(c, 'lake/listens'); }
  if (now?.loud === 1 && since(c, 'lake/warned') >= 0) say(c, 'slow', { fresh: 5 });
  if (since(c, 'lake/warned') > 25 && !k.loud) delete k['lake/warned'];
  const at: Vec3 = [k['loud/x'] ?? 0, LAKE, k['loud/z'] ?? 0];
  if (k.loud > 110 && since(c, 'lake/warned') > 3 && (since(c, 'lake/calls') < 0 || since(c, 'lake/calls') > 20)) {
    k['lake/calls'] = c.tick;
    k['calls'] = (k['calls'] ?? 0) + 1;
    k.loud = 0;
    cue(c, 'lake/calls');
    // One more, from where the noise has already been. One for each of the crew, no more.
    const more = HUNTERS.slice(2, 2 + c.players.length).find((id) => !c.vehicle(id));
    if (k['calls'] > 1 && more) { behind(c, more, at); if (c.vehicle(more)) { send(c, more, at); k['seeks/motor'] = HUNTERS.indexOf(more); } }
  }
  for (const tag of HUNTERS) {
    const v = floats(c, tag);
    if (!v || taken(c, v)) continue;
    const near = c.near(v.position, 17), hunting = since(c, 'lake/calls') >= 0 && since(c, 'lake/calls') < 24;
    if (hunting && near && mark(c, 'joins/' + tag)) c.act({ group: tag, pose: 'join' });
  }
  if (since(c, 'lake/calls') > 24 && mark(c, 'calm/' + k['calls'])) {
    for (const tag of HUNTERS) {
      if (!floats(c, tag) || taken(c, floats(c, tag)!)) continue;
      if (!c.near(floats(c, tag)!.position, 24)) { delete k['joins/' + tag]; c.act({ group: tag, pose: 'guard' }); }
    }
    cue(c, 'lake/settles');
  }
}
/** The deep middle of the lake from the landing to the light. The arms are too narrow to come from just anywhere. */
const CHANNEL: Vec3[] = [[873, LAKE, -518], [830, LAKE, -497], [794, LAKE, -478], [765, LAKE, -462], [728, LAKE, -446], [690, LAKE, -412], [648, LAKE, -376], [615, LAKE, -330], [590, LAKE, -286], [560, LAKE, -258]];
/** Some forty metres off, out of the fog, and behind their backs if there is water there. */
function behind(c: C, tag: string, at: Vec3) {
  const p = up(c).sort((a, b) => flat(a.position, at) - flat(b.position, at))[0];
  if (!p || floats(c, tag)) return;
  let best: Vec3 | null = null, least = Infinity;
  for (let i = 0; i + 1 < CHANNEL.length; i++) for (let u = 0; u < 1; u += 0.2) {
    const x = CHANNEL[i][0] + (CHANNEL[i + 1][0] - CHANNEL[i][0]) * u, z = CHANNEL[i][2] + (CHANNEL[i + 1][2] - CHANNEL[i][2]) * u, d = flat(at, [x, 0, z]);
    if (d < 36 || d > 75 || !wet(c, x, z) || c.near([x, LAKE, z], 34) || host(c).s.vehicles.some((v) => v.held === undefined && flat(v.position, [x, 0, z]) < 8)) continue;
    // In front counts as thirty metres further.
    const ahead = (-Math.sin(p.yaw) * (x - at[0]) - Math.cos(p.yaw) * (z - at[2])) / d, cost = d + ahead * 30 + (d > 62 || hidden(host(c), x, LAKE + 0.45, z) ? 0 : 60);
    if (cost < least) [least, best] = [cost, [x, LAKE, z]];
  }
  if (!best) return;
  launch(c, tag, best, Math.atan2(best[0] - at[0], best[2] - at[2]), WATCH[0]);
  c.act({ patrol: tag, route: [at], speed: CHASE });
}

// ---- What follows them
/** Metres it keeps. */
const KEEPS = 21;
export const place = (c: C): Vec3 => [c.counters['deep/x'], LAKE, c.counters['deep/z']];
const show = (c: C) => { if (c.tick % 3 === 0) c.act({ moveProp: 'follower', at: [Math.round(c.counters['deep/x'] * 100) / 100, LAKE, Math.round(c.counters['deep/z'] * 100) / 100] }); };
export function swim(c: C, to: Vec3, speed: number) {
  const k = c.counters, dx = to[0] - k['deep/x'], dz = to[2] - k['deep/z'], d = Math.hypot(dx, dz), s = Math.min(d, speed / 30);
  if (d < 0.05) return 0;
  // Round the shallows, and not over them.
  for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const x = k['deep/x'] + ((dx * Math.cos(a) - dz * Math.sin(a)) / d) * s, z = k['deep/z'] + ((dz * Math.cos(a) + dx * Math.sin(a)) / d) * s;
    if (wet(c, x, z)) { k['deep/x'] = x; k['deep/z'] = z; break; }
  }
  return d - s;
}
/** A lamp on the water behind them. It goes when they go and stops when they stop. Nobody has ever seen a boat under it. */
export function follow(c: C) {
  const k = c.counters, lead = up(c).find((p) => p.vehicle !== null || p.swimming || p.deck !== undefined) ?? up(c)[0];
  if (!lead) return;
  if (k['deep/x'] === undefined) { k['deep/x'] = 868; k['deep/z'] = -528; }
  const d = flat(place(c), lead.position);
  // One can shoot it out. Six seconds later it is lit again, and nearer.
  if (pressed(c, 'follower')) { k['follower/shot'] = c.tick; k['follower/shots'] = (k['follower/shots'] ?? 0) + 1; cue(c, 'follower/out'); }
  if (since(c, 'lake/people') > 14 && !c.prop('follower')?.active && k.turned === undefined && (since(c, 'follower/shot') < 0 || since(c, 'follower/shot') > 6)) { c.act({ setProp: 'follower', active: true }); cue(c, 'follower/lamp'); }
  const keeps = Math.max(9, KEEPS - 5 * (k['follower/shots'] ?? 0));
  if (d > keeps) swim(c, lead.position, Math.min(15, 1 + (d - keeps) * 0.8));
  show(c);
  // It is lit, and it is about them. And the first time their boat is at rest for a second it is as well, a swimmer beside it or not.
  const seen = !!c.prop('follower')?.active && d < 32;
  if (seen && lead.vehicle !== null) say(c, 'behind', { fresh: 99 });
  k['still/ticks'] = Math.hypot(lead.velocity[0], lead.velocity[2]) < 2.4 && c.counters['say/under'] === undefined ? (k['still/ticks'] ?? 0) + 1 : 0;
  if (seen && since(c, 'say/behind') > 3 && k['still/ticks'] > 30) say(c, 'stops', { fresh: 99 });
}

/**
 * The turn. One of theirs rings a hand bell in the middle of all that silence. The lamp behind the crew goes under, and
 * comes up below him. After this nobody on the lake is hunting them any more, and nobody is safe.
 */
export function turn(c: C, boats: readonly string[]) {
  const k = c.counters;
  if (k.turned !== undefined) return;
  mark(c, 'turn');
  const t = since(c, 'turn'), who = up(c)[0];
  if (!who) return;
  // In the light from below one sees it for as long as it is there. Afterwards there is nothing to say about it.
  if (t > 4 && k['turn/boat'] === undefined && c.prop('follower')?.active && flat(place(c), who.position) < 32) say(c, 'under', { fresh: 6 });
  // Somebody has to be there to ring. If the crew has emptied all their boats, one more comes to see why it is so quiet.
  if (t > 6 && !boats.some((tag) => floats(c, tag) && c.alive(tag)) && mark(c, 'turn/late')) late(c, who.position);
  // And if they shoot that one empty as well, its lamp is enough.
  const list = [...boats, 'late'].flatMap((tag) => { const v = floats(c, tag); return v && !taken(c, v) && (c.alive(tag) || t > 45) ? [{ tag, v, d: flat(v.position, who.position) }] : []; }).sort((a, b) => a.d - b.d);
  let chosen = [...boats, 'late'][k['turn/boat'] ?? -1];
  // Ten seconds of nothing but light from below. Then, once they are close to it or have waited long enough.
  if (!chosen && list[0] && t > 10 && (k['say/under'] === undefined || told(c, 'under') || t > 24) && ((list[0].d < 30 && flat(who.position, areas.spring.center) < 26) || (list[0].d < 45 && t > 24) || t > 40)) {
    k['turn/boat'] = [...boats, 'late'].indexOf((chosen = list[0].tag));
    k['turn/at'] = c.tick;
    cue(c, 'hand/bell');
  }
  if (!chosen) {
    // No boat left for the creature. Open the dive even if the relief patrol was sunk.
    if (!list.length && t > 18) { mark(c, 'turned'); cue(c, 'follower/under'); }
    return;
  }
  // The picture of this mission. Nobody says a word, until four seconds after it is over.
  silence(c, 4);
  const v = c.vehicle(chosen)!, s = since(c, 'turn/at');
  if (s < 5 && c.tick % 15 === 0 && s > 0) cue(c, 'hand/rings');
  if (s > 1.6 && mark(c, 'deep/dives')) { c.act({ setProp: 'follower', active: false }); cue(c, 'follower/under'); }
  if (s > 2.4) swim(c, v.position, 11);
  show(c);
  if (s > 5.2 || (s > 3 && flat(place(c), v.position) < 1)) { take(c, chosen); mark(c, 'turned'); silence(c, 4); }
}
/** It takes a boat, and everybody in it. No blood, no fight. There was a boat there. */
export function take(c: C, tag: string) {
  const v = c.vehicle(tag);
  if (!v || !(v.health > 0)) return;
  const at: Vec3 = [...v.position], { army } = host(c).s, { view } = army;
  c.counters['deep/x'] = at[0]; c.counters['deep/z'] = at[2];
  c.act({ moveProp: 'taken', at });
  cue(c, 'deep/takes');
  // Whoever is in the water beside it goes down with it.
  eachSoldier(c, (i, x, y, z) => { if (!army.deck[i] && y < LAKE && Math.hypot(x - at[0], z - at[2]) < 5) pull(c, view.id[i]); });
  founder(c, tag);
  c.counters['deep/fed'] = c.tick;
}
const THEIRS = ['bell0', 'bell1', 'bell2', 'over0', 'over1', 'watch', 'hunter2', 'hunter3', 'hunter4', 'hunter5', 'late', 'gate0', 'gate1'];
/** From the turn on. It goes to whatever is loud, under the water, and what it finds there it takes. The crew gets three warnings and a hull full of water. */
export function deep(c: C, elsewhere?: (c: C) => boolean) {
  const k = c.counters;
  if (k.turned === undefined) return;
  // What a noise costs, once and before anybody has made one: on its way up it hits their own hull.
  if (since(c, 'turned') > 1.5 && mark(c, 'turned/bump')) for (const v of host(c).s.vehicles) if (v.health > 0 && v.held === undefined && taken(c, v) && flat(v.position, place(c)) < 45) { v.health = Math.max(120, v.health - 60); v.yaw += 0.22; v.speed *= 0.3; cue(c, 'deep/bumps'); }
  const now = noise(c), who = up(c)[0];
  // What is left of the Brothers has understood long ago. They sit down and put their hands over their lamps.
  if (mark(c, 'deep/hush')) for (const tag of THEIRS) { const v = floats(c, tag); if (!v || taken(c, v) || tag.startsWith('gate') || tag.startsWith('over')) continue; c.act({ group: tag, pose: 'spectate' }); c.act({ patrol: tag, route: [v.position], speed: 0.4 }); }
  if (now && since(c, 'deep/rest') < 0) { k['deep/goal/x'] = now.at[0]; k['deep/goal/z'] = now.at[2]; if (mark(c, 'deep/hunts')) cue(c, 'deep/turns'); }
  if (since(c, 'deep/rest') > 7) delete k['deep/rest'];
  // One of theirs, and it was the crew who rang.
  if (since(c, 'fetched') > 2) say(c, 'liar', { fresh: 4 });
  if (since(c, 'bumped') >= 0 && since(c, 'bumped') < 3) say(c, 'bump', { shout: true });
  if (since(c, 'deep/hunts') >= 0) {
    const to: Vec3 = [k['deep/goal/x'], LAKE, k['deep/goal/z']], left = swim(c, to, 8);
    // Quiet in time: it swims on over the place and has lost them.
    if (left < 2.5 || since(c, 'deep/hunts') > 14) {
      delete k['deep/hunts'];
      k['deep/rest'] = c.tick;
      const theirs = THEIRS.flatMap((tag) => { const v = floats(c, tag); return v && !taken(c, v) ? [{ tag, d: flat(v.position, to) }] : []; }).filter((b) => b.d < 13).sort((a, b) => a.d - b.d)[0];
      const own = host(c).s.vehicles.find((v) => v.health > 0 && taken(c, v) && flat(v.position, to) < 9);
      if (left < 2.5 && theirs) { take(c, theirs.tag); mark(c, 'fetched'); }
      else if (left < 2.5 && own && now) {
        own.health = Math.max(0, own.health - 80);
        own.speed *= -0.3;
        own.yaw += 0.35;
        cue(c, 'deep/bumps');
        mark(c, 'bumped');
      } else cue(c, 'deep/loses');
    }
  } else if (since(c, 'deep/heeds') >= 0 && since(c, 'deep/heeds') < 0.2) {
    // A bell out there, again and again. See call.ts.
    swim(c, [k['heeds/x'], LAKE, k['heeds/z']], 6);
  } else if (elsewhere?.(c)) {
    // Down in the theatre it has something of its own to do. See pit.ts.
  } else if (who) {
    // It keeps them company. Alongside, and a little ahead.
    const a = c.tick / 260, to: Vec3 = [who.position[0] + Math.cos(a) * 13, LAKE, who.position[2] + Math.sin(a) * 13];
    swim(c, to, 3.6);
  }
  show(c);
}

/** Nobody has to swim the lake. When all of them have been in the water for a while, an empty boat comes drifting out of the fog. */
export function drift(c: C) {
  const k = c.counters, crew = up(c);
  if (!crew.length || crew.some((p) => !p.swimming || boatNear(c, p.position) || (k.turned !== undefined && flat(p.position, SKY) < 24))) { k['adrift'] = c.tick; return; }
  k.adrift ??= c.tick;
  if (since(c, 'adrift') < 8 || c.tick % 60) return;
  const at = crew[0].position, all = ['glass', ...THEIRS, 'spare'].flatMap((tag) => { const v = floats(c, tag); return v ? [{ tag, v, far: flat(v.position, at) + (c.alive(tag) ? 200 : 0) }] : []; }).sort((a, b) => a.far - b.far);
  let boat = all[0];
  if (!boat || boat.far > 120) {
    // Only one rescue hull owns the route. Leave a wreck where it sank, clear of the next launch.
    const spare = c.vehicle('spare');
    for (let i = 0; i < 16 && boat?.tag !== 'spare'; i++) {
      const a = (i * Math.PI) / 8, x = at[0] + Math.sin(a) * 34, z = at[2] + Math.cos(a) * 34;
      if (!wet(c, x, z) || !wet(c, x + 3, z) || !wet(c, x, z + 3)) continue;
      const from: Vec3 = [x, LAKE, z];
      if (host(c).s.vehicles.some(v => flat(v.position, from) < 10)) continue;
      if (spare) delete spare.tag;
      c.act({ vehicle: 'glassBoat', tag: 'spare', at: from, yaw: a });
      boat = { tag: 'spare', v: c.vehicle('spare')!, far: 34 };
    }
    if (!boat) return;
  }
  // As near as there is water under a keel.
  let to: Vec3 | null = null;
  for (let i = 0; i < 48 && !to; i++) { const a = i * 2.4, d = Math.sqrt(i) * 1.7, x = at[0] + Math.sin(a) * d, z = at[2] + Math.cos(a) * d; if (wet(c, x, z) && wet(c, x + 2, z) && wet(c, x - 2, z)) to = [x, LAKE, z]; }
  if (!to) return;
  if (mark(c, 'boat/drifts')) cue(c, 'boat/drifts');
  c.act({ patrol: boat.tag, route: [to], speed: boat.far > 40 ? 6 : 3 });
}

/** It wells up there, and stronger since the turn. No empty hull stays over the light, and whoever wants to go down has the water to himself. */
export function wells(c: C) {
  if (c.counters.turned === undefined || c.tick % 30) return;
  for (const tag of ['glass', ...THEIRS, 'spare']) {
    const v = floats(c, tag), d = v ? flat(v.position, SKY) : 99;
    if (!v || d > 13 || v.occupants.length || tag.startsWith('over')) continue;
    // A boat let go over the spring faces the third drum. Give it a
    // heading along the open approach, clear of the bell and the air boxes.
    const approach = v.position[0] > BELLS[2][0] && v.position[2] < BELLS[2][2];
    const a = approach ? -Math.PI / 2 : Math.atan2(v.position[2] - SKY[2], v.position[0] - SKY[0]);
    const to = [a, a + 0.7, a - 0.7, a + 1.5, a - 1.5].map((w): Vec3 => [SKY[0] + Math.cos(w) * 17, LAKE, SKY[2] + Math.sin(w) * 17]).find((q) => wet(c, q[0], q[2]));
    if (to) c.act({ patrol: tag, route: [to], speed: 2.6 });
  }
}

// ---- The light from below
export const SKY = areas.spring.center;
/** Every boat that is left comes to the light. */
export function gather(c: C) {
  if (!mark(c, 'gather')) return;
  const left = ['bell2', 'bell1', 'bell0', 'watch'].filter((tag) => { const v = floats(c, tag); return v && !taken(c, v) && c.alive(tag); });
  left.forEach((tag, i) => {
    const a = 0.6 + (i * Math.PI * 2) / 3.4;
    c.act({ group: tag, pose: 'guard' });
    c.act({ patrol: tag, route: [[SKY[0] + Math.cos(a) * 12, LAKE, SKY[2] + Math.sin(a) * 12]], speed: 3.2 });
  });
}
export const LIT = ['bell2', 'bell1', 'bell0', 'watch'] as const;
/** From wherever there is water, thirty metres off. */
function late(c: C, at: Vec3) {
  // First where nobody looks, then anywhere.
  for (let j = 0; j < 32; j++) {
    const i = j % 16, a = (i * Math.PI) / 8, far = j < 16 ? 32 : 62, x = at[0] + Math.sin(a) * far, z = at[2] + Math.cos(a) * far;
    if (![0, 3, -3].every((d) => wet(c, x + d, z) && wet(c, x, z + d))) continue;
    if (j < 16 && !hidden(host(c), x, LAKE, z)) continue;
    launch(c, 'late', [x, LAKE, z], Math.atan2(x - at[0], z - at[2]), WATCH[0]);
    c.act({ patrol: 'late', route: [[at[0] + Math.sin(a) * 14, LAKE, at[2] + Math.cos(a) * 14]], speed: j < 16 ? 3 : 5 });
    return;
  }
}

// ---- The way out of the lake
/** Two boats across the narrows. They watch the lake, and have their backs to nobody. */
export function gates(c: C) {
  if (!mark(c, 'gates')) return;
  [areas.gate1, areas.gate2].forEach(({ center }, i) => launch(c, 'gate' + i, center, Math.PI * (i ? 0.1 : -0.1), WATCH[n(c)].slice(0, 2 + (n(c) > 1 ? 1 : 0))));
  // Whoever comes over the boardwalk has not been heard by them, and what took the others has.
  if (c.counters['house/free'] !== undefined) hush(c, ['gate0', 'gate1']);
}
/** From now on they mind nobody. Only a wound gets them up again. */
export function hush(c: C, ids: string[]) {
  const { army, acts } = host(c).s;
  for (const id of ids) {
    const n = army.groups.indexOf(id);
    if (n < 1) continue;
    c.act({ group: id, pose: 'spectate' });
    for (let i = 0; i < army.view.count; i++) if (army.group[i] === n) army.calm[i] = 1;
    for (const q of acts.squads) if (army.group[q.first] === n) { q.awake = false; q.calm = true; }
  }
}
/** Whoever comes along the shore hears them stop, one after the other. */
export function fade(c: C) {
  mark(c, 'fade');
  BELLS.forEach((_, i) => { if (!silent(c, i) && since(c, 'fade') > 2 + i * 5) { mark(c, 'still/' + i); cue(c, 'bell/hush/' + i); } });
}
